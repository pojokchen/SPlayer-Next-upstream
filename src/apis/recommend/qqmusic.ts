import type {
  QMSong,
  QMAlbumItem,
  QMArtistItem,
  QMPlaylistItem,
} from "@shared/types/platform/qqmusic";
import type { Track } from "@shared/types/player";
import type { CoverItem } from "@/types/artist";
import { qqmusic } from "@/apis/qqmusic";
import {
  qqSongsToTracks,
  qqAlbumToCoverItem,
  qqArtistToCoverItem,
  qqPlaylistToCoverItem,
} from "@/utils/format/qqmusic";

interface DailySongsResponse {
  code?: number;
  songs?: QMSong[];
}

interface HomeCardsResponse {
  code?: number;
  playlists?: QMPlaylistItem[];
  artists?: QMArtistItem[];
  albums?: QMAlbumItem[];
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

/**
 * 读取首页推荐歌单
 * @returns 歌单封面卡片
 */
export const fetchQQMusicHomePlaylists = async (): Promise<CoverItem[]> => {
  const body = await qqmusic.home_playlists<HomeCardsResponse>({});
  if (body.code !== 200) throw new Error(`QM 推荐歌单请求失败: ${body.code}`);
  return (body.playlists ?? []).map(qqPlaylistToCoverItem);
};

/**
 * 读取首页歌手推荐
 * @returns 歌手封面卡片
 */
export const fetchQQMusicHomeArtists = async (): Promise<CoverItem[]> => {
  const body = await qqmusic.home_artists<HomeCardsResponse>({});
  if (body.code !== 200) throw new Error(`QM 歌手推荐请求失败: ${body.code}`);
  return (body.artists ?? []).map(qqArtistToCoverItem);
};

/**
 * 读取首页新碟上架
 * @returns 专辑封面卡片
 */
export const fetchQQMusicHomeAlbums = async (): Promise<CoverItem[]> => {
  const body = await qqmusic.home_albums<HomeCardsResponse>({});
  if (body.code !== 200) throw new Error(`QM 新碟上架请求失败: ${body.code}`);
  return (body.albums ?? []).map(qqAlbumToCoverItem);
};
