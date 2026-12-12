import { useLocale } from "@/i18n";
import { MusicPage } from "@/views/MusicPage";

export default function MusicIndexPage() {
  const { locale } = useLocale();
  return <MusicPage locale={locale} />;
}
