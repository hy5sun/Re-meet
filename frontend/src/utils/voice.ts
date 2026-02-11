import { getAvatarVoice } from "@/api/avatarService";
import type { AvatarVoiceType } from "@/types/avatar";

type VoiceRetryOptions = {
  retryIntervalMs?: number;
  maxWaitMs?: number;
};

type VoiceScheduleOptions = VoiceRetryOptions & {
  delayMs?: number;
};

const NOT_FOUND = Symbol("NOT_FOUND");
type FetchResult = string | null | typeof NOT_FOUND;

const voiceCache = new Map<string, string>();
let activeAudio: HTMLAudioElement | null = null;
let audioContext: AudioContext | null = null;
const sourceCache = new WeakMap<HTMLAudioElement, MediaElementAudioSourceNode>();

const GAIN_VALUE = 1.5;

const getAudioContext = (): AudioContext => {
  if (!audioContext || audioContext.state === "closed") {
    audioContext = new AudioContext();
  }
  return audioContext;
};

const cacheKey = (avatarId: string, type: AvatarVoiceType) =>
  `${avatarId}:${type}`;

const playAudioUrl = (url: string) => {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio = null;
  }

  const audio = new Audio(url);
  audio.crossOrigin = "anonymous";
  activeAudio = audio;
  console.log("[voice] play:", url);

  const ctx = getAudioContext();
  if (ctx.state === "suspended") {
    ctx.resume();
  }

  let source = sourceCache.get(audio);
  if (!source) {
    source = ctx.createMediaElementSource(audio);
    sourceCache.set(audio, source);
  }

  const gainNode = ctx.createGain();
  gainNode.gain.value = GAIN_VALUE;

  // DynamicsCompressor: 큰 소리 클리핑 방지
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -24; // 이 dB 이상이면 압축 시작
  compressor.knee.value = 12; // 압축 곡선 부드러움 정도
  compressor.ratio.value = 8; // 압축 비율 (8:1)
  compressor.attack.value = 0.003; // 압축 시작 반응 속도 (초)
  compressor.release.value = 0.15; // 압축 해제 속도 (초)

  source.connect(gainNode).connect(compressor).connect(ctx.destination);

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
    gainNode.disconnect();
    compressor.disconnect();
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
): Promise<FetchResult> => {
  const key = cacheKey(avatarId, type);
  const cached = voiceCache.get(key);
  if (cached) return cached;

  try {
    const data = await getAvatarVoice(avatarId, type);
    if (data?.voiceUrl) {
      voiceCache.set(key, data.voiceUrl);
      return data.voiceUrl;
    }
    return null;
  } catch (error) {
    const status = getErrorStatus(error);
    if (status === 404) {
      return NOT_FOUND;
    }
    throw error;
  }
};

const MAX_NOT_FOUND_RETRIES = 3;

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
  let notFoundCount = 0;

  const attempt = async () => {
    if (cancelled) return;
    if (Date.now() - startAt > maxWaitMs) return;

    try {
      const result = await fetchVoiceUrl(avatarId, type);
      if (cancelled) return;

      if (result === NOT_FOUND) {
        notFoundCount++;
        if (notFoundCount >= MAX_NOT_FOUND_RETRIES) {
          console.log("[voice] prefetch stopped: 404 x", notFoundCount);
          return;
        }
        timer = setTimeout(attempt, retryIntervalMs);
      } else if (!result) {
        timer = setTimeout(attempt, retryIntervalMs);
      }
    } catch {
      // non-404 error: stop retrying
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
  let notFoundCount = 0;

  const attempt = async () => {
    if (cancelled) return;
    if (Date.now() - startAt > maxWaitMs) return;

    try {
      const result = await fetchVoiceUrl(avatarId, type);
      if (cancelled) return;

      if (result === NOT_FOUND) {
        notFoundCount++;
        if (notFoundCount >= MAX_NOT_FOUND_RETRIES) {
          console.log("[voice] schedule stopped: 404 x", notFoundCount);
          return;
        }
        timer = setTimeout(attempt, retryIntervalMs);
        return;
      }

      if (!result) {
        timer = setTimeout(attempt, retryIntervalMs);
        return;
      }

      const waitMs = Math.max(0, targetTime - Date.now());
      timer = setTimeout(() => {
        if (!cancelled) {
          playAudioUrl(result);
        }
      }, waitMs);
    } catch {
      // non-404 error: stop retrying
    }
  };

  attempt();

  return () => {
    cancelled = true;
    if (timer) clearTimeout(timer);
  };
};
