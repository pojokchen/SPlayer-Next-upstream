import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../core/request", () => ({
  qmRequest: vi.fn(),
  getQQMusicCookies: vi.fn(() => ({})),
}));

import { getQQMusicCookies, qmRequest } from "../core/request";
import dailySongs from "./daily_songs";

const request = vi.mocked(qmRequest);
const cookies = vi.mocked(getQQMusicCookies);

/** 上海当天 12:00 的 Unix 秒 */
const shanghaiNoon = (): number => {
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return Math.floor(new Date(`${date}T12:00:00+08:00`).getTime() / 1000);
};

const feed = (cards: unknown[]) => ({
  v_shelf: [{ v_niche: [{ v_card: cards }] }],
});

describe("QM 每日 30 首", () => {
  beforeEach(() => {
    request.mockReset();
    cookies.mockReset().mockReturnValue({ euin: "enc-uin" });
  });

  it("只收唯一的 subtype 510，且时间是上海当天，再按歌单 ID 取歌", async () => {
    request.mockResolvedValueOnce(
      feed([
        { id: "not-daily", subtype: 513, time: shanghaiNoon() },
        { id: "88001", subtype: 510, time: shanghaiNoon() },
      ]),
    );
    request.mockResolvedValueOnce({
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

    await expect(dailySongs({})).resolves.toEqual({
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
    expect(request).toHaveBeenNthCalledWith(
      1,
      "music.recommend.RecommendFeed",
      "get_recommend_feed",
      expect.objectContaining({ direction: 0, page: 1, v_cache: [], v_uniq: [], s_num: 0 }),
      { auth: true },
    );
    expect(request).toHaveBeenNthCalledWith(
      2,
      "music.srfDissInfo.DissInfo",
      "CgiGetDiss",
      expect.objectContaining({
        disstid: 88001,
        dirid: 0,
        enc_host_uin: "enc-uin",
        song_begin: 0,
        song_num: 30,
      }),
      { auth: true },
    );
  });

  it("没有当天卡片时不取歌", async () => {
    request.mockResolvedValueOnce(
      feed([{ id: "88001", subtype: 510, time: shanghaiNoon() - 24 * 3600 }]),
    );

    await expect(dailySongs({})).resolves.toEqual({ code: 200, songs: [] });
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("当天卡片不唯一时不取歌", async () => {
    request.mockResolvedValueOnce(
      feed([
        { id: "88001", subtype: 510, time: shanghaiNoon() },
        { id: "88002", subtype: 510, time: shanghaiNoon() },
      ]),
    );

    await expect(dailySongs({})).resolves.toEqual({ code: 200, songs: [] });
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("没有加密 UIN 时不发请求", async () => {
    cookies.mockReturnValue({});

    await expect(dailySongs({})).resolves.toEqual({ code: 301, songs: [] });
    expect(request).not.toHaveBeenCalled();
  });
});
