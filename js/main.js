/**
 * 主控制模块：页面状态机、滚动随机抽图、三段式解压触控交互、计时与作品墙联动
 */
import { PATTERNS, parsePattern, getPatternThumbnail } from './patterns.js';
import {
  getSettings,
  updateSettings,
  getAllRecords,
  getRecord,
  getCompletedCount,
  recordCompletion,
  formatTime,
} from './storage.js';
import { feedback } from './feedback.js';
import { BoardRenderer } from './renderer.js';

// ==================== DOM 引用 ====================
const screens = {
  home: document.getElementById('screen-home'),
  roulette: document.getElementById('screen-roulette'),
  game: document.getElementById('screen-game'),
  showcase: document.getElementById('screen-showcase'),
  gallery: document.getElementById('screen-gallery'),
};

const els = {
  homeProgressBadge: document.getElementById('home-progress-badge'),
  homeGuideCard: document.getElementById('home-guide-card'),
  btnStartGame: document.getElementById('btn-start-game'),
  btnOpenGallery: document.getElementById('btn-open-gallery'),
  btnOpenSettings: document.getElementById('btn-open-settings'),

  // 滚动选图
  btnRouletteBack: document.getElementById('btn-roulette-back'),
  rouletteViewport: document.getElementById('roulette-viewport'),
  rouletteTrack: document.getElementById('roulette-track'),
  rouletteHint: document.getElementById('roulette-hint'),
  rouletteResultPill: document.getElementById('roulette-result-pill'),
  rouletteResultText: document.getElementById('roulette-result-text'),
  btnRouletteConfirm: document.getElementById('btn-roulette-confirm'),
  btnRouletteConfirmLabel: document.getElementById('btn-roulette-confirm-label'),

  // 游戏界面
  btnGameBack: document.getElementById('btn-game-back'),
  btnGameReset: document.getElementById('btn-game-reset'),
  gamePatternName: document.getElementById('game-pattern-name'),
  gameTimer: document.getElementById('game-timer'),
  boardArea: document.getElementById('board-area'),
  boardFrame: document.getElementById('board-frame'),
  boardBase: document.getElementById('board-base'),
  boardFx: document.getElementById('board-fx'),
  boardBanner: document.getElementById('board-banner'),
  basketsPanel: document.getElementById('baskets-panel'),
  basketsRow: document.getElementById('baskets-row'),
  phaseGuidePanel: document.getElementById('phase-guide-panel'),
  phaseGuideText: document.getElementById('phase-guide-text'),
  phaseProgressWrap: document.getElementById('phase-progress-wrap'),
  phaseProgressBar: document.getElementById('phase-progress-bar'),
  peelArrowGuide: document.getElementById('peel-arrow-guide'),
  stageChips: Array.from(document.querySelectorAll('.stage-chip')),

  // 展示台
  btnShowcaseHome: document.getElementById('btn-showcase-home'),
  btnShowcaseGallery: document.getElementById('btn-showcase-gallery'),
  btnShowcaseNext: document.getElementById('btn-showcase-next'),
  showcasePatternName: document.getElementById('showcase-pattern-name'),
  showcaseArtworkImg: document.getElementById('showcase-artwork-img'),
  showcaseCurrentTime: document.getElementById('showcase-current-time'),
  showcaseBestTime: document.getElementById('showcase-best-time'),
  showcaseNewBadge: document.getElementById('showcase-new-badge'),

  // 作品墙
  btnGalleryBack: document.getElementById('btn-gallery-back'),
  galleryCountPill: document.getElementById('gallery-count-pill'),
  galleryGrid: document.getElementById('gallery-grid'),

  // 弹窗
  modalSettings: document.getElementById('modal-settings'),
  btnCloseSettings: document.getElementById('btn-close-settings'),
  toggleSound: document.getElementById('toggle-sound'),
  toggleVibrate: document.getElementById('toggle-vibrate'),
  audioStatusText: document.getElementById('audio-status-text'),
  btnTestAudio: document.getElementById('btn-test-audio'),

  modalDetail: document.getElementById('modal-detail'),
  btnCloseDetail: document.getElementById('btn-close-detail'),
  detailTitle: document.getElementById('detail-title'),
  detailImg: document.getElementById('detail-img'),
  detailBest: document.getElementById('detail-best'),
  detailLast: document.getElementById('detail-last'),
  detailCount: document.getElementById('detail-count'),

  modalGuide: document.getElementById('modal-guide'),
  btnCloseGuide: document.getElementById('btn-close-guide'),
};

const renderer = new BoardRenderer(els.boardBase, els.boardFx);
const app = document.getElementById('app');

let currentScreen = 'home';
let galleryReturnTo = 'home';
let lastPickedPatternId = null;
let pkRound = null;

