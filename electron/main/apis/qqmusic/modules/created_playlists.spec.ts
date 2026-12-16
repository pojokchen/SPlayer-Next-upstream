import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../core/request", () => ({ getQQMusicUin: vi.fn(), qmRequest: vi.fn() }));

import { getQQMusicUin, qmRequest } from "../core/request";
import createdPlaylists from "./created_playlists";

const uin = vi.mocked(getQQMusicUin);
const request = vi.mocked(qmRequest);

describe("QM 自建歌单", () => {
  beforeEach(() => {
    uin.mockReset();
    request.mockReset();
  });

  it("用当前账号读取并过滤系统目录", async () => {
    uin.mockReturnValue("123456");
    request.mockResolvedValueOnce({
      v_playlist: [
        { tid: 9, dirid: 201, dirName: "我喜欢", picurl: "liked.jpg", songnum: 3 },
        { tid: 42, dirid: 301, dirName: "通勤", picurl: "cover.jpg", songnum: 8, nick: "周杰伦" },
      ],
    });

    await expect(createdPlaylists({})).resolves.toEqual({
      code: 200,
      playlists: [
        { id: "42", dirid: 301, name: "通勤", cover: "cover.jpg", trackCount: 8, owner: "周杰伦" },
      ],
    });
    expect(request).toHaveBeenCalledWith(
      "music.musicasset.PlaylistBaseRead",
      "GetPlaylistByUin",
      { uin: "123456" },
      { auth: true },
    );
  });

  it("未登录不发请求", async () => {
    uin.mockReturnValue("0");
    await expect(createdPlaylists({})).resolves.toEqual({ code: 301, playlists: [] });
    expect(request).not.toHaveBeenCalled();
  });
});
