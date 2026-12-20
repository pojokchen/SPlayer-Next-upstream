/**
 * QM「我喜欢」读取
 *
 * 系统目录 dirid 201 固定表示我喜欢，不能当作普通歌单删除
 */

import type { QMSong } from "@shared/types/platform/qqmusic";
import { getQQMusicCookies, getQQMusicUin, qmRequest } from "../core/request";
import type { QMModule } from "../core/types";
import songList from "./song_list";

interface CreatedPlaylistItem {
  tid?: number;
  id?: number;
  dirid?: number;
  dirId?: number;
}

interface CreatedPlaylistsData {
  v_playlist?: CreatedPlaylistItem[];
}

const LIKED_DIRID = 201;

/**
 * 从当前账号的自建歌单里取出我喜欢的数字 ID
 * @returns 歌单 ID；未登录或列表里没有时返回 0
 */
const likedPlaylistId = async (): Promise<number> => {
  const uin = getQQMusicUin();
  if (!uin || uin === "0") return 0;
  const data = await qmRequest<CreatedPlaylistsData>(
    "music.musicasset.PlaylistBaseRead",
    "GetPlaylistByUin",
    { uin },
    { auth: true },
  );
  const liked = (data.v_playlist ?? []).find((item) => (item.dirid ?? item.dirId) === LIKED_DIRID);
  const id = liked?.tid ?? liked?.id ?? 0;
  return id > 0 ? id : 0;
};

/**
 * 读取当前账号的我喜欢
 * @returns 歌曲列表；没有加密 UIN 时返回未登录，找不到歌单时返回空列表
 */
const likedSongs: QMModule = async () => {
  const euin = getQQMusicCookies().euin || "";
  if (!euin) return { code: 301, songs: [], total: 0, hasMore: false };

  const disstid = await likedPlaylistId();
  if (!disstid) return { code: 200, songs: [], total: 0, hasMore: false };

  const detail = (await songList({ id: disstid })) as {
    code?: number;
    total?: number;
    songs?: QMSong[];
  };
  if (detail.code !== 200) return { code: 200, songs: [], total: 0, hasMore: false };
  const songs = detail.songs ?? [];
  return {
    code: 200,
    tid: disstid,
    total: detail.total ?? songs.length,
    hasMore: false,
    songs,
  };
};

export default likedSongs;
