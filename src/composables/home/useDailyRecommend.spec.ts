import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Track } from "@shared/types/player";

const likedSongs = vi.hoisted(() => vi.fn());
const ensureDaily = vi.hoisted(() => vi.fn());
const getProfile = vi.hoisted(() => vi.fn());

vi.mock("@/apis/user/qqmusic", () => ({
  fetchQQMusicLikedSongs: likedSongs,
}));

vi.mock("@/stores/data", () => ({
  useDataStore: () => ({
    ensureDailyRecommend: ensureDaily,
    getPlatformProfile: getProfile,
  }),
}));

vi.mock("@/stores/user", () => ({
  useUserStore: () => ({
    likedPlaylistTracks: [track("ncm-1", "netease")],
  }),
}));

vi.mock("@/core/player", () => ({
  playFrom: vi.fn(),
  insertManyToQueue: vi.fn(),
}));

vi.mock("vue-i18n", () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

import { useDailyRecommend } from "./useDailyRecommend";

const track = (id: string, source: Track["source"]): Track => ({
  id,
  source,
  title: id,
  artists: [{ id: "a", name: "歌手" }],
  duration: 1000,
});

describe("首页 hero 我喜欢", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.stubGlobal("window", {
      api: {
        library: {
          getRandomTracks: vi.fn().mockResolvedValue({ success: true, data: [] }),
        },
      },
    });
    ensureDaily.mockResolvedValue([]);
    getProfile.mockReturnValue(null);
    likedSongs.mockResolvedValue(null);
    vi.spyOn(Math, "random").mockReturnValue(0);
  });

  it("展示 QM 我喜欢，不读 NCM 喜欢列表", async () => {
    getProfile.mockReturnValue({ userId: "qm" });
    likedSongs.mockResolvedValue([track("qm-1", "qqmusic")]);

    const hero = useDailyRecommend();
    await hero.load();

    expect(hero.hero.value?.kind).toBe("liked");
    expect(hero.previewTracks.value.map(({ id }) => id)).toEqual(["qm-1"]);
  });

  it("QM 我喜欢未登录时不展示喜欢来源", async () => {
    const hero = useDailyRecommend();
    await hero.load();

    expect(hero.hero.value).toBeNull();
  });
});