// ==================== 滚动抽图状态 ====================
const ITEM_HEIGHT = 112;
const ROULETTE_COPIES = 6;
const roulette = {
  rafId: null,
  mode: 'idle', // idle | spinning | decelerating | locked
  offsetY: 0,
  lastFrameTime: 0,
  startOffsetY: 0,
  targetOffsetY: 0,
  decelStartTime: 0,
  decelDuration: 1850,
  lastTickIndex: -1,
  chosenPattern: null,
  launchTimer: null,
};

// ==================== 游戏局内状态 ====================
const game = {
  rawPattern: null,
  parsed: null,
  phase: 'beads', // beads | paper_cover | iron | peel | scrape | done
  activeColorIndex: 0,
  placedBeads: new Map(),
  ironProgress: new Map(),
  scrapedEdges: new Set(),
  paperCoverProgress: 0,
  paperCoverStartTime: 0,
  peelProgress: 0,
  peelAutoFinishing: false,
  peelStartX: 0,
  peelBaseProgress: 0,
  toolPos: null,
  touchAnchorPos: null,
  lastPointerPos: null,
  isPointerDown: false,
  comboCount: 0,
  timerStartedAt: null,
  elapsedMs: 0,
  rafId: null,
  bannerTimer: null,
  autoAdvanceTimer: null,
};

// ==================== 初始化 ====================
function init() {
  // 全平台多手势持续监听解锁音频（彻底解决 iOS / 微信 / 移动端 AudioContext 挂起无声问题）
  const unlockEvents = ['touchstart', 'touchend', 'pointerdown', 'click', 'keydown'];
  const handleUnlock = () => {
    feedback.unlock();
  };
  unlockEvents.forEach((evt) => {
    window.addEventListener(evt, handleUnlock, { passive: true, capture: true });
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) feedback.unlock();
  });

  syncSettingsUI();
  showScreen('home');
  bindNavigation();
  bindBoardEvents();

  window.addEventListener('resize', () => {
    if (currentScreen === 'game') renderer.resize();
  });
}

function showScreen(name) {
  if (currentScreen === 'roulette' && name !== 'roulette') {
    stopRouletteLoop();
  }
  if (currentScreen === 'game' && name !== 'game') {
    stopGameLoop();
  }

  Object.entries(screens).forEach(([key, el]) => {
    el.classList.toggle('active', key === name);
    el.inert = key !== name;
  });
  currentScreen = name;

  if (name === 'home') {
    refreshHomeBadge();
  } else if (name === 'roulette') {
    enterRouletteScreen();
  } else if (name === 'gallery') {
    renderGallery();
  } else if (name === 'game') {
    requestAnimationFrame(() => renderer.resize());
  }
}

function refreshHomeBadge() {
  const count = getCompletedCount();
  els.homeProgressBadge.textContent = `${count}/${PATTERNS.length}`;
}

function syncSettingsUI() {
  const s = getSettings();
  els.toggleSound.checked = s.soundEnabled;
  els.toggleVibrate.checked = s.vibrateEnabled;
  refreshAudioStatusText();
}

function refreshAudioStatusText() {
  if (!els.audioStatusText) return;
  const st = feedback.getAudioStatus();
  const stateLabel = st.state === 'running' ? '已激活' : '点击即可发声';
  els.audioStatusText.textContent = `音效资源 ${st.loaded}/${st.total} · ${stateLabel}`;
}

