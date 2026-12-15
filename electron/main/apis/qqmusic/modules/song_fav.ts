/**
 * QM 红心状态
 *
 * 只查询歌曲是否已在我喜欢，写入走单独的签名通道
 */

import { qmRequest } from "../core/request";
import type { QMModule } from "../core/types";

interface SongFanData {
  m_fan?: Record<string, { bFan?: boolean }>;
}

/**
 * 查询歌曲是否已被当前账号红心
 * @param params - mids 为歌曲 MID 列表
 * @returns MID 到是否红心的映射
 */
const songFav: QMModule = async (params) => {
  const mids = Array.isArray(params.mids)
    ? params.mids.filter((mid) => typeof mid === "string")
    : [];
  if (mids.length === 0) return { code: 200, fans: {} };

  const data = await qmRequest<SongFanData>(
    "music.musicasset.SongFavRead",
    "IsSongFanByMid",
    { v_songMid: mids },
    { auth: true },
  );
  const fans: Record<string, boolean> = {};
  for (const mid of mids) fans[mid] = data.m_fan?.[mid]?.bFan === true;
  return { code: 200, fans };
};

export default songFav;
