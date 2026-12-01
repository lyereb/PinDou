/**
 * 10 个预置二次元少女风拼豆图案（14x14 ~ 18x18，每个图案严格 4~8 色）
 * 每个字符对应 palette 中的色号，'.' 表示空格
 */
export const PATTERNS = [
  {
    id: 'cloud',
    name: '微笑小云朵',
    tag: '入门治愈',
    palette: {
      O: { hex: '#7A6388', name: '柔紫描边' },
      W: { hex: '#FFFDF9', name: '奶油白' },
      B: { hex: '#CBE8FF', name: '晴空蓝' },
      P: { hex: '#FF9EBB', name: '樱花腮红' },
    },
    // 14x14 (4色)
    grid: [
      '..............',
      '..............',
      '.....OOOO.....',
      '....OWWWWO....',
      '..OOWWWWWWO...',
      '.OWWWWWWWWOO..',
      '.OWWWWWWWWWWO.',
      '.OWWWOOWWWWO..',
      '.OWPWOOOWPWO..',
      '.OWWWWWWWWWWO.',
      '.OBBBBBBBBBBO.',
      '..OOBBBBBBBO..',
      '....OOOOOOO...',
      '..............',
    ],
  },
  {
    id: 'heart-gem',
    name: '星光爱心宝石',
    tag: '魔法水晶',
    palette: {
      O: { hex: '#8F3D66', name: '莓果描边' },
      R: { hex: '#FF78A8', name: '蜜桃粉' },
      L: { hex: '#FFB8D2', name: '樱花浅粉' },
      W: { hex: '#FFFFFF', name: '星光白' },
      V: { hex: '#D79BFF', name: '梦幻浅紫' },
    },
    // 14x14 (5色)
    grid: [
      '..............',
      '..OOO....OOO..',
      '.OLLLO..ORRRO.',
      'OLWWLLOORRRRRO',
      'OLWLLLRRRRRRRO',
      'OLLLLRRRRRRRVO',
      'OLLLLRRRRRRVVO',
      '.ORRRRRRRRVVO.',
      '..ORRRRRRVVO..',
      '...ORRRRVVO...',
      '....ORRVVO....',
      '.....OVVO.....',
      '......OO......',
      '..............',
    ],
  },
  {
    id: 'cake',
    name: '草莓奶油蛋糕',
    tag: '甜蜜下午茶',
    palette: {
      O: { hex: '#6E4A45', name: '可可描边' },
      R: { hex: '#FF5C77', name: '鲜草莓红' },
      G: { hex: '#7AD89C', name: '薄荷叶绿' },
      W: { hex: '#FFFDF7', name: '香草奶油' },
      Y: { hex: '#FFE09E', name: '松软蛋糕' },
    },
    // 15x15 (5色)
    grid: [
      '...............',
      '......OGGO.....',
      '.....ORRRRO....',
      '.....ORRRRO....',
      '....OOWWWWOO...',
      '..OOWWWWWWWWOO.',
      '.OWWWWWWWWWWWWO',
      '.OWWWRWWWRWWWWO',
      '.OWWWWWWWWWWWWO',
      '.OYYYYYYYYYYYYO',
      '.OYYYYYYYYYYYYO',
      '.OWWWWWWWWWWWWO',
      '.OYYYYYYYYYYYYO',
      '..OOOOOOOOOOOO.',
      '...............',
    ],
  },
  {
    id: 'bow-cat',
    name: '蝴蝶结白猫',
    tag: '软萌猫咪',
    palette: {
      O: { hex: '#5E4D66', name: '柔灰紫' },
      W: { hex: '#FFFDFB', name: '奶霜白' },
      P: { hex: '#FF89B5', name: '蝴蝶结粉' },
      C: { hex: '#FFC7DC', name: '腮红嫩粉' },
      Y: { hex: '#FFE17D', name: '小铃铛黄' },
    },
    // 16x16 (5色)
    grid: [
      '................',
      '..OO........OO..',
      '.OWWO..OO..OWWO.',
      '.OWPWOOPPOOWPWO.',
      '.OWWWOOPPPOOWWO.',
      '.OWWWWOOPOWWWWO.',
      '.OWWWWWWWWWWWWO.',
      '.OWWWOWWWWOWWWO.',
      '.OWCWWWWWWWWCWO.',
      '..OWWWWWWWWWWO..',
      '...OOWWWWWWWOO..',
      '...OWWWYYWWWWO..',
      '...OWWWYYWWWWO..',
      '...OWWWWWWWWWO..',
      '....OOOOOOOOO...',
      '................',
    ],
  },
  {
    id: 'bunny',
    name: '樱花布丁兔',
    tag: '春日萌兔',
    palette: {
      O: { hex: '#6B4E57', name: '焦糖描边' },
      W: { hex: '#FFF7F2', name: '奶油兔毛' },
      L: { hex: '#FFB8CF', name: '粉嫩耳内' },
      P: { hex: '#FF75A0', name: '樱花瓣粉' },
      Y: { hex: '#FFE37E', name: '花蕊鹅黄' },
      V: { hex: '#E5D4F7', name: '柔紫阴影' },
    },
    // 16x16 (6色)
    grid: [
      '................',
      '...OO......OO...',
      '..OWWO....OWWO..',
      '..OWLO....OLWO..',
      '..OWLO.OO.OLWO..',
      '..OWWOOPPOWWWO..',
      '..OWWWPYPWWWWO..',
      '.OWWWWPPWWWWWO..',
      '.OWWWOWWWWOWWWO.',
      '.OWWLWWWWWWLWWO.',
      '..OWWWWWWWWWWO..',
      '..OWVVWWWWVVWO..',
      '...OWVVVVVVWO...',
      '...OWWWWWWWWO...',
      '....OOOOOOOO....',
      '................',
    ],
  },
  {
    id: 'peach-soda',
    name: '蜜桃气泡水',
    tag: '元气特饮',
    palette: {
      O: { hex: '#69496B', name: '梅紫描边' },
      G: { hex: '#7DE2B8', name: '薄荷吸管' },
      B: { hex: '#D6F0FF', name: '玻璃杯蓝' },
      W: { hex: '#FFFFFF', name: '气泡高光' },
      P: { hex: '#FF9EB5', name: '蜜桃汽水' },
      A: { hex: '#FFB87A', name: '果肉橘粉' },
    },
    // 16x16 (6色)
    grid: [
      '................',
      '.........OOO....',
      '........OGGO....',
      '........OGGO....',
      '...OOOOOOOOOO...',
      '..OBBBBBBBBBBO..',
      '..OBWBBBBBBBBO..',
      '..OPPPPPPPPPPO..',
      '..OPWPPAAAPPP0..'.replace('0', 'O'),
      '..OPPPAAAAAPPO..',
      '...OPPWAAAPPO...',
      '...OPPPPPPPPO...',
      '...OPPPWWPPPO...',
      '....OPPPPPPO....',
      '.....OOOOOO.....',
      '................',
    ],
  },
  {
    id: 'magic-wand',
    name: '魔法星月棒',
    tag: '魔法少女',
    palette: {
      O: { hex: '#62437D', name: '星夜深紫' },
      Y: { hex: '#FFD95E', name: '魔法流金' },
      L: { hex: '#FFF4B8', name: '星光淡黄' },
      P: { hex: '#FF6E9F', name: '红心宝石' },
      W: { hex: '#FFFDFE', name: '天使羽翼' },
      V: { hex: '#C59BFF', name: '薰衣草紫' },
    },
    // 17x17 (6色)
    grid: [
      '.................',
      '.......OOO.......',
      '......OYLYO......',
      '.....OYYLYYO.....',
      '.OO.OYYPPYYYO.OO.',
      'OWWOOYPPPPYYOOWWO',
      'OWWWOYPPPPYYOWWWO',
      '.OWWOOYYYYYOOWWO.',
      '..OOO.OYYYO.OOO..',
      '.......OVO.......',
      '.......OVO.......',
      '......OVVVO......',
      '.......OVO.......',
      '.......OVO.......',
      '......OYLYO......',
      '.......OOO.......',
      '.................',
    ],
  },
  {
    id: 'shiba',
    name: '元气小柴犬',
    tag: '治愈汪酱',
    palette: {
      O: { hex: '#5C3D34', name: '暖棕描边' },
      A: { hex: '#F7B267', name: '柴犬橘黄' },
      W: { hex: '#FFF8EC', name: '奶油脸颊' },
      R: { hex: '#FF6B78', name: '元气红巾' },
      D: { hex: '#D9485B', name: '围巾暗红' },
      Y: { hex: '#FFE066', name: '铃铛鹅黄' },
      P: { hex: '#FFA6B8', name: '蜜桃腮红' },
    },
    // 17x17 (7色)
    grid: [
      '.................',
      '..OO.........OO..',
      '.OAAO.......OAAO.',
      '.OAWO.OOOOO.OWAO.',
      '.OAAOOAAAAAOAAAO.',
      '.OAAAAAAAAAAAAAO.',
      '.OAAWAAAAAAWAAAO.',
      '.OAAOAAWAAAOAAAO.',
      '.OAPWWWWWWWWWPAO.',
      '..OAWWWOWWWWAO...',
      '...OAWWWWWWAO....',
      '..OORRRRRRRRROO..',
      '..ORDDRRYYRRDRO..',
      '...OOORRYRROOO...',
      '......ORRRO......',
      '.......OOO.......',
      '.................',
    ],
  },
  {
    id: 'cherry-bear',
    name: '樱桃马卡龙熊',
    tag: '甜品萌熊',
    palette: {
      O: { hex: '#5E3E39', name: '巧克描边' },
      T: { hex: '#E6B38A', name: '奶茶熊毛' },
      W: { hex: '#FFF4E6', name: '奶霜吻部' },
      R: { hex: '#FF5470', name: '亮红樱桃' },
      G: { hex: '#6FD18E', name: '清新绿叶' },
      P: { hex: '#FF9EB8', name: '草莓腮红' },
      B: { hex: '#8FD6FF', name: '马卡龙蓝' },
    },
    // 18x18 (7色)
    grid: [
      '..................',
      '.......OGGO.......',
      '..OOO.ORRRRO.OOO..',
      '.OTWTOORRRROOTWTO.',
      '.OTWTTOOOOOOTWTTO.',
      '.OOTTTTTTTTTTTTOO.',
      '..OTTTTTTTTTTTTO..',
      '..OTTTOTTTTOTTTO..',
      '..OTPTWWWWWWTPTO..',
      '..OTTTWWOWWWTTTO..',
      '...OTTTWWWWTTTO...',
      '....OOTTTTTTOO....',
      '...OBBOOOOOOBBO...',
      '...OBBBOOBBOBBO...',
      '....OOOTTTTOOO....',
      '.....OTTTTTTO.....',
      '......OOOOOO......',
      '..................',
    ],
  },
  {
    id: 'unicorn',
    name: '彩虹独角兽',
    tag: '压轴梦幻',
    palette: {
      O: { hex: '#5B4478', name: '星夜深紫' },
      W: { hex: '#FFFDFE', name: '独角兽白' },
      Y: { hex: '#FFD859', name: '星光金角' },
      P: { hex: '#FF88B4', name: '樱花粉鬃' },
      V: { hex: '#C799FF', name: '香芋紫鬃' },
      B: { hex: '#8CD9FF', name: '天青蓝鬃' },
      G: { hex: '#8CE8BE', name: '薄荷绿鬃' },
      C: { hex: '#FFC2DA', name: '柔粉腮红' },
    },
    // 18x18 (8色)
    grid: [
      '..................',
      '........OO........',
      '.......OYYO.......',
      '....OO.OYYO.OO....',
      '...OWWOOPPPOWWO...',
      '...OWWOPPPVVWWO...',
      '....OOOPVVBBWWO...',
      '...OWWWVBBGGWWO...',
      '..OWWWWWWWWWWWWO..',
      '..OWWWOWWWWWOWWO..',
      '..OWCWWWWWWWWCWO..',
      '...OWWWWWWWWWWO...',
      '...OOVVWWWWBBOO...',
      '....OVVWWWWBBO....',
      '....OGGWWWWPPO....',
      '.....OWWWWWWO.....',
      '......OOOOOO......',
      '..................',
    ],
  },
];