// ==================== 按钮与导航绑定 ====================
function bindNavigation() {
  els.btnStartGame.addEventListener('click', () => {
    feedback.playClick();
    showScreen('roulette');
  });

  els.btnOpenGallery.addEventListener('click', () => {
    feedback.playClick();
    galleryReturnTo = 'home';
    showScreen('gallery');
  });

  els.btnOpenSettings.addEventListener('click', () => {
    feedback.playClick();
    syncSettingsUI();
    els.modalSettings.classList.remove('hidden');
  });

  els.btnCloseSettings.addEventListener('click', () => {
    feedback.playClick();
    els.modalSettings.classList.add('hidden');
  });

  els.modalSettings.addEventListener('click', (e) => {
    if (e.target === els.modalSettings) {
      els.modalSettings.classList.add('hidden');
    }
  });

  els.toggleSound.addEventListener('change', () => {
    updateSettings({ soundEnabled: els.toggleSound.checked });
    if (els.toggleSound.checked) feedback.playTestSound();
    refreshAudioStatusText();
  });

  els.btnTestAudio.addEventListener('click', () => {
    if (!els.toggleSound.checked) {
      els.toggleSound.checked = true;
      updateSettings({ soundEnabled: true });
    }
    feedback.playTestSound();
    setTimeout(refreshAudioStatusText, 120);
  });

  els.toggleVibrate.addEventListener('change', () => {
    updateSettings({ vibrateEnabled: els.toggleVibrate.checked });
    if (els.toggleVibrate.checked) feedback.vibrate(15, 0);
  });

  els.btnRouletteBack.addEventListener('click', () => {
    feedback.playClick();
    showScreen('home');
  });

  els.btnRouletteConfirm.addEventListener('click', () => {
    if (roulette.mode !== 'spinning') return;
    feedback.playClick();
    triggerRouletteStop();
  });

  els.btnGameBack.addEventListener('click', () => {
    feedback.playClick();
    showScreen('roulette');
  });

  els.btnGameReset.addEventListener('click', () => {
    feedback.playClick();
    if (game.rawPattern) {
      startLevel(game.rawPattern);
    }
  });

  els.btnShowcaseHome.addEventListener('click', () => {
    feedback.playClick();
    showScreen('home');
  });

  els.btnShowcaseGallery.addEventListener('click', () => {
    feedback.playClick();
    galleryReturnTo = 'showcase';
    showScreen('gallery');
  });

  els.btnShowcaseNext.addEventListener('click', () => {
    feedback.playClick();
    showScreen('roulette');
  });

  els.btnGalleryBack.addEventListener('click', () => {
    feedback.playClick();
    showScreen(galleryReturnTo);
  });

  els.btnCloseDetail.addEventListener('click', () => {
    feedback.playClick();
    els.modalDetail.classList.add('hidden');
  });

  els.modalDetail.addEventListener('click', (e) => {
    if (e.target === els.modalDetail) {
      els.modalDetail.classList.add('hidden');
    }
  });

  // 首页图形化说明卡片 -> 展开大图交互指南
  const openGuideModal = () => {
    feedback.playClick();
    els.modalGuide.classList.remove('hidden');
  };
  els.homeGuideCard.addEventListener('click', openGuideModal);
  els.homeGuideCard.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openGuideModal();
    }
  });
  els.btnCloseGuide.addEventListener('click', () => {
    feedback.playClick();
    els.modalGuide.classList.add('hidden');
  });
  els.modalGuide.addEventListener('click', (e) => {
    if (e.target === els.modalGuide) {
      els.modalGuide.classList.add('hidden');
    }
  });
}

// ==================== 滚动随机选图逻辑 ====================
function buildRouletteTrack() {
  const records = getAllRecords();
  const frag = document.createDocumentFragment();
  for (let copy = 0; copy < ROULETTE_COPIES; copy++) {
    for (const p of PATTERNS) {
      const rec = records[p.id];
      const item = document.createElement('div');
      item.className = 'roulette-item';
      const thumbUrl = getPatternThumbnail(p, { size: 144, silhouette: false });
      const colorCount = Object.keys(p.palette).length;
      item.innerHTML = `
        <div class="roulette-thumb-box">
          <img src="${thumbUrl}" alt="${p.name}" />
        </div>
        <div class="roulette-item-meta">
          <div class="roulette-item-name">${p.name}</div>
          <div class="roulette-item-tags">
            <span class="mini-tag pink">${colorCount} 色</span>
            <span class="mini-tag">${p.tag}</span>
            ${rec?.completed ? `<span class="mini-tag done">最佳 ${formatTime(rec.bestTimeMs)}</span>` : ''}
          </div>
        </div>
      `;
      frag.appendChild(item);
    }
  }
  els.rouletteTrack.innerHTML = '';
  els.rouletteTrack.appendChild(frag);
}

function enterRouletteScreen() {
  stopRouletteLoop();
  buildRouletteTrack();

  els.rouletteResultPill.classList.add('hidden');
  els.rouletteHint.textContent = '图案正在滚动，点击「确定」抽取盲盒';
  els.btnRouletteConfirm.disabled = false;
  els.btnRouletteConfirmLabel.textContent = '确定';

  const cycleLen = PATTERNS.length * ITEM_HEIGHT;
  roulette.offsetY = pkRound ? 0 : Math.random() * cycleLen;
  roulette.mode = 'spinning';
  roulette.lastFrameTime = performance.now();
  roulette.lastTickIndex = Math.floor(roulette.offsetY / ITEM_HEIGHT);
  roulette.chosenPattern = null;

  const tick = (now) => {
    const dt = Math.min(50, now - roulette.lastFrameTime);
    roulette.lastFrameTime = now;

    if (roulette.mode === 'spinning') {
      // 持续匀速滚动展示
      roulette.offsetY += dt * 0.34;
      if (roulette.offsetY >= cycleLen * 2) {
        roulette.offsetY -= cycleLen;
      }
      applyRouletteTransform(roulette.offsetY);
    } else if (roulette.mode === 'decelerating') {
      const progress = Math.min(1, (now - roulette.decelStartTime) / roulette.decelDuration);
      const eased = 1 - Math.pow(1 - progress, 4);
      const curY = roulette.startOffsetY + (roulette.targetOffsetY - roulette.startOffsetY) * eased;
      roulette.offsetY = curY;
      applyRouletteTransform(curY);

      const curIdx = Math.floor((curY + ITEM_HEIGHT * 0.5) / ITEM_HEIGHT);
      if (curIdx !== roulette.lastTickIndex) {
        roulette.lastTickIndex = curIdx;
        feedback.playRouletteTick();
      }

      if (progress >= 1) {
        roulette.mode = 'locked';
        onRouletteLocked();
        return;
      }
    }

    roulette.rafId = requestAnimationFrame(tick);
  };

  roulette.rafId = requestAnimationFrame(tick);
  if (pkRound) triggerRouletteStop(pkRound.pattern);
}

