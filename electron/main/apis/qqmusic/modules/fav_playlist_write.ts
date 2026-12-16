/**
 * QM 收藏歌单写入
 *
 * 收藏和取消收藏认数字歌单 ID，不认自建歌单的目录 ID
 */

import { getQQMusicCookies, qmSignedRequest } from "../core/request";
import type { QMModule } from "../core/types";

interface FavWriteData {
  result?: number;
  v_failedPlaylistId?: number[];
}

/**
 * 解析数字歌单 ID
 * @param value - 调用方传入的歌单 ID
 * @returns 正整数；其他文本返回 null
 */
const numericId = (value: unknown): number | null => {
  const text = typeof value === "number" ? String(value) : value;
  if (typeof text !== "string" || !/^[1-9]\d*$/.test(text)) return null;
  return Number(text);
};

/**
 * 收藏或取消收藏歌单
 * @param params - action 为 fav 或 unfav，id 为数字歌单 ID
 * @returns 写入结果；没有加密 UIN 时返回未登录
 */
const favPlaylistWrite: QMModule = async (params) => {
  const euin = getQQMusicCookies().euin || "";
  if (!euin) return { code: 301 };
  const id = numericId(params.id);
  if (id === null || (params.action !== "fav" && params.action !== "unfav")) return { code: 400 };

  const data = await qmSignedRequest<FavWriteData>(
    "music.musicasset.PlaylistFavWrite",
    params.action === "fav" ? "FavPlaylist" : "CancelFavPlaylist",
    { uin: euin, v_playlistId: [id] },
  );
  const failed = data.v_failedPlaylistId ?? [];
  if (data.result !== 0 || failed.includes(id)) return { code: 400 };
  return { code: 200 };
};

export default favPlaylistWrite;
