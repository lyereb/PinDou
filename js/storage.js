/**
 * 本地持久化：作品成绩记录（最佳用时、最近用时、完成次数）与设置项
 */
const STORAGE_KEY = 'pindou_girl_h5_save_v1';

const DEFAULT_STATE = {
  version: 1,
  settings: {
    soundEnabled: true,
    vibrateEnabled: true,
  },
  records: {},
};

let memoryState = loadRaw();

function loadRaw() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredCloneSafe(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      version: 1,
      settings: {
        soundEnabled: parsed?.settings?.soundEnabled ?? true,
        vibrateEnabled: parsed?.settings?.vibrateEnabled ?? true,
      },
      records: parsed?.records && typeof parsed.records === 'object' ? parsed.records : {},
    };
  } catch {
    return structuredCloneSafe(DEFAULT_STATE);
  }
}

function saveRaw() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryState));
  } catch {
    // 隐私模式或存储配额不足时静默降级为内存保存
  }
}

function structuredCloneSafe(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function getSettings() {
  return { ...memoryState.settings };
}

export function updateSettings(patch) {
  memoryState.settings = { ...memoryState.settings, ...patch };
  saveRaw();
  return getSettings();
}

export function getAllRecords() {
  return { ...memoryState.records };
}

export function getRecord(patternId) {
  return memoryState.records[patternId] || null;
}

export function getCompletedCount() {
  return Object.values(memoryState.records).filter((r) => r && r.completed).length;
}

/**
 * 记录作品完成成绩，返回是否刷新最快记录
 */
export function recordCompletion(patternId, timeMs) {
  const safeMs = Math.max(100, Math.round(timeMs));
  const prev = memoryState.records[patternId];
  const prevBestMs = prev?.bestTimeMs ?? null;
  const isNewBest = prevBestMs === null || safeMs < prevBestMs;
  const bestTimeMs = isNewBest ? safeMs : prevBestMs;
  const playCount = (prev?.playCount || 0) + 1;

  memoryState.records[patternId] = {
    completed: true,
    bestTimeMs,
    lastTimeMs: safeMs,
    playCount,
    updatedAt: Date.now(),
  };
  saveRaw();

  return {
    isNewBest,
    bestTimeMs,
    prevBestMs,
    lastTimeMs: safeMs,
    playCount,
  };
}

/**
 * 将毫秒格式化为 MM:SS.d（如 00:42.8）
 */
export function formatTime(ms) {
  if (ms === null || ms === undefined || Number.isNaN(ms)) return '--:--.-';
  const clamped = Math.max(0, ms);
  const totalTenths = Math.floor(clamped / 100);
  const tenths = totalTenths % 10;
  const totalSeconds = Math.floor(totalTenths / 10);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60);
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return `${mm}:${ss}.${tenths}`;
}