/**
 * 解析图案为结构化数据：颜色队列（先轮廓后填充）与外圈毛边坐标
 */
export function parsePattern(pattern) {
  const rows = pattern.grid.length;
  const cols = pattern.grid[0].length;
  const cellMap = new Map();
  const groupMap = new Map();
  const paletteKeys = Object.keys(pattern.palette);

  for (const key of paletteKeys) {
    groupMap.set(key, {
      key,
      hex: pattern.palette[key].hex,
      name: pattern.palette[key].name,
      cells: [],
    });
  }

  const allCells = [];
  for (let r = 0; r < rows; r++) {
    const line = pattern.grid[r];
    for (let c = 0; c < cols; c++) {
      const ch = line[c];
      if (ch && ch !== '.' && pattern.palette[ch]) {
        const cell = {
          r,
          c,
          key: `${r},${c}`,
          colorKey: ch,
          hex: pattern.palette[ch].hex,
        };
        cellMap.set(cell.key, cell);
        allCells.push(cell);
        groupMap.get(ch).cells.push(cell);
      }
    }
  }

  // 过滤掉数量为 0 的色号，保持 palette 定义顺序（通常描边色 O 在最前）
  const colorGroups = paletteKeys
    .map((k) => groupMap.get(k))
    .filter((g) => g.cells.length > 0);

  // 计算成品外圈 1 格溢出毛边（所有非空格的上下左右空邻格）
  const edgeMap = new Map();
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const cell of allCells) {
    for (const [dr, dc] of dirs) {
      const nr = cell.r + dr;
      const nc = cell.c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
        const nKey = `${nr},${nc}`;
        if (!cellMap.has(nKey) && !edgeMap.has(nKey)) {
          edgeMap.set(nKey, { r: nr, c: nc, key: nKey });
        }
      }
    }
  }

  return {
    id: pattern.id,
    name: pattern.name,
    tag: pattern.tag,
    rows,
    cols,
    totalBeads: allCells.length,
    colorCount: colorGroups.length,
    allCells,
    cellMap,
    colorGroups,
    edgeCells: Array.from(edgeMap.values()),
  };
}

