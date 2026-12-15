import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import enEducationJson from "@content/education/en/education.json";
import ptBREducationJson from "@content/education/pt-BR/education.json";
import languagesJson from "@content/languages/languages.json";
import enPhotographyJson from "@content/photography/en/photography.json";
import enProfileJson from "@content/profile/en/profile.json";
import ptBRProfileJson from "@content/profile/pt-BR/profile.json";
import enProjectsJson from "@content/projects/en/projects.json";
import skillsJson from "@content/skills/skills.json";
import {
  ArrowRight,
  ArrowUpRight,
  Eye,
  FileText,
  Github,
  Linkedin,
  Mail,
  Map as MapIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import type { RouteId, ThemeMode } from "@/components/design/Header";
import { SmartImage } from "@/components/design/SmartImage";
import { TypewriterHeading } from "@/components/design/TypewriterHeading";
import { VisitorWorldMapModal } from "@/components/design/VisitorWorldMap";
import { GardenIllustration } from "@/components/ilustrations/GardenIllustrations";
import type { Locale } from "@/i18n";
import { formatDateShort, getExperienceYears } from "@/utils/dateFormat";
import {
  formatCompactReadingTime,
  formatCompactVisitCount,
  formatVisitCount,
  useCountryDensity,
  usePathCount,
  useTotalSiteViews,
} from "@/utils/editorialAnalytics";
import { getThumbnailSrc } from "@/utils/thumbnailUrl";

import type { ArticleMeta } from "@indago/hyper-down";
import type {
  EducationItem,
  Language,
  ProfileContentSchema,
  ProjectContent,
  SkillCluster,
} from "@indago/hyper-json";

interface HomePageProps {
  locale: Locale;
  theme: ThemeMode;
  articles: ArticleMeta[];
  onNavigate: (route: RouteId, slug?: string) => void;
}

function resolveArticleCover(rawCover?: string | null): string {
  if (!rawCover) return "/covers/article-fallback.svg";
  if (rawCover === "https://zaujulio.com/glitch-bg-1920.avif") {
    return "/glitch-bg-1920.avif";
  }
  return rawCover;
}

export function HomePage({ locale, theme, articles, onNavigate }: HomePageProps) {
  const { t } = useTranslation();
  const heroRef = useRef<HTMLElement>(null);
  const targetYears = getExperienceYears(2017);
  const [displayedYears, setDisplayedYears] = useState<number>(targetYears);
  const [spotlight, setSpotlight] = useState<{ x: number; y: number; active: boolean }>({
    x: 68,
    y: 34,
    active: false,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || targetYears <= 1) return;

    let current = 0;
    const interval = window.setInterval(() => {
      current += 1;
      setDisplayedYears(current);
      if (current >= targetYears) {
        window.clearInterval(interval);
      }
    }, 95);
    return () => window.clearInterval(interval);
  }, [targetYears]);

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = heroRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setSpotlight({ x, y, active: true });
  };

  const profile: ProfileContentSchema = locale === "pt" ? ptBRProfileJson : enProfileJson;
  const experience = profile.experience ?? [];
  const education: EducationItem[] =
    (locale === "pt" ? ptBREducationJson : enEducationJson).items ?? [];
  const skills: SkillCluster[] = skillsJson.clusters ?? [];
  const languages: Language[] = languagesJson.items ?? [];
  const projects: ProjectContent[] = enProjectsJson.projects ?? [];
  const totalPhotos = useMemo(
    () => enPhotographyJson.albums.reduce((acc, album) => acc + album.photos.length, 0),
    [],
  );

  const thesis = {
    name: t(($) => $.about.thesisName),
    subtitle: t(($) => $.about.thesisSubtitle),
    description: t(($) => $.about.thesisDescription),
    image: "/thesis/thesis-features-analyzer.webp",
    repo: "https://github.com/ZauJulio/FeaturesAnalyzer",
  };

  const latestArticle = articles[0];
  const latestArticleViews = usePathCount(
    latestArticle ? `/articles/${latestArticle.slug}` : "/",
    false,
  );
  usePathCount("/", true, "page");
  const totalSiteViews = useTotalSiteViews();
  const countryDensity = useCountryDensity();
  const [isWorldMapOpen, setIsWorldMapOpen] = useState(false);

  const [activeClusterId, setActiveClusterId] = useState(skills[1]?.id || skills[0]?.id || "");
  const activeCluster = skills.find((c) => c.id === activeClusterId) || skills[0];

  const gardenSpaces: {
    num: string;
    route: RouteId;
    title: string;
    concept: string;
  }[] = [
    {
      num: "01",
      route: "articles",
      title: t(($) => $.home.spaces.articlesTitle),
      concept: t(($) => $.home.spaces.articlesDesc),
    },
    {
      num: "02",
      route: "photography",
      title: t(($) => $.home.spaces.photographyTitle),
      concept: t(($) => $.home.spaces.photographyDesc),
    },
    {
      num: "03",
      route: "cooking",
      title: t(($) => $.home.spaces.cookingTitle),
      concept: t(($) => $.home.spaces.cookingDesc),
    },
    {
      num: "04",
      route: "music",
      title: t(($) => $.home.spaces.musicTitle),
      concept: t(($) => $.home.spaces.musicDesc),
    },
    {
      num: "05",
      route: "books",
      title: t(($) => $.home.spaces.booksTitle),
      concept: t(($) => $.home.spaces.booksDesc),
    },
    {
      num: "06",
      route: "games",
      title: t(($) => $.home.spaces.gamesTitle),
      concept: t(($) => $.home.spaces.gamesDesc),
    },
    {
      num: "07",
      route: "cinema",
      title: t(($) => $.home.spaces.moviesTitle),
      concept: t(($) => $.home.spaces.moviesDesc),
    },
  ];

  const githubUrl = profile.social.github || "https://github.com/ZauJulio";
  const linkedinUrl = profile.social.linkedin || "https://www.linkedin.com/in/zaujulio";

  return (
    <div className="bg-[#F9F8F6] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 transition-colors duration-200">
      {/* 1. Architectural Split Hero with Ambient Atmospheric Glow & Masked Drafting Grid */}
      <section
        ref={heroRef}
        onPointerMove={handleHeroPointerMove}
        onPointerLeave={() => setSpotlight((prev) => ({ ...prev, active: false }))}
        className="relative overflow-hidden"
      >
        {/* Atmospheric Hero Backdrop (purely decorative, pointer-events-none) */}
        <div
          aria-hidden="true"
          data-testid="hero-ambient-backdrop"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {/* Soft masked architectural dot-grid */}
          <div className="hero-architectural-grid absolute inset-0 opacity-60 dark:opacity-55" />

          {/* Primary breathing crimson studio glow */}
          <div className="hero-glow-crimson absolute -top-28 right-[6%] w-[560px] h-[560px] rounded-full blur-[110px]" />

          {/* Secondary warm parchment/stone counter-glow */}
          <div className="hero-glow-ambient absolute -bottom-32 left-[4%] w-[460px] h-[460px] rounded-full blur-[105px]" />

          {/* Subtle cursor-responsive studio light */}
          <div
            className="hidden lg:block absolute inset-0 transition-opacity duration-500"
            style={{
              opacity: spotlight.active ? 1 : 0,
              background:
                theme === "dark"
                  ? `radial-gradient(520px circle at ${spotlight.x}% ${spotlight.y}%, rgba(198, 0, 0, 0.13), transparent 68%)`
                  : `radial-gradient(520px circle at ${spotlight.x}% ${spotlight.y}%, rgba(198, 0, 0, 0.06), transparent 68%)`,
            }}
          />

          {/* Subtle top horizon hairline shimmer */}
          <div className="hero-shimmer-line absolute top-0 left-1/2 -translate-x-1/2 w-[72%] max-w-4xl h-px" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pt-12 sm:pt-16 pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between py-2">
              <div>
                <p className="text-xs font-mono tracking-wider text-[#A30000] dark:text-[#E04F4F] mb-4">
                  {t(($) => $.home.kicker)}
                </p>
                <TypewriterHeading
                  text={t(($) => $.home.headline)}
                  className="font-serif text-[1.9rem] sm:text-[2.45rem] lg:text-[2.75rem] font-medium tracking-tight leading-[1.14] text-[#141414] dark:text-stone-50 max-w-2xl"
                />
                <p className="mt-6 text-base sm:text-[17px] leading-[1.7] text-stone-600 dark:text-stone-400 max-w-xl">
                  {t(($) => $.home.leadBefore)}
                  <span
                    data-testid="dynamic-experience-years"
                    className="font-mono font-semibold text-[#141414] dark:text-stone-100 tabular-nums"
                  >
                    {displayedYears}
                  </span>
                  {t(($) => $.home.leadAfter)}
                </p>
              </div>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate("articles")}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-lg bg-[#141414] dark:bg-stone-100 text-white dark:text-[#141414] text-sm font-medium hover:bg-[#A30000] dark:hover:bg-[#C60000] dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{t(($) => $.home.ctaArticles)}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <a
                  href="/resume.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-stone-300 dark:border-stone-700 text-sm font-medium text-[#141414] dark:text-stone-200 hover:border-[#141414] dark:hover:border-stone-400 transition-colors whitespace-nowrap"
                >
                  <FileText className="w-4 h-4 text-stone-600 dark:text-stone-400" />
                  <span>{t(($) => $.home.ctaResume)}</span>
                </a>

                <div className="flex items-center gap-1 ml-1">
                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="GitHub"
                    className="p-2.5 rounded-lg text-stone-600 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors"
                  >
                    <Github className="w-4 h-4" />
                  </a>
                  <a
                    href={linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn"
                    className="p-2.5 rounded-lg text-stone-600 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors"
                  >
                    <Linkedin className="w-4 h-4" />
                  </a>
                  <a
                    href={`mailto:${profile.email}`}
                    aria-label="Email"
                    className="p-2.5 rounded-lg text-stone-600 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors"
                  >
                    <Mail className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>

            {/* Right column: Minimalist Latest Publication Card */}
            <div className="lg:col-span-5">
              <div
                data-testid="hero-studio-dispatch"
                className="h-full rounded-xl overflow-hidden border border-stone-200/80 dark:border-white/[0.08] bg-white/70 dark:bg-[#131315]/75 backdrop-blur-md flex flex-col justify-between"
              >
                {latestArticle && (
                  <button
                    type="button"
                    onClick={() => onNavigate("articles", latestArticle.slug)}
                    className="group/dispatch text-left flex-1 flex flex-col cursor-pointer focus-visible:outline-none"
                  >
                    {/* Clean Uncluttered Cover Preview */}
                    <div className="relative h-40 sm:h-44 w-full overflow-hidden bg-[#111113] border-b border-stone-200/70 dark:border-white/[0.06]">
                      <SmartImage
                        src={getThumbnailSrc(resolveArticleCover(latestArticle.cover))}
                        alt={latestArticle.title}
                        fallbackTitle={latestArticle.title}
                        fallbackSubtitle={latestArticle.readingTime || "5 min"}
                        darkFallback
                        loading="eager"
                        className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/dispatch:scale-[1.03]"
                      />
                    </div>

                    {/* Minimalist Editorial Copy */}
                    <div className="p-6 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-[11px] font-mono text-stone-500 dark:text-stone-400 tabular-nums">
                          {t(($) => $.home.latestArticle)} ·{" "}
                          {formatDateShort(latestArticle.date, locale)}
                        </p>
                        <h2 className="mt-2.5 font-serif text-lg sm:text-[1.22rem] font-medium leading-snug text-[#141414] dark:text-stone-100 group-hover/dispatch:text-[#A30000] dark:group-hover/dispatch:text-[#F87171] transition-colors">
                          {latestArticle.title}
                        </h2>
                        <p className="mt-2 text-[13px] leading-relaxed text-stone-500 dark:text-stone-400 line-clamp-2">
                          {latestArticle.description}
                        </p>
                      </div>

                      <div className="mt-5 pt-4 border-t border-stone-200/70 dark:border-white/[0.06] flex items-center justify-between gap-3 text-xs">
                        <div
                          data-testid="home-article-meta"
                          className="flex items-center gap-2 font-mono text-stone-400 dark:text-stone-500 tabular-nums"
                        >
                          <span>
                            {formatCompactReadingTime(latestArticle.readingTime || "5 min")}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            data-testid="home-article-views"
                            className="inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{formatVisitCount(latestArticleViews, locale)}</span>
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 font-medium text-[#A30000] dark:text-[#F87171] shrink-0">
                          <span>{t(($) => $.home.readNow)}</span>
                          <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover/dispatch:translate-x-0.5 group-hover/dispatch:-translate-y-0.5" />
                        </span>
                      </div>
                    </div>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Quantitative Metrics Strip */}
          <div className="mt-12 pt-8 border-t border-stone-200 dark:border-stone-800 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6 sm:gap-8">
            {[
              { value: `${displayedYears}+`, label: t(($) => $.home.stats.years) },
              { value: String(projects.length), label: t(($) => $.home.stats.projects) },
              { value: String(totalPhotos), label: t(($) => $.home.stats.photos) },
              { value: "07", label: t(($) => $.home.stats.spaces) },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="font-serif text-3xl sm:text-4xl font-medium tabular-nums text-[#141414] dark:text-stone-100">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs sm:text-sm text-stone-500 dark:text-stone-400">
                  {stat.label}
                </p>
              </div>
            ))}

            <button
              type="button"
              data-testid="home-total-views"
              onClick={() => setIsWorldMapOpen(true)}
              aria-label={t(($) => $.home.worldMap.openMapAria)}
              title={totalSiteViews > 0 ? formatVisitCount(totalSiteViews, locale) : undefined}
              className="group flex flex-col items-start text-left rounded-lg -m-2 p-2 hover:bg-stone-200/50 dark:hover:bg-stone-800/50 transition-colors cursor-pointer"
            >
              <span className="font-serif text-3xl sm:text-4xl font-medium tabular-nums text-[#141414] dark:text-stone-100 flex items-center gap-2">
                <Eye
                  className="w-5 h-5 text-[#A30000] dark:text-[#E04F4F] shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {totalSiteViews > 0 ? formatCompactVisitCount(totalSiteViews, locale) : "—"}
                </span>
              </span>
              <span className="mt-1 text-xs sm:text-sm text-stone-500 dark:text-stone-400 group-hover:text-[#A30000] dark:group-hover:text-[#F87171] transition-colors flex items-center gap-1.5">
                <MapIcon
                  className="w-3.5 h-3.5 shrink-0 text-[#A30000] dark:text-[#E04F4F] animate-pulse motion-reduce:animate-none"
                  aria-hidden="true"
                />
                <span>{t(($) => $.home.stats.totalViews)}</span>
                <ArrowUpRight
                  className="w-3.5 h-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. Digital Garden — All 7 Redesigned Spaces */}
      <section className="border-t border-stone-200 dark:border-stone-800/90 bg-[#FFFFFF] dark:bg-[#121214] py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F] mb-2">
                {t(($) => $.home.gardenKicker)}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-[#141414] dark:text-stone-50">
                {t(($) => $.home.gardenTitle)}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("reviews")}
              className="text-sm font-medium text-stone-600 dark:text-stone-400 hover:text-[#A30000] dark:hover:text-[#F87171] transition-colors whitespace-nowrap cursor-pointer"
            >
              {t(($) => $.home.allReviews)}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
            {gardenSpaces.map((space, idx) => {
              const spanClass =
                idx === 0
                  ? "lg:col-span-6"
                  : idx === 1
                    ? "lg:col-span-6"
                    : idx < 5
                      ? "lg:col-span-4"
                      : "lg:col-span-6";
              return (
                <button
                  key={space.route}
                  type="button"
                  onClick={() => onNavigate(space.route)}
                  className={`${spanClass} group text-left rounded-xl border border-stone-200 dark:border-stone-800 overflow-hidden bg-[#F9F8F6] dark:bg-[#18181B] hover:border-stone-400 dark:hover:border-stone-600 transition-all duration-200 flex flex-col cursor-pointer`}
                >
                  <div
                    data-testid={`garden-svg-${space.route}`}
                    className="h-44 sm:h-48 overflow-hidden bg-[#F3F1EC] dark:bg-[#111114] border-b border-stone-200/80 dark:border-stone-800/90 relative"
                  >
                    <GardenIllustration space={space.route} />
                  </div>
                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs font-mono text-stone-500 dark:text-stone-400 mb-2">
                        <span>{space.num}.</span>
                        <ArrowUpRight className="w-4 h-4 text-stone-400 group-hover:text-[#A30000] dark:group-hover:text-[#F87171] transition-colors" />
                      </div>
                      <h3 className="font-serif text-xl font-medium text-[#141414] dark:text-stone-100 group-hover:text-[#A30000] dark:group-hover:text-[#F87171] transition-colors">
                        {space.title}
                      </h3>
                      <p className="mt-1 text-[13px] text-stone-500 dark:text-stone-400 leading-snug">
                        {space.concept}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Selected Projects */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F] mb-2">
              {t(($) => $.home.projectsKicker)}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight">
              {t(($) => $.home.projectsTitle)}
            </h2>
          </div>
          <a
            href={githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-stone-600 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white transition-colors whitespace-nowrap"
          >
            GitHub (@ZauJulio) →
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project, index) => (
            <a
              key={project.name}
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-xl border border-stone-200 dark:border-stone-800 bg-[#FFFFFF] dark:bg-[#141416] p-6 flex flex-col justify-between hover:border-[#141414] dark:hover:border-stone-500 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 mb-4">
                  <span className="font-mono tabular-nums">
                    {String(index + 1).padStart(2, "0")}. {project.language}
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-stone-400 group-hover:text-[#A30000] dark:group-hover:text-[#F87171] transition-colors" />
                </div>
                <h3 className="font-serif text-xl font-medium text-[#141414] dark:text-stone-100 group-hover:text-[#A30000] dark:group-hover:text-[#F87171] transition-colors">
                  {project.name}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                  {project.description}
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-stone-100 dark:border-stone-800 text-xs text-stone-500 dark:text-stone-400">
                {project.topics.join(" · ")}
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* 4. Experience, Education & Thesis */}
      <section className="border-t border-stone-200 dark:border-stone-800/90 bg-[#FFFFFF] dark:bg-[#121214] py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
          {/* Experience Column */}
          <div className="lg:col-span-7">
            <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F] mb-2">
              {t(($) => $.home.careerKicker)}
            </p>
            <h2 className="font-serif text-3xl font-medium tracking-tight mb-8">
              {t(($) => $.home.careerTitle)}
            </h2>

            <div className="divide-y divide-stone-200 dark:divide-stone-800">
              {experience.map((exp) => (
                <article key={exp.id} className="py-6 first:pt-0">
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                    <h3 className="text-base font-semibold text-[#141414] dark:text-stone-100">
                      {exp.role}{" "}
                      <span className="font-normal text-stone-500 dark:text-stone-400">
                        · {exp.company}
                      </span>
                    </h3>
                    <span className="text-xs font-mono text-stone-500 dark:text-stone-400 tabular-nums shrink-0">
                      {exp.period}
                    </span>
                  </div>
                  {exp.location && (
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                      {exp.location}
                    </p>
                  )}
                  <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                    {exp.description}
                  </p>
                  {exp.skills && exp.skills.length > 0 && (
                    <p className="mt-3 text-xs text-stone-500 dark:text-stone-400">
                      {exp.skills.join(" · ")}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </div>

          {/* Education & Thesis Column */}
          <div className="lg:col-span-5 space-y-12">
            <div>
              <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F] mb-2">
                {t(($) => $.home.educationKicker)}
              </p>
              <h2 className="font-serif text-3xl font-medium tracking-tight mb-8">
                {t(($) => $.home.educationTitle)}
              </h2>
              <div className="divide-y divide-stone-200 dark:divide-stone-800">
                {education.map((edu) => (
                  <div key={edu.id} className="py-5 first:pt-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#141414] dark:text-stone-100">
                        {edu.degree}
                      </h3>
                      <span className="text-xs font-mono text-stone-500 dark:text-stone-400 shrink-0">
                        {edu.period}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                      {edu.institution} · {edu.location}
                    </p>
                    <p className="mt-2.5 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                      {edu.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Thesis Card */}
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#F9F8F6] dark:bg-[#18181B] overflow-hidden">
              <div className="h-44 overflow-hidden bg-stone-200 dark:bg-stone-900">
                <SmartImage
                  src={thesis.image}
                  alt={thesis.name}
                  darkFallback={theme === "dark"}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6">
                <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F] mb-1">
                  {t(($) => $.home.thesisKicker)}
                </p>
                <h3 className="font-serif text-xl font-medium text-[#141414] dark:text-stone-100">
                  {thesis.name}
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">{thesis.subtitle}</p>
                <p className="mt-3 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  {thesis.description}
                </p>
                <a
                  href={thesis.repo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#141414] dark:text-stone-100 hover:text-[#A30000] dark:hover:text-[#F87171] transition-colors"
                >
                  <span>{t(($) => $.home.thesisCta)}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Technical Stack & Languages */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-8">
            <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F] mb-2">
              {t(($) => $.home.stackKicker)}
            </p>
            <h2 className="font-serif text-3xl font-medium tracking-tight mb-6">
              {t(($) => $.home.stackTitle)}
            </h2>

            {activeCluster && (
              <>
                <div
                  role="tablist"
                  aria-label={t(($) => $.home.stackAria)}
                  className="flex flex-wrap gap-1 p-1 bg-stone-200/70 dark:bg-stone-900 border border-transparent dark:border-stone-800 rounded-lg mb-8 w-fit"
                >
                  {skills.map((cluster) => {
                    const active = cluster.id === activeCluster.id;
                    return (
                      <button
                        key={cluster.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveClusterId(cluster.id)}
                        className={`relative px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? "text-[#141414]"
                            : "text-stone-600 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="stack-active-tab-pill"
                            transition={{ type: "spring", stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-md bg-[#FFFFFF] dark:bg-stone-100 shadow-xs"
                          />
                        )}
                        <span className="relative z-10">{cluster.label}</span>
                      </button>
                    );
                  })}
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeCluster.id}
                    data-testid="stack-skills-grid"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4"
                  >
                    {activeCluster.skills.map((skill, idx) => (
                      <motion.div
                        key={skill.name}
                        initial={{ opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.15 }}
                        transition={{
                          duration: 0.35,
                          delay: idx * 0.04,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium text-[#141414] dark:text-stone-200">
                            {skill.name}
                          </span>
                          <span className="font-mono text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                            {skill.level}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-stone-200 dark:bg-stone-800 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ scaleX: 0 }}
                            whileInView={{ scaleX: 1 }}
                            viewport={{ once: true, amount: 0.15 }}
                            transition={{
                              duration: 0.65,
                              delay: 0.06 + idx * 0.045,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            className="h-full bg-[#141414] dark:bg-[#C60000] rounded-full origin-left will-change-transform"
                            style={{ width: `${skill.level}%` }}
                          />
                        </div>
                      </motion.div>
                    ))}
                  </motion.div>
                </AnimatePresence>
              </>
            )}
          </div>

          <div className="lg:col-span-4">
            <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F] mb-2">
              {t(($) => $.home.languagesKicker)}
            </p>
            <h2 className="font-serif text-3xl font-medium tracking-tight mb-6">
              {t(($) => $.home.languagesTitle)}
            </h2>
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#FFFFFF] dark:bg-[#141416] divide-y divide-stone-200 dark:divide-stone-800">
              {languages.map((lang) => (
                <div key={lang.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#141414] dark:text-stone-100">
                      {lang.nativeName}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                      {locale === "pt"
                        ? {
                            Native: "Nativo",
                            Advanced: "Avançado",
                            "Upper Intermediate": "Intermediário Avançado",
                            Intermediate: "Intermediário",
                            Basic: "Básico",
                            Beginner: "Iniciante",
                          }[lang.proficiency] || lang.proficiency
                        : lang.proficiency}
                    </p>
                  </div>
                  <div className="text-right font-mono text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                    <div>
                      {t(($) => $.home.reading)} {lang.levels.reading ?? 0}%
                    </div>
                    <div>
                      {t(($) => $.home.listening)} {lang.levels.listening ?? 0}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Global Views Density Map Modal */}
      <VisitorWorldMapModal
        open={isWorldMapOpen}
        onClose={() => setIsWorldMapOpen(false)}
        locale={locale}
        theme={theme}
        totalViews={totalSiteViews}
        countryDensity={countryDensity}
      />
    </div>
  );
}
