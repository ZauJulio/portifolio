import path from "node:path";

import { mkdir, readFile, writeFile } from "node:fs/promises";

export type ViewCounterSource = "umami" | "local";

export interface ViewCountsResponse {
  counts: Record<string, number>;
  source: ViewCounterSource;
}

export interface UmamiMetricRow {
  x?: unknown;
  y?: unknown;
  name?: unknown;
  pageviews?: unknown;
  visitors?: unknown;
}

const DEFAULT_UMAMI_ORIGIN = "https://umami-two-topaz.vercel.app";
const DEFAULT_UMAMI_WEBSITE_ID = "70a4d918-b144-4d4f-96b3-abfa2248242e";
const UMAMI_CACHE_TTL_MS = 30_000;
const MAX_TRACKED_PATHS = 2_000;
const VALID_PATH_RE = /^\/(?:[a-zA-Z0-9][a-zA-Z0-9._/-]{0,180})?$/;
const SAFE_WEBSITE_ID_RE = /^[a-f0-9-]{8,64}$/i;

const CACHE_FILE_PATH = path.resolve(process.cwd(), ".cache", "view-counts.json");

function isPrivateOrLocalHost(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    lower === "localhost" ||
    lower === "::1" ||
    lower === "0.0.0.0" ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true;
  }
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(lower);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
  }
  return false;
}

/**
 * Resolves the Umami REST API base URL from `UMAMI_API_URL`, falling back to the
 * origin of `VITE_UMAMI_URL` (e.g. stripping `/script.js`) or the default private
 * Umami instance. Restricts to public HTTPS origins.
 */
export function resolveUmamiApiBaseUrl(rawApiUrl?: string, rawScriptUrl?: string): string | null {
  const candidate = (rawApiUrl || "").trim() || (rawScriptUrl || "").trim() || DEFAULT_UMAMI_ORIGIN;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:") return null;
    if (isPrivateOrLocalHost(parsed.hostname)) return null;

    if (parsed.hostname === "api.umami.is") {
      return "https://api.umami.is/v1";
    }

    const origin = parsed.origin;
    const cleanPath = parsed.pathname.replace(/\/+$/, "");
    if (cleanPath === "/api" || cleanPath === "/v1") {
      return `${origin}${cleanPath}`;
    }
    return `${origin}/api`;
  } catch {
    return null;
  }
}

/**
 * Strips origins, queries, hashes, duplicate slashes, trailing slashes, and the `/pt`
 * locale prefix so English (`/articles/foo`) and Portuguese (`/pt/articles/foo`)
 * traffic map to the same canonical analytics path.
 */
export function normalizeCanonicalPath(rawPath: string): string {
  const trimmed = (rawPath || "/").trim();
  const withoutOrigin = trimmed.replace(/^https?:\/\/[^/]+/i, "");
  const [withoutHash] = withoutOrigin.split("#");
  const [withoutQuery] = withoutHash.split("?");
  const cleaned = withoutQuery.replace(/\/{2,}/g, "/").replace(/\/+$/, "");
  const withLeadingSlash = cleaned.startsWith("/") ? cleaned || "/" : `/${cleaned}`;

  if (withLeadingSlash === "/pt") return "/";
  if (withLeadingSlash.startsWith("/pt/")) {
    return withLeadingSlash.slice(3) || "/";
  }
  return withLeadingSlash;
}

function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

/**
 * Validates untrusted path input from POST /api/views.
 * Rejects non-strings, traversal sequences (`..`), control characters, and overly long paths.
 */
export function sanitizeTrackablePath(rawPath: unknown): string | null {
  if (typeof rawPath !== "string") return null;
  const trimmed = rawPath.trim();
  if (!trimmed || trimmed.length > 220) return null;
  if (trimmed.includes("..") || trimmed.includes("\\") || hasControlChars(trimmed)) {
    return null;
  }

  const normalized = normalizeCanonicalPath(trimmed);
  if (!VALID_PATH_RE.test(normalized)) return null;
  return normalized;
}

/**
 * Parses Umami `/metrics/expanded?type=path` (`{ name, pageviews }`) and
 * `/metrics?type=path` (`{ x, y }`) rows, summing EN + PT visits onto canonical paths.
 */
export function parseUmamiPathMetrics(rows: unknown): Record<string, number> {
  const counts: Record<string, number> = {};
  if (!Array.isArray(rows)) return counts;

  for (const row of rows as UmamiMetricRow[]) {
    if (!row || typeof row !== "object") continue;
    const rawPath = row.name !== undefined ? row.name : row.x;
    const canonical = sanitizeTrackablePath(rawPath);
    if (!canonical) continue;

    const rawCount =
      row.pageviews !== undefined ? row.pageviews : row.y !== undefined ? row.y : row.visitors;
    const value = Math.max(0, Math.floor(Number(rawCount) || 0));
    if (value <= 0) continue;
    counts[canonical] = (counts[canonical] ?? 0) + value;
  }

  return counts;
}

/**
 * Merges multiple path->count maps taking the maximum known count per canonical path.
 */