/**
 * 离屏渲染图案高清缩略图（用于滚动选图卡片与作品墙）
 */
const thumbCache = new Map();

export function getPatternThumbnail(pattern, { size = 160, silhouette = false } = {}) {
  const cacheKey = `${pattern.id}_${size}_${silhouette ? 's' : 'c'}`;
  if (thumbCache.has(cacheKey)) return thumbCache.get(cacheKey);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const rows = pattern.grid.length;
  const cols = pattern.grid[0].length;
  const pad = Math.round(size * 0.08);
  const cellSize = (size - pad * 2) / Math.max(rows, cols);
  const offsetX = (size - cols * cellSize) / 2;
  const offsetY = (size - rows * cellSize) / 2;

  for (let r = 0; r < rows; r++) {
    const line = pattern.grid[r];
    for (let c = 0; c < cols; c++) {
      const ch = line[c];
      if (!ch || ch === '.' || !pattern.palette[ch]) continue;
      const x = offsetX + c * cellSize;
      const y = offsetY + r * cellSize;
      const radius = Math.max(1.5, cellSize * 0.24);

      ctx.fillStyle = silhouette ? '#DFD3EA' : pattern.palette[ch].hex;
      roundRectPath(ctx, x + 0.4, y + 0.4, cellSize - 0.8, cellSize - 0.8, radius);
      ctx.fill();

      if (!silhouette) {
        // 轻微柔和光泽，呼应烫印后成品感
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        roundRectPath(ctx, x + cellSize * 0.16, y + cellSize * 0.14, cellSize * 0.42, cellSize * 0.22, radius * 0.6);
        ctx.fill();
      }
    }
  }

  const url = canvas.toDataURL('image/png');
  thumbCache.set(cacheKey, url);
  return url;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
