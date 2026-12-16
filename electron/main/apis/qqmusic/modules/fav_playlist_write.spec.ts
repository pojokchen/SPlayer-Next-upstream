import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../core/request", () => ({ getQQMusicCookies: vi.fn(), qmSignedRequest: vi.fn() }));

import { getQQMusicCookies, qmSignedRequest } from "../core/request";
import favPlaylistWrite from "./fav_playlist_write";

const cookies = vi.mocked(getQQMusicCookies);
const request = vi.mocked(qmSignedRequest);

describe("QM 收藏歌单写入", () => {
  beforeEach(() => {
    cookies.mockReset();
    request.mockReset();
  });

  it("收藏和取消收藏使用数字歌单 ID", async () => {
    cookies.mockReturnValue({ euin: "enc-uin" });
    request.mockResolvedValue({ result: 0, v_failedPlaylistId: [] });

    await expect(favPlaylistWrite({ action: "fav", id: "88" })).resolves.toEqual({ code: 200 });
    await expect(favPlaylistWrite({ action: "unfav", id: 88 })).resolves.toEqual({ code: 200 });
    expect(request).toHaveBeenNthCalledWith(1, "music.musicasset.PlaylistFavWrite", "FavPlaylist", {
      uin: "enc-uin",
      v_playlistId: [88],
    });
    expect(request).toHaveBeenNthCalledWith(
      2,
      "music.musicasset.PlaylistFavWrite",
      "CancelFavPlaylist",
      { uin: "enc-uin", v_playlistId: [88] },
    );
  });

  it("没有加密 UIN 时不发请求", async () => {
    cookies.mockReturnValue({});
    await expect(favPlaylistWrite({ action: "fav", id: 88 })).resolves.toEqual({ code: 301 });
    expect(request).not.toHaveBeenCalled();
  });
});
