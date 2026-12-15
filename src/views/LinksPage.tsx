import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  ArrowUpRight,
  Code2,
  FileText,
  Github,
  Instagram,
  Linkedin,
  Mail,
  MessageCircle,
  Youtube,
} from "lucide-react";

import type { ThemeMode } from "@/components/design/Header";
import { VisitorWorldMapModal, VisitorWorldMinimap } from "@/components/design/VisitorWorldMap";
import { ZauLogo } from "@/components/icons/Logo";
import { InteractiveLinksBackdrop } from "@/components/ilustrations/InteractiveLinksBackdrop";
import type { Locale } from "@/i18n";
import { useCountryDensity, usePathCount, useTotalSiteViews } from "@/utils/editorialAnalytics";

interface LinksPageProps {
  locale: Locale;
  theme: ThemeMode;
}

export function LinksPage({ locale, theme }: LinksPageProps) {
  const { t } = useTranslation();
  const pageRef = useRef<HTMLDivElement>(null);
  const [hoveredCardY, setHoveredCardY] = useState<number | null>(null);
  const [isWorldMapOpen, setIsWorldMapOpen] = useState(false);

  usePathCount("/links", true, "page");
  const totalSiteViews = useTotalSiteViews();
  const countryDensity = useCountryDensity();

  const primaryLinks = [
    {
      id: "resume",
      title: t(($) => $.links.resume),
      subtitle: t(($) => $.links.resumeDesc),
      url: "/resume.pdf",
      icon: FileText,
      featured: true,
    },
    {
      id: "linkedin",
      title: "LinkedIn",
      subtitle: "linkedin.com/in/zaujulio",
      url: "https://www.linkedin.com/in/zaujulio",
      icon: Linkedin,
    },
    {
      id: "github",
      title: "GitHub",
      subtitle: "github.com/ZauJulio",
      url: "https://github.com/ZauJulio",
      icon: Github,
    },
    {
      id: "codersrank",
      title: "CodersRank",
      subtitle: "profile.codersrank.io/user/zaujulio",
      url: "https://profile.codersrank.io/user/zaujulio",
      icon: Code2,
    },
    {
      id: "discord",
      title: "Discord",
      subtitle: t(($) => $.links.discordDesc),
      url: "https://discordapp.com/users/439441026021851136",
      icon: MessageCircle,
    },
    {
      id: "email",
      title: "Email",
      subtitle: "zaujulio.dev@gmail.com",
      url: "mailto:zaujulio.dev@gmail.com",
      icon: Mail,
    },
  ];

  const socials = [
    { label: "Instagram", url: "https://instagram.com/ZauJulio", icon: Instagram },
    { label: "YouTube", url: "https://www.youtube.com/@zaujulio", icon: Youtube },
    { label: "X / Twitter", url: "https://x.com/zaujulio_dev", icon: ArrowUpRight },
  ];

  const handleCardEnter = (e: React.MouseEvent<HTMLElement>) => {
    const container = pageRef.current;
    if (!container) return;
    const containerRect = container.getBoundingClientRect();
    const cardRect = e.currentTarget.getBoundingClientRect();
    if (containerRect.height <= 0) return;
    const normY = (cardRect.top + cardRect.height / 2 - containerRect.top) / containerRect.height;
    setHoveredCardY(Math.max(0, Math.min(1, normY)));
  };

  return (
    <div
      ref={pageRef}
      className="relative overflow-hidden bg-[#F9F8F6] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 min-h-screen pt-20 pb-16 px-5 sm:px-8 transition-colors"
    >
      {/* Interactive Kinetic Silk Topographic Field Backdrop */}
      <InteractiveLinksBackdrop theme={theme} focusedY={hoveredCardY} />

      <div className="relative z-10 max-w-xl mx-auto">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-white/95 dark:bg-[#161618]/95 border border-stone-200/90 dark:border-stone-800/90 shadow-sm mx-auto">
            <ZauLogo variant={theme === "dark" ? "light" : "dark"} className="w-14 h-14" />
          </div>
          <h1 className="mt-5 font-serif text-3xl font-medium tracking-tight">@ZauJulio</h1>
          <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400">
            {t(($) => $.links.bio)}
          </p>
        </div>

        <div className="mt-10 space-y-3">
          {primaryLinks.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.id}
                href={item.url}
                target={item.url.startsWith("mailto:") ? undefined : "_blank"}
                rel={item.url.startsWith("mailto:") ? undefined : "noopener noreferrer"}
                onMouseEnter={handleCardEnter}
                onMouseLeave={() => setHoveredCardY(null)}
                className={`group flex items-center justify-between gap-4 px-5 py-4 rounded-xl border transition-all duration-200 hover:-translate-y-0.5 ${
                  item.featured
                    ? "bg-[#141414] dark:bg-stone-100 border-[#141414] dark:border-stone-100 text-white dark:text-[#141414] hover:bg-[#A30000] dark:hover:bg-[#C60000] hover:border-[#A30000] dark:hover:border-[#C60000] dark:hover:text-white shadow-md"
                    : "bg-white/94 dark:bg-[#141416]/90 border-stone-200/90 dark:border-stone-800/90 text-[#141414] dark:text-stone-100 hover:border-[#141414] dark:hover:border-stone-500 shadow-xs"
                }`}
              >
                <div className="flex items-center gap-4">
                  <Icon
                    className={`w-5 h-5 shrink-0 ${
                      item.featured
                        ? "text-stone-200 dark:text-[#141414] dark:group-hover:text-white"
                        : "text-stone-600 dark:text-stone-400 group-hover:text-[#A30000] dark:group-hover:text-[#F87171]"
                    }`}
                  />
                  <div>
                    <p className="text-sm font-semibold">{item.title}</p>
                    <p
                      className={`text-xs ${
                        item.featured
                          ? "text-stone-300 dark:text-stone-600 dark:group-hover:text-stone-200"
                          : "text-stone-500 dark:text-stone-400"
                      }`}
                    >
                      {item.subtitle}
                    </p>
                  </div>
                </div>
                <ArrowUpRight
                  className={`w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                    item.featured
                      ? "text-stone-300 dark:text-stone-600 dark:group-hover:text-white"
                      : "text-stone-400"
                  }`}
                />
              </a>
            );
          })}
        </div>

        {/* Global Views Density Minimap */}
        <div className="mt-6">
          <VisitorWorldMinimap
            locale={locale}
            theme={theme}
            totalViews={totalSiteViews}
            countryDensity={countryDensity}
            onOpenModal={() => setIsWorldMapOpen(true)}
            onMouseEnter={handleCardEnter}
            onMouseLeave={() => setHoveredCardY(null)}
          />
        </div>

        <div className="mt-10 pt-8 border-t border-stone-200/80 dark:border-stone-800/80 flex items-center justify-center gap-6">
          {socials.map((s) => (
            <a
              key={s.label}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-stone-600 dark:text-stone-400 hover:text-[#A30000] dark:hover:text-[#F87171] transition-colors font-medium"
            >
              {s.label}
            </a>
          ))}
        </div>
      </div>

      {/* Expandable Full Views Density Map Modal */}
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
