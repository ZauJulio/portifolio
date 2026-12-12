import { useTheme } from "@/context/ThemeContext";
import { useLocale } from "@/i18n";
import { LinksPage } from "@/views/LinksPage";

export default function LinksIndexPage() {
  const { locale } = useLocale();
  const { theme } = useTheme();
  return <LinksPage locale={locale} theme={theme} />;
}
