/**
 * Pure geographic mapping and opacity-scaling helpers for the editorial World
 * Visitor Density Map. Maps ISO-3166-1 numeric identifiers from
 * `world-atlas/countries-110m.json` to ISO-3166-1 alpha-2 country codes matching
 * Umami's `type=country` breakdown, plus coordinate anchors for micro-states
 * omitted at 110m resolution (e.g. Singapore, Hong Kong, Malta).
 */

export const ISO_NUMERIC_TO_ALPHA2: Readonly<Record<string, string>> = {
  "004": "AF",
  "008": "AL",
  "010": "AQ",
  "012": "DZ",
  "024": "AO",
  "031": "AZ",
  "032": "AR",
  "036": "AU",
  "040": "AT",
  "044": "BS",
  "050": "BD",
  "051": "AM",
  "056": "BE",
  "064": "BT",
  "068": "BO",
  "070": "BA",
  "072": "BW",
  "076": "BR",
  "084": "BZ",
  "090": "SB",
  "096": "BN",
  "100": "BG",
  "104": "MM",
  "108": "BI",
  "112": "BY",
  "116": "KH",
  "120": "CM",
  "124": "CA",
  "140": "CF",
  "144": "LK",
  "148": "TD",
  "152": "CL",
  "156": "CN",
  "158": "TW",
  "170": "CO",
  "178": "CG",
  "180": "CD",
  "188": "CR",
  "191": "HR",
  "192": "CU",
  "196": "CY",
  "203": "CZ",
  "204": "BJ",
  "208": "DK",
  "214": "DO",
  "218": "EC",
  "222": "SV",
  "226": "GQ",
  "231": "ET",
  "232": "ER",
  "233": "EE",
  "238": "FK",
  "242": "FJ",
  "246": "FI",
  "250": "FR",
  "260": "TF",
  "262": "DJ",
  "266": "GA",
  "268": "GE",
  "270": "GM",
  "275": "PS",
  "276": "DE",
  "288": "GH",
  "300": "GR",
  "304": "GL",
  "320": "GT",
  "324": "GN",
  "328": "GY",
  "332": "HT",
  "340": "HN",
  "348": "HU",
  "352": "IS",
  "356": "IN",
  "360": "ID",
  "364": "IR",
  "368": "IQ",
  "372": "IE",
  "376": "IL",
  "380": "IT",
  "384": "CI",
  "388": "JM",
  "392": "JP",
  "398": "KZ",
  "400": "JO",
  "404": "KE",
  "408": "KP",
  "410": "KR",
  "414": "KW",
  "417": "KG",
  "418": "LA",
  "422": "LB",
  "426": "LS",
  "428": "LV",
  "430": "LR",
  "434": "LY",
  "440": "LT",
  "442": "LU",
  "450": "MG",
  "454": "MW",
  "458": "MY",
  "466": "ML",
  "478": "MR",
  "484": "MX",
  "496": "MN",
  "498": "MD",
  "499": "ME",
  "504": "MA",
  "508": "MZ",
  "512": "OM",
  "516": "NA",
  "524": "NP",
  "528": "NL",
  "540": "NC",
  "548": "VU",
  "554": "NZ",
  "558": "NI",
  "562": "NE",
  "566": "NG",
  "578": "NO",
  "586": "PK",
  "591": "PA",
  "598": "PG",
  "600": "PY",
  "604": "PE",
  "608": "PH",
  "616": "PL",
  "620": "PT",
  "624": "GW",
  "626": "TL",
  "630": "PR",
  "634": "QA",
  "642": "RO",
  "643": "RU",
  "646": "RW",
  "682": "SA",
  "686": "SN",
  "688": "RS",
  "694": "SL",
  "703": "SK",
  "704": "VN",
  "705": "SI",
  "706": "SO",
  "710": "ZA",
  "716": "ZW",
  "724": "ES",
  "728": "SS",
  "729": "SD",
  "732": "EH",
  "740": "SR",
  "748": "SZ",
  "752": "SE",
  "756": "CH",
  "760": "SY",
  "762": "TJ",
  "764": "TH",
  "768": "TG",
  "780": "TT",
  "784": "AE",
  "788": "TN",
  "792": "TR",
  "795": "TM",
  "800": "UG",
  "804": "UA",
  "807": "MK",
  "818": "EG",
  "826": "GB",
  "834": "TZ",
  "840": "US",
  "854": "BF",
  "858": "UY",
  "860": "UZ",
  "862": "VE",
  "887": "YE",
  "894": "ZM",
};

