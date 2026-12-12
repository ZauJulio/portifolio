import { useData } from "vike-react/useData";

import { useLocale } from "@/i18n";
import { MusicPage } from "@/views/MusicPage";

import type { Data } from "./+data";

export default function MusicIndexPage() {
  const { locale } = useLocale();
  const { playlistTracks = {} } = useData<Data>();

  return <MusicPage locale={locale} initialPlaylistTracks={playlistTracks} />;
}
