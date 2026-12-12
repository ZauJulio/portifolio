import { ClapperboardIcon, SparklesIcon, TvIcon } from "lucide-react";

import type { Movie } from "@indago/hyper-json";

export function movieKindIcon(kind: Movie["kind"]) {
  if (kind === "anime") return SparklesIcon;
  if (kind === "series") return TvIcon;
  return ClapperboardIcon;
}

export function MovieKindIcon({ kind, className }: { kind: Movie["kind"]; className?: string }) {
  if (kind === "anime") return <SparklesIcon className={className} />;
  if (kind === "series") return <TvIcon className={className} />;
  return <ClapperboardIcon className={className} />;
}
