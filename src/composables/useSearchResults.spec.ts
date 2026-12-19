import { nextTick, ref } from "vue";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Track } from "@shared/types/player";

const suggest = vi.hoisted(() => vi.fn());
const playNow = vi.hoisted(() => vi.fn());
const fetchSong = vi.hoisted(() => vi.fn());
const navigateToArtist = vi.hoisted(() => vi.fn());
const navigateToAlbum = vi.hoisted(() => vi.fn());
const navigateToPlaylist = vi.hoisted(() => vi.fn());
const addSearchHistory = vi.hoisted(() => vi.fn());

vi.mock("@/apis/search/qqmusicSuggest", () => ({
  getQQMusicSearchSuggest: suggest,
}));

vi.mock("@/apis/search/qqmusicSong", () => ({
  fetchQQMusicSong: fetchSong,
}));

vi.mock("@/core/player", () => ({
  playNow,
}));

vi.mock("@/utils/navigate", () => ({
  navigateToArtist,
  navigateToAlbum,
  navigateToPlaylist,
}));

vi.mock("@/stores/data", () => ({
  useDataStore: () => ({ addSearchHistory }),
}));

vi.mock("vue-i18n", () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

import { useSearchResults } from "./useSearchResults";

const track = (id: string): Track => ({
  id,
  source: "qqmusic",
  title: "夜曲",
  artists: [{ name: "周杰伦" }],
  duration: 180000,
});

describe("顶部导航在线建议", () => {
  beforeEach(() => {
    suggest.mockReset().mockResolvedValue({ songs: [], albums: [], artists: [], playlists: [] });
    playNow.mockReset().mockResolvedValue(undefined);
    fetchSong.mockReset();
    navigateToArtist.mockReset();
    navigateToAlbum.mockReset();
    navigateToPlaylist.mockReset();
    addSearchHistory.mockReset();
    vi.useFakeTimers();
  });

  it("在线建议读 QM，点开歌曲直接播放，歌手、专辑和歌单用 qqmusic", async () => {
    const song = track("mid-song");
    suggest.mockResolvedValue({
      songs: [song],
      artists: [{ id: "mid-artist", name: "周杰伦" }],
      albums: [{ id: "mid-album", name: "十一月的萧邦", subtitle: "周杰伦" }],
      playlists: [{ id: "88001", name: "夜跑" }],
    });

    const keyword = ref("");
    const close = vi.fn();
    const search = useSearchResults(keyword, close);
    keyword.value = "周杰伦";
    await vi.advanceTimersByTimeAsync(300);
    await nextTick();

    expect(suggest).toHaveBeenCalledWith("周杰伦");

    const items = search.resultSections.value.flatMap((section) => section.items);
    items.find((item) => item.id === "song-mid-song")?.action();
    items.find((item) => item.id === "artist-mid-artist")?.action();
    items.find((item) => item.id === "album-mid-album")?.action();
    items.find((item) => item.id === "playlist-88001")?.action();
    await nextTick();

    expect(playNow).toHaveBeenCalledWith(song);
    expect(fetchSong).not.toHaveBeenCalled();
    expect(navigateToArtist).toHaveBeenCalledWith("周杰伦", {
      source: "qqmusic",
      artistId: "mid-artist",
    });
    expect(navigateToAlbum).toHaveBeenCalledWith("十一月的萧邦", {
      source: "qqmusic",
      albumId: "mid-album",
    });
    expect(navigateToPlaylist).toHaveBeenCalledWith("88001", { source: "qqmusic", name: "夜跑" });
  });

  it("分享链接的歌曲按来源取详情再播放", async () => {
    const song = track("mid-link");
    fetchSong.mockResolvedValue(song);

    const search = useSearchResults(ref(""), vi.fn());
    await search.openResource("song", "mid-link", "qqmusic");

    expect(fetchSong).toHaveBeenCalledWith("mid-link");
    expect(playNow).toHaveBeenCalledWith(song);
  });
});
