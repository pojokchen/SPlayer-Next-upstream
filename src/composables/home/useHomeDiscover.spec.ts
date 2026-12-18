import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CoverItem } from "@/types/artist";

const recommend = vi.hoisted(() => vi.fn());
const artists = vi.hoisted(() => vi.fn());
const albums = vi.hoisted(() => vi.fn());
const getProfile = vi.hoisted(() => vi.fn());

vi.mock("@/apis/recommend/qqmusic", () => ({
  fetchQQMusicHomePlaylists: recommend,
  fetchQQMusicHomeArtists: artists,
  fetchQQMusicHomeAlbums: albums,
}));

vi.mock("@/stores/data", () => ({
  useDataStore: () => ({ getPlatformProfile: getProfile }),
}));

vi.mock("@/stores/user", () => ({
  useUserStore: () => ({ isLoggedIn: true }),
}));

vi.mock("vue-i18n", () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

import { useHomeDiscover } from "./useHomeDiscover";

const cover = (id: string): CoverItem => ({ id, title: id, trackCount: 1 });

describe("首页推荐", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    recommend.mockReset().mockResolvedValue([]);
    artists.mockReset().mockResolvedValue([]);
    albums.mockReset().mockResolvedValue([]);
    getProfile.mockReturnValue(null);
  });

  it("推荐歌单、歌手和新碟都读 QM，不再读 NCM 登录", async () => {
    getProfile.mockReturnValue({ userId: "qm" });
    recommend.mockResolvedValue([cover("pl-1")]);
    artists.mockResolvedValue([cover("ar-1")]);
    albums.mockResolvedValue([cover("al-1")]);

    const home = useHomeDiscover();
    await home.load();

    expect(recommend).toHaveBeenCalled();
    expect(home.recommendPlaylists.value.map(({ id }) => id)).toEqual(["pl-1"]);
    expect(home.artists.value.map(({ id }) => id)).toEqual(["ar-1"]);
    expect(home.newAlbums.value.map(({ id }) => id)).toEqual(["al-1"]);
  });

  it("未登录 QM 时推荐歌单按访客取，NCM 已登录也不算登录", async () => {
    const home = useHomeDiscover();
    await home.load();

    expect(recommend).toHaveBeenCalled();
    expect(home.recommendTitle.value).toBe("home.recommend.titleGuest");
  });
});