function applyRouletteTransform(scrollY) {
  const viewportH = els.rouletteViewport.clientHeight || 340;
  const centerTop = (viewportH - ITEM_HEIGHT) / 2;
  const translateY = centerTop - scrollY;
  els.rouletteTrack.style.transform = `translate3d(0, ${translateY}px, 0)`;
}

function pickRandomPattern() {
  const records = getAllRecords();
  const candidates = PATTERNS.filter((p) => p.id !== lastPickedPatternId);
  const uncompleted = candidates.filter((p) => !records[p.id]?.completed);

  // 未集齐时 70% 概率优先随机抽未完成图案，兼顾惊喜感与收集效率
  const pool = uncompleted.length > 0 && Math.random() < 0.7 ? uncompleted : candidates;
  const chosen = pool[Math.floor(Math.random() * pool.length)] || PATTERNS[0];
  lastPickedPatternId = chosen.id;
  return chosen;
}

function triggerRouletteStop(chosen = pickRandomPattern()) {
  roulette.chosenPattern = chosen;
  const targetIndex = PATTERNS.findIndex((p) => p.id === chosen.id);
  const cycleLen = PATTERNS.length * ITEM_HEIGHT;

  // 将当前偏移折叠到第 1 圈，保证前方还有足够圈数减速
  const normalizedStart = roulette.offsetY % cycleLen;
  roulette.offsetY = normalizedStart;
  roulette.startOffsetY = normalizedStart;

  // 前进 2 整圈 + 精准对齐目标卡片
  const extraCycles = 2;
  let targetY = extraCycles * cycleLen + targetIndex * ITEM_HEIGHT;
  if (targetY - normalizedStart < cycleLen * 1.4) {
    targetY += cycleLen;
  }

  roulette.targetOffsetY = targetY;
  roulette.decelStartTime = performance.now();
  roulette.lastTickIndex = Math.floor((normalizedStart + ITEM_HEIGHT * 0.5) / ITEM_HEIGHT);
  roulette.mode = 'decelerating';

  els.btnRouletteConfirm.disabled = true;
  els.btnRouletteConfirmLabel.textContent = '抽取中...';
  els.rouletteHint.textContent = '命运齿轮减速中，即将揭晓~';
}

function onRouletteLocked() {
  const chosen = roulette.chosenPattern;
  if (!chosen) return;

  feedback.playSelectLock();
  els.rouletteHint.textContent = '抽取完成！马上进入拼豆画板';
  els.rouletteResultText.textContent = `抽中了：${chosen.name}（${Object.keys(chosen.palette).length}色）`;
  els.rouletteResultPill.classList.remove('hidden');

  roulette.launchTimer = setTimeout(() => {
    startLevel(chosen);
  }, 950);
}

function stopRouletteLoop() {
  if (roulette.rafId) {
    cancelAnimationFrame(roulette.rafId);
    roulette.rafId = null;
  }
  if (roulette.launchTimer) {
    clearTimeout(roulette.launchTimer);
    roulette.launchTimer = null;
  }
  roulette.mode = 'idle';
}

// ==================== 开始关卡与状态管理 ====================
function startLevel(rawPattern) {
  stopGameLoop();

  game.rawPattern = rawPattern;
  game.parsed = parsePattern(rawPattern);
  game.phase = 'beads';
  game.activeColorIndex = 0;
  game.placedBeads = new Map();
  game.ironProgress = new Map();
  game.scrapedEdges = new Set();
  game.paperCoverProgress = 0;
  game.peelProgress = 0;
  game.peelAutoFinishing = false;
  game.toolPos = null;
  game.touchAnchorPos = null;
  game.lastPointerPos = null;
  game.isPointerDown = false;
  game.comboCount = 0;
  game.timerStartedAt = null;
  game.elapsedMs = 0;

  els.gamePatternName.textContent = rawPattern.name;
  els.gameTimer.textContent = '00:00.0';
  els.boardBanner.classList.add('hidden');

  showScreen('game');
  renderer.setPattern(game.parsed);

  // 默认把拼豆笔优雅地停靠在画板右下角，提示玩家可开始划动
  game.toolPos = { x: renderer.size * 0.78, y: renderer.size * 0.8 };

  updateStageUI();
  renderBaskets();
  if (pkRound) game.timerStartedAt = performance.now();
  startGameLoop();
}

