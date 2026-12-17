/**
 * QM 收藏专辑
 *
 * 按 offset 读完所有页；详情页认专辑 MID，没有 MID 的条目丢掉
 */

import type { Album } from "@shared/types/player";
import { getQQMusicCookies, qmRequest } from "../core/request";
import type { QMModule } from "../core/types";

interface FavAlbumSinger {
  name?: string;
}

interface FavAlbumItem {
  mid?: string;
  albumMid?: string;
  name?: string;
  albumName?: string;
  songnum?: number;
  v_singer?: FavAlbumSinger[];
}

interface FavAlbumData {
  v_list?: FavAlbumItem[];
  hasmore?: number;
}

const PAGE_SIZE = 100;
/** 防止 hasmore 一直为 1 时无限翻页 */
const MAX_PAGES = 50;

/**
 * 把收藏专辑收成共享专辑
 * @param item - 上游专辑
 * @returns 带 MID 的专辑；没有 MID 时返回 null
 */
const toAlbum = (item: FavAlbumItem): Album | null => {
  const id = item.mid || item.albumMid || "";
  if (!id) return null;
  const artist = (item.v_singer ?? [])
    .map((singer) => singer.name)
    .filter((name): name is string => Boolean(name))
    .join(" / ");
  return {
    id,
    name: item.name || item.albumName || "",
    artist: artist || undefined,
    trackCount: item.songnum ?? 0,
  };
};

/**
 * 读取当前账号收藏的专辑，按页拼到没有下一页
 * @returns 专辑列表；没有加密 UIN 时返回未登录
 */
const favAlbums: QMModule = async () => {
  const euin = getQQMusicCookies().euin || "";
  if (!euin) return { code: 301, albums: [], hasMore: false };

  const albums: Album[] = [];
  let offset = 0;
  let hasMore = false;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const data = await qmRequest<FavAlbumData>(
      "music.musicasset.AlbumFavRead",
      "CgiGetAlbumFavInfo",
      { euin, offset, size: PAGE_SIZE },
      { auth: true },
    );
    albums.push(...(data.v_list ?? []).map(toAlbum).filter((item): item is Album => item !== null));
    hasMore = data.hasmore === 1;
    if (!hasMore) break;
    offset += PAGE_SIZE;
  }
  return { code: 200, albums, hasMore };
};

export default favAlbums;
