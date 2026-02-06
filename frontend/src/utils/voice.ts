import { getAvatarVoice } from "@/api/avatarService";
import type { AvatarVoiceType } from "@/types/avatar";

type VoiceRetryOptions = {
  retryIntervalMs?: number;
  maxWaitMs?: number;
};

type VoiceScheduleOptions = VoiceRetryOptions & {
  delayMs?: number;
};

const voiceCache = new Map<string, string>();
let activeAudio: HTMLAudioElement | null = null;

const cacheKey = (avatarId: string, type: AvatarVoiceType) =>
  `${avatarId}:${type}`;

const playAudioUrl = (url: string) => {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio = null;
  }

  const audio = new Audio(url);
  activeAudio = audio;
  console.log("[voice] play:", url);

  const playPromise = audio.play();
  if (playPromise) {
    playPromise.catch((error) => {
      console.warn("[voice] audio play failed:", error);
    });
  }

  audio.onerror = (event) => {
    console.warn("[voice] audio error:", event);
  };

  audio.onended = () => {
    if (activeAudio === audio) {
      activeAudio = null;
    }
    console.log("[voice] ended:", url);
  };
};

const getErrorStatus = (error: unknown): number | undefined => {
  if (typeof error !== "object" || error === null) return undefined;
  const maybe = error as { response?: { status?: unknown } };
  const status = maybe.response?.status;
  return typeof status === "number" ? status : undefined;
};

const fetchVoiceUrl = async (
  avatarId: string,
  type: AvatarVoiceType,
): Promise<string | null> => {
  const key = cacheKey(avatarId, type);
  const cached = voiceCache.get(key);
  if (cached) return cached;

  try {
    console.log("[voice] fetch start:", { avatarId, type });
    const data = await getAvatarVoice(avatarId, type);
    if (data?.voiceUrl) {
      voiceCache.set(key, data.voiceUrl);
      console.log("[voice] fetch success:", data.voiceUrl);
      return data.voiceUrl;
    }
    console.warn("[voice] fetch returned empty url");
    return null;
  } catch (error) {
    const status = getErrorStatus(error);
    if (status === 404) {
      console.log("[voice] not ready (404)");
      return null;
    }
    console.warn("[voice] fetch failed:", error);
    throw error;
  }
};

export const prefetchAvatarVoice = (
  avatarId: string,
  type: AvatarVoiceType,
  options: VoiceRetryOptions = {},
) => {
  const retryIntervalMs = options.retryIntervalMs ?? 2000;
  const maxWaitMs = options.maxWaitMs ?? 30000;
  const startAt = Date.now();
  let cancelled = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  console.log("[voice] prefetch start:", { avatarId, type });

  const attempt = async () => {
    if (cancelled) return;

    const elapsed = Date.now() - startAt;
    if (elapsed > maxWaitMs) return;

    try {
      const url = await fetchVoiceUrl(avatarId, type);
      if (cancelled) return;
      if (!url) {
        console.log("[voice] prefetch retry in", retryIntervalMs, "ms");
        timer = setTimeout(attempt, retryIntervalMs);
      }
    } catch (error) {
      console.warn("[voice] prefetch failed:", error);
    }
  };

  attempt();

  return () => {
    cancelled = true;
    if (timer) clearTimeout(timer);
  };
};

export const scheduleAvatarVoice = (
  avatarId: string,
  type: AvatarVoiceType,
  options: VoiceScheduleOptions = {},
) => {
  const delayMs = options.delayMs ?? 0;
  const retryIntervalMs = options.retryIntervalMs ?? 2000;
  const maxWaitMs = options.maxWaitMs ?? 30000;
  const startAt = Date.now();
  const targetTime = startAt + delayMs;
  let cancelled = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  console.log("[voice] schedule start:", { avatarId, type, delayMs });

  const attempt = async () => {
    if (cancelled) return;

    const elapsed = Date.now() - startAt;
    if (elapsed > maxWaitMs) return;

    try {
      const url = await fetchVoiceUrl(avatarId, type);
      if (cancelled) return;

      if (!url) {
        console.log("[voice] schedule retry in", retryIntervalMs, "ms");
        timer = setTimeout(attempt, retryIntervalMs);
        return;
      }

      const waitMs = Math.max(0, targetTime - Date.now());
      console.log("[voice] scheduled in", waitMs, "ms");
      timer = setTimeout(() => {
        if (!cancelled) {
          playAudioUrl(url);
        }
      }, waitMs);
    } catch (error) {
      console.warn("[voice] schedule failed:", error);
    }
  };

  attempt();

  return () => {
    cancelled = true;
    if (timer) clearTimeout(timer);
  };
};