function stopGameLoop() {
  if (game.rafId) {
    cancelAnimationFrame(game.rafId);
    game.rafId = null;
  }
  if (game.bannerTimer) {
    clearTimeout(game.bannerTimer);
    game.bannerTimer = null;
  }
  if (game.autoAdvanceTimer) {
    clearTimeout(game.autoAdvanceTimer);
    game.autoAdvanceTimer = null;
  }
}

function startGameLoop() {
  const loop = (now) => {
    // 1. 实时刷新计时器
    if (game.timerStartedAt !== null && game.phase !== 'done') {
      game.elapsedMs = now - game.timerStartedAt;
      els.gameTimer.textContent = formatTime(game.elapsedMs);
    }

    // 2. 自动铺烘焙纸动画
    if (game.phase === 'paper_cover') {
      const p = Math.min(1, (now - game.paperCoverStartTime) / 680);
      game.paperCoverProgress = 1 - Math.pow(1 - p, 3);
      if (p >= 1) {
        enterIronPhase();
      }
    }

    // 3. 自动收尾揭纸动画
    if (game.phase === 'peel' && game.peelAutoFinishing) {
      game.peelProgress = Math.min(1, game.peelProgress + 0.055);
      if (game.peelProgress >= 1) {
        game.peelAutoFinishing = false;
        enterScrapePhase();
      }
    }

    renderer.render(game, now);
    game.rafId = requestAnimationFrame(loop);
  };

  game.rafId = requestAnimationFrame(loop);
}

function showBoardBanner(text, duration = 1200) {
  if (game.bannerTimer) clearTimeout(game.bannerTimer);
  els.boardBanner.textContent = text;
  els.boardBanner.classList.remove('hidden');
  game.bannerTimer = setTimeout(() => {
    els.boardBanner.classList.add('hidden');
  }, duration);
}

function updateStageUI() {
  const phase = game.phase;

  // 顶部三阶段胶囊高亮
  els.stageChips.forEach((chip) => {
    const s = chip.dataset.stage;
    chip.classList.remove('active', 'done');
    if (s === 'beads') {
      if (phase === 'beads') chip.classList.add('active');
      else chip.classList.add('done');
    } else if (s === 'iron') {
      if (phase === 'paper_cover' || phase === 'iron' || phase === 'peel') chip.classList.add('active');
      else if (phase === 'scrape' || phase === 'done') chip.classList.add('done');
    } else if (s === 'scrape') {
      if (phase === 'scrape') chip.classList.add('active');
      else if (phase === 'done') chip.classList.add('done');
    }
  });

  if (phase === 'beads') {
    els.basketsPanel.classList.remove('hidden');
    els.phaseGuidePanel.classList.add('hidden');
  } else {
    els.basketsPanel.classList.add('hidden');
    els.phaseGuidePanel.classList.remove('hidden');

    if (phase === 'paper_cover') {
      els.phaseGuideText.textContent = '正在铺好烘焙纸...';
      els.phaseProgressWrap.classList.add('hidden');
      els.peelArrowGuide.classList.add('hidden');
    } else if (phase === 'iron') {
      els.phaseGuideText.textContent = '移动熨斗，划过即可烫平拼豆';
      els.phaseProgressWrap.classList.remove('hidden');
      els.peelArrowGuide.classList.add('hidden');
      els.phaseProgressBar.style.width = '0%';
    } else if (phase === 'peel') {
      els.phaseGuideText.textContent = '烫印完成！揭开烘焙纸看看吧';
      els.phaseProgressWrap.classList.add('hidden');
      els.peelArrowGuide.classList.remove('hidden');
    } else if (phase === 'scrape') {
      els.phaseGuideText.textContent = '用铲子沿外圈刮掉浅色毛边';
      els.phaseProgressWrap.classList.remove('hidden');
      els.peelArrowGuide.classList.add('hidden');
      els.phaseProgressBar.style.width = '0%';
    }
  }
}

function renderBaskets() {
  if (!game.parsed) return;
  const groups = game.parsed.colorGroups;
  const visible = groups.slice(game.activeColorIndex, game.activeColorIndex + 3);
  els.basketsRow.innerHTML = '';

  visible.forEach((group, idx) => {
    const remaining = group.cells.filter((c) => !game.placedBeads.has(c.key)).length;
    const card = document.createElement('div');
    card.className = `basket-card ${idx === 0 ? 'active' : 'upcoming'}`;

    const pileCount = Math.min(8, Math.max(3, Math.ceil(remaining / 4)));
    let beadsHtml = '';
    for (let i = 0; i < pileCount; i++) {
      beadsHtml += `<span class="mini-bead" style="background:${group.hex}"></span>`;
    }

    card.innerHTML = `
      <div class="basket-beads-pile">${beadsHtml}</div>
      <div class="basket-body">
        <div class="basket-rim"></div>
        <span class="basket-count">剩 ${remaining}</span>
      </div>
    `;
    els.basketsRow.appendChild(card);
  });
}

