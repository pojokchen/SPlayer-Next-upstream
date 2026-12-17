/**
 * QM 关注歌手
 *
 * 按 From 读完所有页；歌手页认 MID，没有 MID 的条目丢掉
 */

import type { Artist } from "@shared/types/player";
import { getQQMusicCookies, qmRequest } from "../core/request";
import type { QMModule } from "../core/types";

interface FollowSingerItem {
  MID?: string;
  Name?: string;
  AvatarUrl?: string;
}

interface FollowSingerData {
  List?: FollowSingerItem[];
  HasMore?: number | boolean;
}

const PAGE_SIZE = 100;
/** 防止 HasMore 一直为真时无限翻页 */
const MAX_PAGES = 50;

/**
 * 把关注歌手收成共享歌手
 * @param item - 上游歌手
 * @returns 带 MID 的歌手；没有 MID 时返回 null
 */
const toArtist = (item: FollowSingerItem): Artist | null => {
  const id = item.MID || "";
  if (!id) return null;
  return {
    id,
    name: item.Name || "",
    avatar: item.AvatarUrl || undefined,
  };
};

/**
 * 读取当前账号关注的歌手，按页拼到没有下一页
 * @returns 歌手列表；没有加密 UIN 时返回未登录
 */
const followSingers: QMModule = async () => {
  const euin = getQQMusicCookies().euin || "";
  if (!euin) return { code: 301, artists: [], hasMore: false };

  const artists: Artist[] = [];
  let from = 0;
  let hasMore = false;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const data = await qmRequest<FollowSingerData>(
      "music.concern.RelationList",
      "GetFollowSingerList",
      { HostUin: euin, From: from, Size: PAGE_SIZE },
      { auth: true },
    );
    artists.push(
      ...(data.List ?? []).map(toArtist).filter((item): item is Artist => item !== null),
    );
    hasMore = data.HasMore === 1 || data.HasMore === true;
    if (!hasMore) break;
    from += PAGE_SIZE;
  }
  return { code: 200, artists, hasMore };
};

export default followSingers;