export function mergeViewCountMaps(
  ...maps: Array<Record<string, number> | null | undefined>
): Record<string, number> {
  const merged: Record<string, number> = {};
  for (const map of maps) {
    if (!map) continue;
    for (const [rawKey, rawVal] of Object.entries(map)) {
      const key = sanitizeTrackablePath(rawKey);
      if (!key) continue;
      const val = Math.max(0, Math.floor(Number(rawVal) || 0));
      if (val > 0) {
        merged[key] = Math.max(merged[key] ?? 0, val);
      }
    }
  }
  return merged;
}

let umamiCache: { counts: Record<string, number>; fetchedAt: number } | null = null;

async function fetchUmamiMetricsEndpoint(url: string, apiKey: string): Promise<unknown | null> {
  const res = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(5_000),
  });
  if (!res.ok) return null;
  return res.json();
}

async function readUmamiCounts(): Promise<Record<string, number> | null> {
  const apiKey = (process.env.UMAMI_API_KEY || "").trim();
  if (!apiKey) return null;

  const baseUrl = resolveUmamiApiBaseUrl(process.env.UMAMI_API_URL, process.env.VITE_UMAMI_URL);
  if (!baseUrl) return null;

  const rawWebsiteId = (
    process.env.UMAMI_WEBSITE_ID ||
    process.env.VITE_UMAMI_WEBSITE_ID ||
    DEFAULT_UMAMI_WEBSITE_ID
  ).trim();
  if (!SAFE_WEBSITE_ID_RE.test(rawWebsiteId)) return null;

  const now = Date.now();
  if (umamiCache && now - umamiCache.fetchedAt < UMAMI_CACHE_TTL_MS) {
    return umamiCache.counts;
  }

  try {
    const query = `type=path&startAt=0&endAt=${now}&limit=500`;
    const expandedUrl = `${baseUrl}/websites/${encodeURIComponent(rawWebsiteId)}/metrics/expanded?${query}`;
    let rows = await fetchUmamiMetricsEndpoint(expandedUrl, apiKey);

    if (rows === null) {
      const fallbackUrl = `${baseUrl}/websites/${encodeURIComponent(rawWebsiteId)}/metrics?${query}`;
      rows = await fetchUmamiMetricsEndpoint(fallbackUrl, apiKey);
    }

    if (rows === null) return umamiCache?.counts ?? null;

    const counts = parseUmamiPathMetrics(rows);
    umamiCache = { counts, fetchedAt: now };
    return counts;
  } catch {
    return umamiCache?.counts ?? null;
  }
}

/**
 * In-process + best-effort disk-backed store (`.cache/view-counts.json`) so local
 * dev/self-hosted Node/Bun servers retain counts across reloads, while read-only
 * serverless environments fall back seamlessly to in-memory storage without throwing.
 */
export class LocalViewCountStore {
  private loaded = false;
  private counts: Record<string, number> = {};
  private readonly filePath: string | null;

  constructor(filePath: string | null = CACHE_FILE_PATH) {
    this.filePath = filePath;
  }

  private async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    if (!this.filePath) return;

    try {
      const raw = await readFile(this.filePath, "utf-8");
      const parsed = JSON.parse(raw) as Record<string, number>;
      this.counts = mergeViewCountMaps(parsed);
    } catch {
      // File may not exist yet or filesystem may be read-only
    }
  }

  private async persist(): Promise<void> {
    if (!this.filePath) return;
    try {
      await mkdir(path.dirname(this.filePath), { recursive: true });
      await writeFile(this.filePath, `${JSON.stringify(this.counts, null, 2)}\n`, "utf-8");
    } catch {
      // Ignore write failures on read-only serverless filesystems
    }
  }

  async getAll(): Promise<Record<string, number>> {
    await this.ensureLoaded();
    return { ...this.counts };
  }

  async increment(rawPath: string): Promise<{ path: string; count: number } | null> {
    const canonical = sanitizeTrackablePath(rawPath);
    if (!canonical) return null;

    await this.ensureLoaded();

    if (!(canonical in this.counts) && Object.keys(this.counts).length >= MAX_TRACKED_PATHS) {
      return { path: canonical, count: 1 };
    }

    const next = (this.counts[canonical] ?? 0) + 1;
    this.counts[canonical] = next;
    await this.persist();
    return { path: canonical, count: next };
  }

  async syncCount(canonicalPath: string, minCount: number): Promise<void> {
    if (minCount <= 0) return;
    await this.ensureLoaded();
    const prev = this.counts[canonicalPath] ?? 0;
    if (minCount > prev) {
      this.counts[canonicalPath] = minCount;
      await this.persist();
    }
  }
}

const defaultLocalStore = new LocalViewCountStore();

export async function getAllViewCounts(): Promise<ViewCountsResponse> {
  const [localCounts, umamiCounts] = await Promise.all([
    defaultLocalStore.getAll(),
    readUmamiCounts(),
  ]);

  const counts = mergeViewCountMaps(localCounts, umamiCounts);
  const source: ViewCounterSource = umamiCounts ? "umami" : "local";

  return { counts, source };
}

export async function recordPathView(
  rawPath: unknown,
): Promise<{ path: string; count: number } | null> {
  const canonical = sanitizeTrackablePath(rawPath);
  if (!canonical) return null;

  return defaultLocalStore.increment(canonical);
}
