/**
 * QM 收藏歌单
 *
 * 读取和写入都认数字歌单 ID，不认自建歌单的目录 ID
 */

import type { Playlist } from "@shared/types/player";
import { getQQMusicCookies, qmRequest } from "../core/request";
import type { QMModule } from "../core/types";

interface FavPlaylistItem {
  tid?: number;
  id?: number;
  dissid?: number;
  dirid?: number;
  dirId?: number;
  dissname?: string;
  title?: string;
  logo?: string;
  picurl?: string;
  songnum?: number;
  songNum?: number;
  nickname?: string;
  nick?: string;
}

interface FavListData {
  v_list?: FavPlaylistItem[];
  hasmore?: number;
}

const PAGE_SIZE = 100;

/**
 * 把收藏歌单收成共享歌单
 * @param item - 上游歌单
 * @returns 带数字歌单 ID 的歌单；没有 ID 时返回 null
 */
const toPlaylist = (item: FavPlaylistItem): (Playlist & { dirid: number }) | null => {
  const id = item.tid ?? item.dissid ?? item.id ?? 0;
  if (!id) return null;
  return {
    id: String(id),
    dirid: item.dirid ?? item.dirId ?? 0,
    name: item.dissname || item.title || "",
    cover: item.logo || item.picurl || undefined,
    trackCount: item.songnum ?? item.songNum ?? 0,
    owner: item.nickname || item.nick || undefined,
  };
};

/**
 * 读取当前账号收藏的歌单
 * @returns 歌单列表；没有加密 UIN 时返回未登录
 */
const favPlaylists: QMModule = async () => {
  const euin = getQQMusicCookies().euin || "";
  if (!euin) return { code: 301, playlists: [], hasMore: false };

  const data = await qmRequest<FavListData>(
    "music.musicasset.PlaylistFavRead",
    "CgiGetPlaylistFavInfo",
    { uin: euin, offset: 0, size: PAGE_SIZE },
    { auth: true },
  );
  const playlists = (data.v_list ?? [])
    .map(toPlaylist)
    .filter((item): item is Playlist & { dirid: number } => item !== null);
  return { code: 200, playlists, hasMore: data.hasmore === 1 };
};

export default favPlaylists;
