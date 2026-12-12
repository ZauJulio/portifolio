import enBooksJson from "@content/books/en/books.json";
import ptBRBooksJson from "@content/books/pt-BR/books.json";
import enEducationJson from "@content/education/en/education.json";
import ptBREducationJson from "@content/education/pt-BR/education.json";
import enGamesJson from "@content/games/en/games.json";
import ptBRGamesJson from "@content/games/pt-BR/games.json";
import languagesJson from "@content/languages/languages.json";
import enMoviesJson from "@content/movies/en/movies.json";
import ptBRMoviesJson from "@content/movies/pt-BR/movies.json";
import enChannelsJson from "@content/music/en/channels.json";
import enFavoritesJson from "@content/music/en/favorites.json";
import enPlaylistsJson from "@content/music/en/playlists.json";
import ptBRPlaylistsJson from "@content/music/pt-BR/playlists.json";
import enPhotographyJson from "@content/photography/en/photography.json";
import ptBRPhotographyJson from "@content/photography/pt-BR/photography.json";
import enProfileJson from "@content/profile/en/profile.json";
import ptBRProfileJson from "@content/profile/pt-BR/profile.json";
import enProjectsJson from "@content/projects/en/projects.json";
import skillsJson from "@content/skills/skills.json";

import blogEditorialHeroImg from "@/assets/images/blog_editorial_hero_1796823175043.jpg";
import marshallAudiophileHeroImg from "@/assets/images/marshall_audiophile_hero_1796869878359.jpg";
import { PLAYLIST_TRACKS, type MusicPlaylistTrack } from "@/data/playlistTracks";
import enLocaleJson from "@/i18n/locales/en.json";
import ptLocaleJson from "@/i18n/locales/pt.json";

import type { Locale } from "@/i18n";

export type { Locale, MusicPlaylistTrack };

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
  | "arquitetura"
  | "bastidores"
  | "ciencia"
  | "produto"
  | "guias";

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
  mealType: "salgado" | "doce" | string;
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
  type: "book" | "movie" | "game";
  subjectId: string;
  body: string;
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
  status: "finished" | "reading" | "want-to-read" | string;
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
  status: "completed" | "playing" | "backlog" | string;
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
  kind: "movie" | "series" | "anime";
  status: "completed" | "watching" | "plan-to-watch" | string;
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
  photos: Omit<
    PhotoItem,
    "albumId" | "albumName" | "albumLocation" | "thumbSrc" | "aspectRatio"
  >[];
}

export const GENERATED_ASSETS = {
  blogEditorialHero: blogEditorialHeroImg,
  vinylStoreAmbiance: marshallAudiophileHeroImg,
  dishBechamel: "/recipes/bechamel-sauce.webp",
  dishPancakes: "/recipes/chicken-catupiry-pancakes.webp",
  dishFlanCake: "/recipes/chocolate-flan-cake.webp",
  dishPizza: "/recipes/slow-fermentation-pizza.webp",
} as const;

