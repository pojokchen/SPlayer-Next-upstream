import type {
  QMAlbumItem,
  QMArtistItem,
  QMPlaylistItem,
  QMSong,
} from "@shared/types/platform/qqmusic";
import type { Track } from "@shared/types/player";
import { qqmusic } from "@/apis/qqmusic";
import { qqSongToTrack } from "@/utils/format/qqmusic";

/** 顶部导航每类建议条数 */
const SUGGEST_LIMIT = 5;

export interface QQMusicSuggestItem {
  id: string;
  name: string;
  subtitle?: string;
}

export interface QQMusicSuggestData {
  songs: Track[];
  albums: QQMusicSuggestItem[];
  artists: QQMusicSuggestItem[];
  playlists: QQMusicSuggestItem[];
}

const EMPTY: QQMusicSuggestData = { songs: [], albums: [], artists: [], playlists: [] };

/**
 * 顶部导航的 QM 搜索建议
 * @param keyword - 关键词
 * @returns 歌曲、专辑、歌手和歌单；关键词为空时返回空集
 */
export const getQQMusicSearchSuggest = async (keyword: string): Promise<QQMusicSuggestData> => {
  const word = keyword.trim();
  if (!word) return { ...EMPTY };

  const [songs, albums, artists, playlists] = await Promise.all([
    qqmusic.search<{ songs?: QMSong[] }>({
      keywords: word,
      type: 0,
      page: 1,
      limit: SUGGEST_LIMIT,
    }),
    qqmusic.search<{ albums?: QMAlbumItem[] }>({
      keywords: word,
      type: 8,
      page: 1,
      limit: SUGGEST_LIMIT,
    }),
    qqmusic.search<{ artists?: QMArtistItem[] }>({
      keywords: word,
      type: 9,
      page: 1,
      limit: SUGGEST_LIMIT,
    }),
    qqmusic.search<{ playlists?: QMPlaylistItem[] }>({
      keywords: word,
      type: 2,
      page: 1,
      limit: SUGGEST_LIMIT,
    }),
  ]);

  return {
    songs: (songs.songs ?? []).filter((song) => song.mid).map(qqSongToTrack),
    albums: (albums.albums ?? [])
      .filter((album) => album.id)
      .map((album) => ({ id: album.id, name: album.name, subtitle: album.artist || undefined })),
    artists: (artists.artists ?? [])
      .filter((artist) => artist.id)
      .map((artist) => ({ id: artist.id, name: artist.name })),
    playlists: (playlists.playlists ?? [])
      .filter((playlist) => playlist.id)
      .map((playlist) => ({
        id: playlist.id,
        name: playlist.name,
        subtitle: playlist.creator || undefined,
      })),
  };
};