function updateActiveBasketCountOnly() {
  const activeGroup = game.parsed?.colorGroups[game.activeColorIndex];
  if (!activeGroup) return;
  const remaining = activeGroup.cells.filter((c) => !game.placedBeads.has(c.key)).length;
  const countEl = els.basketsRow.querySelector('.basket-card.active .basket-count');
  if (countEl) {
    countEl.textContent = `剩 ${remaining}`;
  }
}

// ==================== 触控与鼠标交互（防遮挡大视野偏移 + 智能磁吸 + 快划插值） ====================
function bindBoardEvents() {
  // 监听整个画板外围容器，确保手指在画板下边缘拖动时，向上偏移的笔尖仍能触达最底行
  const touchZone = els.boardArea;
  const frame = els.boardFrame;

  const getLocalPoint = (e) => {
    const rect = frame.getBoundingClientRect();
    const rawX = e.clientX - rect.left;
    const rawY = e.clientY - rect.top;
    const isTouch = e.pointerType === 'touch';

    // 手机触控在拼豆/熨烫/修边阶段，将作用点相对手指上移 38px，避开手指遮挡且下边缘轻松触达
    const offsetY = isTouch && game.phase !== 'peel' ? -38 : 0;
    const tipX = Math.max(0, Math.min(renderer.size, rawX));
    const tipY = Math.max(0, Math.min(renderer.size, rawY + offsetY));

    return {
      x: tipX,
      y: tipY,
      rawX,
      anchor: isTouch && offsetY !== 0
        ? {
            x: Math.max(0, Math.min(renderer.size, rawX)),
            y: Math.max(0, Math.min(renderer.size, rawY)),
          }
        : null,
    };
  };

  touchZone.addEventListener('pointerdown', (e) => {
    if (currentScreen !== 'game' || game.phase === 'paper_cover' || game.phase === 'done') return;
    e.preventDefault();
    feedback.unlock();
    touchZone.setPointerCapture?.(e.pointerId);

    const pt = getLocalPoint(e);
    game.isPointerDown = true;
    game.lastPointerPos = pt;
    game.toolPos = { x: pt.x, y: pt.y };
    game.touchAnchorPos = pt.anchor;

    if (game.phase === 'peel') {
      game.peelStartX = pt.rawX;
      game.peelBaseProgress = game.peelProgress;
    } else {
      handleToolAction(pt.x, pt.y);
    }
  });

  touchZone.addEventListener('pointermove', (e) => {
    if (!game.isPointerDown || currentScreen !== 'game') return;
    e.preventDefault();
    const pt = getLocalPoint(e);
    game.toolPos = { x: pt.x, y: pt.y };
    game.touchAnchorPos = pt.anchor;

    if (game.phase === 'peel') {
      if (game.peelAutoFinishing) return;
      const dx = pt.rawX - game.peelStartX;
      const nextP = Math.max(0, Math.min(1, game.peelBaseProgress + dx / (renderer.size * 0.72)));
      game.peelProgress = nextP;
      if (nextP >= 0.52) {
        game.peelAutoFinishing = true;
        feedback.playPeel();
      }
      return;
    }

    // 相邻帧之间线性插值，防止快速滑动漏掉中间拼豆格
    const prev = game.lastPointerPos || pt;
    const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
    const steps = Math.max(1, Math.ceil(dist / 5));
    for (let i = 1; i <= steps; i++) {
      const ix = prev.x + ((pt.x - prev.x) * i) / steps;
      const iy = prev.y + ((pt.y - prev.y) * i) / steps;
      handleToolAction(ix, iy);
    }
    game.lastPointerPos = pt;
  });

  const endPointer = () => {
    game.isPointerDown = false;
    game.lastPointerPos = null;
    game.touchAnchorPos = null;
  };
  touchZone.addEventListener('pointerup', endPointer);
  touchZone.addEventListener('pointercancel', endPointer);
}

function handleToolAction(x, y) {
  if (game.phase === 'beads') {
    placeBeadAt(x, y);
  } else if (game.phase === 'iron') {
    ironAt(x, y);
  } else if (game.phase === 'scrape') {
    scrapeAt(x, y);
  }
}

