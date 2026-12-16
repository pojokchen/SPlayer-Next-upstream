/**
 * QM 自建歌单读取
 *
 * 201–206 是系统目录，不进入普通歌单列表
 */

import type { Playlist } from "@shared/types/player";
import { getQQMusicUin, qmRequest } from "../core/request";
import type { QMModule } from "../core/types";

interface CreatedPlaylistItem {
  tid?: number;
  id?: number;
  dirid?: number;
  dirId?: number;
  dirName?: string;
  title?: string;
  picurl?: string;
  picUrl?: string;
  songnum?: number;
  songNum?: number;
  nick?: string;
}

interface CreatedPlaylistsData {
  v_playlist?: CreatedPlaylistItem[];
}

const SYSTEM_DIR_MIN = 201;
const SYSTEM_DIR_MAX = 206;

/**
 * 把上游歌单收成共享歌单
 * @param item - 上游歌单
 * @returns 带数字歌单 ID 和目录 ID 的歌单；系统目录返回 null
 */
const toPlaylist = (item: CreatedPlaylistItem): (Playlist & { dirid: number }) | null => {
  const dirid = item.dirid ?? item.dirId ?? 0;
  const id = item.tid ?? item.id ?? 0;
  if (dirid >= SYSTEM_DIR_MIN && dirid <= SYSTEM_DIR_MAX) return null;
  if (!id || !dirid) return null;
  return {
    id: String(id),
    dirid,
    name: item.dirName || item.title || "",
    cover: item.picurl || item.picUrl || undefined,
    trackCount: item.songnum ?? item.songNum ?? 0,
    owner: item.nick || undefined,
  };
};

/**
 * 读取当前账号的自建歌单
 * @returns 歌单列表；未登录返回 301
 */
const createdPlaylists: QMModule = async () => {
  const uin = getQQMusicUin();
  if (!uin || uin === "0") return { code: 301, playlists: [] };

  const data = await qmRequest<CreatedPlaylistsData>(
    "music.musicasset.PlaylistBaseRead",
    "GetPlaylistByUin",
    { uin },
    { auth: true },
  );
  const playlists = (data.v_playlist ?? [])
    .map(toPlaylist)
    .filter((item): item is Playlist & { dirid: number } => item !== null);
  return { code: 200, playlists };
};

export default createdPlaylists;
