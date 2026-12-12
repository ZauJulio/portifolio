import { useTranslation } from "react-i18next";

import { HomeIcon } from "lucide-react";

import { Link } from "@/components/navigation/Link";

export default function NotFound() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-[#F6F4EF] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 flex items-center justify-center px-4 transition-colors">
      <div className="text-center max-w-md">
        <h1 className="font-serif text-8xl font-semibold text-[#C60000] dark:text-[#E04F4F] mb-4">
          {t(($) => $.notFound.title)}
        </h1>
        <p className="text-xl text-stone-600 dark:text-stone-300 mb-6">
          {t(($) => $.notFound.message)}
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 bg-[#141414] dark:bg-stone-100 hover:bg-[#C60000] dark:hover:bg-white text-white dark:text-[#141414] font-semibold px-6 py-3 rounded-lg transition-colors no-underline"
        >
          <HomeIcon className="size-4" />
          {t(($) => $.notFound.backHome)}
        </Link>
      </div>
    </div>
  );
}
