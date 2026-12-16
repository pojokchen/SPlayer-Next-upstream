import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../core/request", () => ({
  getQQMusicCookies: vi.fn(),
  qmRequest: vi.fn(),
}));

import { getQQMusicCookies, qmRequest } from "../core/request";
import favPlaylists from "./fav_playlists";

const cookies = vi.mocked(getQQMusicCookies);
const request = vi.mocked(qmRequest);

describe("QM 收藏歌单", () => {
  beforeEach(() => {
    cookies.mockReset();
    request.mockReset();
  });

  it("读取收藏歌单并按歌单 ID 归一", async () => {
    cookies.mockReturnValue({ euin: "enc-uin" });
    request.mockResolvedValueOnce({
      v_list: [
        { tid: 88, dirid: 12, dissname: "精选", logo: "cover.jpg", songnum: 20, nickname: "别人" },
      ],
      hasmore: 0,
    });

    await expect(favPlaylists({})).resolves.toEqual({
      code: 200,
      hasMore: false,
      playlists: [
        { id: "88", dirid: 12, name: "精选", cover: "cover.jpg", trackCount: 20, owner: "别人" },
      ],
    });
    expect(request).toHaveBeenCalledWith(
      "music.musicasset.PlaylistFavRead",
      "CgiGetPlaylistFavInfo",
      { uin: "enc-uin", offset: 0, size: 100 },
      { auth: true },
    );
  });

  it("没有加密 UIN 时不发请求", async () => {
    cookies.mockReturnValue({});
    await expect(favPlaylists({})).resolves.toEqual({
      code: 301,
      playlists: [],
      hasMore: false,
    });
    expect(request).not.toHaveBeenCalled();
  });
});
