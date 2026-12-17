/**
 * QM 每日 30 首
 *
 * 推荐流里只收唯一一张 subtype 510，且卡片时间是上海当天
 * 再用这份歌单 ID 走 CgiGetDiss，不回退到猜你喜欢
 */

import type { QMSong } from "@shared/types/platform/qqmusic";
import { normalizeQMSong, type QMAudioInfo } from "../core/song";
import { getQQMusicCookies, qmRequest } from "../core/request";
import type { QMModule } from "../core/types";

interface FeedCard {
  id?: string | number;
  subtype?: number;
  time?: number;
}

interface FeedNiche {
  v_card?: FeedCard[];
}

interface FeedShelf {
  v_niche?: FeedNiche[];
}

interface FeedData {
  v_shelf?: FeedShelf[];
}

interface DailySongItem extends QMAudioInfo {
  songid?: number;
  songmid?: string;
  songname?: string;
  albumname?: string;
  albummid?: string;
}

interface DissData {
  songlist?: DailySongItem[];
}

const DAILY_SUBTYPE = 510;
const SONG_LIMIT = 30;

/**
 * 上海当天的日历日，YYYY-MM-DD
 * @param at - 判断基准，缺省为现在
 */
const shanghaiDay = (at = new Date()): string =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);

/**
 * 卡片时间是否落在上海当天
 * @param time - 上游 Unix 秒
 */
const isToday = (time: number | undefined): boolean => {
  if (typeof time !== "number" || !Number.isFinite(time)) return false;
  return shanghaiDay(new Date(time * 1000)) === shanghaiDay();
};

/**
 * 从推荐流里找出唯一的当天日推卡片
 * @param data - get_recommend_feed 的返回
 * @returns 歌单数字 ID；没有或不止一张时返回空
 */
const dailyPlaylistId = (data: FeedData): string => {
  const cards = (data.v_shelf ?? []).flatMap((shelf) =>
    (shelf.v_niche ?? []).flatMap((niche) => niche.v_card ?? []),
  );
  const matches = cards.filter(
    (card) => card.subtype === DAILY_SUBTYPE && isToday(card.time) && /^\d+$/.test(String(card.id)),
  );
  if (matches.length !== 1) return "";
  return String(matches[0].id);
};

/**
 * 把歌单详情里的一首歌收成共享歌曲
 * @param item - 上游歌曲
 * @returns 时长为毫秒的歌曲
 */
const toSong = (item: DailySongItem): QMSong =>
  normalizeQMSong({
    ...item,
    id: item.id ?? item.songid,
    mid: item.mid ?? item.songmid,
    title: item.title ?? item.name ?? item.songname,
    album: item.album ?? { mid: item.albummid, name: item.albumname },
  });

/**
 * 读取当前账号的每日 30 首
 * @returns 歌曲列表；没有加密 UIN 时返回未登录，没有当天卡片时返回空列表
 */
const dailySongs: QMModule = async () => {
  const euin = getQQMusicCookies().euin || "";
  if (!euin) return { code: 301, songs: [] };

  const feed = await qmRequest<FeedData>(
    "music.recommend.RecommendFeed",
    "get_recommend_feed",
    { direction: 0, page: 1, v_cache: [], v_uniq: [], s_num: 0 },
    { auth: true },
  );
  const playlistId = dailyPlaylistId(feed);
  if (!playlistId) return { code: 200, songs: [] };

  const detail = await qmRequest<DissData>(
    "music.srfDissInfo.DissInfo",
    "CgiGetDiss",
    {
      disstid: Number(playlistId),
      dirid: 0,
      tag: true,
      song_begin: 0,
      song_num: SONG_LIMIT,
      userinfo: true,
      orderlist: true,
      enc_host_uin: euin,
    },
    { auth: true },
  );
  return { code: 200, songs: (detail.songlist ?? []).map(toSong) };
};

export default dailySongs;
