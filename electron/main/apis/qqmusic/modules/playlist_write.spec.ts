import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../core/request", () => ({ qmSignedRequest: vi.fn() }));

import { qmSignedRequest } from "../core/request";
import playlistWrite from "./playlist_write";

const request = vi.mocked(qmSignedRequest);

describe("QM 自建歌单写入", () => {
  beforeEach(() => request.mockReset());

  it("按名称创建歌单", async () => {
    request.mockResolvedValueOnce({ retCode: 0, result: { tid: 42, dirId: 301, dirName: "通勤" } });

    await expect(playlistWrite({ action: "create", name: "通勤" })).resolves.toEqual({
      code: 200,
      playlist: { id: "42", dirid: 301, name: "通勤" },
    });
    expect(request).toHaveBeenCalledWith("music.musicasset.PlaylistBaseWrite", "AddPlaylist", {
      dirName: "通勤",
    });
  });

  it("删除普通歌单", async () => {
    request.mockResolvedValueOnce({ retCode: 0, result: { dirId: 301 } });

    await expect(playlistWrite({ action: "delete", dirid: 301 })).resolves.toEqual({
      code: 200,
      dirid: 301,
    });
    expect(request).toHaveBeenCalledWith("music.musicasset.PlaylistBaseWrite", "DelPlaylist", {
      dirId: 301,
    });
  });

  it("系统目录不发删除请求", async () => {
    await expect(playlistWrite({ action: "delete", dirid: 201 })).resolves.toEqual({ code: 400 });
    await expect(playlistWrite({ action: "delete", dirid: 206 })).resolves.toEqual({ code: 400 });
    expect(request).not.toHaveBeenCalled();
  });

  it("按目录 ID 和数字歌曲 ID 加入歌曲", async () => {
    request.mockResolvedValueOnce({ retCode: 0 });

    await expect(
      playlistWrite({ action: "add", dirid: 301, tid: 42, songIds: ["42", 7] }),
    ).resolves.toEqual({ code: 200, count: 2 });
    expect(request).toHaveBeenCalledWith("music.musicasset.PlaylistDetailWrite", "AddSonglist", {
      dirId: 301,
      tid: 42,
      bFmtUtf8: true,
      v_songInfo: [
        { songId: 42, songType: 0 },
        { songId: 7, songType: 0 },
      ],
    });
  });

  it("加入系统目录时不发请求", async () => {
    await expect(playlistWrite({ action: "add", dirid: 201, songIds: [42] })).resolves.toEqual({
      code: 400,
      count: 0,
    });
    expect(request).not.toHaveBeenCalled();
  });

  it("按目录 ID 和数字歌曲 ID 移出歌曲", async () => {
    request.mockResolvedValueOnce({ retCode: 0 });

    await expect(
      playlistWrite({ action: "remove", dirid: 301, tid: 42, songIds: ["42", 7] }),
    ).resolves.toEqual({ code: 200, count: 2 });
    expect(request).toHaveBeenCalledWith("music.musicasset.PlaylistDetailWrite", "DelSonglist", {
      dirId: 301,
      tid: 42,
      bFmtUtf8: true,
      v_songInfo: [
        { songId: 42, songType: 0 },
        { songId: 7, songType: 0 },
      ],
    });
  });

  it("从系统目录移出歌曲时不发请求", async () => {
    await expect(playlistWrite({ action: "remove", dirid: 201, songIds: [42] })).resolves.toEqual({
      code: 400,
      count: 0,
    });
    expect(request).not.toHaveBeenCalled();
  });
});
