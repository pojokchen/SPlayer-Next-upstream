import type { Playlist } from "@shared/types/player";
import { qqmusic } from "@/apis/qqmusic";

/** 带目录 ID 的 QM 歌单，详情页使用 id，写入使用 dirid */
export interface QQMusicPlaylist extends Playlist {
  dirid: number;
}

interface PlaylistListResponse {
  code?: number;
  playlists?: QQMusicPlaylist[];
}

interface PlaylistWriteResponse {
  code?: number;
  playlist?: QQMusicPlaylist;
  dirid?: number;
}

/**
 * 读取 QM 自建歌单
 * @returns 歌单列表；未登录返回 null
 */
export const fetchQQMusicCreatedPlaylists = async (): Promise<QQMusicPlaylist[] | null> => {
  const body = await qqmusic.created_playlists<PlaylistListResponse>({ timestamp: Date.now() });
  if (body.code === 301) return null;
  if (body.code !== 200) throw new Error(`QM 自建歌单请求失败: ${body.code}`);
  return body.playlists ?? [];
};

/**
 * 读取 QM 收藏歌单
 * @returns 歌单列表；未登录返回 null
 */
export const fetchQQMusicFavPlaylists = async (): Promise<QQMusicPlaylist[] | null> => {
  const body = await qqmusic.fav_playlists<PlaylistListResponse>({ timestamp: Date.now() });
  if (body.code === 301) return null;
  if (body.code !== 200) throw new Error(`QM 收藏歌单请求失败: ${body.code}`);
  return body.playlists ?? [];
};

/**
 * 创建 QM 自建歌单
 * @param name - 歌单名称
 * @returns 新建歌单
 */
export const createQQMusicPlaylist = async (name: string): Promise<QQMusicPlaylist> => {
  const body = await qqmusic.playlist_write<PlaylistWriteResponse>({
    action: "create",
    name,
    timestamp: Date.now(),
  });
  if (body.code !== 200 || !body.playlist?.id) throw new Error(`QM 创建歌单失败: ${body.code}`);
  return body.playlist;
};

/**
 * 收藏或取消收藏 QM 歌单
 * @param id - 数字歌单 ID
 * @param fav - 是否收藏
 */
export const writeQQMusicFavPlaylist = async (id: string, fav: boolean): Promise<void> => {
  const body = await qqmusic.fav_playlist_write<{ code?: number }>({
    action: fav ? "fav" : "unfav",
    id,
    timestamp: Date.now(),
  });
  if (body.code !== 200) throw new Error(`QM 收藏歌单失败: ${body.code}`);
};

/**
 * 向 QM 自建歌单加入或移出歌曲
 * @param action - add 加入，remove 移出
 * @param dirid - 目录 ID
 * @param tid - 数字歌单 ID
 * @param songIds - 数字歌曲 ID
 * @returns 实际提交的歌曲数
 */
const writeQQMusicPlaylistSongs = async (
  action: "add" | "remove",
  dirid: number,
  tid: number,
  songIds: string[],
): Promise<number> => {
  const body = await qqmusic.playlist_write<{ code?: number; count?: number }>({
    action,
    dirid,
    tid,
    songIds,
    timestamp: Date.now(),
  });
  if (body.code !== 200) {
    throw new Error(
      action === "add" ? `QM 加入歌单失败: ${body.code}` : `QM 移出歌单失败: ${body.code}`,
    );
  }
  return body.count ?? 0;
};

/**
 * 向 QM 自建歌单加入歌曲
 * @param dirid - 目录 ID
 * @param tid - 数字歌单 ID
 * @param songIds - 数字歌曲 ID
 * @returns 实际提交的歌曲数
 */
export const addQQMusicPlaylistSongs = (
  dirid: number,
  tid: number,
  songIds: string[],
): Promise<number> => writeQQMusicPlaylistSongs("add", dirid, tid, songIds);

/**
 * 从 QM 自建歌单移出歌曲
 * @param dirid - 目录 ID
 * @param tid - 数字歌单 ID
 * @param songIds - 数字歌曲 ID
 * @returns 实际提交的歌曲数
 */
export const removeQQMusicPlaylistSongs = (
  dirid: number,
  tid: number,
  songIds: string[],
): Promise<number> => writeQQMusicPlaylistSongs("remove", dirid, tid, songIds);

/**
 * 删除 QM 自建歌单
 * @param dirid - 目录 ID
 */
export const deleteQQMusicPlaylist = async (dirid: number): Promise<void> => {
  const body = await qqmusic.playlist_write<PlaylistWriteResponse>({
    action: "delete",
    dirid,
    timestamp: Date.now(),
  });
  if (body.code !== 200) throw new Error(`QM 删除歌单失败: ${body.code}`);
};
