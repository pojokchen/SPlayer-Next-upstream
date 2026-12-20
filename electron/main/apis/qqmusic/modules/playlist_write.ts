/**
 * QM 自建歌单写入
 *
 * 创建、删除、加歌和移出歌曲走签名通道；201–206 是系统目录，不能删除、加歌或移出
 */

import { qmSignedRequest } from "../core/request";
import type { QMModule } from "../core/types";

interface WriteResult {
  retCode?: number;
  result?: { tid?: number; dirId?: number; dirName?: string };
}

const SYSTEM_DIR_MIN = 201;
const SYSTEM_DIR_MAX = 206;

/**
 * 判断目录是不是系统目录
 * @param dirid - 目录 ID
 * @returns 201–206 返回 true
 */
const isSystemDir = (dirid: number): boolean => dirid >= SYSTEM_DIR_MIN && dirid <= SYSTEM_DIR_MAX;

/**
 * 解析写入接口要求的正整数
 * @param value - 调用方传入的 ID
 * @returns 正整数；其他文本返回 null
 */
const numericId = (value: unknown): number | null => {
  const text = typeof value === "number" ? String(value) : value;
  if (typeof text !== "string" || !/^[1-9]\d*$/.test(text)) return null;
  return Number(text);
};

/**
 * 创建、删除自建歌单，或向普通歌单加入、移出歌曲
 * @param params - create 用 name；delete、add、remove 用 dirid；add 和 remove 另用数字 songIds
 * @returns 写入结果；系统目录和参数无效时不发请求
 */
const playlistWrite: QMModule = async (params) => {
  if (params.action === "create") {
    const name = typeof params.name === "string" ? params.name.trim() : "";
    if (!name) return { code: 400 };
    const data = await qmSignedRequest<WriteResult>(
      "music.musicasset.PlaylistBaseWrite",
      "AddPlaylist",
      { dirName: name },
    );
    const result = data.result ?? {};
    return {
      code: 200,
      playlist: {
        id: String(result.tid ?? ""),
        dirid: result.dirId ?? 0,
        name: result.dirName || name,
      },
    };
  }

  if (params.action === "delete") {
    const dirid = Number(params.dirid);
    if (!Number.isInteger(dirid) || dirid <= 0 || isSystemDir(dirid)) return { code: 400 };
    await qmSignedRequest("music.musicasset.PlaylistBaseWrite", "DelPlaylist", { dirId: dirid });
    return { code: 200, dirid };
  }

  if (params.action === "add" || params.action === "remove") {
    const dirid = Number(params.dirid);
    const tid = numericId(params.tid);
    const songIds = Array.isArray(params.songIds)
      ? params.songIds.map(numericId).filter((id): id is number => id !== null)
      : [];
    if (
      !Number.isInteger(dirid) ||
      dirid <= 0 ||
      isSystemDir(dirid) ||
      tid === null ||
      songIds.length === 0
    ) {
      return { code: 400, count: 0 };
    }
    await qmSignedRequest(
      "music.musicasset.PlaylistDetailWrite",
      params.action === "add" ? "AddSonglist" : "DelSonglist",
      {
        dirId: dirid,
        tid,
        bFmtUtf8: true,
        v_songInfo: songIds.map((songId) => ({ songId, songType: 0 })),
      },
    );
    return { code: 200, count: songIds.length };
  }

  return { code: 400 };
};

export default playlistWrite;
