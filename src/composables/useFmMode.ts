import { useDataStore } from "@/stores/data";
import { useStatusStore } from "@/stores/status";
import { toast } from "@/composables/useToast";
import * as player from "@/core/player";

/**
 * 猜你喜欢
 *
 * 调用 QM 猜你喜欢拉一批推荐，进入持续播放
 */
export const useFmMode = () => {
  const { t } = useI18n();
  const data = useDataStore();
  const status = useStatusStore();

  /**
   * 进入猜你喜欢
   */
  const enterFmMode = async (): Promise<void> => {
    if (status.fmMode) {
      toast.info(t("player.fm.already"));
      return;
    }
    if (!data.getPlatformProfile("qqmusic")) {
      toast.warning(t("player.fm.needLogin"));
      return;
    }
    const loading = toast.loading(t("player.fm.loading"), { duration: 0 });
    try {
      const ok = await player.playPersonalFm();
      if (ok) toast.success(t("player.fm.entered"));
      else toast.warning(t("player.fm.failed"));
    } catch (error) {
      console.error("[fm] 进入失败:", error);
      toast.warning(t("player.fm.failed"));
    } finally {
      loading.close();
    }
  };

  return { enterFmMode };
};
