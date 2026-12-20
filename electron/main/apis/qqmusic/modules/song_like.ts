/**
 * QM 红心写入
 *
 * 只改我喜欢（dirid 201），必须走签名加密通道
 */

import { qmSignedRequest } from "../core/request";
import type { QMModule } from "../core/types";

/**
 * 解析写入接口要求的数字歌曲 ID
 * @param value - 调用方传入的歌曲 ID
 * @returns 正整数；MID 或其他文本返回 null
 */
const numericSongId = (value: unknown): number | null => {
  const text = typeof value === "number" ? String(value) : value;
  if (typeof text !== "string" || !/^[1-9]\d*$/.test(text)) return null;
  return Number(text);
};

/**
 * 把歌曲加入或移出我喜欢
 * @param params - songId 为数字歌曲 ID，like 为 true 时加入
 * @returns 写入后的红心状态；歌曲 ID 无效时不发请求
 */
const songLike: QMModule = async (params) => {
  const songId = numericSongId(params.songId);
  const tid = numericSongId(params.tid);
  if (songId === null || tid === null) return { code: 400, liked: false };

  const like = params.like !== false;
  await qmSignedRequest(
    "music.musicasset.PlaylistDetailWrite",
    like ? "AddSonglist" : "DelSonglist",
    {
      dirId: 201,
      tid,
      bFmtUtf8: true,
      v_songInfo: [{ songId, songType: 0 }],
    },
  );
  return { code: 200, liked: like };
};

export default songLike;
