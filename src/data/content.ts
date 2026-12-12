import rawContent from './rawContent.json';
import { PLAYLIST_TRACKS, type MusicPlaylistTrack } from './playlistTracks';

export type { MusicPlaylistTrack };

export type Locale = 'pt' | 'en';

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  period: string;
  location: string;
  description: string;
  skills: string[];
}

export interface ProfileData {
  name: string;
  title: string;
  location: string;
  email: string;
  website: string;
  social: {
    github: string;
    linkedin: string;
  };
  experience: ExperienceItem[];
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  period: string;
  location: string;
  description: string;
  skills: string[];
}

export interface SkillCluster {
  id: string;
  label: string;
  color: string;
  skills: { name: string; level: number }[];
}

export interface LanguageItem {
  id: string;
  name: string;
  nativeName: string;
  flag: string;
  proficiency: string;
  levels: { speaking: number; listening: number; reading: number };
}

export interface ProjectItem {
  name: string;
  description: string;
  url: string;
  language: string;
  languageColor: string;
  stars: number;
  topics: string[];
}

export type EditorialDeskId =
  | 'arquitetura'
  | 'bastidores'
  | 'ciencia'
  | 'produto'
  | 'guias';

export interface ArticleItem {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  categories: string[];
  desks: EditorialDeskId[];
  author: string;
  readingTime: string;
  cover: string;
  repo?: string;
  body: string;
}

export interface RecipeItem {
  slug: string;
  title: string;
  description: string;
  date: string;
  cuisine: string;
  mealType: 'salgado' | 'doce' | string;
  courseType: string;
  prepTime: string;
  cookTime: string;
  servings: string;
  difficulty: string;
  tags: string[];
  cover: string;
  body: string;
}

export interface ReviewItem {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  type: 'book' | 'movie' | 'game';
  subjectId: string;
  body: string;
}

export interface PhotoItem {
  id: string;
  src: string;
  thumbSrc: string;
  aspectRatio: number;
  alt: string;
  title: string;
  date?: string;
  timeOfDay?: string;
  occasion?: string;
  tags?: string[];
  albumId: string;
  albumName: string;
  albumLocation: string;
}

export interface PhotoAlbum {
  id: string;
  name: string;
  description: string;
  date: string;
  location: string;
  cover: string;
  photos: Omit<PhotoItem, 'albumId' | 'albumName' | 'albumLocation' | 'thumbSrc' | 'aspectRatio'>[];
}

export interface ExternalLink {
  platform: string;
  url: string;
  label?: string;
}

export interface BookItem {
  id: string;
  title: string;
  author: string;
  cover: string;
  kind: string;
  status: 'finished' | 'reading' | 'want-to-read' | string;
  genre: string;
  rating?: number;
  accentColor?: string;
  description: string;
  links?: ExternalLink[];
}

export interface GameItem {
  id: string;
  title: string;
  cover: string;
  status: 'completed' | 'playing' | 'backlog' | string;
  platform: string;
  genre: string;
  rating?: number;
  accentColor?: string;
  description: string;
  links?: ExternalLink[];
}

export interface MovieItem {
  id: string;
  title: string;
  cover: string;
  kind: 'movie' | 'series' | 'anime';
  status: 'completed' | 'watching' | 'plan-to-watch' | string;
  genre: string;
  year: number;
  rating?: number;
  description: string;
  links?: ExternalLink[];
}

export interface MusicFavorite {
  id: string;
  title: string;
  artist: string;
  genre: string;
  cover: string;
  youtubeId: string;
}

export interface MusicPlaylist {
  id: string;
  title: string;
  description: string;
  genre: string;
  trackCount?: number;
  cover: string;
  youtubeId: string;
  tracks: MusicPlaylistTrack[];
}

export interface MusicChannel {
  id: string;
  handle: string;
  name: string;
  topic: string;
  url: string;
  cover: string;
}

import blogEditorialHeroImg from '../assets/images/blog_editorial_hero_1796823175043.jpg';

