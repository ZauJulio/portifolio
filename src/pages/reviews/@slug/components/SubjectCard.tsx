import { useTranslation } from "react-i18next";

import { ArrowUpRight, Star } from "lucide-react";

import { SmartImage } from "@/components/design/SmartImage";
import { Link } from "@/components/navigation/Link";
import { getThumbnailSrc } from "@/utils/thumbnailUrl";

import type { Subject } from "../+data";

/**
 * Compact dual-theme card pinned above a review body linking back to the
 * reviewed game/book/movie/track detail entry.
 */
export function SubjectCard({ subject }: { subject: Subject }) {
  const { t } = useTranslation();

  if (subject.kind === "game") {
    const g = subject.item;
    return (
      <Card
        cover={g.cover}
        title={g.title}
        subtitle={`${g.platform} · ${g.genre}`}
        rating={g.rating}
        description={g.description}
        href={`/games/${g.id}`}
        cta={t(($) => $.reviews.visitSpace, { name: t(($) => $.reviews.games) })}
      />
    );
  }

  if (subject.kind === "book") {
    const b = subject.item;
    return (
      <Card
        cover={b.cover}
        title={b.title}
        subtitle={`${b.author} · ${b.genre}`}
        rating={b.rating}
        description={b.description}
        href={`/books/${b.id}`}
        cta={t(($) => $.reviews.visitSpace, { name: t(($) => $.reviews.books) })}
      />
    );
  }

  if (subject.kind === "movie") {
    const m = subject.item;
    return (
      <Card
        cover={m.cover}
        title={m.title}
        subtitle={m.year ? `${m.year} · ${m.genre}` : m.genre}
        rating={m.rating}
        description={m.description}
        href={`/cinema/${m.id}`}
        cta={t(($) => $.reviews.visitSpace, { name: t(($) => $.reviews.movies) })}
      />
    );
  }

  const f = subject.item;
  const href = f.youtubeId ? `https://music.youtube.com/watch?v=${f.youtubeId}` : "/music";
  return (
    <Card
      cover={f.cover}
      title={f.title}
      subtitle={f.artist}
      href={href}
      external={Boolean(f.youtubeId)}
      cta={t(($) => $.reviews.visitSpace, { name: t(($) => $.music.title) })}
    />
  );
}

interface CardProps {
  cover?: string;
  title: string;
  subtitle: string;
  rating?: number;
  description?: string;
  href: string;
  external?: boolean;
  cta: string;
}

function Card({ cover, title, subtitle, rating, description, href, external, cta }: CardProps) {
  const linkClass =
    "inline-flex items-center gap-1 text-xs font-mono font-medium text-[#A30000] dark:text-[#F87171] hover:underline no-underline";

  return (
    <aside className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-[#FFFFFF] dark:bg-[#141416] p-4 sm:p-5 flex gap-4 sm:gap-5 items-start shadow-xs dark:shadow-none">
      {cover && (
        <div className="w-20 sm:w-24 aspect-[2/3] rounded-lg overflow-hidden border border-stone-200 dark:border-stone-800 bg-stone-900 shrink-0">
          <SmartImage
            src={getThumbnailSrc(cover)}
            alt={title}
            fallbackTitle={title}
            darkFallback
            className="w-full h-full object-cover"
          />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-lg sm:text-xl font-medium text-[#141414] dark:text-white leading-snug">
            {title}
          </h2>
          {typeof rating === "number" && (
            <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-[#141414] dark:text-stone-100 tabular-nums shrink-0">
              <Star className="w-3.5 h-3.5 fill-[#C60000] text-[#C60000]" />
              {rating} / 5
            </span>
          )}
        </div>
        <p className="text-xs font-mono text-stone-500 dark:text-stone-400 mt-1">{subtitle}</p>
        {description && (
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-2.5 line-clamp-2 leading-relaxed">
            {description}
          </p>
        )}
        <div className="mt-3">
          {external ? (
            <a href={href} target="_blank" rel="noopener noreferrer nofollow" className={linkClass}>
              {cta}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          ) : (
            <Link to={href} className={linkClass}>
              {cta}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>
    </aside>
  );
}
