import { reviewRepository } from "@hyper-down/content/review/builder";

import type { PageContextServer } from "vike/types";

export type Data = Awaited<ReturnType<typeof data>>;

export async function data({ canonical: locale }: PageContextServer) {
  const { results } = await reviewRepository.search({
    locale,
    filters: { kind: "movie" },
    pagination: { page: 1, pageSize: 50 },
  });
  return { reviews: results };
}
