// ─── Shared photography section data ─────────────────────────────────────────

/** Camera settings read from the JPEG's EXIF block at build time. */
export interface PhotoExif {
  camera?: string;
  lens?: string;
  /** Focal length in mm */
  focal?: number;
  /** f-number, e.g. 2.8 */
  aperture?: number;
  /** Exposure time in seconds, e.g. 0.004 */
  shutter?: number;
  iso?: number;
  /** How many exposures of `shutter` were stacked into the photo, when more than one */
  frames?: number;
  /** ISO-ish date string "YYYY-MM-DD" */
  date?: string;
}

export interface PhotoEntry {
  src: string;
  ratio: string;
  angle: number;
  /** What's in the frame, from captions.json */
  alt: string;
  /** The story behind it, in Henry's words, from captions.json. Most have none. */
  story?: string;
  /** Intrinsic pixel size */
  width: number;
  height: number;
  /** Dominant colour as "#rrggbb" */
  color: string;
  /** Up to five representative colours, most prominent first */
  palette: string[];
  /** Tiny base64 data URL used as a blur-up placeholder */
  blur: string;
  exif: PhotoExif;
}

export interface Section {
  id: string;
  num: string;
  title: string;
  sub: string;
  /** Folder name under public/photography/. If absent, section shows no photos. */
  dir?: string;
  /** How far down the first photo its subject is, for where it shows as a wide strip ("31%"). */
  coverAt?: string;
  /** Populated at build time by getPhotos.ts */
  photos: PhotoEntry[];
}

// Section metadata only: photos are populated server-side from the filesystem.
// To add a new section: add an entry here and create the matching folder under public/photography/<dir>/,
// then add its link to components/PhotographyFilmStripNav.tsx once the folder has photos.
export const SECTION_META: Omit<Section, "photos">[] = [
  {
    id: "portraits",
    num: "01",
    title: "Portraits",
    sub: "People & Light",
    dir: "portraits",
    coverAt: "31%",
  },
  {
    id: "nature",
    num: "02",
    title: "Nature",
    sub: "Horizons & Earth",
    dir: "nature",
  },
  {
    id: "astrophotography",
    num: "03",
    title: "Astrophotography",
    sub: "Night Sky & Stars",
    dir: "astro",
    coverAt: "44%",
  },
  {
    id: "street",
    num: "04",
    title: "Street",
    sub: "Urban & Moments",
    dir: "street",
    coverAt: "61%",
  },
  {
    id: "automotive",
    num: "05",
    title: "Automotive",
    sub: "Cars & Machines",
    dir: "automotive",
    coverAt: "78%",
  },
  {
    id: "natl-parks",
    num: "06",
    title: "Natl Parks",
    sub: "Parks & Wilderness",
    dir: "natl-parks",
  },
];
