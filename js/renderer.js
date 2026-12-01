/**
 * 双层高清 Canvas 渲染引擎
 * 底层：网格线、目标色高亮提示、中空立体拼豆、单一微光泽融豆态
 * 顶层：烘焙纸铺设与揭纸卷边、外圈溢出毛边、拟物工具（拼豆笔/熨斗/小铲子）、粒子特效
 */

export class BoardRenderer {
  constructor(baseCanvas, fxCanvas) {
    this.baseCanvas = baseCanvas;
    this.fxCanvas = fxCanvas;
    this.baseCtx = baseCanvas.getContext('2d');
    this.fxCtx = fxCanvas.getContext('2d');

    this.pattern = null;
    this.size = 320;
    this.dpr = 1;
    this.pad = 14;
    this.cellSize = 18;
    this.offsetX = 14;
    this.offsetY = 14;

    this.particles = [];
  }

  setPattern(parsedPattern) {
    this.pattern = parsedPattern;
    this.particles = [];
    this.resize();
  }

  resize() {
    const parent = this.baseCanvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const cssSize = Math.max(220, Math.floor(Math.min(rect.width, rect.height)));
    this.size = cssSize;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    for (const cv of [this.baseCanvas, this.fxCanvas]) {
      cv.width = Math.round(cssSize * this.dpr);
      cv.height = Math.round(cssSize * this.dpr);
    }

    if (this.pattern) {
      this.pad = Math.max(10, Math.round(cssSize * 0.04));
      const maxDim = Math.max(this.pattern.rows, this.pattern.cols);
      this.cellSize = (cssSize - this.pad * 2) / maxDim;
      this.offsetX = (cssSize - this.pattern.cols * this.cellSize) / 2;
      this.offsetY = (cssSize - this.pattern.rows * this.cellSize) / 2;
    }
  }

  pixelToCell(x, y) {
    if (!this.pattern) return null;
    const c = Math.floor((x - this.offsetX) / this.cellSize);
    const r = Math.floor((y - this.offsetY) / this.cellSize);
    if (r < 0 || r >= this.pattern.rows || c < 0 || c >= this.pattern.cols) return null;
    return { r, c };
  }

  cellToCenter(r, c) {
    return {
      x: this.offsetX + (c + 0.5) * this.cellSize,
      y: this.offsetY + (r + 0.5) * this.cellSize,
    };
  }

