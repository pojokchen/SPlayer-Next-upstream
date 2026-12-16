import type { Ref } from "vue";
import type { Collection } from "@/types/collection";
import { useUserStore } from "@/stores/user";
import { useDataStore } from "@/stores/data";
import { writeQQMusicFavPlaylist } from "@/apis/playlist/account";
import { useQQMusicPlaylists } from "@/composables/useQQMusicPlaylists";
import { toast } from "@/composables/useToast";

/**
 * 通用收藏 / 取消收藏
 *
 * 当前支持：netease playlist / album，qqmusic playlist
 * 待接入：netease radio
 */
export const useCollectionSubscribe = (collection: Ref<Collection | null>) => {
  const { t } = useI18n();
  const userStore = useUserStore();
  const data = useDataStore();
  const qqPlaylists = useQQMusicPlaylists();
  const busy = ref(false);

  /** 当前是否已收藏 */
  const isSubscribed = computed(() => {
    const current = collection.value;
    if (!current) return false;
    if (current.source === "qqmusic" && current.type === "playlist") {
      return qqPlaylists.subscribed.value.some((item) => item.id === current.id);
    }
    if (current.source !== "netease") return false;
    if (current.type === "playlist") {
      return userStore.subscribedPlaylists.some((item) => item.id === current.id);
    }
    if (current.type === "album") {
      return userStore.albums.some((item) => item.id === current.id);
    }
    return false;
  });

  /** 是否显示收藏按钮：他人歌单或 NCM 专辑，自建歌单不显示 */
  const available = computed(() => {
    const current = collection.value;
    if (!current) return false;
    if (current.source === "qqmusic" && current.type === "playlist") {
      if (!qqPlaylists.ready.value) return false;
      return (
        Boolean(data.getPlatformProfile("qqmusic")) &&
        !qqPlaylists.created.value.some((item) => item.id === current.id)
      );
    }
    if (current.source !== "netease") return false;
    if (current.type === "playlist") {
      return !userStore.createdPlaylists.some((item) => item.id === current.id);
    }
    if (current.type === "album") return true;
    return false;
  });

  /** 切换收藏状态 */
  const toggle = async (): Promise<void> => {
    const current = collection.value;
    if (!current || busy.value || !available.value) return;
    busy.value = true;
    try {
      const next = !isSubscribed.value;
      if (current.type === "playlist" && current.source === "qqmusic") {
        await writeQQMusicFavPlaylist(current.id, next);
        await qqPlaylists.refresh();
      } else if (current.type === "playlist") {
        await userStore.togglePlaylistSubscribe(
          {
            id: current.id,
            name: current.title,
            cover: current.cover,
            description: current.description,
            owner: current.creator,
            trackCount: current.trackCount,
          },
          next,
        );
      } else if (current.type === "album") {
        await userStore.toggleAlbumSubscribe(current.id, next);
      }
    } catch (err) {
      const message = err instanceof Error && err.message ? err.message : t("liked.toast.failed");
      toast.error(message);
    } finally {
      busy.value = false;
    }
  };

  return { available, isSubscribed, busy, toggle };
};
