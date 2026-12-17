import type { QMSong } from "@shared/types/platform/qqmusic";
import type { Track } from "@shared/types/player";
import { qqmusic } from "@/apis/qqmusic";
import { qqSongsToTracks } from "@/utils/format/qqmusic";

interface DailySongsResponse {
  code?: number;
  songs?: QMSong[];
}

/**
 * 读取 QM 每日 30 首
 * @returns 歌曲列表；未登录返回 null，没有当天推荐返回空数组
 */
export const fetchQQMusicDailySongs = async (): Promise<Track[] | null> => {
  const body = await qqmusic.daily_songs<DailySongsResponse>({ timestamp: Date.now() });
  if (body.code === 301) return null;
  if (body.code !== 200) throw new Error(`QM 每日 30 首请求失败: ${body.code}`);
  return qqSongsToTracks(body.songs);
};

/**
 * 读取 QM 猜你喜欢
 * @returns 歌曲列表；未登录返回 null，没有推荐返回空数组
 */
export const fetchQQMusicGuessLike = async (): Promise<Track[] | null> => {
  const body = await qqmusic.guess_like<DailySongsResponse>({ timestamp: Date.now() });
  if (body.code === 301) return null;
  if (body.code !== 200) throw new Error(`QM 猜你喜欢请求失败: ${body.code}`);
  return qqSongsToTracks(body.songs);
};