const NAME_FALLBACK_TO_ALPHA2: Readonly<Record<string, string>> = {
  Kosovo: "XK",
  "N. Cyprus": "CY",
  Somaliland: "SO",
};

export interface MicroStateAnchor {
  code: string;
  name: string;
  coordinates: [number, number];
}

/**
 * Geographic `[longitude, latitude]` anchors for sovereign micro-states and territories
 * that are too small to appear as polygons in `world-atlas/countries-110m.json`.
 */
export const MICROSTATE_ANCHORS: readonly MicroStateAnchor[] = [
  { code: "SG", name: "Singapore", coordinates: [103.8198, 1.3521] },
  { code: "HK", name: "Hong Kong", coordinates: [114.1694, 22.3193] },
  { code: "MO", name: "Macao", coordinates: [113.5439, 22.1987] },
  { code: "MT", name: "Malta", coordinates: [14.3754, 35.9375] },
  { code: "BH", name: "Bahrain", coordinates: [50.5577, 26.0667] },
  { code: "MV", name: "Maldives", coordinates: [73.2207, 3.2028] },
  { code: "MU", name: "Mauritius", coordinates: [57.5522, -20.3484] },
  { code: "BB", name: "Barbados", coordinates: [-59.5432, 13.1939] },
  { code: "AD", name: "Andorra", coordinates: [1.5218, 42.5063] },
  { code: "MC", name: "Monaco", coordinates: [7.4246, 43.7384] },
  { code: "LI", name: "Liechtenstein", coordinates: [9.5554, 47.166] },
  { code: "SM", name: "San Marino", coordinates: [12.4578, 43.9424] },
  { code: "SC", name: "Seychelles", coordinates: [55.492, -4.6796] },
  { code: "CV", name: "Cabo Verde", coordinates: [-23.6052, 15.1201] },
];

export function resolveCountryAlpha2(
  numericId: string | number | undefined,
  atlasName?: string,
): string | null {
  if (numericId !== undefined && numericId !== null) {
    const padded = String(numericId).trim().padStart(3, "0");
    const mapped = ISO_NUMERIC_TO_ALPHA2[padded];
    if (mapped) return mapped;
  }
  if (atlasName && NAME_FALLBACK_TO_ALPHA2[atlasName]) {
    return NAME_FALLBACK_TO_ALPHA2[atlasName];
  }
  return null;
}

/**
 * Maps a normalized country density weight (`0..1`) to an editorial crimson fill opacity.
 * Returns `0` when a country has no recorded views so the map renders neutral land fill.
 */
export function countryDensityToFillOpacity(density: number | undefined): number {
  if (typeof density !== "number" || !Number.isFinite(density) || density <= 0) {
    return 0;
  }
  const clamped = Math.min(1, Math.max(0.05, density));
  return Number((0.18 + clamped * 0.78).toFixed(3));
}

export function resolveCountryDisplayName(
  alpha2: string | null,
  fallbackName: string,
  locale: "en" | "pt",
): string {
  if (!alpha2) return fallbackName;
  try {
    const displayNames = new Intl.DisplayNames([locale === "pt" ? "pt-BR" : "en"], {
      type: "region",
    });
    return displayNames.of(alpha2) || fallbackName;
  } catch {
    return fallbackName;
  }
}
