/**
 * QM 模块注册表
 */

import type { QMModule } from "../core/types";

import leaderboard from "./leaderboard";
import lyric from "./lyric";
import match from "./match";
import search from "./search";
import album from "./album";
import artist from "./artist";
import song_info from "./song_info";
import song_list from "./song_list";
import user_detail from "./user_detail";
import song_url from "./song_url";
import comment from "./comment";
import { login_qr_key, login_qr_check } from "./login_qr";
import liked_songs from "./liked_songs";
import song_fav from "./song_fav";
import song_like from "./song_like";
import created_playlists from "./created_playlists";
import playlist_write from "./playlist_write";
import fav_playlists from "./fav_playlists";
import fav_playlist_write from "./fav_playlist_write";
import fav_albums from "./fav_albums";
import follow_singers from "./follow_singers";
import daily_songs from "./daily_songs";
import guess_like from "./guess_like";
import home_playlists from "./home_playlists";
import home_artists from "./home_artists";
import home_albums from "./home_albums";

export const modules: Record<string, QMModule> = {
  leaderboard,
  lyric,
  match,
  search,
  album,
  artist,
  song_info,
  song_list,
  user_detail,
  song_url,
  comment,
  login_qr_key,
  login_qr_check,
  liked_songs,
  song_fav,
  song_like,
  created_playlists,
  playlist_write,
  fav_playlists,
  fav_playlist_write,
  fav_albums,
  follow_singers,
  daily_songs,
  guess_like,
  home_playlists,
  home_artists,
  home_albums,
};
