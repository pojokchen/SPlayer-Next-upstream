import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/apis/qqmusic", () => ({
  qqmusic: { search: vi.fn() },
}));

import { qqmusic } from "@/apis/qqmusic";
import { getQQMusicSearchSuggest } from "./qqmusicSuggest";

const search = vi.mocked(qqmusic.search);

describe("QM 顶部导航搜索建议", () => {
  beforeEach(() => {
    search.mockReset();
  });

  it("四类各取一页，没有 MID 的歌曲丢掉，点开用的是 MID", async () => {
    search.mockImplementation(async (params) => {
      if (params?.type === 0) {
        return {
          songs: [
            {
              id: "42",
              mid: "mid42",
              name: "晴天",
              artist: "周杰伦",
              album: "叶惠美",
              duration: 269000,
            },
            { id: "7", name: "没有 MID", artist: "", duration: 1 },
          ],
        };
      }
      if (params?.type === 8) return { albums: [{ id: "al1", name: "叶惠美", artist: "周杰伦" }] };
      if (params?.type === 9) return { artists: [{ id: "ar1", name: "周杰伦" }] };
      return { playlists: [{ id: "88001", name: "夜跑", creator: "小明" }] };
    });

    const result = await getQQMusicSearchSuggest(" 周杰伦 ");

    expect(search).toHaveBeenCalledWith({ keywords: "周杰伦", type: 0, page: 1, limit: 5 });
    expect(search).toHaveBeenCalledWith({ keywords: "周杰伦", type: 8, page: 1, limit: 5 });
    expect(search).toHaveBeenCalledWith({ keywords: "周杰伦", type: 9, page: 1, limit: 5 });
    expect(search).toHaveBeenCalledWith({ keywords: "周杰伦", type: 2, page: 1, limit: 5 });
    expect(result.songs.map((song) => song.id)).toEqual(["mid42"]);
    expect(result.songs[0]).toEqual(expect.objectContaining({ source: "qqmusic", title: "晴天" }));
    expect(result.albums).toEqual([{ id: "al1", name: "叶惠美", subtitle: "周杰伦" }]);
    expect(result.artists).toEqual([{ id: "ar1", name: "周杰伦" }]);
    expect(result.playlists).toEqual([{ id: "88001", name: "夜跑", subtitle: "小明" }]);
  });

  it("关键词为空时不请求", async () => {
    await expect(getQQMusicSearchSuggest("  ")).resolves.toEqual({
      songs: [],
      albums: [],
      artists: [],
      playlists: [],
    });
    expect(search).not.toHaveBeenCalled();
  });
});