  spawnSparkles(x, y, color = '#FF9AC3', count = 6) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.6;
      const speed = 1.1 + Math.random() * 2.2;
      this.particles.push({
        type: 'sparkle',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.5,
        size: 3 + Math.random() * 3.2,
        color: i % 2 === 0 ? color : '#FFE17D',
        life: 1,
        decay: 0.032 + Math.random() * 0.02,
      });
    }
  }

  spawnSteam(x, y) {
    for (let i = 0; i < 2; i++) {
      this.particles.push({
        type: 'steam',
        x: x + (Math.random() - 0.5) * 28,
        y: y + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 0.55,
        vy: -0.9 - Math.random() * 0.85,
        size: 7 + Math.random() * 9,
        life: 0.85,
        decay: 0.022 + Math.random() * 0.015,
      });
    }
  }

  spawnShavings(x, y) {
    for (let i = 0; i < 5; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.4 + Math.random() * 2.6;
      this.particles.push({
        type: 'shaving',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.9,
        size: 2.8 + Math.random() * 3,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.3,
        life: 1,
        decay: 0.035 + Math.random() * 0.02,
      });
    }
  }

  render(state, now) {
    if (!this.pattern) return;
    this.renderBase(state, now);
    this.renderFx(state, now);
  }

  renderBase(state, now) {
    const ctx = this.baseCtx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 白色画板底
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, this.size, this.size);

    const { rows, cols } = this.pattern;
    const cs = this.cellSize;

    // 淡雅网格线
    ctx.strokeStyle = 'rgba(204, 185, 224, 0.36)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let r = 0; r <= rows; r++) {
      const y = Math.round(this.offsetY + r * cs) + 0.5;
      ctx.moveTo(this.offsetX, y);
      ctx.lineTo(this.offsetX + cols * cs, y);
    }
    for (let c = 0; c <= cols; c++) {
      const x = Math.round(this.offsetX + c * cs) + 0.5;
      ctx.moveTo(x, this.offsetY);
      ctx.lineTo(x, this.offsetY + rows * cs);
    }
    ctx.stroke();

    // 拼豆阶段：高亮当前颜色未填的目标格子
    if (state.phase === 'beads') {
      const activeGroup = this.pattern.colorGroups[state.activeColorIndex];
      if (activeGroup) {
        const remainingCells = activeGroup.cells.filter((c) => !state.placedBeads.has(c.key));
        const shouldPulse = remainingCells.length > 0 && remainingCells.length <= 3;
        const pulse = shouldPulse ? 0.5 + 0.5 * Math.sin(now * 0.01) : 0;

        for (const cell of remainingCells) {
          const x = this.offsetX + cell.c * cs;
          const y = this.offsetY + cell.r * cs;

          // 目标色淡底纹提示
          ctx.fillStyle = hexToRgba(activeGroup.hex, shouldPulse ? 0.28 + pulse * 0.28 : 0.24);
          ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);

          // 若是浅白色系，增加一层淡粉紫内框防止在白底上看不清
          ctx.strokeStyle = shouldPulse
            ? `rgba(255, 92, 148, ${0.55 + pulse * 0.45})`
            : 'rgba(186, 134, 214, 0.55)';
          ctx.lineWidth = shouldPulse ? 2 : 1.1;
          ctx.strokeRect(x + 1.5, y + 1.5, cs - 3, cs - 3);
        }
      }
    }

    // 绘制已放下的拼豆（支持落豆 Q 弹动画 + 烫印融豆形变）
    for (const cell of this.pattern.allCells) {
      const placed = state.placedBeads.get(cell.key);
      if (!placed) continue;

      const cx = this.offsetX + (cell.c + 0.5) * cs;
      const cy = this.offsetY + (cell.r + 0.5) * cs;
      const age = Math.min(1, (now - placed.placedAt) / 180);
      const popScale = age < 1 ? 0.65 + 0.35 * easeOutBack(age) : 1;
      const melt = state.ironProgress.get(cell.key) || 0;

      if (melt <= 0.02) {
        this.drawRawBead(ctx, cx, cy, cs * 0.46 * popScale, cell.hex);
      } else {
        this.drawMeltedBead(ctx, cx, cy, cs, cell.hex, melt);
      }
    }

    ctx.restore();
  }

  /**
   * 立体中空圆形拼豆
   */
  drawRawBead(ctx, cx, cy, radius, hex) {
    // 柔和投影
    ctx.fillStyle = 'rgba(92, 66, 110, 0.14)';
    ctx.beginPath();
    ctx.arc(cx, cy + 1.3, radius, 0, Math.PI * 2);
    ctx.fill();

    // 豆身主色
    ctx.fillStyle = hex;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    // 精致描边（确保白色豆子也轮廓清晰）
    ctx.strokeStyle = 'rgba(90, 67, 105, 0.42)';
    ctx.lineWidth = 1.15;
    ctx.stroke();

    // 顶部柔和光泽
    ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.beginPath();
    ctx.arc(cx - radius * 0.22, cy - radius * 0.24, radius * 0.26, 0, Math.PI * 2);
    ctx.fill();

    // 中空圆孔
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.33, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(90, 67, 105, 0.24)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  /**
   * 单一经典微光泽融豆态（由圆形中空平滑融合成饱满圆角像素块）
   */
  drawMeltedBead(ctx, cx, cy, cs, hex, melt) {
    const t = Math.min(1, Math.max(0, melt));
    const half = cs * (0.46 + 0.045 * t);
    const cornerR = half * (1 - 0.68 * t);
    const x = cx - half;
    const y = cy - half;
    const w = half * 2;

    ctx.fillStyle = hex;
    roundRectPath(ctx, x, y, w, w, cornerR);
    ctx.fill();

    // 融合后柔和微光泽高光
    ctx.fillStyle = `rgba(255, 255, 255, ${0.18 + 0.12 * t})`;
    roundRectPath(ctx, x + w * 0.14, y + w * 0.12, w * 0.52, w * 0.24, cornerR * 0.5);
    ctx.fill();

    // 未完全融合前保留逐渐缩小的中心孔
    if (t < 0.88) {
      const holeR = cs * 0.15 * (1 - t / 0.88);
      ctx.fillStyle = 'rgba(255, 253, 249, 0.85)';
      ctx.beginPath();
      ctx.arc(cx, cy, holeR, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(90, 67, 105, 0.12)';
      ctx.lineWidth = 0.7;
      roundRectPath(ctx, x + 0.3, y + 0.3, w - 0.6, w - 0.6, cornerR);
      ctx.stroke();
    }
  }

  renderFx(state, now) {
    const ctx = this.fxCtx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, this.size, this.size);

    // 1. 烘焙纸覆盖与右滑揭纸效果
    if (state.phase === 'paper_cover' || state.phase === 'iron' || state.phase === 'peel') {
      this.drawBakingPaper(ctx, state);
    }

    // 2. 修边阶段：外圈浅色半透明溢出毛边
    if (state.phase === 'scrape') {
      this.drawExcessEdges(ctx, state);
    }

    // 3. 拟物工具与防遮挡准星绘制
    if (state.toolPos) {
      if (state.phase === 'beads') {
        const activeGroup = this.pattern.colorGroups[state.activeColorIndex];
        const beadHex = activeGroup ? activeGroup.hex : '#FF89B5';

        // 正在拖拽或悬停时绘制精准落点高亮框 + 粉色准星 + 手指偏移连线
        if (state.isPointerDown) {
          this.drawPrecisionReticle(ctx, state, beadHex);
        }
        this.drawBeadPen(ctx, state.toolPos.x, state.toolPos.y, beadHex, state.isPointerDown);
      } else if (state.phase === 'iron') {
        if (state.isPointerDown && state.touchAnchorPos) {
          this.drawTouchGuideLink(ctx, state.touchAnchorPos, state.toolPos);
        }
        this.drawIronTool(ctx, state.toolPos.x, state.toolPos.y, state.isPointerDown);
      } else if (state.phase === 'scrape') {
        if (state.isPointerDown) {
          this.drawScrapeReticle(ctx, state);
        }
        this.drawScraperTool(ctx, state.toolPos.x, state.toolPos.y, state.isPointerDown);
      }
    }

    // 4. 更新并绘制粒子特效
    this.updateAndDrawParticles(ctx, now);

    ctx.restore();
  }

  drawBakingPaper(ctx, state) {
    const m = 6;
    const fullW = this.size - m * 2;
    const fullH = this.size - m * 2;

    if (state.phase === 'paper_cover') {
      const p = state.paperCoverProgress;
      const h = fullH * p;
      ctx.save();
      ctx.fillStyle = 'rgba(246, 236, 206, 0.66)';
      roundRectPath(ctx, m, m, fullW, Math.max(4, h), 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(210, 190, 145, 0.72)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      return;
    }

    const peel = state.phase === 'peel' ? state.peelProgress : 0;
    const leftEdge = m + fullW * peel;
    const remainW = Math.max(0, fullW * (1 - peel));
    if (remainW <= 1) return;

    ctx.save();
    // 烘焙纸主体
    ctx.fillStyle = 'rgba(245, 235, 204, 0.64)';
    roundRectPath(ctx, leftEdge, m, remainW, fullH, 8);
    ctx.fill();

    // 淡淡纸张高光条纹
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(leftEdge + 12, m, Math.min(26, remainW * 0.2), fullH);

    // 右滑揭纸时的立体卷边
    if (peel > 0.01) {
      const curlW = Math.min(26, remainW * 0.45 + 10);
      const grad = ctx.createLinearGradient(leftEdge, 0, leftEdge + curlW, 0);
      grad.addColorStop(0, 'rgba(218, 198, 152, 0.92)');
      grad.addColorStop(0.55, 'rgba(255, 250, 235, 0.96)');
      grad.addColorStop(1, 'rgba(220, 201, 158, 0.25)');
      ctx.fillStyle = grad;
      ctx.fillRect(leftEdge, m, curlW, fullH);
    }

    ctx.strokeStyle = 'rgba(209, 188, 144, 0.78)';
    ctx.lineWidth = 1.8;
    roundRectPath(ctx, leftEdge, m, remainW, fullH, 8);
    ctx.stroke();
    ctx.restore();
  }

  drawExcessEdges(ctx, state) {
    const cs = this.cellSize;
    ctx.save();
    for (const edge of this.pattern.edgeCells) {
      if (state.scrapedEdges.has(edge.key)) continue;
      const x = this.offsetX + edge.c * cs;
      const y = this.offsetY + edge.r * cs;

      ctx.fillStyle = 'rgba(232, 208, 224, 0.78)';
      roundRectPath(ctx, x + 0.8, y + 0.8, cs - 1.6, cs - 1.6, cs * 0.26);
      ctx.fill();

      ctx.strokeStyle = 'rgba(182, 146, 174, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * 拼豆阶段：精准目标格锁定框 + 粉色准星光环 + 触控偏移引导线
   */
  drawPrecisionReticle(ctx, state, beadHex) {
    const { x, y } = state.toolPos;
    const cs = this.cellSize;

    // 若为手机触控防遮挡偏移，绘制手指位置到笔尖的柔和引导虚线
    if (state.touchAnchorPos) {
      this.drawTouchGuideLink(ctx, state.touchAnchorPos, state.toolPos);
    }

    // 锁定当前笔尖命中的网格框
    const hoverCell = this.pixelToCell(x, y);
    if (hoverCell) {
      const gx = this.offsetX + hoverCell.c * cs;
      const gy = this.offsetY + hoverCell.r * cs;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 133, 179, 0.16)';
      ctx.fillRect(gx, gy, cs, cs);
      ctx.strokeStyle = '#FF5F9B';
      ctx.lineWidth = 2;
      ctx.strokeRect(gx + 0.5, gy + 0.5, cs - 1, cs - 1);
      ctx.restore();
    }

    // 笔尖柔和瞄准光环（清晰可见，不遮盖底色）
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 95, 155, 0.9)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(9, cs * 0.58), 0, Math.PI * 2);
    ctx.stroke();

    // 中心精准小落点
    ctx.fillStyle = beadHex;
    ctx.beginPath();
    ctx.arc(x, y, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  /**
   * 修边阶段：铲刃范围指示圈 + 触控引导线
   */
  drawScrapeReticle(ctx, state) {
    const { x, y } = state.toolPos;
    if (state.touchAnchorPos) {
      this.drawTouchGuideLink(ctx, state.touchAnchorPos, state.toolPos);
    }
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 118, 168, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(x, y, this.cellSize * 1.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * 手指实际触点 -> 工具偏移作用点 的虚线引导（消除偏移定位盲区）
   */
  drawTouchGuideLink(ctx, anchor, tip) {
    const dist = Math.hypot(tip.x - anchor.x, tip.y - anchor.y);
    if (dist < 10) return;

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 112, 166, 0.52)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(anchor.x, anchor.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // 柔和触控锚点环
    ctx.fillStyle = 'rgba(255, 126, 168, 0.16)';
    ctx.strokeStyle = 'rgba(255, 112, 166, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(anchor.x, anchor.y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /**
   * 少女风透明拼豆笔（精巧轻量化 + 拖动时半透明防遮挡，笔尖精准落在 (x, y)）
   */
  drawBeadPen(ctx, x, y, beadHex, pressed) {
    ctx.save();
    ctx.translate(x, y);
    // 拖动时加大倾斜角、缩小比例并半透明，彻底避免遮挡上方与周围目标格
    ctx.rotate(pressed ? 0.96 : 0.72);
    ctx.scale(pressed ? 0.72 : 0.84, pressed ? 0.72 : 0.84);
    ctx.globalAlpha = pressed ? 0.56 : 0.96;

    // 笔尖锥体
    ctx.fillStyle = '#FFF7EA';
    ctx.strokeStyle = '#5E4670';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-8, -18);
    ctx.lineTo(8, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 透明笔杆
    ctx.fillStyle = 'rgba(224, 198, 255, 0.82)';
    roundRectPath(ctx, -10, -76, 20, 60, 9);
    ctx.fill();
    ctx.stroke();

    // 内部透明仓
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    roundRectPath(ctx, -6, -68, 12, 44, 6);
    ctx.fill();

    // 笔杆内 3 颗当前颜色的豆子
    for (let i = 0; i < 3; i++) {
      const by = -32 - i * 12.5;
      ctx.fillStyle = beadHex;
      ctx.beginPath();
      ctx.arc(0, by, 4.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(94, 70, 112, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // 笔尾粉色按压帽
    ctx.fillStyle = '#FF8BB6';
    roundRectPath(ctx, -12, -84, 24, 10, 5);
    ctx.fill();
    ctx.strokeStyle = '#5E4670';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.restore();
  }

  /**
   * 马卡龙紫小熨斗（底部中心落在 (x, y)）
   */
  drawIronTool(ctx, x, y, pressed) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(pressed ? -0.06 : -0.14);

    // 柔和阴影
    ctx.fillStyle = 'rgba(104, 72, 132, 0.2)';
    ctx.beginPath();
    ctx.ellipse(2, 16, 42, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // 金属底板
    ctx.fillStyle = '#E8EDF5';
    ctx.strokeStyle = '#5E4670';
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, -40, -2, 80, 20, 10);
    ctx.fill();
    ctx.stroke();

    // 薰衣草紫机身
    const bodyGrad = ctx.createLinearGradient(0, -34, 0, 10);
    bodyGrad.addColorStop(0, '#E6CEFF');
    bodyGrad.addColorStop(1, '#B88CFF');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-38, 8);
    ctx.quadraticCurveTo(-34, -26, 6, -26);
    ctx.lineTo(28, -26);
    ctx.quadraticCurveTo(38, -26, 38, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 可爱手柄拱桥
    ctx.fillStyle = '#FFF8FE';
    roundRectPath(ctx, -18, -36, 42, 14, 7);
    ctx.fill();
    ctx.stroke();

    // 粉色小温控旋钮
    ctx.fillStyle = '#FF89B5';
    ctx.beginPath();
    ctx.arc(0, -10, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFF';
    ctx.beginPath();
    ctx.arc(-2.5, -12, 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * 粉色手柄小铲子（铲刃中心落在 (x, y)）
   */
  drawScraperTool(ctx, x, y, pressed) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(pressed ? -0.18 : -0.06);

    // 金属梯形铲面
    const bladeGrad = ctx.createLinearGradient(-24, 0, 24, 0);
    bladeGrad.addColorStop(0, '#D7DCE6');
    bladeGrad.addColorStop(0.5, '#F7F9FC');
    bladeGrad.addColorStop(1, '#C5CCD9');
    ctx.fillStyle = bladeGrad;
    ctx.strokeStyle = '#5E4670';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-26, 4);
    ctx.lineTo(26, 4);
    ctx.lineTo(13, -26);
    ctx.lineTo(-13, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 铲刃高光
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-21, 0);
    ctx.lineTo(21, 0);
    ctx.stroke();

    // 粉色圆润手柄
    ctx.fillStyle = '#FF93BB';
    ctx.strokeStyle = '#5E4670';
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, -9, -62, 18, 38, 8);
    ctx.fill();
    ctx.stroke();

    // 手柄挂孔
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.arc(0, -52, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  updateAndDrawParticles(ctx) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= p.decay;

      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      if (p.type === 'sparkle') {
        drawStar(ctx, p.x, p.y, p.size * p.life, p.color);
      } else if (p.type === 'steam') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.3 - p.life * 0.4), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'shaving') {
        p.vy += 0.12;
        p.rot += p.vrot;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = '#E5C4DC';
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
      }
      ctx.restore();
    }
  }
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

function drawStar(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (Math.PI / 2) * i;
    const x1 = cx + Math.cos(a) * r;
    const y1 = cy + Math.sin(a) * r;
    const x2 = cx + Math.cos(a + Math.PI / 4) * (r * 0.35);
    const y2 = cy + Math.sin(a + Math.PI / 4) * (r * 0.35);
    if (i === 0) ctx.moveTo(x1, y1);
    else ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.closePath();
  ctx.fill();
}

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function hexToRgba(hex, alpha) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
