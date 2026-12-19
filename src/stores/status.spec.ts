import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";
import piniaPersistedstate from "pinia-plugin-persistedstate";
import { useStatusStore } from "@/stores/status";

/**
 * 新建带持久化插件的 Pinia，并设为当前实例
 */
const usePersistedPinia = (): void => {
  const pinia = createPinia().use(piniaPersistedstate);
  createApp({}).use(pinia);
  setActivePinia(pinia);
};

describe("搜索页默认平台", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("没有保存过选择时默认 QQ 音乐", () => {
    usePersistedPinia();
    expect(useStatusStore().searchPlatform).toBe("qqmusic");
  });

  it("已保存的网易云选择不被默认值覆盖", () => {
    localStorage.setItem("status", JSON.stringify({ searchPlatform: "netease" }));
    usePersistedPinia();
    expect(useStatusStore().searchPlatform).toBe("netease");
  });
});
