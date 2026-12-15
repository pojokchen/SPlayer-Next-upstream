<script setup lang="ts">
import { dialog } from "@/composables/useDialog";
import { toast } from "@/composables/useToast";
import { useDataStore } from "@/stores/data";
import { getPlatformAccountAdapter } from "@/apis/login/platform";
import { PLATFORM_SHORT_NAME, type PlatformProfile } from "@shared/types/platform";
import IconLucideUserRound from "~icons/lucide/user-round";

const { t } = useI18n();
const data = useDataStore();
const account = getPlatformAccountAdapter("qqmusic");

const loginOpen = ref(false);
const cookieOpen = ref(false);
const popoverOpen = ref(false);
const qrKey = ref(account.qrLoginOptions?.[0]?.key ?? "");

const profile = computed(() => data.getPlatformProfile("qqmusic"));
const qrOption = computed(() =>
  account.qrLoginOptions?.find((option) => option.key === qrKey.value),
);
const qrAdapter = computed(
  () => qrOption.value?.adapter ?? account.qrLoginOptions?.[0]?.adapter ?? account.qrLogin,
);

/**
 * 向主进程核对 QM 凭据，失败时保留已持久化的资料
 * @param keepOnFailure - 查询失败是否保留当前资料
 */
const refresh = async (keepOnFailure = true): Promise<boolean> => {
  const current = data.getPlatformProfile("qqmusic");
  const latest = await account.fetchProfile();
  if (latest) {
    data.setPlatformProfile("qqmusic", latest);
    return true;
  }
  if (!keepOnFailure && current === data.getPlatformProfile("qqmusic")) {
    data.clearPlatformProfile("qqmusic");
  }
  return false;
};

onMounted(() => void refresh());
useEventListener(window, "focus", () => {
  if (profile.value) void refresh();
});
useIntervalFn(
  () => {
    if (document.visibilityState === "visible" && profile.value) void refresh();
  },
  5 * 60 * 1000,
);

/** 未登录时打开扫码，已登录交给弹出层 */
const onTriggerClick = (): void => {
  if (!profile.value) loginOpen.value = true;
};

/**
 * 扫码确认后补齐资料，补不到则视为登录失败
 * @param confirmed - 扫码阶段已拿到的基础资料
 */
const handleQrSuccess = async (confirmed?: PlatformProfile): Promise<void> => {
  if (confirmed) data.setPlatformProfile("qqmusic", confirmed);
  const ok = await refresh(true);
  if (!ok && !data.getPlatformProfile("qqmusic")) {
    toast.error(t("login.failed"));
    return;
  }
  loginOpen.value = false;
  toast.success(t("login.success"));
};

/**
 * 写入 QM Cookie 并用资料接口验证
 * @param value - 用户粘贴的 Cookie
 * @returns 是否登录成功
 */
const submitCookie = async (value: string): Promise<boolean> => {
  if (!account.setCookie) return false;
  try {
    const saved = await account.setCookie(value);
    if (!saved) {
      toast.error(t("settings.platformLogin.toast.cookieInvalid"));
      return false;
    }
    const latest = await account.fetchProfile();
    if (!latest) {
      await account.logout();
      data.clearPlatformProfile("qqmusic");
      toast.error(t("settings.platformLogin.toast.cookieInvalid"));
      return false;
    }
    data.setPlatformProfile("qqmusic", latest);
    loginOpen.value = false;
    toast.success(t("login.success"));
    return true;
  } catch {
    toast.error(t("login.failed"));
    return false;
  }
};

/** 清除 QM 会话和侧边栏资料 */
const handleLogout = async (): Promise<void> => {
  popoverOpen.value = false;
  const ok = await dialog.confirm({
    title: t("login.logoutConfirmTitle"),
    content: t("login.logoutConfirmDesc"),
    type: "warning",
  });
  if (!ok) return;
  await account.logout();
  data.clearPlatformProfile("qqmusic");
  toast.success(t("login.logoutDone"));
};
</script>

<template>
  <SPopover
    v-if="profile"
    v-model:open="popoverOpen"
    trigger="click"
    align="end"
    content-class="w-40"
  >
    <template #trigger>
      <div
        class="app-no-drag inline-flex items-center gap-2 h-10 pl-1 pr-3 lt-sidebar:pr-1 rounded-full bg-on-surface/6 hover:bg-on-surface/10 transition-colors cursor-pointer select-none"
      >
        <span
          class="size-8 rounded-full overflow-hidden bg-on-surface/10 flex items-center justify-center"
        >
          <img
            v-if="profile.avatarUrl"
            :src="profile.avatarUrl"
            alt="avatar"
            class="size-full object-cover"
            referrerpolicy="no-referrer"
          />
          <IconLucideUserRound v-else class="size-4 text-on-surface-variant" />
        </span>
        <span class="text-sm text-on-surface max-w-[7rem] truncate lt-sidebar:hidden">
          {{ profile.nickname || t("login.unknownUser") }}
        </span>
        <STag v-if="profile.isVip" size="small" round class="lt-sidebar:hidden">VIP</STag>
        <IconLucideChevronDown
          :class="[
            'size-3 text-on-surface-variant transition-transform duration-200 lt-sidebar:hidden',
            popoverOpen && 'rotate-180',
          ]"
        />
      </div>
    </template>

    <div class="flex flex-col items-center gap-2">
      <span
        class="size-12 rounded-full overflow-hidden bg-on-surface/10 flex items-center justify-center"
      >
        <img
          v-if="profile.avatarUrl"
          :src="profile.avatarUrl"
          alt="avatar"
          class="size-full object-cover"
          referrerpolicy="no-referrer"
        />
        <IconLucideUserRound v-else class="size-5 text-on-surface-variant" />
      </span>
      <span class="w-full text-sm font-semibold text-on-surface text-center truncate">
        {{ profile.nickname || t("login.unknownUser") }}
      </span>
      <STag v-if="profile.isVip" size="small" round>VIP</STag>
      <SDivider class="w-full" />
      <SButton variant="secondary" size="small" block @click="handleLogout">
        <template #icon><IconLucideLogOut /></template>
        {{ t("login.logout") }}
      </SButton>
    </div>
  </SPopover>

  <SButton
    v-else
    class="app-no-drag"
    variant="tertiary"
    :size="40"
    circle
    @click="onTriggerClick"
  >
    <template #icon><IconLucideUserRound /></template>
  </SButton>

  <QrLoginDialog
    v-if="qrAdapter"
    v-model:open="loginOpen"
    v-model:method-key="qrKey"
    :paused="cookieOpen"
    :title="t('login.platformTitle', { name: PLATFORM_SHORT_NAME.qqmusic })"
    :method="qrOption ? t(qrOption.labelKey) : undefined"
    :methods="account.qrLoginOptions"
    :adapter="qrAdapter"
    :cookie-login="() => (cookieOpen = true)"
    @success="handleQrSuccess"
  />
  <LoginCookieDialog
    v-model:open="cookieOpen"
    platform="qqmusic"
    :submit-cookie="submitCookie"
  />
</template>
