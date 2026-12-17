import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../core/request", () => ({
  getQQMusicCookies: vi.fn(),
  qmRequest: vi.fn(),
}));

import { getQQMusicCookies, qmRequest } from "../core/request";
import favAlbums from "./fav_albums";

const cookies = vi.mocked(getQQMusicCookies);
const request = vi.mocked(qmRequest);

describe("QM 收藏专辑", () => {
  beforeEach(() => {
    cookies.mockReset();
    request.mockReset();
  });

  it("按专辑 MID 归一，没有 MID 的条目丢掉", async () => {
    cookies.mockReturnValue({ euin: "enc-uin" });
    request.mockResolvedValueOnce({
      v_list: [
        {
          mid: "album-mid",
          name: "夜曲",
          songnum: 12,
          v_singer: [{ name: "周杰伦" }, { name: "方文山" }],
        },
        { id: 9, name: "没有 MID" },
      ],
      hasmore: 0,
    });

    await expect(favAlbums({})).resolves.toEqual({
      code: 200,
      hasMore: false,
      albums: [{ id: "album-mid", name: "夜曲", artist: "周杰伦 / 方文山", trackCount: 12 }],
    });
    expect(request).toHaveBeenCalledWith(
      "music.musicasset.AlbumFavRead",
      "CgiGetAlbumFavInfo",
      { euin: "enc-uin", offset: 0, size: 100 },
      { auth: true },
    );
  });

  it("按 offset 翻到没有下一页", async () => {
    cookies.mockReturnValue({ euin: "enc-uin" });
    request
      .mockResolvedValueOnce({
        v_list: [{ mid: "a1", name: "第一页" }],
        hasmore: 1,
      })
      .mockResolvedValueOnce({
        v_list: [{ mid: "a2", name: "第二页" }],
        hasmore: 0,
      });

    await expect(favAlbums({})).resolves.toMatchObject({
      code: 200,
      hasMore: false,
      albums: [expect.objectContaining({ id: "a1" }), expect.objectContaining({ id: "a2" })],
    });
    expect(request).toHaveBeenNthCalledWith(
      2,
      "music.musicasset.AlbumFavRead",
      "CgiGetAlbumFavInfo",
      { euin: "enc-uin", offset: 100, size: 100 },
      { auth: true },
    );
  });

  it("没有加密 UIN 时不发请求", async () => {
    cookies.mockReturnValue({});
    await expect(favAlbums({})).resolves.toEqual({ code: 301, albums: [], hasMore: false });
    expect(request).not.toHaveBeenCalled();
  });
});
