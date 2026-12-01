/**
 * 感官反馈模块：
 * 1. 真实本地 WAV 音效预加载 + Web Audio / HTML5 Audio 双通道播放 + 合成器兜底
 * 2. 强力兼容移动端（iOS Safari / 微信 / Android）多手势 AudioContext 解锁，杜绝首音吞噬
 * 3. 手机端短震动节流封装
 */
import { getSettings } from './storage.js';

const AUDIO_VERSION = '20261127-3';
const AUDIO_MANIFEST = {
  bead: `./assets/audio/bead.wav?v=${AUDIO_VERSION}`,
  click: `./assets/audio/click.wav?v=${AUDIO_VERSION}`,
  tick: `./assets/audio/tick.wav?v=${AUDIO_VERSION}`,
  select: `./assets/audio/select.wav?v=${AUDIO_VERSION}`,
  color_done: `./assets/audio/color_done.wav?v=${AUDIO_VERSION}`,
  iron: `./assets/audio/iron.wav?v=${AUDIO_VERSION}`,
  peel: `./assets/audio/peel.wav?v=${AUDIO_VERSION}`,
  scrape: `./assets/audio/scrape.wav?v=${AUDIO_VERSION}`,
  win: `./assets/audio/win.wav?v=${AUDIO_VERSION}`,
};

// 落豆五声音阶播放倍率（C5 ~ E6 对应音高递增，超级解压）
const BEAD_RATES = [0.88, 0.98, 1.1, 1.31, 1.47, 1.75, 1.96, 2.2];
const BEAD_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

class FeedbackManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.rawBuffers = new Map();
    this.decodedBuffers = new Map();
    this.htmlAudioPool = new Map();
    this.preloadStarted = false;
    this.loadedCount = 0;
    this.totalCount = Object.keys(AUDIO_MANIFEST).length;

    this.lastVibrateAt = 0;
    this.lastIronSoundAt = 0;
    this.lastScrapeSoundAt = 0;

    // 页面加载后立即异步预加载所有 WAV 音效资源
    if (typeof window !== 'undefined') {
      this.preloadAll();
    }
  }

  /**
   * 预加载所有本地 WAV 文件（同时准备 ArrayBuffer 与 HTML5 Audio 备选池）
   */
  preloadAll() {
    if (this.preloadStarted) return;
    this.preloadStarted = true;

    for (const [name, url] of Object.entries(AUDIO_MANIFEST)) {
      // 1. HTML5 Audio 备选实例（保证即使 Web Audio 未解码完成也能立即播放）
      try {
        const audio = new Audio();
        audio.preload = 'auto';
        audio.src = url;
        this.htmlAudioPool.set(name, audio);
      } catch {
        // 忽略受限环境
      }

      // 2. Fetch 二进制数据供 Web Audio 低延迟解码播放
      fetch(url)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.arrayBuffer();
        })
        .then((arrBuf) => {
          this.rawBuffers.set(name, arrBuf);
          this.loadedCount = this.rawBuffers.size;
          if (this.ctx) {
            this.decodeSingle(name, arrBuf);
          }
        })
        .catch(() => {
          // 例如直接 file:// 打开时 fetch 受限，自动退回 HTML5 Audio 或内置合成器
        });
    }
  }

  decodeSingle(name, arrBuf) {
    if (!this.ctx || this.decodedBuffers.has(name)) return;
    const copy = arrBuf.slice(0);
    this.ctx.decodeAudioData(
      copy,
      (audioBuffer) => {
        this.decodedBuffers.set(name, audioBuffer);
      },
      () => {
        // 解码失败时自动使用 HTML5 Audio / 合成器兜底
      }
    );
  }

  decodeAllPending() {
    if (!this.ctx) return;
    for (const [name, arrBuf] of this.rawBuffers.entries()) {
      if (!this.decodedBuffers.has(name)) {
        this.decodeSingle(name, arrBuf);
      }
    }
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.95;
      this.masterGain.connect(this.ctx.destination);
      this.decodeAllPending();
    }
    return this.ctx;
  }

  /**
   * 移动端全手势音频解锁（在 touchstart / touchend / pointerdown / click 时调用）
   */
  unlock() {
    // 兼容 iOS 17+ 静音拨片模式切换至 playback 会话
    try {
      if (navigator.audioSession && navigator.audioSession.type !== 'playback') {
        navigator.audioSession.type = 'playback';
      }
    } catch {
      // 非支持浏览器静默忽略
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state !== 'running') {
      ctx.resume().catch(() => {});
      // 播放 1 帧静音脉冲，彻底唤醒 iOS Safari Web Audio 硬件通道
      try {
        const silent = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(ctx.destination);
        src.start(0);
      } catch {
        // 忽略
      }
    }

    this.decodeAllPending();
  }

  getAudioStatus() {
    const state = this.ctx ? this.ctx.state : 'uninitialized';
    return {
      loaded: this.loadedCount,
      decoded: this.decodedBuffers.size,
      total: this.totalCount,
      state,
    };
  }

  /**
   * 手机端短震动反馈（带节流，防止高速滑涂时马达粘连）
   */
  vibrate(duration = 12, minInterval = 30) {
    if (!getSettings().vibrateEnabled) return;
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    const now = performance.now();
    if (now - this.lastVibrateAt < minInterval) return;
    this.lastVibrateAt = now;
    try {
      navigator.vibrate(duration);
    } catch {
      // 部分受限环境静默忽略
    }
  }

  /**
   * 统一播放入口：优先 Web Audio Buffer -> 备选 HTML5 Audio -> 内置合成器兜底
   */
  playSound(name, { rate = 1, volume = 0.85, fallbackSynth = null } = {}) {
    if (!getSettings().soundEnabled) return;
    const ctx = this.ensureContext();

    // 1. Web Audio 处于 running 且已解码完成 -> 最低延迟、支持完美重叠与变调
    if (ctx && ctx.state === 'running' && this.decodedBuffers.has(name)) {
      this.playWebAudioBuffer(ctx, this.decodedBuffers.get(name), rate, volume);
      return;
    }

    // 2. 若上下文尚未 running，尝试同步 resume 并在回调中补播，同时优先用 HTML5 Audio 确保首音不丢失
    if (ctx && ctx.state !== 'running') {
      ctx
        .resume()
        .then(() => {
          this.decodeAllPending();
          if (this.decodedBuffers.has(name)) {
            this.playWebAudioBuffer(ctx, this.decodedBuffers.get(name), rate, volume);
          } else if (fallbackSynth) {
            fallbackSynth(ctx);
          }
        })
        .catch(() => {
          this.playHtmlAudio(name, rate, volume);
        });
      return;
    }

    // 3. 若 Web Audio 已 running 但 WAV 仍在解码途中，使用 HTML5 Audio 或内置合成器即时响应
    if (!this.playHtmlAudio(name, rate, volume) && ctx && fallbackSynth) {
      fallbackSynth(ctx);
    }
  }

  playWebAudioBuffer(ctx, buffer, rate, volume) {
    try {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = rate;

      const gain = ctx.createGain();
      gain.gain.value = volume;

      src.connect(gain);
      gain.connect(this.masterGain || ctx.destination);
      src.start(0);
    } catch {
      // 忽略单次异常
    }
  }

  playHtmlAudio(name, rate, volume) {
    const base = this.htmlAudioPool.get(name);
    if (!base) return false;
    try {
      const node = base.cloneNode(true);
      node.volume = Math.min(1, Math.max(0.1, volume));
      node.playbackRate = Math.min(2.5, Math.max(0.6, rate));
      const p = node.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
      return true;
    } catch {
      return false;
    }
  }

  // ==================== 各类游戏音效接口 ====================

  playBead(comboIndex = 0) {
    this.vibrate(12, 28);
    const rate = BEAD_RATES[comboIndex % BEAD_RATES.length];
    this.playSound('bead', {
      rate,
      volume: 0.82,
      fallbackSynth: (ctx) => this.synthTone(ctx, BEAD_NOTES[comboIndex % BEAD_NOTES.length], 0.09, 0.34),
    });
  }

  playColorComplete() {
    this.vibrate([16, 30, 18], 60);
    this.playSound('color_done', {
      volume: 0.88,
      fallbackSynth: (ctx) => {
        this.synthTone(ctx, 783.99, 0.16, 0.32, 0);
        this.synthTone(ctx, 1046.5, 0.22, 0.34, 0.08);
      },
    });
  }

  playRouletteTick() {
    this.vibrate(8, 35);
    this.playSound('tick', {
      volume: 0.68,
      fallbackSynth: (ctx) => this.synthTone(ctx, 640, 0.04, 0.24),
    });
  }

  playSelectLock() {
    this.vibrate([18, 25, 24], 50);
    this.playSound('select', {
      volume: 0.9,
      fallbackSynth: (ctx) => {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.synthTone(ctx, f, 0.18, 0.28, i * 0.055));
      },
    });
  }

  playIronSteam() {
    this.vibrate(8, 95);
    const nowMs = performance.now();
    if (nowMs - this.lastIronSoundAt < 120) return;
    this.lastIronSoundAt = nowMs;
    this.playSound('iron', { volume: 0.72 });
  }

  playPeel() {
    this.vibrate(15, 60);
    this.playSound('peel', { volume: 0.85 });
  }

  playScrape() {
    this.vibrate(10, 42);
    const nowMs = performance.now();
    if (nowMs - this.lastScrapeSoundAt < 60) return;
    this.lastScrapeSoundAt = nowMs;
    this.playSound('scrape', { volume: 0.82 });
  }

  playWin() {
    this.vibrate([20, 40, 20, 40, 35], 100);
    this.playSound('win', {
      volume: 0.92,
      fallbackSynth: (ctx) => {
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) =>
          this.synthTone(ctx, f, 0.36, 0.3, i * 0.08)
        );
      },
    });
  }

  playClick() {
    this.vibrate(8, 40);
    this.playSound('click', {
      volume: 0.75,
      fallbackSynth: (ctx) => this.synthTone(ctx, 820, 0.06, 0.26),
    });
  }

  playTestSound() {
    this.unlock();
    this.playColorComplete();
  }

  synthTone(ctx, freq, dur, vol = 0.32, delay = 0) {
    try {
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(this.masterGain || ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.01);
    } catch {
      // 忽略
    }
  }
}

export const feedback = new FeedbackManager();
