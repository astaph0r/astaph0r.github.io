/**
 * Photography. For your own scans: put files in src/assets/photos/ and set
 * `file`. Until then, frames use stock stand-ins from Unsplash (`unsplash` is
 * the photo id), shown with a film-style treatment and labelled as stand-ins.
 * Captions read like a negative sleeve: frame, stock, place.
 */
import type { ImageMetadata } from 'astro';

export interface Photo {
  file?: string; // your scan, e.g. "chandni-chowk.jpg" in src/assets/photos/
  unsplash?: string; // stock stand-in: Unsplash photo id, e.g. "1587474260584-136574528ed5"
  alt: string;
  orientation: 'portrait' | 'landscape';
  place: string;
  film: string;
  year: number;
}

// Your scans, exported from scans/*.tif by `pnpm photos`.
// TODO(ankit): fill in the real stock, place and year for each frame.
// The disc holds 15 frames (like a real Kodak Disc): only the first 15 appear on it.
export const photos: Photo[] = [
  { file: '409-boat-at-the-jetty.jpg', alt: 'A man holding a child at a jetty, a fishing boat on the river behind them', orientation: 'landscape', place: 'Place TBC', film: 'Film TBC', year: 2025 },
  { file: '892-palace-balcony.jpg', alt: 'A carved, painted palace balcony against a deep blue sky', orientation: 'landscape', place: 'Place TBC', film: 'Film TBC', year: 2025 },
  { file: '2073-monkey-in-the-window.jpg', alt: 'A monkey silhouetted against a tall arched window in a dark room', orientation: 'portrait', place: 'Place TBC', film: 'Film TBC', year: 2025 },
  { file: '508-bullock-cart-on-the-beach.jpg', alt: 'A bullock cart crossing a wide, hazy beach', orientation: 'landscape', place: 'Place TBC', film: 'Film TBC', year: 2025 },
  { file: '2016-lake-garden.jpg', alt: 'A walled garden of geometric beds floating in a lake, a town on the far shore', orientation: 'landscape', place: 'Place TBC', film: 'Film TBC', year: 2025 },
  { file: '352-dog-at-the-gate.jpg', alt: 'A dog grinning at the camera in a sunny courtyard', orientation: 'portrait', place: 'Place TBC', film: 'Film TBC', year: 2025 },
  { file: '622-bougainvillea-street.jpg', alt: 'People and a motorbike on a street under a bougainvillea in bloom', orientation: 'landscape', place: 'Place TBC', film: 'Film TBC', year: 2025 },
  { file: '973-painted-arch.jpg', alt: 'The inside of an arch covered in painted floral patterns', orientation: 'landscape', place: 'Place TBC', film: 'Film TBC', year: 2025 },
  { file: '1947-garden-path.jpg', alt: 'A man walking down a leafy path towards a green gate, light through the trees', orientation: 'landscape', place: 'Place TBC', film: 'Film TBC', year: 2025 },
  { file: '2103-cyclist-by-the-lake.jpg', alt: 'A man resting on a bicycle by a railing, a tree and hills across the lake behind him', orientation: 'portrait', place: 'Place TBC', film: 'Film TBC', year: 2025 },
  { file: '490-rain-in-the-courtyard.jpg', alt: 'Looking down through leaves at a rainy courtyard, someone crossing under an umbrella', orientation: 'landscape', place: 'Place TBC', film: 'Film TBC', year: 2025 },
  { file: '2025-pigeon-on-the-finial.jpg', alt: 'A pigeon preening on a brass finial against a pale sky', orientation: 'landscape', place: 'Place TBC', film: 'Film TBC', year: 2025 },
  { file: '511-dog-on-the-beach.jpg', alt: 'A dog sitting on an empty beach under a pale, hazy sky', orientation: 'portrait', place: 'Place TBC', film: 'Film TBC', year: 2025 },
  { file: '904-sandstone-balcony.jpg', alt: 'A yellow sandstone balcony seen from below against a pale sky', orientation: 'landscape', place: 'Place TBC', film: 'Film TBC', year: 2025 },
  { file: '559-mirror.jpg', alt: 'A man photographing himself in a mirror, camera raised to his eye', orientation: 'landscape', place: 'Place TBC', film: 'Film TBC', year: 2025 },
  { file: '514-dog-on-the-shore.jpg', alt: 'A dog sitting alone on a flat, empty beach', orientation: 'landscape', place: 'Place TBC', film: 'Film TBC', year: 2025 },
];

export const hasStandIns = photos.some((p) => !p.file && p.unsplash);

const files = import.meta.glob<{ default: ImageMetadata }>('/src/assets/photos/*.{jpg,jpeg,png,webp,avif}', {
  eager: true,
});

/** Resolve a photo's file name to optimized image metadata, if the file exists. */
export function photoImage(photo: Photo): ImageMetadata | undefined {
  return photo.file ? files[`/src/assets/photos/${photo.file}`]?.default : undefined;
}

/** Unsplash CDN url cropped to the frame's orientation. */
export function unsplashUrl(id: string, orientation: Photo['orientation'], width: number) {
  const height = Math.round(orientation === 'portrait' ? width * 1.5 : width / 1.5);
  return `https://images.unsplash.com/photo-${id}?w=${width}&h=${height}&fit=crop&auto=format&q=70`;
}
