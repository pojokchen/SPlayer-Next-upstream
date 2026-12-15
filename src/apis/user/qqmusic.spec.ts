import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/apis/qqmusic", () => ({
  qqmusic: { liked_songs: vi.fn(), song_fav: vi.fn() },
}));

import { qqmusic } from "@/apis/qqmusic";
import { ensureQQMusicSongFans, fetchQQMusicLikedSongs, readQQMusicSongFan } from "./qqmusic";

const liked = vi.mocked(qqmusic.liked_songs);
const fav = vi.mocked(qqmusic.song_fav);

describe("QM 我喜欢页面数据", () => {
  beforeEach(() => liked.mockReset());

  it("把主进程歌曲转成可播放 Track", async () => {
    liked.mockResolvedValue({
      code: 200,
      total: 1,
      hasMore: false,
      songs: [{ id: "42", mid: "mid42", name: "晴天", artist: "周杰伦", duration: 269000 }],
    });

    await expect(fetchQQMusicLikedSongs()).resolves.toEqual([
      expect.objectContaining({
        id: "mid42",
        extId: "42",
        source: "qqmusic",
        title: "晴天",
        duration: 269000,
      }),
    ]);
  });

  it("未登录不返回空列表冒充成功", async () => {
    liked.mockResolvedValue({ code: 301, songs: [], total: 0, hasMore: false });
    await expect(fetchQQMusicLikedSongs()).resolves.toBeNull();
  });

  it("同一歌曲的红心状态只查询一次", async () => {
    fav.mockResolvedValue({ code: 200, fans: { mid42: true } });
    await Promise.all([ensureQQMusicSongFans(["mid42"]), ensureQQMusicSongFans(["mid42"])]);
    expect(readQQMusicSongFan("mid42")).toBe(true);
    expect(fav).toHaveBeenCalledTimes(1);
  });
});