// ---------- 阶段一：拼豆放置（智能磁吸精准落豆 + 自动切色） ----------
function placeBeadAt(x, y) {
  const activeGroup = game.parsed.colorGroups[game.activeColorIndex];
  if (!activeGroup) return;

  // 1. 优先精准命中笔尖所在格
  let targetCell = null;
  const direct = renderer.pixelToCell(x, y);
  if (direct) {
    const key = `${direct.r},${direct.c}`;
    const cell = game.parsed.cellMap.get(key);
    if (cell && cell.colorKey === activeGroup.key && !game.placedBeads.has(key)) {
      targetCell = cell;
    }
  }

  // 2. 若未直接命中，在 0.76 倍格子半径内智能磁吸最近的当前颜色未填格，消除手机滑动擦边漏豆感
  if (!targetCell) {
    const snapRadius = renderer.cellSize * 0.76;
    let bestDist = snapRadius;
    for (const cell of activeGroup.cells) {
      if (game.placedBeads.has(cell.key)) continue;
      const center = renderer.cellToCenter(cell.r, cell.c);
      const dist = Math.hypot(center.x - x, center.y - y);
      if (dist <= bestDist) {
        bestDist = dist;
        targetCell = cell;
      }
    }
  }

  if (!targetCell) return;

  // 普通模式从第一颗豆落下时开始计时
  if (game.timerStartedAt === null) {
    game.timerStartedAt = performance.now();
  }

  game.placedBeads.set(targetCell.key, { placedAt: performance.now() });
  game.comboCount += 1;

  // 短震动 + 清脆落豆音 + 星光粒子
  feedback.playBead(game.comboCount);
  const center = renderer.cellToCenter(targetCell.r, targetCell.c);
  renderer.spawnSparkles(center.x, center.y, activeGroup.hex, 5);
  updateActiveBasketCountOnly();

  // 检查当前颜色是否全部填满
  const allFilled = activeGroup.cells.every((c) => game.placedBeads.has(c.key));
  if (allFilled) {
    feedback.playColorComplete();
    renderer.spawnSparkles(center.x, center.y, '#FFE17D', 12);
    game.comboCount = 0;

    if (game.activeColorIndex + 1 < game.parsed.colorGroups.length) {
      game.activeColorIndex += 1;
      renderBaskets();
    } else {
      // 全部颜色拼完 -> 无缝进入单一质感烫印阶段（自动铺烘焙纸）
      enterPaperCoverPhase();
    }
  }
}

// ---------- 阶段二：铺烘焙纸 -> 熨斗烫印 -> 揭纸 ----------
function enterPaperCoverPhase() {
  game.phase = 'paper_cover';
  game.isPointerDown = false;
  game.toolPos = null;
  game.paperCoverProgress = 0;
  game.paperCoverStartTime = performance.now();
  updateStageUI();
  showBoardBanner('拼豆完成！铺上烘焙纸~', 800);
}

function enterIronPhase() {
  game.phase = 'iron';
  game.toolPos = { x: renderer.size * 0.5, y: renderer.size * 0.5 };
  updateStageUI();
  showBoardBanner('拖动熨斗，熨平拼豆', 1100);
}

function ironAt(x, y) {
  const radius = renderer.cellSize * 2.05;
  let touchedAny = false;

  for (const cell of game.parsed.allCells) {
    const cur = game.ironProgress.get(cell.key) || 0;
    if (cur >= 1) continue;
    const center = renderer.cellToCenter(cell.r, cell.c);
    const dist = Math.hypot(center.x - x, center.y - y);
    if (dist <= radius) {
      const boost = 0.28 * (1 - dist / (radius * 1.15));
      game.ironProgress.set(cell.key, Math.min(1, cur + Math.max(0.12, boost)));
      touchedAny = true;
    }
  }

  if (touchedAny) {
    feedback.playIronSteam();
    if (Math.random() < 0.45) {
      renderer.spawnSteam(x, y - 10);
    }
  }

  // 计算整体熨烫完成度
  let sum = 0;
  for (const cell of game.parsed.allCells) {
    sum += game.ironProgress.get(cell.key) || 0;
  }
  const ratio = sum / game.parsed.totalBeads;
  els.phaseProgressBar.style.width = `${Math.min(100, Math.round(ratio * 100))}%`;

  // 达到 95% 自动补全边角，避免死角卡关
  if (ratio >= 0.95) {
    for (const cell of game.parsed.allCells) {
      game.ironProgress.set(cell.key, 1);
    }
    els.phaseProgressBar.style.width = '100%';
    feedback.playColorComplete();
    enterPeelPhase();
  }
}

function enterPeelPhase() {
  game.phase = 'peel';
  game.isPointerDown = false;
  game.toolPos = null;
  game.peelProgress = 0;
  game.peelAutoFinishing = false;
  updateStageUI();
}

// ---------- 阶段三：铲子修边 -> 停表结算 ----------
function enterScrapePhase() {
  game.phase = 'scrape';
  game.isPointerDown = false;
  game.toolPos = { x: renderer.size * 0.5, y: renderer.size * 0.5 };
  updateStageUI();
  showBoardBanner('用铲子修掉外圈毛边', 1200);
}

