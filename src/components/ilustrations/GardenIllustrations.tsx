import type { RouteId } from "@/components/design/Header";

export type GardenSpaceId =
  | "articles"
  | "photography"
  | "cooking"
  | "music"
  | "books"
  | "games"
  | "cinema";

interface GardenIllustrationProps {
  space: RouteId;
}

/**
 * Handcrafted architectural & editorial SVG illustrations for the 7 Digital Garden
 * spaces on the Home Page, each with its own domain-authentic continuous motion
 * and hover choreography (honoring prefers-reduced-motion via CSS).
 */
export function GardenIllustration({ space }: GardenIllustrationProps) {
  const baseClass =
    "garden-svg w-full h-full block select-none text-[#141414] dark:text-stone-100 transition-transform duration-500 ease-out group-hover:scale-[1.02]";

  switch (space) {
    case "articles":
      return (
        <svg
          viewBox="0 0 640 320"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-hidden="true"
          className={baseClass}
        >
          <defs>
            <pattern id="grid-articles" width="32" height="32" patternUnits="userSpaceOnUse">
              <path
                d="M 32 0 L 0 0 0 32"
                stroke="currentColor"
                strokeOpacity="0.06"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="640" height="320" fill="url(#grid-articles)" />

          {/* Editorial Broadsheet Spread */}
          <rect
            x="92"
            y="38"
            width="456"
            height="244"
            rx="6"
            fill="currentColor"
            fillOpacity="0.03"
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="1.25"
          />
          <line
            x1="320"
            y1="38"
            x2="320"
            y2="282"
            stroke="currentColor"
            strokeOpacity="0.16"
            strokeWidth="1"
          />

          {/* Left Page: Masthead & Editorial Lead */}
          <line
            x1="120"
            y1="68"
            x2="292"
            y2="68"
            stroke="currentColor"
            strokeOpacity="0.35"
            strokeWidth="1.5"
          />
          <line
            x1="120"
            y1="73"
            x2="292"
            y2="73"
            stroke="currentColor"
            strokeOpacity="0.14"
            strokeWidth="1"
          />

          {/* Crimson section rule + Lead Headline bars */}
          <rect
            x="120"
            y="90"
            width="44"
            height="4"
            rx="1"
            fill="#C60000"
            className="garden-pulse-soft"
          />
          <rect
            x="120"
            y="106"
            width="166"
            height="12"
            rx="2"
            fill="currentColor"
            fillOpacity="0.82"
          />
          <rect
            x="120"
            y="124"
            width="128"
            height="12"
            rx="2"
            fill="currentColor"
            fillOpacity="0.82"
          />

          {/* Two-column editorial prose lines */}
          <g stroke="currentColor" strokeOpacity="0.26" strokeWidth="2.5" strokeLinecap="round">
            <line x1="120" y1="156" x2="196" y2="156" />
            <line x1="120" y1="168" x2="192" y2="168" />
            <line x1="120" y1="180" x2="198" y2="180" />
            <line x1="120" y1="192" x2="184" y2="192" />
            <line x1="120" y1="204" x2="196" y2="204" />
            <line x1="120" y1="216" x2="176" y2="216" />

            <line x1="214" y1="156" x2="290" y2="156" />
            <line x1="214" y1="168" x2="286" y2="168" />
            <line x1="214" y1="180" x2="292" y2="180" />
            <line x1="214" y1="192" x2="278" y2="192" />
            <line x1="214" y1="204" x2="288" y2="204" />
            <line x1="214" y1="216" x2="262" y2="216" />
          </g>

          {/* Reading highlight bar sweeping gently */}
          <rect
            x="120"
            y="236"
            width="172"
            height="24"
            rx="3"
            fill="currentColor"
            fillOpacity="0.05"
            stroke="currentColor"
            strokeOpacity="0.14"
          />
          <line
            x1="132"
            y1="248"
            x2="246"
            y2="248"
            stroke="#C60000"
            strokeOpacity="0.72"
            strokeWidth="2"
            strokeLinecap="round"
            className="garden-dash-flow"
            strokeDasharray="114"
          />

          {/* Right Page: Animated Technical Architecture Schematic */}
          <rect
            x="346"
            y="66"
            width="174"
            height="108"
            rx="4"
            fill="currentColor"
            fillOpacity="0.04"
            stroke="currentColor"
            strokeOpacity="0.18"
            strokeWidth="1"
          />
          <rect
            x="364"
            y="88"
            width="44"
            height="22"
            rx="3"
            stroke="currentColor"
            strokeOpacity="0.55"
            strokeWidth="1.25"
          />
          <rect
            x="458"
            y="88"
            width="44"
            height="22"
            rx="3"
            stroke="#C60000"
            strokeWidth="1.5"
            className="garden-pulse-soft"
          />
          <rect
            x="411"
            y="136"
            width="44"
            height="22"
            rx="3"
            stroke="currentColor"
            strokeOpacity="0.55"
            strokeWidth="1.25"
          />

          {/* Animated dashed data flow lines */}
          <path d="M408 99 H454" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.25" />
          <path
            d="M408 99 H454"
            stroke="#C60000"
            strokeWidth="1.5"
            strokeDasharray="10 26"
            className="garden-signal-flow"
          />
          <path d="M450 95 L456 99 L450 103" stroke="#C60000" strokeWidth="1.25" fill="none" />
          <path
            d="M386 110 V147 H408"
            stroke="currentColor"
            strokeOpacity="0.4"
            strokeWidth="1.25"
            strokeDasharray="4 4"
            className="garden-signal-flow"
          />
          <path
            d="M480 110 V147 H458"
            stroke="#C60000"
            strokeOpacity="0.75"
            strokeWidth="1.35"
            strokeDasharray="6 6"
            className="garden-signal-flow"
          />

          {/* Code block with blinking syntax cursor */}
          <rect
            x="346"
            y="192"
            width="174"
            height="68"
            rx="4"
            fill="currentColor"
            fillOpacity="0.06"
            stroke="currentColor"
            strokeOpacity="0.14"
          />
          <line
            x1="360"
            y1="210"
            x2="404"
            y2="210"
            stroke="#C60000"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="414"
            y1="210"
            x2="480"
            y2="210"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="372"
            y1="226"
            x2="454"
            y2="226"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="372"
            y1="242"
            x2="432"
            y2="242"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <rect
            x="440"
            y="236"
            width="2.5"
            height="12"
            rx="1"
            fill="#C60000"
            className="animate-caret-blink"
          />

          {/* Registration crop marks */}
          <g stroke="currentColor" strokeOpacity="0.25" strokeWidth="1">
            <path d="M74 38 H84 M92 20 V30" />
            <path d="M556 38 H566 M548 20 V30" />
            <path d="M74 282 H84 M92 290 V300" />
            <path d="M556 282 H566 M548 290 V300" />
          </g>
        </svg>
      );

    case "photography":
      return (
        <svg
          viewBox="0 0 640 320"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-hidden="true"
          className={baseClass}
        >
          <defs>
            <pattern id="dot-photo" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="12" cy="12" r="1" fill="currentColor" fillOpacity="0.14" />
            </pattern>
          </defs>
          <rect width="640" height="320" fill="url(#dot-photo)" />

          {/* Slowly drifting background masonry tiles suggesting infinite pan */}
          <g
            className="garden-masonry-drift"
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="1.2"
          >
            <rect
              x="28"
              y="-12"
              width="118"
              height="96"
              rx="4"
              fill="currentColor"
              fillOpacity="0.03"
            />
            <rect
              x="28"
              y="100"
              width="118"
              height="136"
              rx="4"
              fill="currentColor"
              fillOpacity="0.05"
            />
            <rect
              x="28"
              y="252"
              width="118"
              height="84"
              rx="4"
              fill="currentColor"
              fillOpacity="0.03"
            />

            <rect
              x="162"
              y="20"
              width="132"
              height="106"
              rx="4"
              fill="currentColor"
              fillOpacity="0.04"
            />
            <rect
              x="162"
              y="142"
              width="132"
              height="150"
              rx="4"
              fill="currentColor"
              fillOpacity="0.06"
            />
            <path
              d="M174 102 L206 72 L236 96 L258 80 L282 102"
              stroke="currentColor"
              strokeOpacity="0.32"
              strokeWidth="1.25"
            />
            <circle
              cx="256"
              cy="50"
              r="8"
              stroke="currentColor"
              strokeOpacity="0.3"
              strokeWidth="1.25"
            />
            <path
              d="M40 198 C68 170 98 208 134 182"
              stroke="currentColor"
              strokeOpacity="0.28"
              strokeWidth="1.25"
            />

            <rect
              x="488"
              y="-18"
              width="124"
              height="114"
              rx="4"
              fill="currentColor"
              fillOpacity="0.04"
            />
            <rect
              x="488"
              y="112"
              width="124"
              height="122"
              rx="4"
              fill="currentColor"
              fillOpacity="0.05"
            />
            <rect
              x="488"
              y="250"
              width="124"
              height="86"
              rx="4"
              fill="currentColor"
              fillOpacity="0.03"
            />
          </g>

          {/* Focal Center Frame */}
          <rect
            x="310"
            y="44"
            width="162"
            height="194"
            rx="5"
            fill="currentColor"
            fillOpacity="0.06"
            stroke="currentColor"
            strokeOpacity="0.55"
            strokeWidth="1.5"
          />
          <rect
            x="310"
            y="254"
            width="162"
            height="82"
            rx="4"
            fill="currentColor"
            fillOpacity="0.03"
            stroke="currentColor"
            strokeOpacity="0.2"
            strokeWidth="1.2"
          />

          {/* Slowly rotating optical aperture lens */}
          <g className="garden-aperture-spin" style={{ transformOrigin: "391px 141px" }}>
            <circle
              cx="391"
              cy="141"
              r="44"
              stroke="currentColor"
              strokeOpacity="0.32"
              strokeWidth="1.25"
              strokeDasharray="18 6"
            />
            <circle
              cx="391"
              cy="141"
              r="24"
              stroke="currentColor"
              strokeOpacity="0.55"
              strokeWidth="1.25"
            />
            <g stroke="currentColor" strokeOpacity="0.28" strokeWidth="1">
              <line x1="391" y1="97" x2="411" y2="128" />
              <line x1="435" y1="141" x2="404" y2="161" />
              <line x1="391" y1="185" x2="371" y2="154" />
              <line x1="347" y1="141" x2="378" y2="121" />
            </g>
          </g>

          {/* Breathing Crimson Focus Reticle & Viewfinder Corner Brackets */}
          <g className="garden-focus-breathe" style={{ transformOrigin: "391px 141px" }}>
            <circle cx="391" cy="141" r="5" stroke="#C60000" strokeWidth="1.8" />
            <path
              d="M391 128 V133 M391 149 V154 M378 141 H383 M399 141 H404"
              stroke="#C60000"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <g stroke="#C60000" strokeWidth="1.8" strokeLinecap="round">
              <path d="M324 72 V58 H338" />
              <path d="M458 72 V58 H444" />
              <path d="M324 210 V224 H338" />
              <path d="M458 210 V224 H444" />
            </g>
          </g>

          {/* 4-direction pan indicator */}
          <g
            stroke="currentColor"
            strokeOpacity="0.35"
            strokeWidth="1.25"
            strokeLinecap="round"
            className="garden-pulse-soft"
          >
            <path d="M550 156 V188 M534 172 H566" />
            <path d="M546 160 L550 155 L554 160" />
            <path d="M546 184 L550 189 L554 184" />
            <path d="M538 168 L533 172 L538 176" />
            <path d="M562 168 L567 172 L562 176" />
          </g>
        </svg>
      );

    case "cooking":
      return (
        <svg
          viewBox="0 0 640 320"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-hidden="true"
          className={baseClass}
        >
          {/* Brushed Steel Kitchen Pass Rail */}
          <rect
            x="44"
            y="46"
            width="552"
            height="14"
            rx="3"
            fill="currentColor"
            fillOpacity="0.08"
            stroke="currentColor"
            strokeOpacity="0.35"
            strokeWidth="1.25"
          />
          <line
            x1="56"
            y1="53"
            x2="584"
            y2="53"
            stroke="currentColor"
            strokeOpacity="0.16"
            strokeWidth="1"
          />

          {/* Ticket #001 (Gentle air-draft pendulum sway) */}
          <g className="garden-ticket-sway-left" style={{ transformOrigin: "148px 54px" }}>
            <g transform="translate(88, 60)">
              <rect
                x="48"
                y="-10"
                width="24"
                height="16"
                rx="2"
                fill="currentColor"
                fillOpacity="0.18"
                stroke="currentColor"
                strokeOpacity="0.45"
              />
              <path
                d="M0 0 H120 V172 L112 165 L104 172 L96 165 L88 172 L80 165 L72 172 L64 165 L56 172 L48 165 L40 172 L32 165 L24 172 L16 165 L8 172 L0 165 Z"
                fill="currentColor"
                fillOpacity="0.04"
                stroke="currentColor"
                strokeOpacity="0.28"
                strokeWidth="1.25"
              />
              <line
                x1="16"
                y1="24"
                x2="56"
                y2="24"
                stroke="currentColor"
                strokeOpacity="0.55"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <line
                x1="16"
                y1="40"
                x2="104"
                y2="40"
                stroke="currentColor"
                strokeOpacity="0.18"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <line
                x1="16"
                y1="60"
                x2="94"
                y2="60"
                stroke="currentColor"
                strokeOpacity="0.3"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <line
                x1="16"
                y1="78"
                x2="82"
                y2="78"
                stroke="currentColor"
                strokeOpacity="0.3"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <line
                x1="16"
                y1="96"
                x2="98"
                y2="96"
                stroke="currentColor"
                strokeOpacity="0.3"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <line
                x1="16"
                y1="114"
                x2="72"
                y2="114"
                stroke="currentColor"
                strokeOpacity="0.24"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
          </g>

          {/* Ticket #002 (Center Active Ticket — subtle sway + hover lift) */}
          <g className="garden-ticket-sway-center" style={{ transformOrigin: "320px 54px" }}>
            <g transform="translate(248, 58)">
              <rect x="58" y="-10" width="28" height="18" rx="2" fill="#C60000" />
              <path
                d="M0 0 H144 V206 L135 198 L126 206 L117 198 L108 206 L99 198 L90 206 L81 198 L72 206 L63 198 L54 206 L45 198 L36 206 L27 198 L18 206 L9 198 L0 206 Z"
                fill="currentColor"
                fillOpacity="0.07"
                stroke="#C60000"
                strokeWidth="1.6"
              />
              <rect
                x="18"
                y="20"
                width="46"
                height="6"
                rx="1.5"
                fill="#C60000"
                className="garden-pulse-soft"
              />
              <rect
                x="94"
                y="20"
                width="32"
                height="6"
                rx="1.5"
                fill="currentColor"
                fillOpacity="0.35"
              />
              <line
                x1="18"
                y1="38"
                x2="126"
                y2="38"
                stroke="currentColor"
                strokeOpacity="0.22"
                strokeWidth="1"
                strokeDasharray="4 3"
              />
              <rect
                x="18"
                y="52"
                width="102"
                height="8"
                rx="2"
                fill="currentColor"
                fillOpacity="0.8"
              />

              {[82, 102, 122, 142].map((y, idx) => (
                <g key={y}>
                  <rect
                    x="18"
                    y={y - 5}
                    width="10"
                    height="10"
                    rx="2"
                    stroke={idx < 2 ? "#C60000" : "currentColor"}
                    strokeOpacity={idx < 2 ? "0.9" : "0.35"}
                    strokeWidth="1.25"
                  />
                  {idx < 2 && (
                    <path
                      d={`M20 ${y} L22.5 ${y + 2.5} L26 ${y - 2.5}`}
                      stroke="#C60000"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  <line
                    x1="38"
                    y1={y}
                    x2={idx % 2 === 0 ? 116 : 98}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity="0.4"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                </g>
              ))}

              <circle
                cx="110"
                cy="172"
                r="14"
                stroke="currentColor"
                strokeOpacity="0.35"
                strokeWidth="1.2"
              />
              <circle
                cx="110"
                cy="172"
                r="8"
                stroke="#C60000"
                strokeOpacity="0.75"
                strokeWidth="1.1"
                strokeDasharray="3 2"
                className="garden-aperture-spin"
                style={{ transformOrigin: "110px 172px" }}
              />
            </g>
          </g>

          {/* Ticket #003 (Right, staggered sway) */}
          <g className="garden-ticket-sway-right" style={{ transformOrigin: "492px 54px" }}>
            <g transform="translate(432, 60)">
              <rect
                x="48"
                y="-10"
                width="24"
                height="16"
                rx="2"
                fill="currentColor"
                fillOpacity="0.18"
                stroke="currentColor"
                strokeOpacity="0.45"
              />
              <path
                d="M0 0 H120 V168 L112 161 L104 168 L96 161 L88 168 L80 161 L72 168 L64 161 L56 168 L48 161 L40 168 L32 161 L24 168 L16 161 L8 168 L0 161 Z"
                fill="currentColor"
                fillOpacity="0.04"
                stroke="currentColor"
                strokeOpacity="0.28"
                strokeWidth="1.25"
              />
              <line
                x1="16"
                y1="24"
                x2="62"
                y2="24"
                stroke="currentColor"
                strokeOpacity="0.5"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <line
                x1="16"
                y1="40"
                x2="104"
                y2="40"
                stroke="currentColor"
                strokeOpacity="0.18"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <line
                x1="16"
                y1="60"
                x2="96"
                y2="60"
                stroke="currentColor"
                strokeOpacity="0.3"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <line
                x1="16"
                y1="78"
                x2="78"
                y2="78"
                stroke="currentColor"
                strokeOpacity="0.3"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <line
                x1="16"
                y1="96"
                x2="90"
                y2="96"
                stroke="currentColor"
                strokeOpacity="0.26"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
          </g>

          <line
            x1="64"
            y1="290"
            x2="576"
            y2="290"
            stroke="currentColor"
            strokeOpacity="0.14"
            strokeWidth="1"
          />
        </svg>
      );

    case "music":
      return (
        <svg
          viewBox="0 0 640 320"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-hidden="true"
          className={baseClass}
        >
          {/* Turntable Plinth */}
          <rect
            x="92"
            y="34"
            width="318"
            height="252"
            rx="10"
            fill="currentColor"
            fillOpacity="0.04"
            stroke="currentColor"
            strokeOpacity="0.28"
            strokeWidth="1.4"
          />

          {/* Continuously Spinning Vinyl Record at 33⅓ RPM */}
          <g className="garden-vinyl-rotate" style={{ transformOrigin: "232px 160px" }}>
            <circle
              cx="232"
              cy="160"
              r="106"
              fill="currentColor"
              fillOpacity="0.06"
              stroke="currentColor"
              strokeOpacity="0.48"
              strokeWidth="1.5"
            />
            <circle
              cx="232"
              cy="160"
              r="92"
              stroke="currentColor"
              strokeOpacity="0.2"
              strokeWidth="1"
              strokeDasharray="60 12"
            />
            <circle
              cx="232"
              cy="160"
              r="78"
              stroke="currentColor"
              strokeOpacity="0.18"
              strokeWidth="1"
              strokeDasharray="45 14"
            />
            <circle
              cx="232"
              cy="160"
              r="64"
              stroke="currentColor"
              strokeOpacity="0.18"
              strokeWidth="1"
            />
            <circle
              cx="232"
              cy="160"
              r="50"
              stroke="currentColor"
              strokeOpacity="0.22"
              strokeWidth="1"
            />

            {/* Rotating Specular Reflection Arcs */}
            <path
              d="M168 96 A 90 90 0 0 1 258 74"
              stroke="currentColor"
              strokeOpacity="0.42"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M296 224 A 90 90 0 0 1 206 246"
              stroke="currentColor"
              strokeOpacity="0.28"
              strokeWidth="1.6"
              strokeLinecap="round"
            />

            {/* Crimson Center Record Label */}
            <circle cx="232" cy="160" r="34" fill="#C60000" fillOpacity="0.9" />
            <circle
              cx="232"
              cy="160"
              r="24"
              stroke="#FFFFFF"
              strokeOpacity="0.38"
              strokeWidth="1"
              strokeDasharray="24 8"
            />
            <line
              x1="212"
              y1="150"
              x2="252"
              y2="150"
              stroke="#FFFFFF"
              strokeOpacity="0.45"
              strokeWidth="1.2"
            />
            <circle
              cx="232"
              cy="160"
              r="5"
              fill="#141414"
              stroke="#FFFFFF"
              strokeOpacity="0.6"
              strokeWidth="1.2"
            />
          </g>

          {/* Tonearm Pivot & Subtle Tracking Micro-Motion */}
          <g className="garden-tonearm-track" style={{ transformOrigin: "368px 84px" }}>
            <circle
              cx="368"
              cy="84"
              r="18"
              fill="currentColor"
              fillOpacity="0.06"
              stroke="currentColor"
              strokeOpacity="0.45"
              strokeWidth="1.4"
            />
            <circle cx="368" cy="84" r="7" fill="currentColor" fillOpacity="0.35" />
            <path
              d="M368 84 L362 152 C360 174 348 194 326 208"
              stroke="currentColor"
              strokeOpacity="0.82"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <rect
              x="312"
              y="202"
              width="20"
              height="10"
              rx="2"
              transform="rotate(-32 312 202)"
              fill="#C60000"
            />
          </g>

          {/* Pitch fader & pulsing strobe */}
          <rect
            x="358"
            y="198"
            width="22"
            height="58"
            rx="3"
            stroke="currentColor"
            strokeOpacity="0.26"
            strokeWidth="1.2"
          />
          <line
            x1="369"
            y1="206"
            x2="369"
            y2="248"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="1.5"
          />
          <rect
            x="362"
            y="220"
            width="14"
            height="7"
            rx="1.5"
            fill="currentColor"
            fillOpacity="0.7"
          />
          <circle
            cx="122"
            cy="256"
            r="6"
            stroke="#C60000"
            strokeWidth="1.5"
            className="garden-pulse-soft"
          />

          {/* Record Crate Spines on Right */}
          <g transform="translate(436, 46)">
            <rect
              x="0"
              y="0"
              width="112"
              height="228"
              rx="6"
              fill="currentColor"
              fillOpacity="0.03"
              stroke="currentColor"
              strokeOpacity="0.22"
              strokeWidth="1.25"
            />
            <line
              x1="16"
              y1="26"
              x2="96"
              y2="26"
              stroke="currentColor"
              strokeOpacity="0.18"
              strokeWidth="1"
            />
            {[46, 72, 98, 124, 150, 176, 200].map((y, i) => (
              <g
                key={y}
                className={
                  i === 2 ? "transition-transform duration-300 group-hover:translate-x-1.5" : ""
                }
              >
                <rect
                  x="16"
                  y={y}
                  width="80"
                  height="16"
                  rx="2"
                  fill="currentColor"
                  fillOpacity={i === 2 ? "0.14" : "0.04"}
                  stroke={i === 2 ? "#C60000" : "currentColor"}
                  strokeOpacity={i === 2 ? "0.88" : "0.24"}
                  strokeWidth="1.1"
                />
                <line
                  x1="26"
                  y1={y + 8}
                  x2={i === 2 ? 78 : 66}
                  y2={y + 8}
                  stroke={i === 2 ? "#C60000" : "currentColor"}
                  strokeOpacity={i === 2 ? "0.9" : "0.32"}
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </g>
            ))}
          </g>
        </svg>
      );

    case "books":
      return (
        <svg
          viewBox="0 0 640 320"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-hidden="true"
          className={baseClass}
        >
          {/* Breathing Warm Museum Spotlight Cone */}
          <path
            d="M266 16 H374 L430 236 H210 Z"
            fill="currentColor"
            fillOpacity="0.045"
            className="garden-beam-breathe"
          />

          {/* Left Bookshelf Spines */}
          <g stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.2">
            <rect
              x="64"
              y="88"
              width="24"
              height="160"
              rx="2"
              fill="currentColor"
              fillOpacity="0.05"
            />
            <rect
              x="92"
              y="68"
              width="30"
              height="180"
              rx="2"
              fill="currentColor"
              fillOpacity="0.08"
            />
            <rect
              x="126"
              y="102"
              width="22"
              height="146"
              rx="2"
              fill="currentColor"
              fillOpacity="0.04"
            />
            <rect
              x="152"
              y="78"
              width="28"
              height="170"
              rx="2"
              fill="currentColor"
              fillOpacity="0.06"
            />
            <rect
              x="186"
              y="98"
              width="22"
              height="150"
              rx="2"
              transform="rotate(-7 186 248)"
              fill="currentColor"
              fillOpacity="0.05"
            />
          </g>
          <g stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.2">
            <line x1="96" y1="92" x2="118" y2="92" />
            <line x1="96" y1="224" x2="118" y2="224" />
            <line x1="156" y1="104" x2="176" y2="104" />
            <line x1="156" y1="228" x2="176" y2="228" />
          </g>

          {/* Center Exhibition Pedestal & Gently Levitating Open Monograph */}
          <rect
            x="252"
            y="222"
            width="136"
            height="26"
            rx="2"
            fill="currentColor"
            fillOpacity="0.07"
            stroke="currentColor"
            strokeOpacity="0.35"
            strokeWidth="1.25"
          />
          <line
            x1="266"
            y1="248"
            x2="266"
            y2="284"
            stroke="currentColor"
            strokeOpacity="0.25"
            strokeWidth="1.25"
          />
          <line
            x1="374"
            y1="248"
            x2="374"
            y2="284"
            stroke="currentColor"
            strokeOpacity="0.25"
            strokeWidth="1.25"
          />

          <g className="garden-book-float">
            <path
              d="M320 206 C296 196 266 196 240 206 V106 C266 96 296 96 320 108 C344 96 374 96 400 106 V206 C374 196 344 196 320 206 Z"
              fill="currentColor"
              fillOpacity="0.06"
              stroke="currentColor"
              strokeOpacity="0.65"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <line
              x1="320"
              y1="108"
              x2="320"
              y2="206"
              stroke="currentColor"
              strokeOpacity="0.32"
              strokeWidth="1.2"
            />

            <g stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.8" strokeLinecap="round">
              <line x1="256" y1="126" x2="302" y2="126" />
              <line x1="256" y1="140" x2="298" y2="140" />
              <line x1="256" y1="154" x2="304" y2="154" />
              <line x1="256" y1="168" x2="290" y2="168" />
              <line x1="256" y1="182" x2="296" y2="182" />

              <line x1="336" y1="126" x2="384" y2="126" />
              <line x1="336" y1="140" x2="376" y2="140" />
              <line x1="336" y1="154" x2="384" y2="154" />
              <line x1="336" y1="168" x2="370" y2="168" />
            </g>

            {/* Gently Swaying Crimson Silk Bookmark Ribbon */}
            <path
              d="M342 103 V224 L348 216 L354 224 V102"
              fill="#C60000"
              className="garden-ribbon-sway"
              style={{ transformOrigin: "348px 103px" }}
            />
          </g>

          {/* Right Bookshelf Spines */}
          <g stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.2">
            <rect
              x="436"
              y="84"
              width="26"
              height="164"
              rx="2"
              fill="currentColor"
              fillOpacity="0.06"
            />
            <rect
              x="466"
              y="106"
              width="22"
              height="142"
              rx="2"
              fill="currentColor"
              fillOpacity="0.04"
            />
            <g className="transition-transform duration-300 group-hover:-translate-y-2">
              <rect
                x="492"
                y="64"
                width="32"
                height="184"
                rx="2"
                fill="currentColor"
                fillOpacity="0.08"
                stroke="#C60000"
                strokeOpacity="0.78"
              />
              <line
                x1="498"
                y1="90"
                x2="518"
                y2="90"
                stroke="#C60000"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
            <rect
              x="528"
              y="92"
              width="26"
              height="156"
              rx="2"
              fill="currentColor"
              fillOpacity="0.05"
            />
            <rect
              x="558"
              y="76"
              width="20"
              height="172"
              rx="2"
              fill="currentColor"
              fillOpacity="0.04"
            />
          </g>

          <line
            x1="48"
            y1="248"
            x2="592"
            y2="248"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="2"
          />
          <line
            x1="48"
            y1="254"
            x2="592"
            y2="254"
            stroke="currentColor"
            strokeOpacity="0.16"
            strokeWidth="1"
          />
        </svg>
      );

    case "games":
      return (
        <svg
          viewBox="0 0 640 320"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-hidden="true"
          className={baseClass}
        >
          <defs>
            <clipPath id="crt-screen-clip">
              <rect x="120" y="80" width="174" height="122" rx="16" />
            </clipPath>
          </defs>

          {/* Console Lounge Rack Frame */}
          <rect
            x="78"
            y="40"
            width="484"
            height="240"
            rx="8"
            fill="currentColor"
            fillOpacity="0.03"
            stroke="currentColor"
            strokeOpacity="0.28"
            strokeWidth="1.4"
          />
          <line
            x1="336"
            y1="40"
            x2="336"
            y2="280"
            stroke="currentColor"
            strokeOpacity="0.2"
            strokeWidth="1.25"
          />
          <line
            x1="336"
            y1="164"
            x2="562"
            y2="164"
            stroke="currentColor"
            strokeOpacity="0.2"
            strokeWidth="1.25"
          />

          {/* Left Bay: Retro CRT Monitor */}
          <rect
            x="104"
            y="64"
            width="206"
            height="168"
            rx="12"
            fill="currentColor"
            fillOpacity="0.06"
            stroke="currentColor"
            strokeOpacity="0.48"
            strokeWidth="1.5"
          />
          <rect
            x="120"
            y="80"
            width="174"
            height="122"
            rx="16"
            fill="currentColor"
            fillOpacity="0.08"
            stroke="currentColor"
            strokeOpacity="0.35"
            strokeWidth="1.25"
          />

          {/* Clipped CRT Interior: Scanlines + Sweeping Phosphor Bar + Oscillating Signal */}
          <g clipPath="url(#crt-screen-clip)">
            <g stroke="currentColor" strokeOpacity="0.14" strokeWidth="1">
              <line x1="120" y1="98" x2="294" y2="98" />
              <line x1="120" y1="112" x2="294" y2="112" />
              <line x1="120" y1="126" x2="294" y2="126" />
              <line x1="120" y1="140" x2="294" y2="140" />
              <line x1="120" y1="154" x2="294" y2="154" />
              <line x1="120" y1="168" x2="294" y2="168" />
              <line x1="120" y1="182" x2="294" y2="182" />
            </g>
            {/* Moving CRT Refresh Beam */}
            <rect
              x="120"
              y="72"
              width="174"
              height="24"
              fill="#C60000"
              fillOpacity="0.12"
              className="garden-crt-sweep"
            />
            <path
              d="M150 166 L186 122 L214 148 L242 114 L268 166"
              stroke="#C60000"
              strokeWidth="1.8"
              strokeLinejoin="round"
              strokeDasharray="190"
              className="garden-dash-flow"
            />
            <circle
              cx="164"
              cy="108"
              r="7"
              stroke="currentColor"
              strokeOpacity="0.55"
              strokeWidth="1.25"
              className="garden-pulse-soft"
            />
          </g>

          {/* CRT Power LED & speaker grille */}
          <circle cx="282" cy="218" r="3.5" fill="#C60000" className="garden-pulse-soft" />
          <line
            x1="124"
            y1="218"
            x2="176"
            y2="218"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M164 232 H250 L262 254 H152 Z"
            fill="currentColor"
            fillOpacity="0.06"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="1.2"
          />

          {/* Right Top Bay: Horizontal Console Deck Silhouette */}
          <rect
            x="360"
            y="84"
            width="178"
            height="54"
            rx="4"
            fill="currentColor"
            fillOpacity="0.07"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="1.4"
          />
          <line
            x1="360"
            y1="110"
            x2="538"
            y2="110"
            stroke="currentColor"
            strokeOpacity="0.24"
            strokeWidth="1.2"
          />
          <rect
            x="376"
            y="92"
            width="84"
            height="10"
            rx="1.5"
            stroke="currentColor"
            strokeOpacity="0.4"
            strokeWidth="1.1"
          />
          <rect
            x="376"
            y="120"
            width="22"
            height="9"
            rx="1.5"
            stroke="currentColor"
            strokeOpacity="0.35"
            strokeWidth="1.1"
          />
          <rect
            x="406"
            y="120"
            width="22"
            height="9"
            rx="1.5"
            stroke="currentColor"
            strokeOpacity="0.35"
            strokeWidth="1.1"
          />
          <circle cx="520" cy="97" r="3.5" fill="#C60000" className="garden-pulse-soft" />

          {/* Right Bottom Bay: Optical Keep-Cases & Cartridges */}
          <g stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2">
            {[364, 384, 404, 424, 444].map((x, idx) => (
              <rect
                key={x}
                x={x}
                y={192}
                width="14"
                height="66"
                rx="1.5"
                fill="currentColor"
                fillOpacity={idx === 2 ? "0.14" : "0.05"}
                stroke={idx === 2 ? "#C60000" : "currentColor"}
                strokeOpacity={idx === 2 ? "0.85" : "0.32"}
                className={
                  idx === 2 ? "transition-transform duration-300 group-hover:-translate-y-1.5" : ""
                }
              />
            ))}
            <path
              d="M474 206 H532 V258 H474 Z"
              fill="currentColor"
              fillOpacity="0.06"
              stroke="currentColor"
              strokeOpacity="0.4"
            />
            <rect
              x="484"
              y="216"
              width="38"
              height="24"
              rx="2"
              stroke="#C60000"
              strokeOpacity="0.7"
              strokeWidth="1.2"
            />
          </g>
        </svg>
      );

    case "cinema":
    default:
      return (
        <svg
          viewBox="0 0 640 320"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-hidden="true"
          className={baseClass}
        >
          <defs>
            <clipPath id="film-sprockets-clip">
              <rect x="36" y="14" width="568" height="292" />
            </clipPath>
          </defs>

          {/* 35mm Film Strip Top & Bottom Perforation Tracks */}
          <line
            x1="36"
            y1="42"
            x2="604"
            y2="42"
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="1.2"
          />
          <line
            x1="36"
            y1="278"
            x2="604"
            y2="278"
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="1.2"
          />

          {/* Continuously Gliding 35mm Film Sprocket Holes */}
          <g clipPath="url(#film-sprockets-clip)">
            <g
              className="garden-film-roll"
              stroke="currentColor"
              strokeOpacity="0.3"
              strokeWidth="1.1"
            >
              {[4, 56, 108, 160, 212, 264, 316, 368, 420, 472, 524, 576, 628, 680].map((x) => (
                <g key={x}>
                  <rect
                    x={x}
                    y="20"
                    width="14"
                    height="12"
                    rx="2"
                    fill="currentColor"
                    fillOpacity="0.04"
                  />
                  <rect
                    x={x}
                    y="288"
                    width="14"
                    height="12"
                    rx="2"
                    fill="currentColor"
                    fillOpacity="0.04"
                  />
                </g>
              ))}
            </g>
          </g>

          {/* Widescreen 2.39:1 Cinema Frame */}
          <rect
            x="92"
            y="64"
            width="456"
            height="192"
            rx="6"
            fill="currentColor"
            fillOpacity="0.05"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />

          <line
            x1="92"
            y1="86"
            x2="548"
            y2="86"
            stroke="currentColor"
            strokeOpacity="0.16"
            strokeWidth="1"
          />
          <line
            x1="92"
            y1="234"
            x2="548"
            y2="234"
            stroke="currentColor"
            strokeOpacity="0.16"
            strokeWidth="1"
          />

          {/* Breathing Projector Light Beam */}
          <path
            d="M128 160 L512 96 V224 Z"
            fill="currentColor"
            fillOpacity="0.045"
            className="garden-beam-breathe"
          />

          {/* Cinema Lens & Play Control */}
          <circle
            cx="320"
            cy="160"
            r="34"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="1.4"
          />
          <circle
            cx="320"
            cy="160"
            r="42"
            stroke="#C60000"
            strokeOpacity="0.28"
            strokeWidth="1"
            strokeDasharray="16 12"
            className="garden-aperture-spin"
            style={{ transformOrigin: "320px 160px" }}
          />
          <path d="M312 146 L336 160 L312 174 Z" fill="#C60000" />

          {/* Rule-of-thirds safe frame guides */}
          <g stroke="currentColor" strokeOpacity="0.15" strokeWidth="1" strokeDasharray="4 4">
            <line x1="244" y1="86" x2="244" y2="234" />
            <line x1="396" y1="86" x2="396" y2="234" />
          </g>

          {/* Scrubbing Timeline & Smoothly Gliding Crimson Playhead */}
          <line
            x1="124"
            y1="245"
            x2="516"
            y2="245"
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <g className="garden-playhead-glide">
            <line
              x1="124"
              y1="245"
              x2="280"
              y2="245"
              stroke="#C60000"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle cx="280" cy="245" r="4.5" fill="#C60000" />
          </g>
        </svg>
      );
  }
}
