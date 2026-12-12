import { getAccessibilityInfo, getSiteAbout, type Locale } from '@/lib/cmsAdapter';
import { ZauLogo } from '@/components/design/Logo';
import type { ThemeMode } from '@/components/design/Header';
import { useT } from '@/i18n/v2Translations';

interface AboutPageProps {
  locale: Locale;
  theme: ThemeMode;
}

export function AboutPage({ locale, theme }: AboutPageProps) {
  const t = useT(locale);
  const about = getSiteAbout(locale);
  const accessibility = getAccessibilityInfo(locale);

  return (
    <div className="bg-[#F9F8F6] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 min-h-screen py-14 sm:py-20 px-5 sm:px-8 transition-colors">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <ZauLogo variant={theme === 'dark' ? 'light' : 'dark'} className="w-9 h-9" />
          <span className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F]">
            {t.about.colophon}
          </span>
        </div>

        <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-tight text-[#141414] dark:text-stone-50">
          {about.title}
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-stone-600 dark:text-stone-300">
          {about.intro}
        </p>

        <div className="mt-12 space-y-10 divide-y divide-stone-200 dark:divide-stone-800 border-t border-stone-200 dark:border-stone-800">
          {about.sections.map((section: { heading: string; body: string }) => (
            <section key={section.heading} className="pt-8">
              <h2 className="font-serif text-2xl font-medium text-[#141414] dark:text-stone-100">
                {section.heading}
              </h2>
              <p className="mt-3 text-[15.5px] leading-[1.8] text-stone-600 dark:text-stone-300">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        {/* Accessibility Statement */}
        <div className="mt-16 pt-12 border-t-2 border-[#141414] dark:border-stone-700">
          <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F] mb-2">
            {t.about.inclusion}
          </p>
          <h2 className="font-serif text-3xl font-medium text-[#141414] dark:text-stone-50">
            {accessibility.title}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-stone-600 dark:text-stone-300">
            {accessibility.intro}
          </p>

          <div className="mt-8 space-y-8">
            {accessibility.sections.map((section: { heading: string; body: string }) => (
              <section key={section.heading}>
                <h3 className="font-serif text-xl font-medium text-[#141414] dark:text-stone-100">
                  {section.heading}
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-stone-600 dark:text-stone-300">
                  {section.body}
                </p>
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
