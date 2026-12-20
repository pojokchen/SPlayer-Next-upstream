import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../core/request", () => ({ qmSignedRequest: vi.fn() }));

import { qmSignedRequest } from "../core/request";
import songLike from "./song_like";

const request = vi.mocked(qmSignedRequest);

describe("QM 红心写入", () => {
  beforeEach(() => request.mockReset());

  it("用数字歌曲 ID 加入我喜欢", async () => {
    request.mockResolvedValueOnce({ retCode: 0 });

    await expect(songLike({ songId: "42", like: true, tid: 88 })).resolves.toEqual({
      code: 200,
      liked: true,
    });
    expect(request).toHaveBeenCalledWith("music.musicasset.PlaylistDetailWrite", "AddSonglist", {
      dirId: 201,
      tid: 88,
      bFmtUtf8: true,
      v_songInfo: [{ songId: 42, songType: 0 }],
    });
  });

  it("取消红心走删除接口", async () => {
    request.mockResolvedValueOnce({ retCode: 0 });

    await expect(songLike({ songId: 7, like: false, tid: 88 })).resolves.toEqual({
      code: 200,
      liked: false,
    });
    expect(request).toHaveBeenCalledWith("music.musicasset.PlaylistDetailWrite", "DelSonglist", {
      dirId: 201,
      tid: 88,
      bFmtUtf8: true,
      v_songInfo: [{ songId: 7, songType: 0 }],
    });
  });

  it("没有数字歌曲 ID 时不发请求", async () => {
    await expect(songLike({ songId: "mid42", like: true })).resolves.toEqual({
      code: 400,
      liked: false,
    });
    expect(request).not.toHaveBeenCalled();
  });
});
