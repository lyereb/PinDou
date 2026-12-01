import { createAppBridge, createGameSdkFromConfig, RESULT_RULE_CODES } from '../vendor/whack-game-sdk-0.1.38/index.js';
import { PATTERNS } from './patterns.js';

// 固定 PK 关卡池和顺序，普通模式的关卡排序及本地记录不参与抽图。
const PK_PATTERN_IDS = [
  'cloud', 'heart-gem', 'cake', 'bow-cat', 'bunny', 'peach-soda',
  'magic-wand', 'shiba', 'cherry-bear', 'unicorn',
];

function pickRoomPattern(roomId) {
  if (typeof roomId !== 'string' || !roomId.trim()) {
    throw new Error('PK 开局缺少房间 ID。');
  }

  // FNV-1a 32 位哈希保留房间 ID 的完整字符串，包括前缀和大整数 ID。
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(roomId)) {
    hash = Math.imul(hash ^ byte, 0x01000193);
  }
  const patternId = PK_PATTERN_IDS[(hash >>> 0) % PK_PATTERN_IDS.length];
  const pattern = PATTERNS.find(({ id }) => id === patternId);
  if (!pattern) throw new Error(`PK 关卡不存在：${patternId}`);
  return pattern;
}

export async function startPkLobby(root, startRound, stopRound) {
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = new URL('../vendor/whack-game-sdk-0.1.38/styles.css', import.meta.url).href;
  const stylesReady = new Promise((resolve, reject) => {
    stylesheet.onload = resolve;
    stylesheet.onerror = () => reject(new Error('无法加载 PK 界面样式。'));
  });
  document.head.append(stylesheet);
  await stylesReady;

  const appBridge = createAppBridge();
  const sdk = await createGameSdkFromConfig({
    root,
    appBridge,
    title: '少女拼豆物语',
    requireCommunityRoom: true,
    game: {
      start({ container, payload, finish }) {
        const time = RESULT_RULE_CODES.TIME;
        const rules = payload.resultRules;
        if (rules.length !== 1 || rules[0]?.rule_code !== time) {
          throw new Error('拼豆 PK 房间需要配置一项 TIME 成绩规则。');
        }
        const pattern = pickRoomPattern(payload.chatRoomId);
        startRound(container, pattern, (elapsedMs) => {
          finish({ scores: [{ type: time, score: elapsedMs }] });
        });
      },
      stop: stopRound,
    },
    onError: (error, operation) => console.error(`WhackGameSDK ${operation}`, error),
  }).catch((error) => {
    appBridge.destroy();
    throw error;
  });

  sdk.start();
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    sdk.destroy();
    appBridge.destroy();
  });
}
