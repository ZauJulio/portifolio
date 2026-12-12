import { useCallback, useEffect, useState } from 'react';
import { Header, type RouteId, type ThemeMode } from './components/Header';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { ArticlesPage } from './pages/ArticlesPage';
import { PhotographyPage } from './pages/PhotographyPage';
import { CookingPage } from './pages/CookingPage';
import { MusicPage } from './pages/MusicPage';
import { BooksPage } from './pages/BooksPage';
import { GamesPage } from './pages/GamesPage';
import { MoviesPage } from './pages/MoviesPage';
import { ReviewsPage } from './pages/ReviewsPage';
import { LinksPage } from './pages/LinksPage';
import { AboutPage } from './pages/AboutPage';
import { getAllPhotos, getMovies, type Locale } from './data/content';
import {
  hydrateRemotePathCounts,
  initGoogleTag,
  trackPathVisit,
} from './utils/analytics';
import { preloadImages } from './utils/imagePreloader';

interface ParsedLocation {
  route: RouteId;
  slug?: string;
}

const VALID_ROUTES: RouteId[] = [
  'home',
  'articles',
  'photography',
  'cooking',
  'music',
  'books',
  'games',
  'movies',
  'reviews',
  'links',
  'about',
];

function parsePath(pathname: string): ParsedLocation {
  const clean = pathname.replace(/^\/+|\/+$/g, '');
  if (!clean) return { route: 'home' };
  const [first, second] = clean.split('/');
  if (first === 'accessibility') return { route: 'about' };
  if (VALID_ROUTES.includes(first as RouteId)) {
    return { route: first as RouteId, slug: second };
  }
  return { route: 'home' };
}

function buildPath(route: RouteId, slug?: string): string {
  if (route === 'home') return '/';
  return slug ? `/${route}/${slug}` : `/${route}`;
}

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = window.localStorage.getItem('zau-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return 'dark';
}

function getInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'pt';
  try {
    const saved = window.localStorage.getItem('zau-locale');
    if (saved === 'pt' || saved === 'en') return saved;
  } catch {
    // ignore storage errors
  }
  return 'pt';
}

export default function App() {
  const [location, setLocation] = useState<ParsedLocation>(() =>
    typeof window !== 'undefined' ? parsePath(window.location.pathname) : { route: 'home' }
  );
  const [locale, setLocale] = useState<Locale>(getInitialLocale);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  // Sync dark mode class on <html> and persist preference
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.dataset.theme = theme;
    try {
      window.localStorage.setItem('zau-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = locale === 'pt' ? 'pt-BR' : 'en';
    try {
      window.localStorage.setItem('zau-locale', locale);
    } catch {
      // ignore storage errors
    }
  }, [locale]);

  useEffect(() => {
    const onPopState = () => {
      setLocation(parsePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Initialize Google Analytics / Sites per-path counters and warm Photography & Movies assets
  useEffect(() => {
    initGoogleTag();
    void hydrateRemotePathCounts();

    const photoThumbs = getAllPhotos('pt').map((p) => p.thumbSrc);
    const movieCovers = getMovies('pt').map((m) => m.cover);
    preloadImages([...photoThumbs, ...movieCovers], 10);
  }, []);

  // Record per-path visit on every SPA navigation
  useEffect(() => {
    const path = buildPath(location.route, location.slug);
    trackPathVisit(path, { category: 'page' });
  }, [location.route, location.slug]);

  const navigate = useCallback((route: RouteId, slug?: string) => {
    const nextPath = buildPath(route, slug);
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setLocation({ route, slug });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const changeLocale = useCallback((next: Locale) => {
    setLocale(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const hideFooter = location.route === 'photography';

  return (
    <div className="min-h-screen flex flex-col bg-[#F9F8F6] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 transition-colors duration-200">
      <Header
        currentRoute={location.route}
        onNavigate={navigate}
        locale={locale}
        onChangeLocale={changeLocale}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="flex-1">
        {location.route === 'home' && (
          <HomePage locale={locale} theme={theme} onNavigate={navigate} />
        )}
        {location.route === 'articles' && (
          <ArticlesPage
            locale={locale}
            theme={theme}
            activeSlug={location.slug}
            onSelectArticle={(slug) => navigate('articles', slug)}
            onNavigate={navigate}
          />
        )}
        {location.route === 'photography' && <PhotographyPage locale={locale} />}
        {location.route === 'cooking' && <CookingPage locale={locale} />}
        {location.route === 'music' && <MusicPage locale={locale} />}
        {location.route === 'books' && <BooksPage locale={locale} />}
        {location.route === 'games' && <GamesPage locale={locale} />}
        {location.route === 'movies' && <MoviesPage locale={locale} />}
        {location.route === 'reviews' && (
          <ReviewsPage
            locale={locale}
            activeSlug={location.slug}
            onSelectReview={(slug) => navigate('reviews', slug)}
            onNavigate={navigate}
          />
        )}
        {location.route === 'links' && <LinksPage locale={locale} theme={theme} />}
        {location.route === 'about' && <AboutPage locale={locale} theme={theme} />}
      </main>

      {!hideFooter && (
        <Footer
          currentRoute={location.route}
          onNavigate={navigate}
          locale={locale}
          onChangeLocale={changeLocale}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      )}
    </div>
  );
}
