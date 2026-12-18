import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../core/request", () => ({
  qmRequest: vi.fn(),
  getQQMusicCookies: vi.fn(() => ({})),
  getQQMusicUin: vi.fn(() => "0"),
}));

vi.mock("./song_list", () => ({ default: vi.fn() }));

import { getQQMusicCookies, getQQMusicUin, qmRequest } from "../core/request";
import likedSongs from "./liked_songs";
import songList from "./song_list";

const request = vi.mocked(qmRequest);
const cookies = vi.mocked(getQQMusicCookies);
const uin = vi.mocked(getQQMusicUin);
const detail = vi.mocked(songList);

describe("QM 我喜欢", () => {
  beforeEach(() => {
    request.mockReset();
    cookies.mockReset().mockReturnValue({});
    uin.mockReset().mockReturnValue("0");
    detail.mockReset();
  });

  it("列表里没有 dirid 201 时不拉歌曲", async () => {
    uin.mockReturnValue("123456");
    cookies.mockReturnValue({ euin: "session-uin" });
    request.mockResolvedValueOnce({ v_playlist: [{ tid: 42, dirid: 301 }] });

    await expect(likedSongs({})).resolves.toEqual({
      code: 200,
      songs: [],
      total: 0,
      hasMore: false,
    });
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("先从自建歌单取出 dirid 201 的数字 ID，再走歌单详情", async () => {
    uin.mockReturnValue("123456");
    cookies.mockReturnValue({ euin: "session-uin" });
    request.mockResolvedValueOnce({
      v_playlist: [{ tid: 88001, dirid: 201, dirName: "我喜欢" }],
    });
    detail.mockResolvedValueOnce({
      code: 200,
      total: 1,
      songs: [{ id: "42", mid: "mid42", name: "晴天", duration: 269000 }],
    });

    await expect(likedSongs({})).resolves.toEqual(
      expect.objectContaining({
        code: 200,
        songs: [expect.objectContaining({ id: "42", mid: "mid42" })],
      }),
    );
    expect(detail).toHaveBeenCalledWith({ id: 88001 });
  });

  it("列表用 id 而不是 tid 时也能打开歌单", async () => {
    uin.mockReturnValue("123456");
    cookies.mockReturnValue({ euin: "session-uin" });
    request.mockResolvedValueOnce({ v_playlist: [{ id: 77002, dirId: 201 }] });
    detail.mockResolvedValueOnce({ code: 200, total: 0, songs: [] });

    await likedSongs({});

    expect(detail).toHaveBeenCalledWith({ id: 77002 });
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
