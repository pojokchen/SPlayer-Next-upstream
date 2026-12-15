import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../core/request", () => ({
  qmRequest: vi.fn(),
  getQQMusicCookies: vi.fn(() => ({})),
}));

import { getQQMusicCookies, qmRequest } from "../core/request";
import likedSongs from "./liked_songs";

const request = vi.mocked(qmRequest);
const cookies = vi.mocked(getQQMusicCookies);

describe("QM 我喜欢", () => {
  beforeEach(() => {
    request.mockReset();
    cookies.mockReset().mockReturnValue({});
  });

  it("读取系统目录 201，优先用调用方传入的加密 UIN", async () => {
    request.mockResolvedValueOnce({
      total_song_num: 2,
      hasmore: 0,
      songlist: [
        {
          id: 42,
          mid: "mid42",
          name: "晴天",
          interval: 269,
          singer: [{ mid: "singer", name: "周杰伦" }],
          album: { mid: "album", name: "叶惠美" },
        },
      ],
    });

    await expect(likedSongs({ euin: "encrypted-uin" })).resolves.toEqual({
      code: 200,
      total: 2,
      hasMore: false,
      songs: [
        expect.objectContaining({
          id: "42",
          mid: "mid42",
          name: "晴天",
          duration: 269000,
          album: "叶惠美",
          albumMid: "album",
        }),
      ],
    });
    expect(request).toHaveBeenCalledWith(
      "music.srfDissInfo.DissInfo",
      "CgiGetDiss",
      expect.objectContaining({
        disstid: 0,
        dirid: 201,
        enc_host_uin: "encrypted-uin",
        song_begin: 0,
        song_num: 300,
      }),
      { auth: true },
    );
  });

  it("调用方没传时使用会话里的加密 UIN", async () => {
    cookies.mockReturnValue({ euin: "session-uin" });
    request.mockResolvedValueOnce({ songlist: [] });

    await likedSongs({});

    expect(request).toHaveBeenCalledWith(
      "music.srfDissInfo.DissInfo",
      "CgiGetDiss",
      expect.objectContaining({ enc_host_uin: "session-uin", dirid: 201 }),
      { auth: true },
    );
  });

  it("没有加密 UIN 时不发请求", async () => {
    await expect(likedSongs({})).resolves.toEqual({
      code: 301,
      songs: [],
      total: 0,
      hasMore: false,
    });
    expect(request).not.toHaveBeenCalled();
  });
});
