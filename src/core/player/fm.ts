/**
 * 猜你喜欢
 */

import type { Track } from "@shared/types/player";
import { fetchQQMusicGuessLike } from "@/apis/recommend/qqmusic";
import { useStatusStore } from "@/stores/status";

/** 剩余曲目不足此数时后台续推，单次返回约 5 首 */
const FM_PREFETCH_AHEAD = 1;

let pool: Track[] = [];
/** 续推在途 promise，并发复用 */
let fetchingPromise: Promise<void> | null = null;

/** 当前曲目；池空返回 null */
export const current = (): Track | null => pool[0] ?? null;

/** 池是否非空 */
export const hasTracks = (): boolean => pool.length > 0;

/**
 * 拉一批猜你喜欢追加到池末
 * @returns 追加完成；未登录或没有新曲时不改池
 */
const fetchMore = (): Promise<void> => {
  if (fetchingPromise) return fetchingPromise;
  fetchingPromise = (async () => {
    try {
      const more = (await fetchQQMusicGuessLike()) ?? [];
      const seen = new Set(pool.map((track) => track.id));
      const fresh = more.filter((track) => !seen.has(track.id));
      if (fresh.length > 0) pool = [...pool, ...fresh];
    } catch (error) {
      console.error("[fm] 拉取失败:", error);
    } finally {
      fetchingPromise = null;
    }
  })();
  return fetchingPromise;
};

/** 剩余曲目临近阈值时后台续推 */
const maybeFetch = (): void => {
  if (pool.length <= FM_PREFETCH_AHEAD) void fetchMore();
};

/** 弹出队头并保证剩余至少一首，无可用曲目返回 null */
const advance = async (): Promise<Track | null> => {
  pool = pool.slice(1);
  maybeFetch();
  if (pool.length === 0) {
    await fetchMore();
    if (pool.length === 0) return null;
  }
  return current();
};

/**
 * 启动猜你喜欢播放
 * @returns 首曲 Track 实例，无可用曲目时返回 null
 */
export const start = async (): Promise<Track | null> => {
  const status = useStatusStore();
  status.fmOptions = { mode: "DEFAULT" };
  if (pool.length === 0) await fetchMore();
  return current();
};

/**
 * 推进到下一首
 * @returns 下一首 Track 实例，池空时返回 null
 */
export const next = (): Promise<Track | null> => advance();

/**
 * 切到下一首
 * @returns 下一首 Track 实例，池空时返回 null
 */
export const dislikeCurrent = async (): Promise<Track | null> => {
  if (!current()) return null;
  return advance();
};
