import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../core/request", () => ({ qmRequest: vi.fn() }));

import { qmRequest } from "../core/request";
import songFav from "./song_fav";

const request = vi.mocked(qmRequest);

describe("QM 红心状态", () => {
  beforeEach(() => request.mockReset());

  it("按歌曲 MID 返回是否已红心", async () => {
    request.mockResolvedValueOnce({
      m_fan: { mid42: { bFan: true }, mid7: { bFan: false } },
    });

    await expect(songFav({ mids: ["mid42", "mid7"] })).resolves.toEqual({
      code: 200,
      fans: { mid42: true, mid7: false },
    });
    expect(request).toHaveBeenCalledWith(
      "music.musicasset.SongFavRead",
      "IsSongFanByMid",
      { v_songMid: ["mid42", "mid7"] },
      { auth: true },
    );
  });

  it("没有歌曲时不发请求", async () => {
    await expect(songFav({})).resolves.toEqual({ code: 200, fans: {} });
    expect(request).not.toHaveBeenCalled();
  });
});
