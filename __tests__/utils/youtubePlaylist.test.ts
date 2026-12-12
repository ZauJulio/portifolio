import { describe, expect, it } from "vitest";

import {
  extractTracksFromAtomFeed,
  extractTracksFromBrowseData,
  extractTracksFromInitialData,
  isValidPlaylistId,
} from "@/server/youtubePlaylist";

describe("youtubePlaylist helpers", () => {
  it("validates YouTube playlist IDs strictly", () => {
    expect(isValidPlaylistId("PLSremB3M0yVm535-gt3BB2xyouBG6gwJp")).toBe(true);
    expect(isValidPlaylistId("OLAK5uy_n0123456789abcdef")).toBe(true);
    expect(isValidPlaylistId("")).toBe(false);
    expect(isValidPlaylistId("short")).toBe(false);
    expect(isValidPlaylistId("invalid/id?foo=bar")).toBe(false);
  });

  it("extracts tracks from ytInitialData playlistVideoRenderer nodes", () => {
    const playlistId = "PLtest123456";
    const mockInitialData = {
      contents: {
        twoColumnBrowseResultsRenderer: {
          tabs: [
            {
              tabRenderer: {
                content: {
                  sectionListRenderer: {
                    contents: [
                      {
                        playlistVideoListRenderer: {
                          contents: [
                            {
                              playlistVideoRenderer: {
                                videoId: "dQw4w9WgXcQ",
                                title: { runs: [{ text: "Test Track One" }] },
                                shortBylineText: { runs: [{ text: "Artist Alpha - Topic" }] },
                                lengthText: { simpleText: "3:42" },
                                thumbnail: {
                                  thumbnails: [
                                    { url: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg" },
                                  ],
                                },
                              },
                            },
                            {
                              playlistVideoRenderer: {
                                videoId: "dQw4w9WgXcQ",
                                title: { simpleText: "Duplicate Should Be Ignored" },
                              },
                            },
                            {
                              playlistVideoRenderer: {
                                videoId: "9bZkp7q19f0",
                                title: { simpleText: "Second Song" },
                                shortBylineText: { simpleText: "Artist Beta" },
                                lengthText: { simpleText: "4:12" },
                              },
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
              },
            },
          ],
        },
      },
    };

    const html = `<script>var ytInitialData = ${JSON.stringify(mockInitialData)};</script>`;
    const tracks = extractTracksFromInitialData(html, playlistId);
    expect(tracks).toHaveLength(2);
    expect(tracks[0]).toEqual({
      id: "dQw4w9WgXcQ",
      title: "Test Track One",
      artist: "Artist Alpha",
      cover: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
      url: `https://music.youtube.com/watch?v=dQw4w9WgXcQ&list=${playlistId}`,
      duration: "3:42",
    });
    expect(tracks[1].id).toBe("9bZkp7q19f0");
    expect(tracks[1].artist).toBe("Artist Beta");
    expect(tracks[1].cover).toBe("https://i.ytimg.com/vi/9bZkp7q19f0/hqdefault.jpg");
  });

  it("extracts tracks from YouTube Atom XML fallback feed", () => {
    const playlistId = "PLtest123456";
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/">
  <entry>
    <yt:videoId>3zh9Wb1KuW8</yt:videoId>
    <title>Shinunoga E-Wa &amp; Live</title>
    <author><name>Fujii Kaze - Topic</name></author>
    <media:thumbnail url="https://i4.ytimg.com/vi/3zh9Wb1KuW8/hqdefault.jpg" />
  </entry>
</feed>`;

    const tracks = extractTracksFromAtomFeed(xml, playlistId);
    expect(tracks).toHaveLength(1);
    expect(tracks[0]).toEqual({
      id: "3zh9Wb1KuW8",
      title: "Shinunoga E-Wa & Live",
      artist: "Fujii Kaze",
      cover: "https://i4.ytimg.com/vi/3zh9Wb1KuW8/hqdefault.jpg",
      url: `https://music.youtube.com/watch?v=3zh9Wb1KuW8&list=${playlistId}`,
    });
  });

  it("extracts tracks from modern YouTube InnerTube lockupViewModel payloads", () => {
    const playlistId = "PLmodern123456";
    const mockBrowse = {
      contents: {
        twoColumnBrowseResultsRenderer: {
          tabs: [
            {
              tabRenderer: {
                content: {
                  sectionListRenderer: {
                    contents: [
                      {
                        lockupViewModel: {
                          contentId: "mkYjdfWz0aU",
                          contentImage: {
                            thumbnailViewModel: {
                              image: {
                                sources: [
                                  {
                                    url: "https://i.ytimg.com/vi/mkYjdfWz0aU/hqdefault.jpg",
                                    width: 336,
                                  },
                                ],
                              },
                              overlays: [
                                {
                                  thumbnailBottomOverlayViewModel: {
                                    badges: [
                                      {
                                        thumbnailBadgeViewModel: {
                                          text: "3:18",
                                        },
                                      },
                                    ],
                                  },
                                },
                              ],
                            },
                          },
                          metadata: {
                            lockupMetadataViewModel: {
                              title: { content: "Fukutsu ni Hana" },
                              metadata: {
                                contentMetadataViewModel: {
                                  metadataRows: [
                                    {
                                      metadataParts: [{ text: { content: "jo0ji - Topic" } }],
                                    },
                                  ],
                                },
                              },
                            },
                          },
                        },
                      },
                      {
                        lockupViewModel: {
                          contentId: "deleted123",
                          metadata: {
                            lockupMetadataViewModel: {
                              title: { content: "[Deleted video]" },
                            },
                          },
                        },
                      },
                    ],
                  },
                },
              },
            },
          ],
        },
      },
    };

    const tracks = extractTracksFromBrowseData(mockBrowse, playlistId);
    expect(tracks).toHaveLength(1);
    expect(tracks[0]).toEqual({
      id: "mkYjdfWz0aU",
      title: "Fukutsu ni Hana",
      artist: "jo0ji",
      cover: "https://i.ytimg.com/vi/mkYjdfWz0aU/hqdefault.jpg",
      duration: "3:18",
      url: `https://music.youtube.com/watch?v=mkYjdfWz0aU&list=${playlistId}`,
    });
  });
});
