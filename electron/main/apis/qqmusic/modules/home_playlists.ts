/**
 * QM 首页推荐歌单
 *
 * 读个性推荐里的歌单卡，登录与否都是同一份
 * 歌单用数字 ID 打开详情
 */

import type { QMPlaylistItem } from "@shared/types/platform/qqmusic";
import { qmRequest } from "../core/request";
import type { QMModule } from "../core/types";

interface FeedCard {
  type?: number;
  id?: string | number;
  title?: string;
  cover?: string;
  subtitle?: string;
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

/** 首页展示数 */
const LIMIT = 12;
/** 歌单卡 */
const PLAYLIST_TYPE = 500;

/**
 * 把个性推荐里的歌单卡收成共享歌单
 * @param data - get_recommend_feed 的返回
 * @returns 最多 12 张，没有数字 ID 的丢掉
 */
const fromFeed = (data: FeedData): QMPlaylistItem[] => {
  const cards = (data.v_shelf ?? []).flatMap((shelf) =>
    (shelf.v_niche ?? []).flatMap((niche) => niche.v_card ?? []),
  );
  return cards.flatMap((card) => {
    const id = String(card.id ?? "");
    if (card.type !== PLAYLIST_TYPE || !/^\d+$/.test(id)) return [];
    return [
      {
        id,
        name: card.title ?? "",
        cover: card.cover || undefined,
        creator: card.subtitle || undefined,
      },
    ];
  });
};

/**
 * 读取首页推荐歌单
 * @returns 歌单列表
 */
const homePlaylists: QMModule = async () => {
  const feed = await qmRequest<FeedData>(
    "music.recommend.RecommendFeed",
    "get_recommend_feed",
    { direction: 0, page: 1, v_cache: [], v_uniq: [], s_num: 0 },
    { auth: true },
  );
  return { code: 200, playlists: fromFeed(feed).slice(0, LIMIT) };
};

export default homePlaylists;
