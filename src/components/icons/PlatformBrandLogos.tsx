export type PlatformBrandId = "sony" | "xbox" | "nintendo" | "pc";

interface PlatformLogoProps {
  brand: PlatformBrandId;
  className?: string;
}

/**
 * Crisp, solid-filled geometric SVG brand marks for PlayStation (Sony), Xbox, Nintendo, and PC.
 * Built on a unified 24x24 optical grid so icons remain razor-sharp at 16px–24px on any screen density.
 */
export function PlatformBrandLogo({ brand, className = "w-5 h-5" }: PlatformLogoProps) {
  if (brand === "sony") {
    // Official PlayStation P+S solid emblem (Simple Icons CC0) — razor sharp at small sizes
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className={className}
        role="img"
        aria-label="PlayStation"
      >
        <path d="M8.985 2.596v17.548l3.915 1.261V6.688c0-.69.304-1.151.794-.991.636.181.76.814.76 1.505v5.876c2.441 1.193 4.362-.002 4.362-3.153 0-3.237-1.126-4.675-4.438-5.827-1.307-.448-3.728-1.186-5.393-1.502zm4.656 16.242l6.296-2.275c.715-.258.826-.625.246-.818-.586-.192-1.637-.139-2.357.123l-4.205 1.5V14.98l.24-.085s1.201-.42 2.913-.615c1.696-.18 3.785.03 5.437.661 1.848.601 2.04 1.44 1.576 1.972-.465.532-1.625.95-1.625.95l-8.521 3.076v-2.101zM1.807 18.6c-1.901-.545-2.215-1.668-1.352-2.32.801-.586 2.16-1.052 2.16-1.052l5.615-2.013v2.313l-4.035 1.445c-.709.257-.82.62-.24.81.58.192 1.631.14 2.345-.12l1.93-.69v2.057l-.388.065c-1.934.316-3.997.185-6.035-.495z" />
      </svg>
    );
  }

  if (brand === "xbox") {
    // Official solid Xbox sphere emblem (Simple Icons CC0)
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className={className}
        role="img"
        aria-label="Xbox"
      >
        <path d="M4.102 21.033C6.211 22.881 8.977 24 12 24c3.026 0 5.789-1.119 7.902-2.967 1.877-1.912-4.316-8.709-7.902-11.417-3.582 2.708-9.779 9.505-7.898 11.417zm11.16-14.406c2.5 2.961 7.484 10.313 6.076 12.912C23.002 17.48 24 14.861 24 12.004c0-3.34-1.365-6.362-3.57-8.536 0 0-.027-.022-.082-.042-.063-.022-.152-.045-.281-.045-.592 0-1.985.434-4.805 3.246zM3.654 3.426c-.057.02-.082.041-.086.042C1.365 5.642 0 8.664 0 12.004c0 2.854.998 5.473 2.661 7.533-1.401-2.605 3.579-9.951 6.08-12.91-2.82-2.813-4.216-3.245-4.806-3.245-.131 0-.223.021-.281.046v-.002zM12 3.551S9.055 1.828 6.755 1.746c-.903-.033-1.454.295-1.521.339C7.379.646 9.659 0 11.984 0H12c2.334 0 4.605.646 6.766 2.085-.068-.046-.615-.372-1.52-.339C14.946 1.828 12 3.545 12 3.545v.006z" />
      </svg>
    );
  }

  if (brand === "nintendo") {
    // Official solid Nintendo Switch Joy-Con emblem (Simple Icons CC0) — bold & unmistakable
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className={className}
        role="img"
        aria-label="Nintendo"
      >
        <path d="M14.176 24h3.674c3.376 0 6.15-2.774 6.15-6.15V6.15C24 2.775 21.226 0 17.85 0h-3.674c-.151 0-.226.075-.226.226v23.548c0 .151.075.226.226.226zm4.575-13.275c1.125 0 2.025.9 2.025 2.025s-.9 2.025-2.025 2.025-2.025-.9-2.025-2.025.9-2.025 2.025-2.025zM6.15 0C2.775 0 0 2.775 0 6.15v11.7C0 21.226 2.775 24 6.15 24h4.725c.151 0 .225-.075.225-.226V.226C11.1.075 11.026 0 10.875 0H6.15zm3.15 21.975H6.15c-2.25 0-4.125-1.875-4.125-4.125V6.15c0-2.25 1.875-4.125 4.125-4.125H9.3v19.95zM5.775 5.475c-1.05 0-1.875.825-1.875 1.875s.825 1.875 1.875 1.875S7.65 8.4 7.65 7.35s-.825-1.875-1.875-1.875z" />
      </svg>
    );
  }

  // Crisp solid desktop PC display + stand icon on 24x24 grid
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} role="img" aria-label="PC">
      <path d="M3 3.5A2.5 2.5 0 0 1 5.5 1h13A2.5 2.5 0 0 1 21 3.5v11a2.5 2.5 0 0 1-2.5 2.5h-5.25v2.25h3.5a1 1 0 1 1 0 2H7.25a1 1 0 1 1 0-2h3.5V17H5.5A2.5 2.5 0 0 1 3 14.5v-11Zm2.5-.5a.5.5 0 0 0-.5.5v11a.5.5 0 0 0 .5.5h13a.5.5 0 0 0 .5-.5v-11a.5.5 0 0 0-.5-.5h-13Z" />
      <rect x="6.5" y="5" width="11" height="7.5" rx="0.75" opacity="0.28" />
    </svg>
  );
}
