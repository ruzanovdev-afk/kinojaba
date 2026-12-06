import type { Stream } from './types';

/** Канал Twitch из ссылки вида https://www.twitch.tv/eslcs или player.twitch.tv/?channel=eslcs. */
export function twitchChannel(url: string | null | undefined): string | null {
  if (!url) return null;
  const player = url.match(/player\.twitch\.tv\/\?(?:.*&)?channel=([A-Za-z0-9_]+)/);
  if (player) return player[1].toLowerCase();
  const page = url.match(/(?:^|\/\/)(?:www\.|m\.)?twitch\.tv\/([A-Za-z0-9_]+)/);
  if (page && page[1] !== 'videos') return page[1].toLowerCase();
  return null;
}

/** id видео YouTube из watch?v=, youtu.be/, /live/ или /embed/. */
export function youtubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|live\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

export function youtubePreview(id: string): string {
  return `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
}

export function youtubeEmbed(id: string): string {
  return `https://www.youtube.com/embed/${id}?autoplay=1`;
}

/** Превью трансляции, если площадка его даёт. */
export function streamPreview(s: Stream | null): string | null {
  if (!s) return null;
  if (s.twitch) return twitchPreview(s.twitch);
  if (s.youtube) return youtubePreview(s.youtube);
  return null;
}

export function twitchPreview(channel: string, width = 320, height = 180): string {
  return `https://static-cdn.jtvnw.net/previews-ttv/live_user_${channel}-${width}x${height}.jpg`;
}

export function twitchEmbed(channel: string, parent: string): string {
  const q = `channel=${encodeURIComponent(channel)}&parent=${encodeURIComponent(parent)}&autoplay=true&muted=false`;
  return `https://player.twitch.tv/?${q}`;
}

// Сайт англоязычный: английская трансляция по умолчанию, русская следом.
const LANG_PRIORITY = ['en', 'ru'];

/**
 * Порядок показа трансляций: сначала основная официальная, потом по языку
 * (английский, русский, остальные), Twitch и YouTube раньше прочих площадок.
 */
export function sortStreams(streams: Stream[]): Stream[] {
  const rank = (s: Stream) => {
    const lang = LANG_PRIORITY.indexOf(s.language);
    return (
      (s.main ? 0 : 100) +
      (s.official ? 0 : 50) +
      (lang === -1 ? LANG_PRIORITY.length : lang) * 10 +
      (s.twitch || s.youtube ? 0 : 5)
    );
  };
  return streams.slice().sort((a, b) => rank(a) - rank(b));
}

export function primaryStream(streams: Stream[]): Stream | null {
  return sortStreams(streams)[0] ?? null;
}

const LANG_NAMES: Record<string, string> = {
  en: 'English',
  ru: 'Русский',
  es: 'Español',
  pt: 'Português',
  de: 'Deutsch',
  fr: 'Français',
  pl: 'Polski',
  tr: 'Türkçe',
  uk: 'Українська',
  zh: '中文',
  ko: '한국어',
  ja: '日本語',
};

export function languageName(code: string): string {
  return LANG_NAMES[code] ?? code.toUpperCase();
}
