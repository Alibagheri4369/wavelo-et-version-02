// Centralized image & 3D asset memory cache + priority idle preloader.
// Ensures cached WebP assets mount with zero flash/fade lag across all pages.

export const decodedImageCache = new Set<string>();
const inFlightPreloads = new Map<string, Promise<void>>();

export const CRITICAL_ASSETS = [
  '/src/assets/images/hero_home_wavelo_clean.webp',
  '/src/assets/images/hero_product_precision.webp',
  '/src/assets/images/hero_about_tilburg.webp',
  '/assets/aistudio/wavelo-logo-white.webp',
  '/assets/aistudio/wavelo-logo-dark.webp',
];

export const SECONDARY_ASSETS = [
  '/assets/aistudio/image_bc0b9034.webp',
  '/assets/aistudio/image_10b8988b.webp',
  '/assets/aistudio/image_5e7f0dc8.webp',
  '/assets/aistudio/images__93__bae0b21d.webp',
  '/assets/aistudio/image_2119c23d.webp',
  '/src/assets/images/chapter_iris_gaze.webp',
  '/src/assets/images/chapter_carriage_assembly.webp',
  '/src/assets/images/chapter_desk_environment.webp',
  '/src/assets/images/about_studio_atelier.webp',
  '/src/assets/images/company_hq_tilburg.webp',
  '/src/assets/images/rail_camera_wave_blue.webp',
  '/src/assets/images/team_member_1.webp',
  '/src/assets/images/team_member_2.webp',
  '/src/assets/images/team_member_3.webp',
  '/src/assets/images/team_member_4.webp',
];

export function preloadImageAsset(src: string): Promise<void> {
  if (!src || decodedImageCache.has(src)) {
    return Promise.resolve();
  }
  const existing = inFlightPreloads.get(src);
  if (existing) return existing;

  const p = new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    const finalize = () => {
      decodedImageCache.add(src);
      inFlightPreloads.delete(src);
      resolve();
    };
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(finalize).catch(finalize);
      } else {
        finalize();
      }
    };
    img.onerror = () => {
      inFlightPreloads.delete(src);
      resolve();
    };
    img.src = src;
    if (img.complete && img.naturalWidth > 0) {
      finalize();
    }
  });

  inFlightPreloads.set(src, p);
  return p;
}

export function warmSiteAssetsInBackground(): void {
  if (typeof window === 'undefined') return;

  // 1. Decode all critical hero + logo WebPs immediately
  CRITICAL_ASSETS.forEach((src) => {
    void preloadImageAsset(src);
  });

  // 2. Schedule secondary page/product/team WebPs during idle browser frames
  const schedule =
    window.requestIdleCallback ??
    ((cb: () => void) => window.setTimeout(cb, 120));

  schedule(() => {
    SECONDARY_ASSETS.forEach((src, index) => {
      window.setTimeout(() => {
        void preloadImageAsset(src);
      }, index * 25);
    });
  });
}
