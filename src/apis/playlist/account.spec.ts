import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/apis/qqmusic", () => ({
  qqmusic: {
    created_playlists: vi.fn(),
    fav_playlists: vi.fn(),
    playlist_write: vi.fn(),
  },
}));

import { qqmusic } from "@/apis/qqmusic";
import {
  createQQMusicPlaylist,
  fetchQQMusicCreatedPlaylists,
  fetchQQMusicFavPlaylists,
} from "./account";

const created = vi.mocked(qqmusic.created_playlists);
const fav = vi.mocked(qqmusic.fav_playlists);
const write = vi.mocked(qqmusic.playlist_write);

describe("QM 账号歌单", () => {
  beforeEach(() => {
    created.mockReset();
    fav.mockReset();
    write.mockReset();
  });

  it("未登录的自建歌单返回 null", async () => {
    created.mockResolvedValue({ code: 301, playlists: [] });
    await expect(fetchQQMusicCreatedPlaylists()).resolves.toBeNull();
  });

  it("创建成功返回带目录 ID 的歌单", async () => {
    write.mockResolvedValue({ code: 200, playlist: { id: "42", dirid: 301, name: "通勤" } });
    await expect(createQQMusicPlaylist("通勤")).resolves.toEqual({
      id: "42",
      dirid: 301,
      name: "通勤",
    });
  });

  it("移出歌曲走删除动作", async () => {
    write.mockResolvedValue({ code: 200, count: 1 });
    const { removeQQMusicPlaylistSongs } = await import("./account");
    await expect(removeQQMusicPlaylistSongs(301, 42, ["42"])).resolves.toBe(1);
    expect(write).toHaveBeenCalledWith(
      expect.objectContaining({ action: "remove", dirid: 301, tid: 42, songIds: ["42"] }),
    );
  });

  it("收藏歌单读取失败时抛错", async () => {
    fav.mockResolvedValue({ code: 500, playlists: [] });
    await expect(fetchQQMusicFavPlaylists()).rejects.toThrow("500");
  });
});
