import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/apis/qqmusic", () => ({
  qqmusic: {
    fav_albums: vi.fn(),
    follow_singers: vi.fn(),
  },
}));

import { qqmusic } from "@/apis/qqmusic";
import { fetchQQMusicFavAlbums, fetchQQMusicFollowSingers } from "./favorites";

const albums = vi.mocked(qqmusic.fav_albums);
const singers = vi.mocked(qqmusic.follow_singers);

describe("QM 收藏专辑和关注歌手", () => {
  beforeEach(() => {
    albums.mockReset();
    singers.mockReset();
  });

  it("未登录的收藏专辑返回 null", async () => {
    albums.mockResolvedValue({ code: 301, albums: [] });
    await expect(fetchQQMusicFavAlbums()).resolves.toBeNull();
  });

  it("收藏专辑读取失败时抛错", async () => {
    albums.mockResolvedValue({ code: 500, albums: [] });
    await expect(fetchQQMusicFavAlbums()).rejects.toThrow("500");
  });

  it("未登录的关注歌手返回 null", async () => {
    singers.mockResolvedValue({ code: 301, artists: [] });
    await expect(fetchQQMusicFollowSingers()).resolves.toBeNull();
  });

  it("关注歌手读取失败时抛错", async () => {
    singers.mockResolvedValue({ code: 500, artists: [] });
    await expect(fetchQQMusicFollowSingers()).rejects.toThrow("500");
  });
});
