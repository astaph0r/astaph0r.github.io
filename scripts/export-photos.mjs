/**
 * Export photo scans for the web.
 *
 * Reads the TIFF (or JPEG) masters in scans/ (git-ignored) and writes one
 * full-resolution JPEG per scan to src/assets/photos/, which Astro then turns
 * into resized AVIF/WebP at build time. Nothing is downscaled here, so the
 * largest size the site serves is limited only by the `widths` in the markup.
 *
 * - sRGB, 8-bit, ICC profile kept so colours match Lightroom
 * - quality 92, 4:4:4 chroma (no colour bleed on fine edges), mozjpeg
 * - camera/EXIF/GPS metadata stripped
 *
 * Usage: pnpm photos          (exports new or changed scans)
 *        pnpm photos --force  (re-exports everything)
 */
import sharp from 'sharp';
import { readdirSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { join, parse } from 'node:path';

const SRC = 'scans';
const OUT = 'src/assets/photos';
const force = process.argv.includes('--force');

// Scans that came off the scanner sideways: degrees clockwise to turn them upright.
const ROTATE = {
  '511-dog-on-the-beach': 270,
};

mkdirSync(OUT, { recursive: true });
const scans = existsSync(SRC) ? readdirSync(SRC).filter((f) => /\.(tiff?|jpe?g)$/i.test(f)) : [];
if (!scans.length) console.log(`No scans in ${SRC}/`);

for (const f of scans) {
  const src = join(SRC, f);
  const out = join(OUT, `${parse(f).name}.jpg`);
  if (!force && existsSync(out) && statSync(out).mtimeMs > statSync(src).mtimeMs) {
    console.log(`skip  ${out} (up to date)`);
    continue;
  }
  const info = await sharp(src, { limitInputPixels: false })
    .rotate(ROTATE[parse(f).name]) // fixed turn if listed, else honour the orientation tag
    .toColourspace('srgb')
    .withIccProfile('srgb')
    .jpeg({ quality: 92, chromaSubsampling: '4:4:4', mozjpeg: true })
    .toFile(out);
  console.log(`wrote ${out}  ${info.width}x${info.height}  ${(info.size / 1e6).toFixed(1)} MB`);
}
