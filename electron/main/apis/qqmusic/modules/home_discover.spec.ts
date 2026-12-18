import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../core/request", () => ({
  qmRequest: vi.fn(),
}));

import { qmRequest } from "../core/request";
import homePlaylists from "./home_playlists";
import homeArtists from "./home_artists";
import homeAlbums from "./home_albums";

const request = vi.mocked(qmRequest);

describe("QM 首页推荐", () => {
  beforeEach(() => {
    request.mockReset();
  });

  it("推荐歌单只收 type 500 且带数字 ID 的卡片", async () => {
    request.mockResolvedValueOnce({
      v_shelf: [
        {
          v_niche: [
            {
              v_card: [
                { type: 200, id: "1", title: "歌曲" },
                { type: 500, id: "88001", title: "夜跑", cover: "https://cover", subtitle: "小明" },
                { type: 500, id: "not-a-number", title: "丢掉" },
              ],
            },
          ],
        },
      ],
    });

    await expect(homePlaylists({})).resolves.toEqual({
      code: 200,
      playlists: [{ id: "88001", name: "夜跑", cover: "https://cover", creator: "小明" }],
    });
    expect(request).toHaveBeenCalledWith(
      "music.recommend.RecommendFeed",
      "get_recommend_feed",
      expect.objectContaining({ direction: 0, page: 1 }),
      { auth: true },
    );
  });

  it("歌手推荐优先热门列表，没有 MID 的丢掉", async () => {
    request.mockResolvedValueOnce({
      hotlist: [
        { singer_mid: "mid-a", singer_name: "周杰伦", singer_pic: "https://a" },
        { singer_name: "没有 MID" },
      ],
      singerlist: [{ mid: "mid-b", name: "陈奕迅" }],
    });

    await expect(homeArtists({})).resolves.toEqual({
      code: 200,
      artists: [
        { id: "mid-a", name: "周杰伦", cover: "https://a" },
        { id: "mid-b", name: "陈奕迅", cover: undefined },
      ],
    });
    expect(request).toHaveBeenCalledWith(
      "music.musichallSinger.SingerList",
      "GetSingerList",
      { hastag: 0, area: -100, sex: -100, genre: -100 },
      { auth: false, session: false },
    );
  });

  it("新碟用 MID 打开，封面按图片 MID 拼接", async () => {
    request.mockResolvedValueOnce({
      albums: [
        {
          mid: "album-mid",
          name: "叶惠美",
          singers: [{ name: "周杰伦" }, { name: "" }],
          song_count: 11,
          photo: { pic_mid: "pic-mid" },
        },
        { name: "没有 MID" },
      ],
    });

    await expect(homeAlbums({})).resolves.toEqual({
      code: 200,
      albums: [
        {
          id: "album-mid",
          name: "叶惠美",
          cover: "https://y.gtimg.cn/music/photo_new/T002R300x300M000pic-mid.jpg",
          artist: "周杰伦",
          trackCount: 11,
        },
      ],
    });
    expect(request).toHaveBeenCalledWith(
      "newalbum.NewAlbumServer",
      "get_new_album_info",
      { area: 1, start: 0, sin: 0, num: 12 },
      { auth: false, session: false },
    );
  });
});