export const GENERATED_ASSETS = {
  blogEditorialHero: blogEditorialHeroImg,
  vinylStoreAmbiance: '/covers/marshall-audiophile-hero.webp',
  dishBechamel: '/recipes/bechamel-sauce.webp',
  dishPancakes: '/recipes/chicken-catupiry-pancakes.webp',
  dishFlanCake: '/recipes/chocolate-flan-cake.webp',
  dishPizza: '/recipes/slow-fermentation-pizza.webp',
} as const;

/**
 * Exact natural width/height aspect ratios probed from public/photos/*
 * so every photograph renders at its authentic aspect ratio on first paint.
 */
const PHOTO_ASPECT_RATIOS: Record<string, number> = {
  '/photos/ab-01-UFPB/1-_MG_0335.jpg': 1.5,
  '/photos/ab-01-UFPB/10-_MG_0310.jpg': 1.5,
  '/photos/ab-01-UFPB/11-_MG_0309.jpg': 1.5,
  '/photos/ab-01-UFPB/12-20260221_090002.jpg': 1.3333,
  '/photos/ab-01-UFPB/2-_MG_0330.jpg': 1.5,
  '/photos/ab-01-UFPB/3-_MG_0327.jpg': 1.5,
  '/photos/ab-01-UFPB/4-_MG_0326.jpg': 1.5,
  '/photos/ab-01-UFPB/5-_MG_0324.jpg': 1.5,
  '/photos/ab-01-UFPB/6-_MG_0319.jpg': 1.5,
  '/photos/ab-01-UFPB/7-_MG_0318.jpg': 1.5002,
  '/photos/ab-01-UFPB/8-_MG_0317.jpg': 1.5,
  '/photos/ab-01-UFPB/9-_MG_0311.jpg': 1.5,
  '/photos/ab-01-UFPB/_MG_0332.jpg': 1.5,
  '/photos/ab-01-UFPB/_MG_0333_01.jpg': 1.5014,
  '/photos/ab-02-rio-tinto-arrival/1-20260228_092244.jpg': 0.75,
  '/photos/ab-02-rio-tinto-arrival/133338.jpg': 0.667,
  '/photos/ab-02-rio-tinto-arrival/179372 (1)(1).jpg': 0.75,
  '/photos/ab-02-rio-tinto-arrival/2-20260227_172706.jpg': 0.75,
  '/photos/ab-02-rio-tinto-arrival/20260530_100805.jpg': 0.5625,
  '/photos/ab-02-rio-tinto-arrival/20260602_202341.jpg': 0.75,
  '/photos/ab-02-rio-tinto-arrival/3-_MG_0322.jpg': 0.6667,
  '/photos/ab-02-rio-tinto-arrival/4-20260221_085859.jpg': 0.75,
  '/photos/ab-02-rio-tinto-arrival/5-_MG_0254.jpg': 0.6673,
  '/photos/ab-02-rio-tinto-arrival/6-20260221_073811.jpg': 0.7504,
  '/photos/ab-03-rio-tinto/1-_MG_0305.jpg': 1.5007,
  '/photos/ab-03-rio-tinto/179361(1).jpg': 1.3333,
  '/photos/ab-03-rio-tinto/179707(1).jpg': 1.3333,
  '/photos/ab-03-rio-tinto/2-20260221_073026.jpg': 1.3333,
  '/photos/ab-03-rio-tinto/2-20260221_080702.jpg': 1.3333,
  '/photos/ab-03-rio-tinto/20260604_025029.jpg': 1.3333,
  '/photos/ab-03-rio-tinto/20260617_232923 (2).jpg': 1.3333,
  '/photos/ab-03-rio-tinto/3-20260221_075154.jpg': 1.3333,
  '/photos/ab-03-rio-tinto/4-20260221_074040.jpg': 1.3333,
  '/photos/ab-03-rio-tinto/5-20260221_073311.jpg': 1.3333,
  '/photos/ab-03-rio-tinto/6-20260221_072939.jpg': 1.3333,
  '/photos/ab-03-rio-tinto/_MG_0024.jpg': 1.5,
};