const PHOTO_ASPECT_RATIOS: Record<string, number> = {
  "/photos/ab-01-UFPB/1-_MG_0335.jpg": 1.5,
  "/photos/ab-01-UFPB/10-_MG_0310.jpg": 1.5,
  "/photos/ab-01-UFPB/11-_MG_0309.jpg": 1.5,
  "/photos/ab-01-UFPB/12-20260221_090002.jpg": 1.3333,
  "/photos/ab-01-UFPB/2-_MG_0330.jpg": 1.5,
  "/photos/ab-01-UFPB/3-_MG_0327.jpg": 1.5,
  "/photos/ab-01-UFPB/4-_MG_0326.jpg": 1.5,
  "/photos/ab-01-UFPB/5-_MG_0324.jpg": 1.5,
  "/photos/ab-01-UFPB/6-_MG_0319.jpg": 1.5,
  "/photos/ab-01-UFPB/7-_MG_0318.jpg": 1.5002,
  "/photos/ab-01-UFPB/8-_MG_0317.jpg": 1.5,
  "/photos/ab-01-UFPB/9-_MG_0311.jpg": 1.5,
  "/photos/ab-01-UFPB/_MG_0332.jpg": 1.5,
  "/photos/ab-01-UFPB/_MG_0333_01.jpg": 1.5014,
  "/photos/ab-02-rio-tinto-arrival/1-20260228_092244.jpg": 0.75,
  "/photos/ab-02-rio-tinto-arrival/133338.jpg": 0.667,
  "/photos/ab-02-rio-tinto-arrival/179372 (1)(1).jpg": 0.75,
  "/photos/ab-02-rio-tinto-arrival/2-20260227_172706.jpg": 0.75,
  "/photos/ab-02-rio-tinto-arrival/20260530_100805.jpg": 0.5625,
  "/photos/ab-02-rio-tinto-arrival/20260602_202341.jpg": 0.75,
  "/photos/ab-02-rio-tinto-arrival/3-_MG_0322.jpg": 0.6667,
  "/photos/ab-02-rio-tinto-arrival/4-20260221_085859.jpg": 0.75,
  "/photos/ab-02-rio-tinto-arrival/5-_MG_0254.jpg": 0.6673,
  "/photos/ab-02-rio-tinto-arrival/6-20260221_073811.jpg": 0.7504,
  "/photos/ab-03-rio-tinto/1-_MG_0305.jpg": 1.5007,
  "/photos/ab-03-rio-tinto/179361(1).jpg": 1.3333,
  "/photos/ab-03-rio-tinto/179707(1).jpg": 1.3333,
  "/photos/ab-03-rio-tinto/2-20260221_073026.jpg": 1.3333,
  "/photos/ab-03-rio-tinto/2-20260221_080702.jpg": 1.3333,
  "/photos/ab-03-rio-tinto/20260604_025029.jpg": 1.3333,
  "/photos/ab-03-rio-tinto/20260617_232923 (2).jpg": 1.3333,
  "/photos/ab-03-rio-tinto/3-20260221_075154.jpg": 1.3333,
  "/photos/ab-03-rio-tinto/4-20260221_074040.jpg": 1.3333,
  "/photos/ab-03-rio-tinto/5-20260221_073311.jpg": 1.3333,
  "/photos/ab-03-rio-tinto/6-20260221_072939.jpg": 1.3333,
  "/photos/ab-03-rio-tinto/_MG_0024.jpg": 1.5,
};

const ARTICLE_DESKS: Record<string, EditorialDeskId[]> = {
  "building-zerowhats": ["bastidores", "produto"],
  "getting-started-with-indago": ["arquitetura", "guias", "produto"],
  "building-a-som-from-scratch": ["ciencia", "guias"],
  "building-this-portfolio": ["arquitetura", "bastidores"],
};

const RECIPE_COVERS: Record<string, string> = {
  "bechamel-sauce": GENERATED_ASSETS.dishBechamel,
  "chicken-catupiry-pancakes": GENERATED_ASSETS.dishPancakes,
  "chocolate-flan-cake": GENERATED_ASSETS.dishFlanCake,
  "slow-fermentation-pizza": GENERATED_ASSETS.dishPizza,
};

const CHANNEL_DIRECTORY: Record<
  string,
  { name: string; topicPt: string; topicEn: string; cover: string }
> = {
  "@cadeachave": {
    name: "Cadê a Chave?",
    topicPt: "Dia a dia e Viagens",
    topicEn: "Daily Life & Travel",
    cover: "",
  },
  "@CoisaDeNerd": {
    name: "Coisa de Nerd",
    topicPt: "Cultura e Ciência",
    topicEn: "Culture & Tech",
    cover: "",
  },
  "@3blue1brown": {
    name: "3Blue1Brown",
    topicPt: "Matemática Visual",
    topicEn: "Visual Mathematics",
    cover: "",
  },
  "@CienciaTodoDia": {
    name: "Ciência Todo Dia",
    topicPt: "Física e Divulgação",
    topicEn: "Physics & Science",
    cover: "",
  },
  "@LinusTechTips": {
    name: "Linus Tech Tips",
    topicPt: "Hardware e Engenharia",
    topicEn: "Hardware & Engineering",
    cover: "",
  },
  "@paolacarosella": {
    name: "Paola Carosella",
    topicPt: "Gastronomia",
    topicEn: "Gastronomy",
    cover: "",
  },
};

export function resolveArticleCover(rawCover?: string | null): string {
  if (!rawCover) return GENERATED_ASSETS.blogEditorialHero;
  if (rawCover === "https://zaujulio.com/glitch-bg-1920.avif") {
    return "/glitch-bg-1920.avif";
  }
  return rawCover;
}

export function resolveRecipeCover(slug: string, rawCover?: string | null): string {
  if (rawCover) return rawCover;
  return RECIPE_COVERS[slug] ?? GENERATED_ASSETS.dishPizza;
}

