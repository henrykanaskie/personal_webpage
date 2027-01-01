import { getImageProps } from "next/image";
import type { PhotoEntry, PhotoExif, Section } from "@/app/photography/data";
import { photo as photoTokens } from "@/lib/tokens";

export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** How big a photo is in a chapter's grid, so the browser asks for the same file in the lightbox too. */
export const GRID_SIZES = "(min-width: 1280px) 30vw, (min-width: 768px) 40vw, 50vw";

/** Small uppercase monospace labels, the photography side's captions and rails. */
export const MONO: React.CSSProperties = {
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
  letterSpacing: "0.22em",
  textTransform: "uppercase",
};

/** The chapters with a photo that's in two of them kept in the first only. */
export function withoutRepeats(sections: Section[]): Section[] {
  const seen = new Set<string>();
  const isNew = ({ src }: PhotoEntry) => {
    const file = src.slice(src.lastIndexOf("/"));
    return !seen.has(file) && !!seen.add(file);
  };
  return sections.map((s) => ({ ...s, photos: s.photos.filter(isNew) }));
}

/** Width / height as a number, from the snapped "w/h" ratio string. */
export function aspect(photo: PhotoEntry): number {
  if (photo.width && photo.height) return photo.width / photo.height;
  const [w, h] = photo.ratio.split("/").map(Number);
  return w / h || 1.5;
}

/**
 * The optimised copy of a chapter's cover used to fill its photo title. Shared
 * so the flight can preload exactly the file the chapter page will ask for.
 */
export function coverSrc(photo: PhotoEntry): string {
  return getImageProps({ src: photo.src, alt: "", width: 1600, height: Math.round(1600 / aspect(photo)), quality: 70 }).props.src;
}

/** The lightbox's copy of a photo for a phone (app/photo-phone), a fraction of the original's download. */
export function phoneSrc(src: string): string {
  return src.replace(/^\/photography\//, "/photo-phone/");
}

/** A chapter heading's size: long titles get a smaller viewport-relative size so they fit on one line. */
export function chapterTitleSize(title: string): string {
  return `clamp(1.9rem, ${Math.min(17, 150 / title.length).toFixed(1)}vw, 15rem)`;
}

/** The hairline outline that keeps a photo-filled heading readable when the photo is close to the page colour. */
export function chapterTitleStroke(isDark: boolean): string {
  return isDark ? "rgba(255,255,255,0.22)" : "rgba(30,27,25,0.28)";
}

/** Starts downloading and decoding an image; resolves when it's ready to paint (or failed). */
export function preloadImage(src: string): Promise<void> {
  const img = new Image();
  img.src = src;
  return img.decode().catch(() => {});
}

/**
 * Frame-rate independent smoothing factor. `perFrame` is the fraction of the
 * remaining distance to close per 60fps frame; `dt` is elapsed ms. On a 120Hz
 * screen each frame closes less, so motion feels identical at any refresh rate.
 */
export function smoothing(perFrame: number, dt: number): number {
  return 1 - Math.pow(1 - perFrame, Math.min(dt, 100) / (1000 / 60));
}

/** Tracks the time between animation frames, starting from the first call. */
export function frameClock() {
  let last = 0;
  return (now: number) => {
    const dt = last ? now - last : 1000 / 60;
    last = now;
    return dt;
  };
}

export const pad2 = (n: number) => String(n).padStart(2, "0");

// Model codes as written to EXIF, mapped to the names people actually use
const CAMERA_NAMES: Record<string, string> = {
  "SONY ILCE-7M4": "Sony α7 IV",
  "SONY ILCE-7M3": "Sony α7 III",
  "SONY ILCE-7RM5": "Sony α7R V",
  "SONY ILCE-6400": "Sony α6400",
};

export function cameraName(exif: PhotoExif): string | undefined {
  if (!exif.camera) return undefined;
  return CAMERA_NAMES[exif.camera] ?? exif.camera;
}

/** Lenses whose files name the mount or article number rather than the maker. */
const LENS_NAMES: Record<string, string> = {
  "24-70mm F2.8 DG DN | Art 019": "Sigma 24-70mm f/2.8 DG DN Art",
  "70-200mm F2.8 DG DN OS | Sports 023": "Sigma 70-200mm f/2.8 DG DN OS Sports",
  "SAMYANG AF 35mm F2.8": "Samyang AF 35mm f/2.8",
  "NIKKOR Z 24-70mm f/4 S": "Nikkor Z 24-70mm f/4 S",
  "NIKKOR Z 50mm f/1.8 S": "Nikkor Z 50mm f/1.8 S",
};

export function lensName({ lens }: PhotoExif): string | undefined {
  return lens && (LENS_NAMES[lens] ?? lens);
}

/** "20 s", "1/250 s", or "49 × 4 s" for a stack. From 0.3 s in tenths, as cameras count: 0.6 s as a fraction rounded to 1/2. */
export function formatShutter({ shutter: s, frames }: PhotoExif): string | undefined {
  return s ? `${frames ? `${frames} × ` : ""}${s >= 0.3 ? Number(s.toFixed(1)) : `1/${Math.round(1 / s)}`} s` : undefined;
}

export function formatAperture(f?: number): string | undefined {
  return f ? `f/${Number(f.toFixed(1))}` : undefined;
}

export function formatFocal(mm?: number): string | undefined {
  return mm ? `${Math.round(mm)} mm` : undefined;
}

/** How a photo was taken, in one line, from what its file records: "20 s, f/2.8, ISO 400, 26 mm". */
export function exposureLine(exif: PhotoExif): string | undefined {
  const parts = [formatShutter(exif), formatAperture(exif.aperture), exif.iso && `ISO ${exif.iso}`, formatFocal(exif.focal)].filter(Boolean);
  return parts.length ? parts.join(", ") : undefined;
}

/** "#rrggbb" to "r,g,b" for use inside rgba(). */
export function rgbTriplet(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

/** Photography theme tokens shared by the redesigned components. */
export function photoTheme(isDark: boolean) {
  return isDark
    ? {
        // Neutral warm greys so the photos carry the colour; the accent is the site's periwinkle
        bg: photoTokens.background.dark,
        ink: photoTokens.ink.dark,
        sub: "rgba(236, 233, 228, 0.6)",
        faint: "rgba(236, 233, 228, 0.34)",
        rule: "rgba(255, 255, 255, 0.1)",
        accent: "rgb(150, 165, 255)",
        accentSoft: "rgba(150, 165, 255, 0.22)",
        glass: "rgba(14, 14, 16, 0.62)",
      }
    : {
        // Ink on paper; the accent is the site's rose
        bg: photoTokens.background.light,
        ink: photoTokens.ink.light,
        sub: "rgba(30, 27, 25, 0.62)",
        faint: "rgba(30, 27, 25, 0.38)",
        rule: "rgba(30, 27, 25, 0.12)",
        accent: "rgb(196, 52, 98)",
        accentSoft: "rgba(196, 52, 98, 0.16)",
        glass: "rgba(250, 248, 244, 0.72)",
      };
}

/** Tell the fixed photography nav to hide while an overlay is open. */
export function signalLightbox(open: boolean) {
  window.dispatchEvent(new CustomEvent("photoLightbox", { detail: { open } }));
}