function resolveArticleCover(rawCover?: string): string {
  if (!rawCover) return GENERATED_ASSETS.blogEditorialHero;
  // Map zaujulio.com hosted assets that already exist locally in /public for fast reliable loading
  if (rawCover === 'https://zaujulio.com/glitch-bg-1920.avif') {
    return '/glitch-bg-1920.avif';
  }
  return rawCover;
}

// Tech-agnostic editorial desks (independent of programming language or stack)
const ARTICLE_DESKS: Record<string, EditorialDeskId[]> = {
  'building-zerowhats': ['bastidores', 'produto'],
  'getting-started-with-indago': ['arquitetura', 'guias', 'produto'],
  'building-a-som-from-scratch': ['ciencia', 'guias'],
  'building-this-portfolio': ['arquitetura', 'bastidores'],
};

const RECIPE_COVERS: Record<string, string> = {
  'bechamel-sauce': GENERATED_ASSETS.dishBechamel,
  'chicken-catupiry-pancakes': GENERATED_ASSETS.dishPancakes,
  'chocolate-flan-cake': GENERATED_ASSETS.dishFlanCake,
  'slow-fermentation-pizza': GENERATED_ASSETS.dishPizza,
};

const CHANNEL_DIRECTORY: Record<
  string,
  { name: string; topicPt: string; topicEn: string; cover: string }
> = {
  '@cadeachave': {
    name: 'Cadê a Chave?',
    topicPt: 'Dia a dia e Viagens',
    topicEn: 'Daily Life & Travel',
    cover: '/covers/channels/cadeachave.jpg',
  },
  '@CoisaDeNerd': {
    name: 'Coisa de Nerd',
    topicPt: 'Cultura e Ciência',
    topicEn: 'Culture & Tech',
    cover: '/covers/channels/coisadenerd.jpg',
  },
  '@3blue1brown': {
    name: '3Blue1Brown',
    topicPt: 'Matemática Visual',
    topicEn: 'Visual Mathematics',
    cover: '/covers/channels/3blue1brown.jpg',
  },
  '@CienciaTodoDia': {
    name: 'Ciência Todo Dia',
    topicPt: 'Física e Divulgação',
    topicEn: 'Physics & Science',
    cover: '/covers/channels/cienciatododia.jpg',
  },
  '@LinusTechTips': {
    name: 'Linus Tech Tips',
    topicPt: 'Hardware e Engenharia',
    topicEn: 'Hardware & Engineering',
    cover: '/covers/channels/linustechtips.jpg',
  },
  '@paolacarosella': {
    name: 'Paola Carosella',
    topicPt: 'Gastronomia',
    topicEn: 'Gastronomy',
    cover: '/covers/channels/paolacarosella.jpg',
  },
};

export function getProfile(locale: Locale): ProfileData {
  return rawContent.profile[locale] as ProfileData;
}

export function getEducation(locale: Locale): EducationItem[] {
  return rawContent.education[locale] as EducationItem[];
}

export function getSkills(): SkillCluster[] {
  return rawContent.skills as SkillCluster[];
}

export function getLanguages(): LanguageItem[] {
  return rawContent.languages as LanguageItem[];
}

export function getProjects(): ProjectItem[] {
  return rawContent.projects as ProjectItem[];
}

export function getThesis(locale: Locale) {
  return rawContent.thesis[locale];
}

