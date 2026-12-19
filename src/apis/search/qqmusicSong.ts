import type { QMSong } from "@shared/types/platform/qqmusic";
import type { Track } from "@shared/types/player";
import { qqmusic } from "@/apis/qqmusic";
import { qqSongToTrack } from "@/utils/format/qqmusic";

interface SongInfoResponse {
  code?: number;
  song?: {
    id?: string;
    mid?: string;
    mediaMid?: string;
    name?: string;
    artist?: string;
    album?: string;
    albumMid?: string;
    duration?: number;
  };
}

/**
 * 按 MID 取一首 QM 歌曲
 * @param mid - 歌曲 MID
 * @returns 可播放的曲目；没有 MID 或找不到时返回 null
 */
export const fetchQQMusicSong = async (mid: string): Promise<Track | null> => {
  const songMid = mid.trim();
  if (!songMid) return null;
  const body = await qqmusic.song_info<SongInfoResponse>({ mid: songMid });
  if (body.code !== 200 || !body.song?.name) return null;
  const song: QMSong = {
    id: body.song.id ?? "",
    mid: body.song.mid || songMid,
    mediaMid: body.song.mediaMid,
    name: body.song.name,
    artist: body.song.artist ?? "",
    album: body.song.album,
    albumMid: body.song.albumMid,
    duration: body.song.duration ?? 0,
  };
  return qqSongToTrack(song);
};
