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

// STOCK STAND-INS: replace with your own frames (set `file`, remove `unsplash`)
export const photos: Photo[] = [
  { unsplash: '1587474260584-136574528ed5', alt: 'India Gate at dusk', orientation: 'portrait', place: 'New Delhi', film: 'Portra 400', year: 2025 },
  { unsplash: '1449824913935-59a10b8d2000', alt: 'A long city street between tall buildings', orientation: 'landscape', place: 'City street', film: 'Tri-X 400', year: 2025 },
  { unsplash: '1477587458883-47145ed94245', alt: 'Street outside a pink sandstone palace', orientation: 'portrait', place: 'Jaipur', film: 'Gold 200', year: 2024 },
  { unsplash: '1519501025264-65ba15a82390', alt: 'Wet street at night under city lights', orientation: 'landscape', place: 'Night street', film: 'CineStill 800T', year: 2024 },
  { unsplash: '1441974231531-c6227db76b6e', alt: 'Path through a sunlit forest', orientation: 'portrait', place: 'Forest trail', film: 'Portra 160', year: 2024 },
  { unsplash: '1548013146-72479768bada', alt: 'A white marble monument seen through an arch', orientation: 'portrait', place: 'Agra', film: 'Ektar 100', year: 2023 },
  { unsplash: '1506905925346-21bda4d32df4', alt: 'Mountain peaks above a sea of clouds', orientation: 'landscape', place: 'Above the clouds', film: 'HP5+', year: 2023 },
  { unsplash: '1470071459604-3b5ec3a7fe05', alt: 'Green hills in morning fog', orientation: 'portrait', place: 'Hills', film: 'Portra 400', year: 2023 },
  { unsplash: '1507525428034-b723cf961d3e', alt: 'Calm sea meeting a sandy beach', orientation: 'landscape', place: 'Coast', film: 'Gold 200', year: 2022 },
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
