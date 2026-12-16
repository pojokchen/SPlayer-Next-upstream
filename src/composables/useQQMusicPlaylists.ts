import { useDataStore } from "@/stores/data";
import {
  fetchQQMusicCreatedPlaylists,
  fetchQQMusicFavPlaylists,
  type QQMusicPlaylist,
} from "@/apis/playlist/account";

const created = shallowRef<QQMusicPlaylist[]>([]);
const subscribed = shallowRef<QQMusicPlaylist[]>([]);
/** 至少完成过一次刷新；刷新期间保留旧列表 */
const ready = ref(false);

/**
 * 提供侧边栏和设置页共用的 QM 歌单列表
 * @returns 自建歌单、收藏歌单、是否已刷新和刷新方法
 */
export const useQQMusicPlaylists = () => {
  const data = useDataStore();

  /**
   * 按当前 QM 登录态刷新歌单，未登录时清空
   */
  const refresh = async (): Promise<void> => {
    if (!data.getPlatformProfile("qqmusic")) {
      created.value = [];
      subscribed.value = [];
      ready.value = true;
      return;
    }
    const [mine, fav] = await Promise.all([
      fetchQQMusicCreatedPlaylists(),
      fetchQQMusicFavPlaylists(),
    ]);
    created.value = mine ?? [];
    subscribed.value = fav ?? [];
    ready.value = true;
  };

  return { created, subscribed, ready, refresh };
};
