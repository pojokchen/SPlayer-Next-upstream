/**
 * QM「我喜欢」读取
 *
 * 系统目录 dirid 201 固定表示我喜欢，不能当作普通歌单删除
 */

import type { QMSong } from "@shared/types/platform/qqmusic";
import { normalizeQMSong, type QMAudioInfo } from "../core/song";
import { getQQMusicCookies, qmRequest } from "../core/request";
import type { QMModule } from "../core/types";

interface LikedSongItem extends QMAudioInfo {
  songid?: number;
  songmid?: string;
  songname?: string;
  singer?: Array<{ mid?: string; name?: string }>;
  album?: { mid?: string; name?: string; title?: string };
  albumname?: string;
  albummid?: string;
}

interface LikedSongsData {
  total_song_num?: number;
  hasmore?: number;
  songlist?: LikedSongItem[];
}

const PAGE_SIZE = 300;

/**
 * 把歌单详情里的一首歌收成共享歌曲
 * @param item - 上游歌曲
 * @returns 时长为毫秒的歌曲
 */
const toSong = (item: LikedSongItem): QMSong =>
  normalizeQMSong({
    ...item,
    id: item.id ?? item.songid,
    mid: item.mid ?? item.songmid,
    title: item.title ?? item.name ?? item.songname,
    album: item.album ?? { mid: item.albummid, name: item.albumname },
  });

/**
 * 读取当前账号的我喜欢
 * @param params - 可选 euin；缺省时读当前会话
 * @returns 歌曲列表；没有加密 UIN 时返回未登录
 */
const likedSongs: QMModule = async (params) => {
  const provided = typeof params.euin === "string" ? params.euin : "";
  const euin = provided || getQQMusicCookies().euin || "";
  if (!euin) return { code: 301, songs: [], total: 0, hasMore: false };

  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const data = await qmRequest<LikedSongsData>(
    "music.srfDissInfo.DissInfo",
    "CgiGetDiss",
    {
      disstid: 0,
      dirid: 201,
      tag: true,
      song_begin: PAGE_SIZE * (page - 1),
      song_num: PAGE_SIZE,
      userinfo: true,
      orderlist: true,
      enc_host_uin: euin,
    },
    { auth: true },
  );
  const songs = (data.songlist ?? []).map(toSong);
  return {
    code: 200,
    total: data.total_song_num ?? songs.length,
    hasMore: data.hasmore === 1,
    songs,
  };
};

export default likedSongs;