export function classifyArticleDesks(
  slug: string,
  tags?: string[] | null,
): EditorialDeskId[] {
  if (ARTICLE_DESKS[slug]) return ARTICLE_DESKS[slug];
  const lower = (tags ?? []).map((t) => t.toLowerCase());
  const desks: EditorialDeskId[] = [];
  if (lower.some((t) => t.includes("tutorial") || t.includes("guide"))) desks.push("guias");
  if (lower.some((t) => t.includes("ai") || t.includes("ml") || t.includes("science"))) {
    desks.push("ciencia");
  }
  if (lower.some((t) => t.includes("architecture") || t.includes("cms") || t.includes("ssr"))) {
    desks.push("arquitetura");
  }
  if (lower.some((t) => t.includes("product") || t.includes("app"))) desks.push("produto");
  return desks.length > 0 ? desks : ["bastidores"];
}

export function mapHyperdownArticle(raw: {
  slug: string;
  title?: string;
  description?: string;
  date?: string;
  tags?: string[];
  categories?: string[];
  author?: string;
  readingTime?: string;
  cover?: string;
  repo?: string;
}): ArticleItem {
  const tags = Array.isArray(raw.tags) ? raw.tags : [];
  return {
    slug: raw.slug,
    title: raw.title ?? raw.slug,
    description: raw.description ?? "",
    date: raw.date ?? "",
    tags,
    categories: Array.isArray(raw.categories) && raw.categories.length > 0 ? raw.categories : ["Editorial"],
    desks: classifyArticleDesks(raw.slug, tags),
    author: raw.author ?? "Zau Julio",
    readingTime: raw.readingTime ?? "5 min",
    cover: resolveArticleCover(raw.cover),
    repo: raw.repo,
    body: "",
  };
}

export function mapHyperdownRecipe(raw: {
  slug: string;
  title?: string;
  description?: string;
  date?: string;
  cuisine?: string;
  mealType?: string;
  courseType?: string;
  prepTime?: string;
  cookTime?: string;
  servings?: string | number;
  difficulty?: string;
  tags?: string[];
  cover?: string;
}): RecipeItem {
  return {
    slug: raw.slug,
    title: raw.title ?? raw.slug,
    description: raw.description ?? "",
    date: raw.date ?? "",
    cuisine: raw.cuisine ?? "",
    mealType: raw.mealType ?? "salgado",
    courseType: raw.courseType ?? "",
    prepTime: raw.prepTime ?? "",
    cookTime: raw.cookTime ?? "",
    servings: raw.servings !== undefined && raw.servings !== null ? String(raw.servings) : "",
    difficulty: raw.difficulty ?? "",
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    cover: resolveRecipeCover(raw.slug, raw.cover),
    body: "",
  };
}

export function mapHyperdownReview(raw: {
  slug: string;
  title?: string;
  description?: string;
  date?: string;
  tags?: string[];
  kind?: string;
  subjectId?: string;
}): ReviewItem {
  const kind = raw.kind === "movie" || raw.kind === "game" ? raw.kind : "book";
  return {
    slug: raw.slug,
    title: raw.title ?? raw.slug,
    description: raw.description ?? "",
    date: raw.date ?? "",
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    type: kind,
    subjectId: raw.subjectId ?? "",
    body: "",
  };
}

