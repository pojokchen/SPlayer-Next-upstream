import type { CoverItem } from "@/types/artist";
import { useDataStore } from "@/stores/data";
import {
  fetchQQMusicHomePlaylists,
  fetchQQMusicHomeArtists,
  fetchQQMusicHomeAlbums,
} from "@/apis/recommend/qqmusic";

/** 首页推荐内容缓存有效期 */
const CACHE_TTL = 30 * 60 * 1000;

/** 首页推荐内容缓存 */
interface DiscoverCache {
  at: number;
  loggedIn: boolean;
  recommend: CoverItem[];
  artists: CoverItem[];
  albums: CoverItem[];
}

/** 模块级缓存，跨页面 / 重新挂载复用 */
let cache: DiscoverCache | null = null;

/** 包裹拉取：失败记日志并回退空数组，单区块失败不影响整体 */
const safe = (label: string, task: Promise<CoverItem[]>): Promise<CoverItem[]> =>
  task.catch((error) => {
    console.warn(`[home] ${label} failed:`, error);
    return [];
  });

/**
 * 首页推荐内容
 *
 * 聚合「推荐歌单 / 歌手 / 新碟」三个区块，统一拉取与缓存
 * 命中缓存（30 分钟内、登录态一致）直接复用，避免重新挂载首页时重复请求
 * QM 没有对等的雷达歌单，这个区块不再提供
 */
export const useHomeDiscover = () => {
  const { t } = useI18n();
  const data = useDataStore();

  /** 推荐歌单 */
  const recommendPlaylists = shallowRef<CoverItem[]>([]);
  /** 歌手推荐 */
  const artists = shallowRef<CoverItem[]>([]);
  /** 新碟上架 */
  const newAlbums = shallowRef<CoverItem[]>([]);

  /** 是否已登录 QM */
  const loggedIn = computed(() => data.getPlatformProfile("qqmusic") !== null);

  /** 推荐歌单标题 */
  const recommendTitle = computed(() =>
    loggedIn.value ? t("home.recommend.title") : t("home.recommend.titleGuest"),
  );
  /** 推荐歌单副标题 */
  const recommendSubtitle = computed(() =>
    loggedIn.value ? t("home.recommend.subtitle") : t("home.recommend.subtitleGuest"),
  );

  /** 用缓存填充各区块 */
  const apply = (entry: DiscoverCache): void => {
    recommendPlaylists.value = entry.recommend;
    artists.value = entry.artists;
    newAlbums.value = entry.albums;
  };

  /** 拉取首页推荐内容 */
  const load = async (): Promise<void> => {
    const signedIn = loggedIn.value;
    if (cache && cache.loggedIn === signedIn && Date.now() - cache.at < CACHE_TTL) {
      apply(cache);
      return;
    }
    const [recommend, artistList, albums] = await Promise.all([
      safe("recommend playlists", fetchQQMusicHomePlaylists()),
      safe("artists", fetchQQMusicHomeArtists()),
      safe("new albums", fetchQQMusicHomeAlbums()),
    ]);
    cache = { at: Date.now(), loggedIn: signedIn, recommend, artists: artistList, albums };
    apply(cache);
  };

  // 登录态变化
  watch(loggedIn, () => {
    void load();
  });

  return {
    recommendPlaylists,
    recommendTitle,
    recommendSubtitle,
    artists,
    newAlbums,
    load,
  };
};