export function getArticles(locale: Locale): ArticleItem[] {
  const list = rawContent.articles[locale] as Omit<ArticleItem, 'desks'>[];
  return list
    .map((item) => ({
      ...item,
      cover: resolveArticleCover(item.cover),
      tags: Array.isArray(item.tags) ? item.tags : [],
      categories: Array.isArray(item.categories) ? item.categories : ['Editorial'],
      desks: ARTICLE_DESKS[item.slug] || ['bastidores'],
    }))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

export function getRecipes(locale: Locale): RecipeItem[] {
  const list = rawContent.recipes[locale] as RecipeItem[];
  return list.map((item) => ({
    ...item,
    cover: item.cover || RECIPE_COVERS[item.slug] || GENERATED_ASSETS.dishPizza,
    tags: Array.isArray(item.tags) ? item.tags : [],
  }));
}

export function getReviews(locale: Locale): ReviewItem[] {
  return rawContent.reviews[locale] as ReviewItem[];
}

export function getReviewForSubject(
  locale: Locale,
  type: 'book' | 'movie' | 'game',
  subjectId: string
): ReviewItem | undefined {
  return getReviews(locale).find((r) => r.type === type && r.subjectId === subjectId);
}

export function getPhotoAlbums(locale: Locale): PhotoAlbum[] {
  return rawContent.photography[locale] as PhotoAlbum[];
}

export function getAllPhotos(locale: Locale): PhotoItem[] {
  const albums = getPhotoAlbums(locale);
  const all: PhotoItem[] = [];
  for (const album of albums) {
    for (const p of album.photos) {
      const thumbSrc = p.src.startsWith('/photos/')
        ? p.src.replace(/^\/photos\//, '/photos-thumb/').replace(/\.(jpg|jpeg)$/i, '.webp')
        : p.src;
      all.push({
        ...p,
        src: p.src,
        thumbSrc,
        aspectRatio: PHOTO_ASPECT_RATIOS[p.src] || 1.3333,
        albumId: album.id,
        albumName: album.name,
        albumLocation: album.location,
      });
    }
  }
  return all;
}

export function getBooks(locale: Locale): BookItem[] {
  return rawContent.books[locale] as BookItem[];
}

export function getGames(locale: Locale): GameItem[] {
  return rawContent.games[locale] as GameItem[];
}

export function getMovies(locale: Locale): MovieItem[] {
  return rawContent.movies[locale] as MovieItem[];
}

export function getMusicData(locale: Locale) {
  const channels: MusicChannel[] = rawContent.music.channels.map((c) => {
    const handle = c.url.split('/').pop() || c.url;
    const meta = CHANNEL_DIRECTORY[handle] || {
      name: handle,
      topicPt: 'YouTube',
      topicEn: 'YouTube',
      cover: '',
    };
    return {
      id: c.id,
      handle,
      name: meta.name,
      topic: locale === 'pt' ? meta.topicPt : meta.topicEn,
      url: c.url,
      cover: meta.cover,
    };
  });

  const playlists: MusicPlaylist[] = (
    rawContent.music.playlists[locale] as Omit<MusicPlaylist, 'tracks'>[]
  ).map((pl) => {
    const tracks = PLAYLIST_TRACKS[pl.id] || [];
    return {
      ...pl,
      tracks,
      trackCount: tracks.length || pl.trackCount,
    };
  });

  return {
    favorites: rawContent.music.favorites as MusicFavorite[],
    playlists,
    channels,
  };
}

export function getSiteAbout(locale: Locale) {
  return rawContent.siteAbout[locale];
}

export function getAccessibilityInfo(locale: Locale) {
  return rawContent.accessibility[locale];
}

export function formatPlatformLabel(platform: string): string {
  const map: Record<string, string> = {
    steam: 'Steam',
    'epic-games': 'Epic Games',
    gog: 'GOG',
    nintendo: 'Nintendo',
    youtube: 'YouTube',
    'prime-video': 'Prime Video',
    'apple-tv': 'Apple TV+',
    'hbo-max': 'Max',
    netflix: 'Netflix',
    crunchyroll: 'Crunchyroll',
    imdb: 'IMDb',
    amazon: 'Amazon',
    kindle: 'Kindle',
    goodreads: 'Goodreads',
  };
  return map[platform] || platform;
}

export function formatDateShort(isoDate?: string, locale: Locale = 'pt'): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return new Intl.DateTimeFormat(locale === 'pt' ? 'pt-BR' : 'en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