export function getPhotoThumbSrc(rawSrc: string): string {
  if (rawSrc.startsWith("/photos/")) {
    return rawSrc.replace(/^\/photos\//, "/photos-thumb/").replace(/\.(jpe?g|png)$/i, ".webp");
  }
  return rawSrc;
}

export function getPhotoAspectRatio(rawSrc: string): number {
  return PHOTO_ASPECT_RATIOS[rawSrc] ?? 1.3333;
}

export function getProfile(locale: Locale): ProfileData {
  return (locale === "pt" ? ptBRProfileJson : enProfileJson) as unknown as ProfileData;
}

export function getEducation(locale: Locale): EducationItem[] {
  const src = locale === "pt" ? ptBREducationJson : enEducationJson;
  return (src.items ?? []) as unknown as EducationItem[];
}

export function getSkills(): SkillCluster[] {
  return (skillsJson.clusters ?? []) as unknown as SkillCluster[];
}

export function getLanguages(): LanguageItem[] {
  return (languagesJson.items ?? []) as unknown as LanguageItem[];
}

export function getProjects(): ProjectItem[] {
  return (enProjectsJson.projects ?? []) as unknown as ProjectItem[];
}

export function getThesis(locale: Locale) {
  const dict = locale === "pt" ? ptLocaleJson : enLocaleJson;
  return {
    name: dict.about.thesisName,
    subtitle: dict.about.thesisSubtitle,
    description: dict.about.thesisDescription,
    image: "/thesis/thesis-features-analyzer.webp",
    repo: "https://github.com/ZauJulio/FeaturesAnalyzer",
  };
}

export function getSiteAbout(locale: Locale) {
  return (locale === "pt" ? ptLocaleJson : enLocaleJson).siteAbout;
}

export function getAccessibilityInfo(locale: Locale) {
  return (locale === "pt" ? ptLocaleJson : enLocaleJson).accessibility;
}

export function getBooks(locale: Locale): BookItem[] {
  const src = locale === "pt" ? ptBRBooksJson : enBooksJson;
  return (src.items ?? []) as unknown as BookItem[];
}

export function getGames(locale: Locale): GameItem[] {
  const src = locale === "pt" ? ptBRGamesJson : enGamesJson;
  return (src.items ?? []) as unknown as GameItem[];
}

export function getMovies(locale: Locale): MovieItem[] {
  const src = locale === "pt" ? ptBRMoviesJson : enMoviesJson;
  return (src.items ?? []) as unknown as MovieItem[];
}

export function getPhotoAlbums(locale: Locale): PhotoAlbum[] {
  const src = locale === "pt" ? ptBRPhotographyJson : enPhotographyJson;
  return (src.albums ?? []) as unknown as PhotoAlbum[];
}

export function getAllPhotos(locale: Locale): PhotoItem[] {
  const albums = getPhotoAlbums(locale);
  const all: PhotoItem[] = [];
  for (const album of albums) {
    for (const photo of album.photos) {
      all.push({
        ...photo,
        src: photo.src,
        thumbSrc: getPhotoThumbSrc(photo.src),
        aspectRatio: getPhotoAspectRatio(photo.src),
        albumId: album.id,
        albumName: album.name,
        albumLocation: album.location,
      });
    }
  }
  return all;
}

export function getMusicData(locale: Locale): {
  favorites: MusicFavorite[];
  playlists: MusicPlaylist[];
  channels: MusicChannel[];
} {
  const favorites = (enFavoritesJson.items ?? []) as unknown as MusicFavorite[];
  const rawPlaylists = ((locale === "pt" ? ptBRPlaylistsJson : enPlaylistsJson).items ??
    []) as unknown as Array<Omit<MusicPlaylist, "tracks">>;

  const playlists: MusicPlaylist[] = rawPlaylists.map((pl) => {
    const tracks = PLAYLIST_TRACKS[pl.id] ?? [];
    return {
      ...pl,
      tracks,
      trackCount: tracks.length || pl.trackCount,
    };
  });

  const rawChannels = (enChannelsJson.items ?? []) as unknown as Array<{ id: string; url: string }>;
  const channels: MusicChannel[] = rawChannels.map((ch) => {
    const handle = ch.url.split("/").pop() || ch.url;
    const meta = CHANNEL_DIRECTORY[handle];
    return {
      id: ch.id,
      handle,
      name: meta?.name ?? handle.replace(/^@/, ""),
      topic: locale === "pt" ? (meta?.topicPt ?? "YouTube") : (meta?.topicEn ?? "YouTube"),
      url: ch.url,
      cover: meta?.cover ?? "/avatar.png",
    };
  });

  return { favorites, playlists, channels };
}

export function formatPlatformLabel(platform: string): string {
  const map: Record<string, string> = {
    steam: "Steam",
    "epic-games": "Epic Games",
    gog: "GOG",
    nintendo: "Nintendo",
    youtube: "YouTube",
    "prime-video": "Prime Video",
    "apple-tv": "Apple TV+",
    "hbo-max": "Max",
    netflix: "Netflix",
    crunchyroll: "Crunchyroll",
    imdb: "IMDb",
    amazon: "Amazon",
    kindle: "Kindle",
    goodreads: "Goodreads",
  };
  return map[platform] || platform;
}

export function formatDateShort(isoDate?: string, locale: Locale = "pt"): string {
  if (!isoDate) return "";
  const parts = isoDate.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return new Intl.DateTimeFormat(locale === "pt" ? "pt-BR" : "en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
