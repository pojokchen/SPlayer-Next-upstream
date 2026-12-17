import type { Album, Artist } from "@shared/types/player";
import { qqmusic } from "@/apis/qqmusic";

interface FavAlbumResponse {
  code?: number;
  albums?: Album[];
}

interface FollowSingerResponse {
  code?: number;
  artists?: Artist[];
}

/**
 * 读取 QM 收藏专辑
 * @returns 专辑列表；未登录返回 null
 */
export const fetchQQMusicFavAlbums = async (): Promise<Album[] | null> => {
  const body = await qqmusic.fav_albums<FavAlbumResponse>({ timestamp: Date.now() });
  if (body.code === 301) return null;
  if (body.code !== 200) throw new Error(`QM 收藏专辑请求失败: ${body.code}`);
  return body.albums ?? [];
};

/**
 * 读取 QM 关注歌手
 * @returns 歌手列表；未登录返回 null
 */
export const fetchQQMusicFollowSingers = async (): Promise<Artist[] | null> => {
  const body = await qqmusic.follow_singers<FollowSingerResponse>({ timestamp: Date.now() });
  if (body.code === 301) return null;
  if (body.code !== 200) throw new Error(`QM 关注歌手请求失败: ${body.code}`);
  return body.artists ?? [];
};
