import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/apis/qqmusic", () => ({
  qqmusic: { daily_songs: vi.fn() },
}));

import { qqmusic } from "@/apis/qqmusic";
import { fetchQQMusicDailySongs } from "./qqmusic";

const daily = vi.mocked(qqmusic.daily_songs);

describe("QM 每日 30 首", () => {
  beforeEach(() => {
    daily.mockReset();
  });

  it("未登录返回 null", async () => {
    daily.mockResolvedValue({ code: 301, songs: [] });
    await expect(fetchQQMusicDailySongs()).resolves.toBeNull();
  });

  it("已登录把歌曲收成 Track", async () => {
    daily.mockResolvedValue({
      code: 200,
      songs: [{ id: "42", mid: "mid42", name: "晴天", duration: 269000, album: "叶惠美" }],
    });

    const tracks = await fetchQQMusicDailySongs();

    expect(tracks).toEqual([
      expect.objectContaining({ id: "mid42", source: "qqmusic", title: "晴天" }),
    ]);
  });

  it("业务码不是 200 时抛错", async () => {
    daily.mockResolvedValue({ code: 500, songs: [] });
    await expect(fetchQQMusicDailySongs()).rejects.toThrow("500");
  });
});
