// Blanks the camera and lens serial numbers and the owner's name in a JPEG's
// metadata, in place: the file keeps its length and the picture isn't touched.

const EXIF_POINTER = 0x8769;
const PRIVATE_TAGS = new Set([0xa430, 0xa431, 0xa435]); // owner name, body serial, lens serial
const PRIVATE_XMP = "(?:aux|exifEX|exif):(?:SerialNumber|BodySerialNumber|LensSerialNumber|OwnerName|CameraOwnerName)";
const XMP_VALUE = new RegExp(`(${PRIVATE_XMP}\\s*=\\s*)("[^"]*"|'[^']*')|(<${PRIVATE_XMP}>)([^<]*)`, "g");

/** Blanks them in `jpeg` (a Buffer, edited in place). Returns whether there was anything to blank. */
export function blankSerials(jpeg) {
  let changed = false;
  const blank = (from, to, fill) => {
    if (from >= to || jpeg.subarray(from, to).every((b) => b === fill)) return;
    jpeg.fill(fill, from, to);
    changed = true;
  };

  // The segments before the picture data
  for (let at = 2; at + 4 <= jpeg.length && jpeg[at] === 0xff && jpeg[at + 1] !== 0xda; ) {
    const end = at + 2 + jpeg.readUInt16BE(at + 2);
    if (jpeg[at + 1] === 0xe1) {
      if (jpeg.toString("latin1", at + 4, at + 8) === "Exif") blankExif(jpeg.subarray(at + 10, end), at + 10, blank);
      else {
        for (const m of jpeg.toString("latin1", at + 4, end).matchAll(XMP_VALUE)) {
          const attribute = m[1] !== undefined;
          const from = at + 4 + m.index + (attribute ? m[1].length + 1 : m[3].length);
          blank(from, from + (attribute ? m[2].length - 2 : m[4].length), 0x20);
        }
      }
    }
    at = end;
  }
  return changed;
}

function blankExif(tiff, offset, blank) {
  const le = tiff.toString("latin1", 0, 2) === "II";
  const u16 = (o) => (le ? tiff.readUInt16LE(o) : tiff.readUInt16BE(o));
  const u32 = (o) => (le ? tiff.readUInt32LE(o) : tiff.readUInt32BE(o));

  const walk = (ifd) => {
    if (ifd + 2 > tiff.length) return;
    for (let i = 0, entry = ifd + 2; i < u16(ifd) && entry + 12 <= tiff.length; i++, entry += 12) {
      const tag = u16(entry);
      if (tag === EXIF_POINTER) walk(u32(entry + 8));
      if (!PRIVATE_TAGS.has(tag)) continue;
      const length = u32(entry + 4); // text, one byte a character
      const from = length <= 4 ? entry + 8 : u32(entry + 8);
      if (from + length <= tiff.length) blank(offset + from, offset + from + length, 0);
    }
  };
  walk(u32(4));
}
