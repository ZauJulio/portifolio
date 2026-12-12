import { useLocale } from "@/i18n";
import { PhotographyPage } from "@/views/PhotographyPage";

export default function PhotographyIndexPage() {
  const { locale } = useLocale();
  return <PhotographyPage locale={locale} />;
}
