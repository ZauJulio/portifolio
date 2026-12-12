import { useTheme } from "@/context/ThemeContext";
import { useLocale } from "@/i18n";
import { AboutPage } from "@/views/AboutPage";

export default function AboutIndexPage() {
  const { locale } = useLocale();
  const { theme } = useTheme();
  return <AboutPage locale={locale} theme={theme} />;
}
