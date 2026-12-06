/**
 * Единственная точка, где строятся ссылки на картинки TMDB.
 * Сейчас — напрямую image.tmdb.org; после подключения imgproxy достаточно
 * задать IMAGE_BASE_URL при сборке, шаблоны не меняются.
 */
const BASE = (import.meta.env.IMAGE_BASE_URL as string | undefined) || 'https://image.tmdb.org/t/p';

/** Размеры, которые отдаёт TMDB. */
export type ImgWidth = 92 | 185 | 342 | 500 | 780 | 1280;

export function img(path: string, width: ImgWidth): string {
  return `${BASE}/w${width}${path}`;
}

export function srcset(path: string, widths: ImgWidth[]): string {
  return widths.map((w) => `${img(path, w)} ${w}w`).join(', ');
}
