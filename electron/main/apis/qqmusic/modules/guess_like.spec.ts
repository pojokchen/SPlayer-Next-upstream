import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../core/request", () => ({
  qmRequest: vi.fn(),
  getQQMusicCookies: vi.fn(() => ({})),
}));

import { getQQMusicCookies, qmRequest } from "../core/request";
import guessLike from "./guess_like";

const request = vi.mocked(qmRequest);
const cookies = vi.mocked(getQQMusicCookies);

describe("QM 猜你喜欢", () => {
  beforeEach(() => {
    request.mockReset();
    cookies.mockReset().mockReturnValue({ euin: "enc-uin" });
  });

  it("按固定电台参数取 tracks，收成歌曲", async () => {
    request.mockResolvedValueOnce({
      tracks: [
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

    await expect(guessLike({})).resolves.toEqual({
      code: 200,
      songs: [
        expect.objectContaining({
          id: "42",
          mid: "mid42",
          name: "晴天",
          duration: 269000,
        }),
      ],
    });
    expect(request).toHaveBeenCalledExactlyOnceWith(
      "music.radioProxy.MbTrackRadioSvr",
      "get_radio_track",
      { id: 99, num: 5, from: 0, scene: 0, song_ids: [] },
      { auth: true },
    );
  });

  it("没有歌曲时返回空列表", async () => {
    request.mockResolvedValueOnce({});

    await expect(guessLike({})).resolves.toEqual({ code: 200, songs: [] });
  });

  it("没有加密 UIN 时不发请求", async () => {
    cookies.mockReturnValue({});

    await expect(guessLike({})).resolves.toEqual({ code: 301, songs: [] });
    expect(request).not.toHaveBeenCalled();
  });
});
