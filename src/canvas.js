(() => {
  const MAX_HISTORY = 60;

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '00:00';
    const total = Math.floor(sec);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const pad = (v) => String(v).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  class YTBoardCanvas {
    constructor({ container, getVideo, onChange, onHistoryChange }) {
      this.container = container;
      this.getVideo = getVideo;
      this.onChange = onChange || (() => {});
      this.onHistoryChange = onHistoryChange || (() => {});

      this.canvas = document.createElement('canvas');
      this.canvas.className = 'ytb-canvas';
      this.ctx = this.canvas.getContext('2d');

      this.strokes = [];
      this.history = [];
      this.future = [];
      this.activeStroke = null;
      this.isDrawing = false;
      this.eraserSnapshot = null;
      this.eraserRemovedAny = false;
      this.lastEraserPt = null;
      this.activePointerId = null;

      this.tool = 'pen'; // pen | highlighter | eraser | line | arrow | rect
      this.color = '#ff4d6d';
      this.size = 4;
      this.drawEnabled = false;
      this.boardMode = 'transparent'; // transparent | dark | light
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = 0;
      this.height = 0;

      this._bindEvents();
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.container);
    }

    mount(parent) {
      if (this.canvas.parentElement !== parent) {
        parent.appendChild(this.canvas);
      }
      this.resize();
    }

    destroy() {
      this.resizeObserver.disconnect();
      this.canvas.remove();
    }

    setDrawEnabled(enabled) {
      this.drawEnabled = enabled;
      this.canvas.style.pointerEvents = enabled ? 'auto' : 'none';
      this.canvas.classList.toggle('ytb-canvas--active', enabled);
      this.canvas.classList.toggle('ytb-canvas--eraser', enabled && this.tool === 'eraser');
      if (!enabled) {
        this._cancelActiveStroke();
      }
    }

    setTool(tool) {
      this.tool = tool;
      this.canvas.classList.toggle('ytb-canvas--eraser', this.drawEnabled && tool === 'eraser');
    }

    setColor(color) {
      this.color = color;
    }

    setSize(size) {
      this.size = clamp(Number(size) || 4, 1, 28);
    }

    setBoardMode(mode) {
      this.boardMode = mode || 'transparent';
      this.render();
    }

    setStrokes(strokes, resetHistory = true) {
      this.strokes = Array.isArray(strokes) ? strokes.slice() : [];
      if (resetHistory) {
        this.history = [];
        this.future = [];
      }
      this.render();
      this._emitHistory();
    }

    getStrokes() {
      return this.strokes;
    }

    canUndo() {
      return this.history.length > 0;
    }

    canRedo() {
      return this.future.length > 0;
    }

    _pushHistory(snapshot) {
      this.history.push(snapshot);
      if (this.history.length > MAX_HISTORY) {
        this.history.shift();
      }
      this.future = [];
      this._emitHistory();
    }

    undo() {
      if (this.history.length === 0) return false;
      this.future.push(this.strokes.slice());
      this.strokes = this.history.pop();
      this.render();
      this._emitHistory();
      this.onChange(this.strokes);
      return true;
    }

    redo() {
      if (this.future.length === 0) return false;
      this.history.push(this.strokes.slice());
      this.strokes = this.future.pop();
      this.render();
      this._emitHistory();
      this.onChange(this.strokes);
      return true;
    }

    clear() {
      if (this.strokes.length === 0) return false;
      this._pushHistory(this.strokes.slice());
      this.strokes = [];
      this.render();
      this.onChange(this.strokes);
      return true;
    }

    _emitHistory() {
      this.onHistoryChange({
        canUndo: this.history.length > 0,
        canRedo: this.future.length > 0,
        count: this.strokes.length
      });
    }

    resize() {
      const rect = this.container.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (w === this.width && h === this.height && this.canvas.width === Math.round(w * this.dpr)) {
        return;
      }
      this.width = w;
      this.height = h;
      this.canvas.width = Math.round(w * this.dpr);
      this.canvas.height = Math.round(h * this.dpr);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      this.render();
    }

    /**
     * Compute the actual rendered video rect inside the canvas container
     * (matching object-fit: contain letterboxing).
     */
    getVideoContentRect(targetW = this.width, targetH = this.height) {
      const video = this.getVideo();
      const vw = video?.videoWidth || 16;
      const vh = video?.videoHeight || 9;
      if (targetW <= 0 || targetH <= 0) {
        return { x: 0, y: 0, w: 1, h: 1 };
      }
      const videoAspect = vw / vh;
      const boxAspect = targetW / targetH;
      let w;
      let h;
      let x;
      let y;
      if (boxAspect > videoAspect) {
        h = targetH;
        w = h * videoAspect;
        x = (targetW - w) / 2;
        y = 0;
      } else {
        w = targetW;
        h = w / videoAspect;
        x = 0;
        y = (targetH - h) / 2;
      }
      return { x, y, w, h };
    }

    _toNormalized(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const vr = this.getVideoContentRect(rect.width, rect.height);
      return {
        x: (clientX - rect.left - vr.x) / vr.w,
        y: (clientY - rect.top - vr.y) / vr.h
      };
    }

    _bindEvents() {
      this.canvas.addEventListener('pointerdown', (e) => {
        if (!this.drawEnabled || e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();

        this.activePointerId = e.pointerId;
        this.canvas.setPointerCapture(e.pointerId);
        const pt = this._toNormalized(e.clientX, e.clientY);
        this.isDrawing = true;

        if (this.tool === 'eraser') {
          this.eraserSnapshot = this.strokes.slice();
          this.eraserRemovedAny = false;
          this.lastEraserPt = pt;
          this._eraseAt(pt, pt);
          return;
        }

        const isHighlighter = this.tool === 'highlighter';
        const isFreehand = this.tool === 'pen' || isHighlighter;
        const sizeRef = this.size / Math.max(480, this.getVideoContentRect().h); // scale-independent

        this.activeStroke = {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          tool: this.tool,
          color: this.color,
          size: isHighlighter ? this.size * 3.4 : this.size,
          normSize: isHighlighter ? sizeRef * 3.4 : sizeRef,
          alpha: isHighlighter ? 0.36 : 1,
          points: isFreehand ? [pt] : [pt, pt]
        };
        this.render();
      });

      this.canvas.addEventListener('pointermove', (e) => {
        if (!this.isDrawing || e.pointerId !== this.activePointerId) return;
        e.preventDefault();
        e.stopPropagation();
        const pt = this._toNormalized(e.clientX, e.clientY);

        if (this.tool === 'eraser') {
          this._eraseAt(this.lastEraserPt || pt, pt);
          this.lastEraserPt = pt;
          return;
        }

        if (!this.activeStroke) return;
        if (this.activeStroke.tool === 'pen' || this.activeStroke.tool === 'highlighter') {
          const pts = this.activeStroke.points;
          const prev = pts[pts.length - 1];
          // Tiny threshold prevents redundant jitter points
          if (Math.hypot(pt.x - prev.x, pt.y - prev.y) > 0.0012) {
            pts.push(pt);
            this.render();
          }
        } else {
          this.activeStroke.points[1] = pt;
          this.render();
        }
      });

      const finish = (e) => {
        if (!this.isDrawing || e.pointerId !== this.activePointerId) return;
        e.preventDefault();
        e.stopPropagation();
        this._finishStroke();
      };

      this.canvas.addEventListener('pointerup', finish);
      this.canvas.addEventListener('pointercancel', finish);

      // Block double-click fullscreen toggle while drawing
      this.canvas.addEventListener('dblclick', (e) => {
        if (this.drawEnabled) {
          e.preventDefault();
          e.stopPropagation();
        }
      });

      // Block click bubbling to YouTube play/pause handler while drawing
      this.canvas.addEventListener('click', (e) => {
        if (this.drawEnabled) {
          e.preventDefault();
          e.stopPropagation();
        }
      });
    }

    _finishStroke() {
      if (this.activePointerId !== null && this.canvas.hasPointerCapture?.(this.activePointerId)) {
        try {
          this.canvas.releasePointerCapture(this.activePointerId);
        } catch {
          // ignore
        }
      }
      this.activePointerId = null;
      this.isDrawing = false;

      if (this.tool === 'eraser') {
        if (this.eraserRemovedAny && this.eraserSnapshot) {
          this._pushHistory(this.eraserSnapshot);
          this.onChange(this.strokes);
        }
        this.eraserSnapshot = null;
        this.eraserRemovedAny = false;
        this.lastEraserPt = null;
        return;
      }

      if (this.activeStroke) {
        this._pushHistory(this.strokes.slice());
        this.strokes.push(this.activeStroke);
        this.activeStroke = null;
        this.render();
        this.onChange(this.strokes);
      }
    }

    _cancelActiveStroke() {
      this.isDrawing = false;
      this.activeStroke = null;
      this.eraserSnapshot = null;
      this.eraserRemovedAny = false;
      this.lastEraserPt = null;
      this.activePointerId = null;
      this.render();
    }

    _eraseAt(p1, p2) {
      const vr = this.getVideoContentRect();
      const tolPx = Math.max(12, this.size * 2.4);
      const tolNorm = tolPx / Math.max(1, Math.min(vr.w, vr.h));

      const before = this.strokes.length;
      this.strokes = this.strokes.filter((s) => !this._strokeHitsSegment(s, p1, p2, tolNorm));
      if (this.strokes.length !== before) {
        this.eraserRemovedAny = true;
        this.render();
      }
    }

    _strokeHitsSegment(stroke, a, b, tol) {
      const pts = stroke.points;
      if (!pts || pts.length === 0) return false;
      const strokeTol = tol + (stroke.normSize || 0.005) * 0.5;

      if (stroke.tool === 'rect' && pts.length >= 2) {
        const minX = Math.min(pts[0].x, pts[1].x);
        const maxX = Math.max(pts[0].x, pts[1].x);
        const minY = Math.min(pts[0].y, pts[1].y);
        const maxY = Math.max(pts[0].y, pts[1].y);
        const edges = [
          [minX, minY, maxX, minY],
          [maxX, minY, maxX, maxY],
          [maxX, maxY, minX, maxY],
          [minX, maxY, minX, minY]
        ];
        return edges.some(
          ([x1, y1, x2, y2]) =>
            distToSegment(b.x, b.y, x1, y1, x2, y2) <= strokeTol ||
            distToSegment(a.x, a.y, x1, y1, x2, y2) <= strokeTol
        );
      }

      if (pts.length === 1) {
        return distToSegment(pts[0].x, pts[0].y, a.x, a.y, b.x, b.y) <= strokeTol;
      }

      for (let i = 0; i < pts.length - 1; i++) {
        const p = pts[i];
        const q = pts[i + 1];
        if (
          distToSegment(b.x, b.y, p.x, p.y, q.x, q.y) <= strokeTol ||
          distToSegment(p.x, p.y, a.x, a.y, b.x, b.y) <= strokeTol
        ) {
          return true;
        }
      }
      return false;
    }

    _drawStroke(ctx, stroke, vr) {
      const pts = stroke.points;
      if (!pts || pts.length === 0) return;

      const lineW = Math.max(1.2, (stroke.normSize || stroke.size / 720) * Math.max(480, vr.h));
      ctx.save();
      ctx.globalAlpha = stroke.alpha ?? 1;
      ctx.strokeStyle = stroke.color;
      ctx.fillStyle = stroke.color;
      ctx.lineWidth = lineW;
      ctx.lineCap = stroke.tool === 'highlighter' ? 'butt' : 'round';
      ctx.lineJoin = 'round';

      const px = (p) => vr.x + p.x * vr.w;
      const py = (p) => vr.y + p.y * vr.h;

      if (stroke.tool === 'pen' || stroke.tool === 'highlighter') {
        if (pts.length === 1) {
          ctx.beginPath();
          ctx.arc(px(pts[0]), py(pts[0]), lineW / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(px(pts[0]), py(pts[0]));
          for (let i = 1; i < pts.length - 1; i++) {
            const mx = (px(pts[i]) + px(pts[i + 1])) / 2;
            const my = (py(pts[i]) + py(pts[i + 1])) / 2;
            ctx.quadraticCurveTo(px(pts[i]), py(pts[i]), mx, my);
          }
          const last = pts[pts.length - 1];
          ctx.lineTo(px(last), py(last));
          ctx.stroke();
        }
      } else if (stroke.tool === 'line') {
        ctx.beginPath();
        ctx.moveTo(px(pts[0]), py(pts[0]));
        ctx.lineTo(px(pts[1]), py(pts[1]));
        ctx.stroke();
      } else if (stroke.tool === 'arrow') {
        const x1 = px(pts[0]);
        const y1 = py(pts[0]);
        const x2 = px(pts[1]);
        const y2 = py(pts[1]);
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const headLen = Math.max(10, lineW * 3.8);

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(
          x2 - headLen * Math.cos(angle - Math.PI / 6),
          y2 - headLen * Math.sin(angle - Math.PI / 6)
        );
        ctx.moveTo(x2, y2);
        ctx.lineTo(
          x2 - headLen * Math.cos(angle + Math.PI / 6),
          y2 - headLen * Math.sin(angle + Math.PI / 6)
        );
        ctx.stroke();
      } else if (stroke.tool === 'rect') {
        const x1 = px(pts[0]);
        const y1 = py(pts[0]);
        const x2 = px(pts[1]);
        const y2 = py(pts[1]);
        ctx.beginPath();
        ctx.strokeRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
      }

      ctx.restore();
    }

    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.width, this.height);

      if (this.boardMode === 'dark') {
        ctx.fillStyle = 'rgba(15, 17, 23, 0.96)';
        ctx.fillRect(0, 0, this.width, this.height);
      } else if (this.boardMode === 'light') {
        ctx.fillStyle = 'rgba(248, 249, 252, 0.97)';
        ctx.fillRect(0, 0, this.width, this.height);
      }

      const vr = this.getVideoContentRect(this.width, this.height);
      for (const s of this.strokes) {
        this._drawStroke(ctx, s, vr);
      }
      if (this.activeStroke) {
        this._drawStroke(ctx, this.activeStroke, vr);
      }
      ctx.restore();
    }

    /**
     * Composite current video frame (or dark/light board) + vector strokes to JPEG/PNG.
     */
    captureComposite({ mode = 'video', timestamp = null, format = 'jpeg' } = {}) {
      const video = this.getVideo();
      const rawW = video?.videoWidth || 1280;
      const rawH = video?.videoHeight || 720;
      const maxW = 1600;
      const scale = rawW > maxW ? maxW / rawW : 1;
      const w = Math.round(rawW * scale);
      const h = Math.round(rawH * scale);

      const out = document.createElement('canvas');
      out.width = w;
      out.height = h;
      const ctx = out.getContext('2d');

      if (mode === 'dark') {
        ctx.fillStyle = '#0f1117';
        ctx.fillRect(0, 0, w, h);
      } else if (mode === 'light') {
        ctx.fillStyle = '#f8f9fc';
        ctx.fillRect(0, 0, w, h);
      } else if (video && video.readyState >= 2) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, w, h);
        try {
          ctx.drawImage(video, 0, 0, w, h);
        } catch {
          ctx.fillStyle = '#0f1117';
          ctx.fillRect(0, 0, w, h);
        }
      } else {
        ctx.fillStyle = '#0f1117';
        ctx.fillRect(0, 0, w, h);
      }

      const vr = { x: 0, y: 0, w, h };
      for (const s of this.strokes) {
        this._drawStroke(ctx, s, vr);
      }

      // Subtle timestamp pill in bottom-right corner
      if (Number.isFinite(timestamp)) {
        const label = formatTime(timestamp);
        const fontSize = Math.max(14, Math.round(h * 0.024));
        ctx.save();
        ctx.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
        const metrics = ctx.measureText(label);
        const padX = Math.round(fontSize * 0.65);
        const padY = Math.round(fontSize * 0.35);
        const boxW = metrics.width + padX * 2;
        const boxH = fontSize + padY * 2;
        const bx = w - boxW - Math.round(fontSize * 0.9);
        const by = h - boxH - Math.round(fontSize * 0.8);

        ctx.fillStyle = mode === 'light' ? 'rgba(15, 17, 23, 0.78)' : 'rgba(0, 0, 0, 0.68)';
        ctx.beginPath();
        const r = boxH / 2;
        ctx.moveTo(bx + r, by);
        ctx.lineTo(bx + boxW - r, by);
        ctx.quadraticCurveTo(bx + boxW, by, bx + boxW, by + r);
        ctx.lineTo(bx + boxW, by + boxH - r);
        ctx.quadraticCurveTo(bx + boxW, by + boxH, bx + boxW - r, by + boxH);
        ctx.lineTo(bx + r, by + boxH);
        ctx.quadraticCurveTo(bx, by + boxH, bx, by + boxH - r);
        ctx.lineTo(bx, by + r);
        ctx.quadraticCurveTo(bx, by, bx + r, by);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.fillText(label, bx + boxW / 2, by + boxH / 2 + 0.5);
        ctx.restore();
      }

      const dataUrl = format === 'png' ? out.toDataURL('image/png') : out.toDataURL('image/jpeg', 0.9);

      // Compact thumbnail for Pages drawer
      const thumbW = 280;
      const thumbH = Math.max(1, Math.round((h / w) * thumbW));
      const thumbCanvas = document.createElement('canvas');
      thumbCanvas.width = thumbW;
      thumbCanvas.height = thumbH;
      thumbCanvas.getContext('2d').drawImage(out, 0, 0, thumbW, thumbH);
      const thumbUrl = thumbCanvas.toDataURL('image/jpeg', 0.72);

      return { dataUrl, thumbUrl, width: w, height: h };
    }
  }

  window.YTBoardCanvas = YTBoardCanvas;
  window.YTBoardFormatTime = formatTime;
})();
