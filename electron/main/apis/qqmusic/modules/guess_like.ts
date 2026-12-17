/**
 * QM 猜你喜欢
 *
 * 读电台推荐，不带场景和模式
 * 没有加密 UIN 时返回未登录，空列表不当成未登录
 */

import type { QMSong } from "@shared/types/platform/qqmusic";
import { normalizeQMSong, type QMAudioInfo } from "../core/song";
import { getQQMusicCookies, qmRequest } from "../core/request";
import type { QMModule } from "../core/types";

interface GuessTrack extends QMAudioInfo {
  songid?: number;
  songmid?: string;
  songname?: string;
  albumname?: string;
  albummid?: string;
}

interface GuessData {
  tracks?: GuessTrack[];
}

/**
 * 把电台曲目收成共享歌曲
 * @param item - 上游曲目
 * @returns 时长为毫秒的歌曲
 */
const toSong = (item: GuessTrack): QMSong =>
  normalizeQMSong({
    ...item,
    id: item.id ?? item.songid,
    mid: item.mid ?? item.songmid,
    title: item.title ?? item.name ?? item.songname,
    album: item.album ?? { mid: item.albummid, name: item.albumname },
  });

/**
 * 读取当前账号的猜你喜欢
 * @returns 歌曲列表；没有加密 UIN 时返回未登录
 */
const guessLike: QMModule = async () => {
  const euin = getQQMusicCookies().euin || "";
  if (!euin) return { code: 301, songs: [] };

  const data = await qmRequest<GuessData>(
    "music.radioProxy.MbTrackRadioSvr",
    "get_radio_track",
    { id: 99, num: 5, from: 0, scene: 0, song_ids: [] },
    { auth: true },
  );
  return { code: 200, songs: (data.tracks ?? []).map(toSong) };
};

export default guessLike;
