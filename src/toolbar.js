(() => {
  const COLORS = ['#ff4d6d', '#ffd166', '#06d6a0', '#4cc9f0', '#ffffff', '#1a1d24'];

  const ICONS = {
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    highlighter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/></svg>',
    eraser: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/></svg>',
    line: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="5" y1="19" x2="19" y2="5"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="19" x2="19" y2="5"/><polyline points="10 5 19 5 19 14"/></svg>',
    rect: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="14" rx="1.5"/></svg>',
    undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>',
    redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>',
    save: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>',
    pages: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="14" height="16" rx="2"/><path d="M7 2h12a2 2 0 0 1 2 2v14"/></svg>',
    pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M12 18v-6"/><path d="m9 15 3 3 3-3"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
    grip: '<svg viewBox="0 0 12 24" fill="currentColor"><circle cx="3.5" cy="6" r="1.3"/><circle cx="8.5" cy="6" r="1.3"/><circle cx="3.5" cy="12" r="1.3"/><circle cx="8.5" cy="12" r="1.3"/><circle cx="3.5" cy="18" r="1.3"/><circle cx="8.5" cy="18" r="1.3"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>'
  };

  class YTBoardToolbar {
    constructor(callbacks) {
      this.cb = callbacks || {};
      this.host = document.createElement('div');
      this.host.id = 'ytb-ui-host';
      this.shadow = this.host.attachShadow({ mode: 'open' });

      this.tool = 'pen';
      this.color = COLORS[0];
      this.size = 4;
      this.drawOpen = false;
      this.drawerOpen = false;
      this.boardMode = 'transparent';
      this.captureMode = 'video';
      this.toastTimer = null;
      this.dragState = null;
      this.toolbarDragged = false;

      this._styleLoaded = false;
      this._build();
      this._loadStyles();
      this._bindEvents();
    }

    async _loadStyles() {
      if (this._styleLoaded) return;
      try {
        const url = chrome.runtime.getURL('src/styles.css');
        const css = await fetch(url).then((r) => r.text());
        const style = document.createElement('style');
        style.textContent = css;
        this.shadow.prepend(style);
        this._styleLoaded = true;
      } catch (err) {
        console.warn('[YT Board] Failed to load styles:', err);
      }
    }

    _build() {
      const root = document.createElement('div');
      root.innerHTML = `
        <div class="ytb-halo" data-el="halo"></div>

        <button class="ytb-fab" data-el="fab" title="Toggle YT Board (Middle-click in fullscreen)">
          ${ICONS.pen}
          <span>Draw</span>
          <span class="ytb-fab-badge" data-el="fabBadge" hidden>0</span>
        </button>

        <div class="ytb-toolbar" data-el="toolbar" role="toolbar" aria-label="YT Board Tools">
          <div class="ytb-drag" data-el="dragHandle" title="Drag toolbar">${ICONS.grip}</div>

          <button class="ytb-btn is-active" data-tool="pen" title="Pen (P)">${ICONS.pen}</button>
          <button class="ytb-btn" data-tool="highlighter" title="Highlighter (H)">${ICONS.highlighter}</button>
          <button class="ytb-btn" data-tool="eraser" title="Eraser (E)">${ICONS.eraser}</button>
          <button class="ytb-btn" data-tool="line" title="Line (L)">${ICONS.line}</button>
          <button class="ytb-btn" data-tool="arrow" title="Arrow (A)">${ICONS.arrow}</button>
          <button class="ytb-btn" data-tool="rect" title="Rectangle (R)">${ICONS.rect}</button>

          <div class="ytb-sep"></div>

          <div class="ytb-colors" data-el="colors">
            ${COLORS.map(
              (c, i) =>
                `<button class="ytb-swatch${i === 0 ? ' is-active' : ''}" data-color="${c}" style="background:${c}" title="Color ${i + 1}"></button>`
            ).join('')}
          </div>

          <div class="ytb-size-wrap" title="Brush size ([ / ])">
            <span class="ytb-size-dot" data-el="sizeDot" style="width:6px;height:6px;"></span>
            <input class="ytb-slider" data-el="sizeSlider" type="range" min="1" max="20" value="4" />
          </div>

          <div class="ytb-sep"></div>

          <button class="ytb-btn" data-action="undo" title="Undo (Ctrl+Z)" disabled>${ICONS.undo}</button>
          <button class="ytb-btn" data-action="redo" title="Redo (Ctrl+Y)" disabled>${ICONS.redo}</button>
          <button class="ytb-btn" data-action="clear" title="Clear board">${ICONS.trash}</button>

          <div class="ytb-sep"></div>

          <button class="ytb-btn is-primary" data-action="savePage" title="Save current view as page (Ctrl+S)">
            ${ICONS.save}
            <span>Page</span>
          </button>
          <button class="ytb-btn" data-action="toggleDrawer" title="Saved pages & PDF export">
            ${ICONS.pages}
            <span class="ytb-count" data-el="pageCount">0</span>
          </button>

          <button class="ytb-btn" data-action="close" title="Exit draw mode (Middle-click / Alt+D)">${ICONS.close}</button>
        </div>

        <aside class="ytb-drawer" data-el="drawer" aria-label="Saved Pages">
          <div class="ytb-drawer-header">
            <div class="ytb-drawer-title">${ICONS.pages}<span>Pages</span></div>
            <div style="display:flex;gap:4px;">
              <button class="ytb-btn" data-action="snapshotPng" title="Download current view as PNG">${ICONS.camera}</button>
              <button class="ytb-btn" data-action="clearPages" title="Delete all pages for this video">${ICONS.trash}</button>
              <button class="ytb-btn" data-action="closeDrawer" title="Close drawer">${ICONS.close}</button>
            </div>
          </div>

          <div class="ytb-drawer-mode" title="Board background & page capture mode">
            <button class="ytb-chip is-active" data-mode="video">Video</button>
            <button class="ytb-chip" data-mode="dark">Dark</button>
            <button class="ytb-chip" data-mode="light">Light</button>
          </div>

          <div class="ytb-pages-list" data-el="pagesList">
            <div class="ytb-empty">No pages yet.<br/>Click <b>+ Page</b> or press <b>Ctrl+S</b> to save the current frame &amp; notes.</div>
          </div>

          <div class="ytb-drawer-footer">
            <button class="ytb-footer-btn" data-action="savePageFromDrawer">
              ${ICONS.save}
              <span>Save Page</span>
            </button>
            <button class="ytb-footer-btn is-accent" data-action="exportPdf" disabled>
              ${ICONS.pdf}
              <span>Export PDF</span>
            </button>
          </div>
        </aside>

        <div class="ytb-toast" data-el="toast"></div>
      `;

      this.shadow.appendChild(root);

      const q = (sel) => this.shadow.querySelector(sel);
      this.els = {
        halo: q('[data-el="halo"]'),
        fab: q('[data-el="fab"]'),
        fabBadge: q('[data-el="fabBadge"]'),
        toolbar: q('[data-el="toolbar"]'),
        dragHandle: q('[data-el="dragHandle"]'),
        sizeSlider: q('[data-el="sizeSlider"]'),
        sizeDot: q('[data-el="sizeDot"]'),
        undoBtn: q('[data-action="undo"]'),
        redoBtn: q('[data-action="redo"]'),
        pageCount: q('[data-el="pageCount"]'),
        drawer: q('[data-el="drawer"]'),
        drawerBtn: q('[data-action="toggleDrawer"]'),
        pagesList: q('[data-el="pagesList"]'),
        exportPdfBtn: q('[data-action="exportPdf"]'),
        clearPagesBtn: q('[data-action="clearPages"]'),
        toast: q('[data-el="toast"]')
      };
    }

    _stopBubble(el) {
      for (const evt of ['mousedown', 'pointerdown', 'click', 'dblclick', 'wheel', 'auxclick']) {
        el.addEventListener(evt, (e) => {
          e.stopPropagation();
        });
      }
    }

    _bindEvents() {
      this._stopBubble(this.els.fab);
      this._stopBubble(this.els.toolbar);
      this._stopBubble(this.els.drawer);

      this.els.fab.addEventListener('click', () => {
        this.cb.onToggleDraw?.();
      });

      this.els.toolbar.querySelectorAll('[data-tool]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tool = btn.dataset.tool;
          this.setTool(tool);
          this.cb.onToolChange?.(tool);
        });
      });

      this.els.toolbar.querySelectorAll('[data-color]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const color = btn.dataset.color;
          this.setColor(color);
          this.cb.onColorChange?.(color);
        });
      });

      this.els.sizeSlider.addEventListener('input', (e) => {
        const val = Number(e.target.value);
        this.setSize(val);
        this.cb.onSizeChange?.(val);
      });

      this.els.toolbar.addEventListener('click', (e) => {
        const actionBtn = e.target.closest('[data-action]');
        if (!actionBtn) return;
        const action = actionBtn.dataset.action;
        if (action === 'undo') this.cb.onUndo?.();
        else if (action === 'redo') this.cb.onRedo?.();
        else if (action === 'clear') this.cb.onClear?.();
        else if (action === 'savePage') this.cb.onSavePage?.();
        else if (action === 'toggleDrawer') this.setDrawerOpen(!this.drawerOpen);
        else if (action === 'close') this.cb.onClose?.();
      });

      this.els.drawer.addEventListener('click', (e) => {
        const modeBtn = e.target.closest('[data-mode]');
        if (modeBtn) {
          const mode = modeBtn.dataset.mode;
          this.setCaptureMode(mode);
          this.cb.onCaptureModeChange?.(mode);
          return;
        }

        const actionBtn = e.target.closest('[data-action]');
        if (actionBtn) {
          const action = actionBtn.dataset.action;
          if (action === 'closeDrawer') this.setDrawerOpen(false);
          else if (action === 'savePageFromDrawer') this.cb.onSavePage?.();
          else if (action === 'exportPdf') this.cb.onExportPdf?.();
          else if (action === 'snapshotPng') this.cb.onSnapshotPng?.();
          else if (action === 'clearPages') this.cb.onClearPages?.();
          return;
        }

        const card = e.target.closest('.ytb-page-card');
        if (!card) return;
        const pageId = card.dataset.pageId;
        const pageAction = e.target.closest('[data-page-action]')?.dataset.pageAction;
        if (pageAction === 'up') this.cb.onMovePage?.(pageId, -1);
        else if (pageAction === 'down') this.cb.onMovePage?.(pageId, 1);
        else if (pageAction === 'png') this.cb.onDownloadPage?.(pageId);
        else if (pageAction === 'delete') this.cb.onDeletePage?.(pageId);
        else if (e.target.closest('.ytb-page-thumb-wrap')) this.cb.onJumpToPage?.(pageId);
      });

      // Dragging toolbar
      this.els.dragHandle.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        const hostRect = this.host.getBoundingClientRect();
        const barRect = this.els.toolbar.getBoundingClientRect();
        this.els.toolbar.classList.add('is-dragged');
        this.els.toolbar.style.left = `${barRect.left - hostRect.left}px`;
        this.els.toolbar.style.top = `${barRect.top - hostRect.top}px`;
        this.toolbarDragged = true;
        this.dragState = {
          startX: e.clientX,
          startY: e.clientY,
          originLeft: barRect.left - hostRect.left,
          originTop: barRect.top - hostRect.top,
          hostW: hostRect.width,
          hostH: hostRect.height,
          barW: barRect.width,
          barH: barRect.height
        };
        this.els.dragHandle.setPointerCapture(e.pointerId);
      });

      this.els.dragHandle.addEventListener('pointermove', (e) => {
        if (!this.dragState) return;
        const dx = e.clientX - this.dragState.startX;
        const dy = e.clientY - this.dragState.startY;
        const left = Math.max(
          8,
          Math.min(this.dragState.hostW - this.dragState.barW - 8, this.dragState.originLeft + dx)
        );
        const top = Math.max(
          8,
          Math.min(this.dragState.hostH - this.dragState.barH - 8, this.dragState.originTop + dy)
        );
        this.els.toolbar.style.left = `${left}px`;
        this.els.toolbar.style.top = `${top}px`;
      });

      const endDrag = () => {
        this.dragState = null;
      };
      this.els.dragHandle.addEventListener('pointerup', endDrag);
      this.els.dragHandle.addEventListener('pointercancel', endDrag);
    }

    mount(parent) {
      if (this.host.parentElement !== parent) {
        parent.appendChild(this.host);
      }
    }

    destroy() {
      this.host.remove();
    }

    setVisible(visible) {
      this.host.style.display = visible ? 'block' : 'none';
    }

    setDrawOpen(open) {
      this.drawOpen = open;
      this.els.halo.classList.toggle('is-visible', open);
      this.els.toolbar.classList.toggle('is-open', open);
      this.els.fab.classList.toggle('is-active', open);
      this.els.fab.classList.toggle('is-hidden', open);
      if (!open) {
        this.setDrawerOpen(false);
      }
    }

    setDrawerOpen(open) {
      this.drawerOpen = open;
      this.els.drawer.classList.toggle('is-open', open);
      this.els.drawerBtn.classList.toggle('is-active', open);
    }

    setTool(tool) {
      this.tool = tool;
      this.els.toolbar.querySelectorAll('[data-tool]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.tool === tool);
      });
    }

    setColor(color) {
      this.color = color;
      this.els.toolbar.querySelectorAll('[data-color]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.color === color);
      });
      this.els.sizeDot.style.background = color === '#1a1d24' ? '#ffffff' : color;
    }

    setSize(size) {
      this.size = size;
      this.els.sizeSlider.value = String(size);
      const px = Math.max(4, Math.min(14, Math.round(size * 0.65 + 3)));
      this.els.sizeDot.style.width = `${px}px`;
      this.els.sizeDot.style.height = `${px}px`;
    }

    setCaptureMode(mode) {
      this.captureMode = mode;
      this.els.drawer.querySelectorAll('[data-mode]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.mode === mode);
      });
    }

    setHistoryState({ canUndo, canRedo }) {
      this.els.undoBtn.disabled = !canUndo;
      this.els.redoBtn.disabled = !canRedo;
    }

    renderPages(pages) {
      const count = pages.length;
      this.els.pageCount.textContent = String(count);
      this.els.fabBadge.textContent = String(count);
      this.els.fabBadge.hidden = count === 0;
      this.els.exportPdfBtn.disabled = count === 0;
      this.els.clearPagesBtn.disabled = count === 0;

      if (count === 0) {
        this.els.pagesList.innerHTML =
          '<div class="ytb-empty">No pages yet.<br/>Click <b>+ Page</b> or press <b>Ctrl+S</b> to save the current frame &amp; notes.</div>';
        return;
      }

      const fmt = window.YTBoardFormatTime || ((s) => `${Math.floor(s)}s`);
      this.els.pagesList.innerHTML = pages
        .map(
          (p, i) => `
          <div class="ytb-page-card" data-page-id="${p.id}">
            <div class="ytb-page-thumb-wrap" title="Click to jump to ${fmt(p.timestamp)}">
              <img class="ytb-page-thumb" src="${p.thumbUrl || p.dataUrl}" alt="Page ${i + 1}" />
              <span class="ytb-page-num">P${i + 1}</span>
              ${Number.isFinite(p.timestamp) ? `<span class="ytb-page-time">${fmt(p.timestamp)}</span>` : ''}
            </div>
            <div class="ytb-page-actions">
              <div style="display:flex;gap:2px;">
                <button class="ytb-btn" data-page-action="up" title="Move up" ${i === 0 ? 'disabled' : ''}>${ICONS.up}</button>
                <button class="ytb-btn" data-page-action="down" title="Move down" ${i === count - 1 ? 'disabled' : ''}>${ICONS.down}</button>
              </div>
              <div style="display:flex;gap:2px;">
                <button class="ytb-btn" data-page-action="png" title="Download PNG">${ICONS.download}</button>
                <button class="ytb-btn" data-page-action="delete" title="Delete page">${ICONS.trash}</button>
              </div>
            </div>
          </div>`
        )
        .join('');
    }

    showToast(msg, duration = 1600) {
      clearTimeout(this.toastTimer);
      this.els.toast.textContent = msg;
      this.els.toast.classList.add('is-visible');
      this.toastTimer = setTimeout(() => {
        this.els.toast.classList.remove('is-visible');
      }, duration);
    }

    cycleColor(index) {
      if (index >= 0 && index < COLORS.length) {
        this.setColor(COLORS[index]);
        return COLORS[index];
      }
      return null;
    }
  }

  window.YTBoardToolbar = YTBoardToolbar;
  window.YTBoardColors = COLORS;
})();
