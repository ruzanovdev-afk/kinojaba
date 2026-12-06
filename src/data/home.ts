import type { ImageMetadata } from 'astro';

import liveKpop1 from '../assets/posters/live-kpop-1.jpg';
import liveKpop2 from '../assets/posters/live-kpop-2.jpg';
import liveMinions from '../assets/posters/live-minions.png';
import liveKapil from '../assets/posters/live-kapil.png';
import liveBangladesh from '../assets/posters/live-bangladesh.jpg';

import popular1 from '../assets/posters/popular-1.png';
import popular2 from '../assets/posters/popular-2.jpg';
import popular3 from '../assets/posters/popular-3.png';
import popular4 from '../assets/posters/popular-4.png';
import popular5 from '../assets/posters/popular-5.png';
import popular6 from '../assets/posters/popular-6.jpg';
import popular7 from '../assets/posters/popular-7.jpg';
import popular8 from '../assets/posters/popular-8.jpg';
import popular9 from '../assets/posters/popular-9.jpg';
import popular10 from '../assets/posters/popular-10.jpg';
import popular11 from '../assets/posters/popular-11.jpg';

import movie1 from '../assets/posters/movie-1.png';
import movie2 from '../assets/posters/movie-2.jpg';
import movie3 from '../assets/posters/movie-3.jpg';
import movie4 from '../assets/posters/movie-4.jpg';
import movie5 from '../assets/posters/movie-5.jpg';
import movie6 from '../assets/posters/movie-6.png';

import music1 from '../assets/posters/music-1.png';
import music2 from '../assets/posters/music-2.png';
import music3 from '../assets/posters/music-3.png';
import music4 from '../assets/posters/music-4.png';
import music5 from '../assets/posters/music-5.png';
import music6 from '../assets/posters/music-6.png';

export interface NavItem {
  label: string;
  href: string;
  icon: 'home' | 'movie' | 'drama' | 'music' | 'live' | 'comedies';
}

export interface LiveItem {
  title: string;
  href: string;
  image: ImageMetadata;
  /** Если есть — эфир идёт сейчас: показываем зрителей и метку Live Now. */
  watching?: number;
  duration?: string;
  /** Сдвиг кадра, когда важная часть картинки не по центру. */
  position?: string;
}

export interface Poster {
  title: string;
  href: string;
  image: ImageMetadata;
  position?: string;
}

export interface Row {
  id: string;
  title: string;
  seeAllHref: string;
  variant: 'portrait' | 'landscape';
  items: Poster[];
}

export const nav: NavItem[] = [
  { label: 'Home', href: '/', icon: 'home' },
  { label: 'Movie', href: '/movies', icon: 'movie' },
  { label: 'Drama', href: '/drama', icon: 'drama' },
  { label: 'Music Video', href: '/music', icon: 'music' },
  { label: 'Live Show', href: '/live', icon: 'live' },
  { label: 'Comedies', href: '/comedies', icon: 'comedies' },
];

export const liveShows: LiveItem[] = [
  { title: 'The K- POP Live Show', href: '/live/k-pop', image: liveKpop1, watching: 750 },
  { title: 'The K- POP Live Show', href: '/live/k-pop-2', image: liveKpop2, watching: 750 },
  { title: 'Minions Official', href: '/live/minions', image: liveMinions, duration: '1h 14m', position: 'left' },
  { title: 'Kapil Sharma Show', href: '/live/kapil-sharma', image: liveKapil, duration: '1h 9m' },
  { title: 'Go Explore Bangladesh', href: '/live/go-explore-bangladesh', image: liveBangladesh, duration: '2h 22m' },
  { title: 'The K- POP Live Show', href: '/live/k-pop-3', image: liveKpop1, watching: 750 },
];

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const poster = (base: string, title: string, image: ImageMetadata, position?: string): Poster => ({
  title,
  href: `${base}/${slug(title)}`,
  image,
  position,
});

export const rows: Row[] = [
  {
    id: 'most-popular',
    title: 'Most Popular',
    seeAllHref: '/popular',
    variant: 'portrait',
    items: [
      poster('/movies', 'Wanda Vision', popular1),
      poster('/movies', 'Bandhobi', popular2),
      poster('/movies', 'Ekti Shobuj Bagan', popular3),
      poster('/movies', 'Shaadi Zaroor', popular4),
      poster('/movies', 'Shukranu', popular5),
      poster('/movies', 'Ant-man(MARVEL)', popular6),
      poster('/movies', 'Vijle', popular7),
      poster('/movies', 'Gangster', popular8),
      poster('/movies', 'Shikari', popular9),
      poster('/movies', 'Tumi jake Valobasho', popular10),
      poster('/movies', 'Dohon', popular11),
    ],
  },
  {
    id: 'movies-for-you',
    title: 'Movies for you',
    seeAllHref: '/movies',
    variant: 'landscape',
    items: [
      poster('/movies', 'Avengers Infinity War', movie1),
      poster('/movies', 'Panther', movie2),
      poster('/movies', 'Bijle', movie3),
      poster('/movies', 'Pashan', movie4, 'left'),
      poster('/movies', 'Premi O Premi', movie5),
      poster('/movies', 'Avengers Infinity War', movie6),
    ],
  },
  {
    id: 'latest-bangla-music',
    title: 'Latest Bangla Music',
    seeAllHref: '/music',
    variant: 'landscape',
    items: [
      poster('/music', 'Kisu Kotha', music1),
      poster('/music', 'Amar E Mon', music2),
      poster('/music', 'Obinoy', music3),
      poster('/music', 'Ami tumar Kace Jobo', music4),
      poster('/music', 'Jhoom', music5),
      // В макете у этой карточки название-заглушка «Avengers Infinity War».
      poster('/music', 'Avengers Infinity War', music6),
    ],
  },
];