function scrapeAt(x, y) {
  const radius = renderer.cellSize * 1.45;
  let scrapedNow = false;

  for (const edge of game.parsed.edgeCells) {
    if (game.scrapedEdges.has(edge.key)) continue;
    const center = renderer.cellToCenter(edge.r, edge.c);
    if (Math.hypot(center.x - x, center.y - y) <= radius) {
      game.scrapedEdges.add(edge.key);
      renderer.spawnShavings(center.x, center.y);
      scrapedNow = true;
    }
  }

  if (scrapedNow) {
    feedback.playScrape();
  }

  const totalEdges = Math.max(1, game.parsed.edgeCells.length);
  const ratio = game.scrapedEdges.size / totalEdges;
  els.phaseProgressBar.style.width = `${Math.min(100, Math.round(ratio * 100))}%`;

  // 达到 92% 自动清理残余碎边并完成关卡
  if (ratio >= 0.92) {
    for (const edge of game.parsed.edgeCells) {
      if (!game.scrapedEdges.has(edge.key)) {
        game.scrapedEdges.add(edge.key);
        const center = renderer.cellToCenter(edge.r, edge.c);
        renderer.spawnShavings(center.x, center.y);
      }
    }
    els.phaseProgressBar.style.width = '100%';
    completeLevel();
  }
}

function completeLevel() {
  game.phase = 'done';
  game.isPointerDown = false;
  game.toolPos = null;

  const finalMs = game.timerStartedAt !== null ? performance.now() - game.timerStartedAt : 1000;
  game.elapsedMs = finalMs;
  els.gameTimer.textContent = formatTime(finalMs);

  updateStageUI();
  feedback.playWin();
  if (pkRound) {
    pkRound.finish(Math.round(finalMs));
    return;
  }
  renderer.spawnSparkles(renderer.size / 2, renderer.size / 2, '#FF89B5', 18);

  const result = recordCompletion(game.rawPattern.id, finalMs);
  refreshHomeBadge();

  game.autoAdvanceTimer = setTimeout(() => {
    openShowcase(game.rawPattern, result);
  }, 620);
}

// ==================== 展示台与作品墙 ====================
function openShowcase(rawPattern, result) {
  els.showcasePatternName.textContent = rawPattern.name;
  els.showcaseArtworkImg.src = getPatternThumbnail(rawPattern, { size: 280, silhouette: false });
  els.showcaseCurrentTime.textContent = formatTime(result.lastTimeMs);
  els.showcaseBestTime.textContent = formatTime(result.bestTimeMs);
  els.showcaseNewBadge.classList.toggle('hidden', !result.isNewBest);
  showScreen('showcase');
}

function renderGallery() {
  const records = getAllRecords();
  const completedCount = getCompletedCount();
  els.galleryCountPill.textContent = `${completedCount} / ${PATTERNS.length}`;

  const frag = document.createDocumentFragment();
  for (const p of PATTERNS) {
    const rec = records[p.id];
    const isDone = Boolean(rec?.completed);
    const thumbUrl = getPatternThumbnail(p, { size: 160, silhouette: !isDone });

    const card = document.createElement('div');
    card.className = `gallery-card ${isDone ? 'completed' : 'locked'}`;
    card.innerHTML = `
      <div class="gallery-thumb">
        <img src="${thumbUrl}" alt="${isDone ? p.name : '未解锁作品'}" />
      </div>
      <div class="gallery-name">${isDone ? p.name : '神秘拼豆'}</div>
      <div class="gallery-time ${isDone ? '' : 'locked-text'}">
        ${isDone ? `⏱ ${formatTime(rec.bestTimeMs)}` : '待解锁'}
      </div>
    `;

    if (isDone) {
      card.addEventListener('click', () => {
        feedback.playClick();
        openDetailModal(p, rec);
      });
    }
    frag.appendChild(card);
  }

  els.galleryGrid.innerHTML = '';
  els.galleryGrid.appendChild(frag);
}

function openDetailModal(pattern, rec) {
  els.detailTitle.textContent = pattern.name;
  els.detailImg.src = getPatternThumbnail(pattern, { size: 240, silhouette: false });
  els.detailBest.textContent = formatTime(rec.bestTimeMs);
  els.detailLast.textContent = formatTime(rec.lastTimeMs);
  els.detailCount.textContent = `${rec.playCount} 次`;
  els.modalDetail.classList.remove('hidden');
}

function startPkRound(container, pattern, finish) {
  pkRound = { pattern, finish };
  app.dataset.pk = '';
  container.append(app);
  app.hidden = false;
  showScreen('roulette');
}

function stopPkRound() {
  if (!pkRound) return;
  pkRound = null;
  app.hidden = true;
  delete app.dataset.pk;
  document.body.prepend(app);
  showScreen('home');
}

init();

const params = new URLSearchParams(window.location.search);
if (['group_id', 'game_id', 'chat_room_id'].some((name) => params.has(name))) {
  app.hidden = true;
  const root = document.getElementById('whack-sdk-root');
  const loading = document.getElementById('pk-loading');
  root.hidden = false;
  import('./pk.js?v=sdk-0.1.46')
    .then(({ startPkLobby }) => startPkLobby(root, startPkRound, stopPkRound))
    .then(() => loading.remove())
    .catch((error) => {
      loading.textContent = '双人 PK 加载失败，请刷新后重试。';
      console.error('双人 PK 加载失败', error);
    });
}
