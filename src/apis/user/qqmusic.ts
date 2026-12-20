import type { QMSong } from "@shared/types/platform/qqmusic";
import type { Track } from "@shared/types/player";
import { qqmusic } from "@/apis/qqmusic";
import { qqSongsToTracks } from "@/utils/format/qqmusic";

interface SongFavResponse {
  code?: number;
  fans?: Record<string, boolean>;
}

const fans = new Map<string, boolean>();
const pending = new Map<string, Promise<void>>();

/**
 * 读取已查询的 QM 红心状态
 * @param mid - 歌曲 MID
 * @returns 已红心、未红心，或尚未查询
 */
export const readQQMusicSongFan = (mid: string): boolean | undefined => fans.get(mid);

/**
 * 查询并记住 QM 红心状态，同一 MID 不会重复请求
 * @param mids - 歌曲 MID
 */
export const ensureQQMusicSongFans = (mids: string[]): Promise<void> => {
  const missing = [...new Set(mids.filter((mid) => mid && !fans.has(mid) && !pending.has(mid)))];
  if (missing.length === 0) return Promise.resolve();
  const task = qqmusic
    .song_fav<SongFavResponse>({ mids: missing, timestamp: Date.now() })
    .then((body) => {
      for (const mid of missing) {
        pending.delete(mid);
        if (body.fans && mid in body.fans) fans.set(mid, body.fans[mid] === true);
      }
    })
    .catch((error: unknown) => {
      for (const mid of missing) pending.delete(mid);
      console.warn("[qqmusic] 红心状态查询失败:", error);
    });
  for (const mid of missing) pending.set(mid, task);
  return task;
};

interface SongLikeResponse {
  code?: number;
  liked?: boolean;
}

/**
 * 写入 QM 红心，并同步本地已查询状态
 * @param songId - 数字歌曲 ID
 * @param mid - 歌曲 MID，用于更新界面状态
 * @param like - 是否加入我喜欢
 * @param tid - 我喜欢的数字歌单 ID
 * @returns 是否写入成功
 */
export const writeQQMusicSongLike = async (
  songId: string,
  mid: string,
  like: boolean,
  tid: number,
): Promise<boolean> => {
  const body = await qqmusic.song_like<SongLikeResponse>({
    songId,
    like,
    tid,
    timestamp: Date.now(),
  });
  if (body.code !== 200) return false;
  if (mid) fans.set(mid, body.liked === true);
  return true;
};

interface LikedSongsResponse {
  code?: number;
  tid?: number;
  total?: number;
  hasMore?: boolean;
  songs?: QMSong[];
}

let likedTid = 0;

/**
 * 读取最近一次我喜欢返回的歌单 ID
 * @returns 数字歌单 ID；还没读过时为 0
 */
export const readQQMusicLikedTid = (): number => likedTid;

/**
 * 读取 QM 我喜欢
 * @returns 歌曲列表；未登录返回 null，已登录但为空返回空数组
 */
export const fetchQQMusicLikedSongs = async (): Promise<Track[] | null> => {
  const body = await qqmusic.liked_songs<LikedSongsResponse>({ timestamp: Date.now() });
  if (body.code === 301) return null;
  if (body.code !== 200) throw new Error(`QM 我喜欢请求失败: ${body.code}`);
  likedTid = typeof body.tid === "number" && body.tid > 0 ? body.tid : 0;
  return qqSongsToTracks(body.songs);
};
