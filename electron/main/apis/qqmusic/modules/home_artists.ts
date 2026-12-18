/**
 * QM 首页歌手推荐
 *
 * 读热门歌手，不按登录态区分
 * 歌手页认 MID，没有 MID 的丢掉
 */

import type { QMArtistItem } from "@shared/types/platform/qqmusic";
import { qmRequest } from "../core/request";
import type { QMModule } from "../core/types";

interface SingerItem {
  singer_mid?: string;
  singerMid?: string;
  mid?: string;
  singer_name?: string;
  singerName?: string;
  name?: string;
  singer_pic?: string;
}

interface SingerListData {
  hotlist?: SingerItem[];
  singerlist?: SingerItem[];
}

/** 首页展示数 */
const LIMIT = 12;

/**
 * 把歌手条目收成共享歌手
 * @param item - 上游歌手
 * @returns 带 MID 的歌手；没有 MID 时返回空
 */
const toArtist = (item: SingerItem): QMArtistItem[] => {
  const id = item.singer_mid || item.singerMid || item.mid || "";
  if (!id) return [];
  return [
    {
      id,
      name: item.singer_name || item.singerName || item.name || "",
      cover: item.singer_pic || undefined,
    },
  ];
};

/**
 * 读取首页歌手推荐
 * @returns 热门歌手，最多 12 位
 */
const homeArtists: QMModule = async () => {
  const data = await qmRequest<SingerListData>(
    "music.musichallSinger.SingerList",
    "GetSingerList",
    { hastag: 0, area: -100, sex: -100, genre: -100 },
    { auth: false, session: false },
  );
  const artists = [...(data.hotlist ?? []), ...(data.singerlist ?? [])].flatMap(toArtist);
  return { code: 200, artists: artists.slice(0, LIMIT) };
};

export default homeArtists;
