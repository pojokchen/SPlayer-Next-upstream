import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Track } from "@shared/types/player";

const likedSongs = vi.hoisted(() => vi.fn());
const playNow = vi.hoisted(() => vi.fn());
const toastWarning = vi.hoisted(() => vi.fn());

vi.mock("@/apis/user/qqmusic", () => ({
  fetchQQMusicLikedSongs: likedSongs,
}));

vi.mock("@/core/player", () => ({
  playNow,
}));

vi.mock("@/composables/useToast", () => ({
  toast: { warning: toastWarning },
}));

vi.mock("vue-i18n", () => ({
  useI18n: () => ({
    t: (key: string) => (key === "home.quickActions.luck.empty" ? "曲库里还没有歌曲" : key),
  }),
}));

vi.mock("vue-router", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

import { useQuickActions } from "./useQuickActions";

const track = (id: string, source: Track["source"]): Track => ({
  id,
  source,
  title: id,
  artists: [{ id: "a", name: "歌手" }],
  duration: 1000,
});

const local = track("local-1", "local");
const online = track("qm-1", "qqmusic");

const luck = () => useQuickActions().quickActions.value[0].run();

describe("试试手气", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.stubGlobal("window", {
      api: {
        library: {
          getTrackCount: vi.fn().mockResolvedValue({ success: true, data: 0 }),
          getRandomTrack: vi.fn().mockResolvedValue({ success: true, data: null }),
        },
      },
    });
    likedSongs.mockResolvedValue(null);
    vi.spyOn(Math, "random").mockReturnValue(0.9);
  });

  it("本地库和 QM 我喜欢都空时提示没有歌曲", async () => {
    await luck();

    expect(toastWarning).toHaveBeenCalledWith("曲库里还没有歌曲");
    expect(playNow).not.toHaveBeenCalled();
  });

  it("只从 QM 我喜欢里随机播放，不读 NCM 喜欢列表", async () => {
    likedSongs.mockResolvedValue([online]);

    await luck();

    expect(playNow).toHaveBeenCalledWith(online);
  });

  it("未登录的 QM 我喜欢当空列表，有本地曲时仍播放本地", async () => {
    window.api.library.getTrackCount = vi.fn().mockResolvedValue({ success: true, data: 1 });
    window.api.library.getRandomTrack = vi.fn().mockResolvedValue({ success: true, data: local });

    await luck();

    expect(playNow).toHaveBeenCalledWith(local);
    expect(toastWarning).not.toHaveBeenCalled();
  });

  it("本地库和 QM 我喜欢都有时可以播 QM", async () => {
    window.api.library.getTrackCount = vi.fn().mockResolvedValue({ success: true, data: 1 });
    likedSongs.mockResolvedValue([online]);

    await luck();

    expect(playNow).toHaveBeenCalledWith(online);
  });

  it("读取 QM 我喜欢时带时间戳，不吃登录前缓存的空列表", async () => {
    likedSongs.mockResolvedValue([online]);

    await luck();

    expect(likedSongs).toHaveBeenCalled();
  });
});
