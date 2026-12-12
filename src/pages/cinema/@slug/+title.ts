import { getT } from "@/i18n";

import type { PageContext } from "vike/types";

export default function title(pageContext: PageContext): string {
  const movie = pageContext.data as { title?: string } | null;
  if (movie?.title) return `Zaú Júlio | ${movie.title}`;

  return `Zaú Júlio | ${getT(pageContext.locale ?? "en")(($) => $.movies.title)}`;
}
