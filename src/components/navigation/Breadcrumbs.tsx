import { ChevronRightIcon, HomeIcon } from "lucide-react";

import { Link } from "./Link";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="py-2">
      <ol className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
        {items.map((item, index) => (
          <li key={item.href || item.label} className="flex items-center gap-2 min-w-0">
            {index > 0 && (
              <ChevronRightIcon className="size-3.5 shrink-0 text-stone-400 dark:text-stone-600" />
            )}
            {item.href ? (
              <Link
                to={item.href}
                className="text-stone-500 dark:text-stone-400 hover:text-[#A30000] dark:hover:text-[#F87171] transition-colors flex items-center gap-1 min-w-0 no-underline"
              >
                {index === 0 && <HomeIcon className="size-3.5 shrink-0" />}
                <span className="truncate max-w-[26vw] sm:max-w-[32vw]">{item.label}</span>
              </Link>
            ) : (
              <span className="text-[#141414] dark:text-stone-200 font-medium truncate max-w-[26vw] sm:max-w-[32vw]">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
