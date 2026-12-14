import { useEffect } from "react";

// ─── Umami Analytics ─────────────────────────────────────────
// Privacy-focused, cookie-less analytics. Loaded client-side, in production
// only, and tolerant of failure: if the script is blocked (ad-block / CSP /
// network) the error is swallowed so it never breaks render or pollutes the
// console. It is intentionally NOT pre-rendered into the static HTML.
const DEFAULT_UMAMI_SRC = "https://umami-two-topaz.vercel.app/script.js";
const DEFAULT_UMAMI_WEBSITE_ID = "70a4d918-b144-4d4f-96b3-abfa2248242e";
const SAFE_WEBSITE_ID_RE = /^[a-f0-9-]{8,64}$/i;

function resolveSafeUmamiSrc(): string | null {
  const raw = (import.meta.env.VITE_UMAMI_URL as string | undefined)?.trim() || DEFAULT_UMAMI_SRC;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function resolveSafeWebsiteId(): string | null {
  const raw =
    (import.meta.env.VITE_UMAMI_WEBSITE_ID as string | undefined)?.trim() ||
    DEFAULT_UMAMI_WEBSITE_ID;
  return SAFE_WEBSITE_ID_RE.test(raw) ? raw : null;
}

export function Analytics() {
  useEffect(() => {
    // Skip during local development to keep the console clean.
    if (!import.meta.env.PROD) return undefined;

    const umamiSrc = resolveSafeUmamiSrc();
    const websiteId = resolveSafeWebsiteId();
    if (!umamiSrc || !websiteId) return undefined;

    // Avoid injecting twice on client-side navigations / fast refresh.
    if (document.querySelector(`script[data-website-id="${websiteId}"]`)) {
      return undefined;
    }

    const script = document.createElement("script");
    script.defer = true;
    script.src = umamiSrc;
    script.dataset.websiteId = websiteId;
    // Analytics must never be fatal: drop the node if it fails to load.
    script.addEventListener("error", () => script.remove());
    document.head.appendChild(script);

    return () => script.remove();
  }, []);

  return null;
}
