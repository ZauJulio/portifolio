import { useTranslation } from "react-i18next";

import { Share2Icon } from "lucide-react";

import { useToast } from "@/components/ui/Toast";

interface ShareButtonProps {
  /** Share sheet title — defaults to document.title. */
  title?: string;
  /** Share sheet text/description. */
  description?: string;
}

export function ShareButton({ title, description }: ShareButtonProps) {
  const { t } = useTranslation();
  const { showToast } = useToast();

  const handleShare = async () => {
    const url = window.location.href;
    const shareTitle = title || document.title;

    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          ...(description && { text: description }),
          url,
        });
      } catch {
        // User cancelled or share failed — silent fallback.
      }
      return;
    }

    try {
      await navigator.clipboard.writeText(url);
      showToast(
        t(($) => $.common.linkCopied),
        "success",
      );
    } catch {
      showToast(
        t(($) => $.common.linkCopied),
        "error",
      );
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className="p-2 text-stone-500 dark:text-stone-400 hover:text-[#A30000] dark:hover:text-[#F87171] hover:bg-stone-100 dark:hover:bg-stone-800 rounded-full transition-colors cursor-pointer shrink-0"
      aria-label={t(($) => $.common.share)}
    >
      <Share2Icon className="size-5" />
    </button>
  );
}
