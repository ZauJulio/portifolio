import { useTranslation } from "react-i18next";

import { resolvePlatform } from "@/lib/access-platforms";

export type AccessLink = { platform: string; url: string; label?: string };

export function AccessLinks({ links }: { links?: AccessLink[] }) {
  const { t } = useTranslation();

  if (!links || links.length === 0) return null;

  return (
    <section className="mt-8">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-3">
        {t(($) => $.common.availableOn)}
      </h2>
      <ul className="flex flex-wrap gap-2.5">
        {links.map((link) => {
          const platform = resolvePlatform(link.platform);

          return (
            <li key={`${link.platform}-${link.url}`}>
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex items-center gap-2 rounded-full border border-stone-200 dark:border-stone-800 bg-stone-100/80 dark:bg-stone-900/60 px-3.5 py-1.5 text-sm text-stone-800 dark:text-stone-200 no-underline transition-colors hover:border-[#A30000]/50 dark:hover:border-stone-600 hover:text-[#141414] dark:hover:text-white"
              >
                <span className="shrink-0" style={{ color: platform.color }}>
                  {platform.icon}
                </span>
                {link.label ?? platform.label}
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
