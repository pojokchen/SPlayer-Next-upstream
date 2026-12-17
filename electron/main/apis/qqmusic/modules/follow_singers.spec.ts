import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../core/request", () => ({
  getQQMusicCookies: vi.fn(),
  qmRequest: vi.fn(),
}));

import { getQQMusicCookies, qmRequest } from "../core/request";
import followSingers from "./follow_singers";

const cookies = vi.mocked(getQQMusicCookies);
const request = vi.mocked(qmRequest);

describe("QM 关注歌手", () => {
  beforeEach(() => {
    cookies.mockReset();
    request.mockReset();
  });

  it("按歌手 MID 归一，没有 MID 的条目丢掉", async () => {
    cookies.mockReturnValue({ euin: "enc-uin" });
    request.mockResolvedValueOnce({
      List: [
        { MID: "singer-mid", Name: "周杰伦", AvatarUrl: "https://example/avatar.jpg" },
        { Name: "没有 MID" },
      ],
      HasMore: 0,
    });

    await expect(followSingers({})).resolves.toEqual({
      code: 200,
      hasMore: false,
      artists: [{ id: "singer-mid", name: "周杰伦", avatar: "https://example/avatar.jpg" }],
    });
    expect(request).toHaveBeenCalledWith(
      "music.concern.RelationList",
      "GetFollowSingerList",
      { HostUin: "enc-uin", From: 0, Size: 100 },
      { auth: true },
    );
  });

  it("按 From 翻到没有下一页", async () => {
    cookies.mockReturnValue({ euin: "enc-uin" });
    request
      .mockResolvedValueOnce({
        List: [{ MID: "s1", Name: "第一页" }],
        HasMore: 1,
      })
      .mockResolvedValueOnce({
        List: [{ MID: "s2", Name: "第二页" }],
        HasMore: false,
      });

    await expect(followSingers({})).resolves.toMatchObject({
      code: 200,
      hasMore: false,
      artists: [expect.objectContaining({ id: "s1" }), expect.objectContaining({ id: "s2" })],
    });
    expect(request).toHaveBeenNthCalledWith(
      2,
      "music.concern.RelationList",
      "GetFollowSingerList",
      { HostUin: "enc-uin", From: 100, Size: 100 },
      { auth: true },
    );
  });

  it("没有加密 UIN 时不发请求", async () => {
    cookies.mockReturnValue({});
    await expect(followSingers({})).resolves.toEqual({ code: 301, artists: [], hasMore: false });
    expect(request).not.toHaveBeenCalled();
  });
});
