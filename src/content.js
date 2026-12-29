(() => {
  if (window.__ytBoardInitialized) return;
  window.__ytBoardInitialized = true;

  const Storage = window.YTBoardStorage;
  const Pdf = window.YTBoardPdf;
  const formatTime = window.YTBoardFormatTime;

  let settings = { ...Storage.DEFAULT_SETTINGS };
  let player = null;
  let canvasEngine = null;
  let toolbar = null;

  let currentVideoId = null;
  let pages = [];
  let drawOpen = false;
  let wasPlayingBeforeDraw = false;
  let draftSaveTimer = null;
  let mountRetryTimer = null;

  function injectCanvasStyles() {
    if (document.getElementById('ytb-canvas-style')) return;
    const style = document.createElement('style');
    style.id = 'ytb-canvas-style';
    style.textContent = `
      .ytb-canvas {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        z-index: 9990;
        pointer-events: none;
        touch-action: none;
      }
      .ytb-canvas.ytb-canvas--active {
        cursor: crosshair;
      }
      .ytb-canvas.ytb-canvas--eraser {
        cursor: cell;
      }
    `;
    document.head.appendChild(style);
  }

  function isWatchPage() {
    return location.pathname === '/watch' && new URLSearchParams(location.search).has('v');
  }

  function getVideoId() {
    return new URLSearchParams(location.search).get('v');
  }

  function getVideoTitle() {
    const h1 =
      document.querySelector('ytd-watch-metadata h1 yt-formatted-string') ||
      document.querySelector('h1.title yt-formatted-string');
    const raw = h1?.textContent?.trim() || document.title.replace(/\s*-\s*YouTube$/, '').trim();
    return raw || `yt-board-${currentVideoId || 'notes'}`;
  }

  function getVideo() {
    return player?.querySelector('video.html5-main-video') || document.querySelector('video.html5-main-video');
  }

  function getMountTarget() {
    const fsEl = document.fullscreenElement;
    if (fsEl && (fsEl === player || fsEl.contains(player))) {
      return fsEl;
    }
    return player;
  }

  function isTypingInField(target) {
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
  }

  function ensureMounted() {
    if (!isWatchPage() || !settings.enabled) {
      if (toolbar) toolbar.setVisible(false);
      if (canvasEngine) {
        if (drawOpen) setDrawOpen(false, { skipResume: true });
        canvasEngine.canvas.style.display = 'none';
      }
      return;
    }

    const foundPlayer = document.getElementById('movie_player');
    if (!foundPlayer) {
      clearTimeout(mountRetryTimer);
      mountRetryTimer = setTimeout(ensureMounted, 400);
      return;
    }

    if (player !== foundPlayer) {
      player = foundPlayer;
      if (getComputedStyle(player).position === 'static') {
        player.style.position = 'relative';
      }
      if (canvasEngine) canvasEngine.destroy();
      if (toolbar) toolbar.destroy();

      canvasEngine = new window.YTBoardCanvas({
        container: player,
        getVideo,
        onChange: () => scheduleDraftSave(),
        onHistoryChange: (state) => toolbar?.setHistoryState(state)
      });

      toolbar = new window.YTBoardToolbar({
        onToggleDraw: () => setDrawOpen(!drawOpen),
        onClose: () => setDrawOpen(false),
        onToolChange: (tool) => canvasEngine.setTool(tool),
        onColorChange: (color) => canvasEngine.setColor(color),
        onSizeChange: (size) => canvasEngine.setSize(size),
        onUndo: () => {
          if (canvasEngine.undo()) toolbar.showToast('Undo', 900);
        },
        onRedo: () => {
          if (canvasEngine.redo()) toolbar.showToast('Redo', 900);
        },
        onClear: () => {
          if (canvasEngine.clear()) toolbar.showToast('Board cleared', 1100);
        },
        onSavePage: () => handleSavePage(),
        onExportPdf: () => handleExportPdf(),
        onSnapshotPng: () => handleSnapshotPng(),
        onClearPages: () => handleClearPages(),
        onMovePage: (id, delta) => handleMovePage(id, delta),
        onDeletePage: (id) => handleDeletePage(id),
        onDownloadPage: (id) => handleDownloadPage(id),
        onJumpToPage: (id) => handleJumpToPage(id),
        onCaptureModeChange: (mode) => handleCaptureModeChange(mode)
      });

      canvasEngine.setColor(settings.defaultColor);
      canvasEngine.setSize(settings.defaultSize);
      toolbar.setColor(settings.defaultColor);
      toolbar.setSize(settings.defaultSize);
      toolbar.setCaptureMode(settings.captureMode);
      applyBoardBackground(settings.captureMode);
    }

    const target = getMountTarget();
    canvasEngine.mount(target);
    canvasEngine.canvas.style.display = 'block';
    toolbar.mount(target);
    toolbar.setVisible(true);

    const vid = getVideoId();
    if (vid && vid !== currentVideoId) {
      loadVideoState(vid);
    }
  }

  function applyBoardBackground(captureMode) {
    if (!canvasEngine) return;
    canvasEngine.setBoardMode(captureMode === 'video' ? 'transparent' : captureMode);
  }

  async function handleCaptureModeChange(mode) {
    settings.captureMode = mode;
    applyBoardBackground(mode);
    await Storage.saveSettings({ captureMode: mode });
    const label = mode === 'video' ? 'Video frame mode' : mode === 'dark' ? 'Dark board' : 'Light board';
    toolbar?.showToast(label, 1000);
  }

  async function loadVideoState(videoId) {
    currentVideoId = videoId;
    if (drawOpen) setDrawOpen(false, { skipResume: true });
    try {
      const [loadedPages, draft] = await Promise.all([
        Storage.getPages(videoId),
        Storage.getDraft(videoId)
      ]);
      // Guard against rapid video switches
      if (currentVideoId !== videoId) return;
      pages = loadedPages;
      canvasEngine?.setStrokes(draft, true);
      toolbar?.renderPages(pages);
    } catch (err) {
      console.warn('[YT Board] Failed loading video state:', err);
    }
  }

  function scheduleDraftSave() {
    if (!currentVideoId || !canvasEngine) return;
    clearTimeout(draftSaveTimer);
    draftSaveTimer = setTimeout(() => {
      Storage.saveDraft(currentVideoId, canvasEngine.getStrokes()).catch(() => {});
    }, 350);
  }

  function setDrawOpen(open, { skipResume = false } = {}) {
    if (!canvasEngine || !toolbar) return;
    if (drawOpen === open) return;

    drawOpen = open;
    const video = getVideo();

    if (open) {
      wasPlayingBeforeDraw = Boolean(video && !video.paused && !video.ended);
      if (settings.autoPauseOnDraw && wasPlayingBeforeDraw && video) {
        video.pause();
      }
      canvasEngine.setDrawEnabled(true);
      toolbar.setDrawOpen(true);
      toolbar.showToast('Draw ON · Middle-click to exit', 1400);
    } else {
      canvasEngine.setDrawEnabled(false);
      if (settings.autoClearOnExit) {
        canvasEngine.clear();
      }
      toolbar.setDrawOpen(false);
      if (!skipResume && settings.autoPauseOnDraw && wasPlayingBeforeDraw && video) {
        video.play().catch(() => {});
      }
      wasPlayingBeforeDraw = false;
    }
  }

  async function handleSavePage() {
    if (!canvasEngine || !currentVideoId) return;
    const video = getVideo();
    const timestamp = video ? video.currentTime : null;
    const mode = settings.captureMode || 'video';
    const { dataUrl, thumbUrl, width, height } = canvasEngine.captureComposite({
      mode,
      timestamp,
      format: 'jpeg'
    });

    const page = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      videoId: currentVideoId,
      order: pages.length > 0 ? (pages[pages.length - 1].order ?? pages.length - 1) + 1 : 0,
      timestamp,
      mode,
      width,
      height,
      dataUrl,
      thumbUrl,
      createdAt: Date.now()
    };

    pages.push(page);
    toolbar.renderPages(pages);
    await Storage.savePage(page);
    toolbar.showToast(
      `Saved Page ${pages.length}${Number.isFinite(timestamp) ? ` · ${formatTime(timestamp)}` : ''}`,
      1500
    );
  }

  function handleExportPdf() {
    if (pages.length === 0) {
      toolbar?.showToast('No pages to export', 1300);
      return;
    }
    const ok = Pdf.exportPagesToPdf(pages, getVideoTitle(), settings.pdfLayout || 'fit');
    if (ok) {
      toolbar?.showToast(`Exported PDF (${pages.length} page${pages.length === 1 ? '' : 's'})`, 1800);
    }
  }

  function handleSnapshotPng() {
    if (!canvasEngine) return;
    const video = getVideo();
    const timestamp = video ? video.currentTime : null;
    const { dataUrl } = canvasEngine.captureComposite({
      mode: settings.captureMode || 'video',
      timestamp,
      format: 'png'
    });
    const suffix = Number.isFinite(timestamp) ? `-${formatTime(timestamp).replace(/:/g, '-')}` : '';
    Pdf.exportDataUrlAsImage(dataUrl, `${getVideoTitle()}${suffix}`);
    toolbar?.showToast('PNG downloaded', 1300);
  }

  async function handleMovePage(pageId, delta) {
    const idx = pages.findIndex((p) => p.id === pageId);
    const nextIdx = idx + delta;
    if (idx < 0 || nextIdx < 0 || nextIdx >= pages.length) return;
    const temp = pages[idx];
    pages[idx] = pages[nextIdx];
    pages[nextIdx] = temp;
    pages.forEach((p, i) => {
      p.order = i;
    });
    toolbar.renderPages(pages);
    await Storage.savePagesBatch(pages);
  }

  async function handleDeletePage(pageId) {
    pages = pages.filter((p) => p.id !== pageId);
    pages.forEach((p, i) => {
      p.order = i;
    });
    toolbar.renderPages(pages);
    await Storage.deletePage(pageId);
    if (pages.length > 0) {
      await Storage.savePagesBatch(pages);
    }
    toolbar.showToast('Page removed', 1100);
  }

  async function handleClearPages() {
    if (!currentVideoId || pages.length === 0) return;
    const count = pages.length;
    pages = [];
    toolbar.renderPages(pages);
    await Storage.clearPages(currentVideoId);
    toolbar.showToast(`Deleted ${count} page${count === 1 ? '' : 's'}`, 1200);
  }

  function handleDownloadPage(pageId) {
    const idx = pages.findIndex((p) => p.id === pageId);
    if (idx < 0) return;
    const p = pages[idx];
    const timeTag = Number.isFinite(p.timestamp) ? `-${formatTime(p.timestamp).replace(/:/g, '-')}` : '';
    Pdf.exportDataUrlAsImage(p.dataUrl, `${getVideoTitle()}-p${idx + 1}${timeTag}`);
  }

  function handleJumpToPage(pageId) {
    const p = pages.find((x) => x.id === pageId);
    const video = getVideo();
    if (p && video && Number.isFinite(p.timestamp)) {
      video.currentTime = p.timestamp;
      toolbar.showToast(`Jumped to ${formatTime(p.timestamp)}`, 1000);
    }
  }

  function shouldHandleMiddleClick(e) {
    if (!settings.enabled || !isWatchPage() || !player) return false;
    if (e.button !== 1) return false;

    const inFullscreen = Boolean(document.fullscreenElement);
    if (settings.middleClickScope === 'fullscreen' && !inFullscreen) {
      return false;
    }

    // Don't hijack middle-clicks on links/buttons outside the player
    if (e.target && e.target.closest?.('a[href]')) return false;
    if (!inFullscreen && !player.contains(e.target)) return false;

    // Ignore clicks on our own toolbar/drawer UI
    if (toolbar && (e.target === toolbar.host || toolbar.host.contains(e.target))) {
      return false;
    }
    return true;
  }

  function onMiddleMouseDown(e) {
    if (!shouldHandleMiddleClick(e)) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    setDrawOpen(!drawOpen);
  }

  function onMiddleAuxClick(e) {
    if (!shouldHandleMiddleClick(e)) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
  }

  function onKeyDown(e) {
    if (!settings.enabled || !isWatchPage() || !canvasEngine || !toolbar) return;
    if (isTypingInField(e.target)) return;

    // Alt+D toggles draw mode anytime on watch page
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyD') {
      e.preventDefault();
      e.stopPropagation();
      setDrawOpen(!drawOpen);
      return;
    }

    if (!drawOpen) return;

    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();

    // Prevent YouTube shortcuts while drawing
    if (mod && key === 'z') {
      e.preventDefault();
      e.stopPropagation();
      if (e.shiftKey) {
        if (canvasEngine.redo()) toolbar.showToast('Redo', 900);
      } else {
        if (canvasEngine.undo()) toolbar.showToast('Undo', 900);
      }
      return;
    }

    if (mod && key === 'y') {
      e.preventDefault();
      e.stopPropagation();
      if (canvasEngine.redo()) toolbar.showToast('Redo', 900);
      return;
    }

    if (mod && key === 's') {
      e.preventDefault();
      e.stopPropagation();
      handleSavePage();
      return;
    }

    if (mod || e.altKey) return;

    const toolMap = {
      p: 'pen',
      h: 'highlighter',
      e: 'eraser',
      l: 'line',
      a: 'arrow',
      r: 'rect'
    };

    if (toolMap[key]) {
      e.preventDefault();
      e.stopPropagation();
      const tool = toolMap[key];
      canvasEngine.setTool(tool);
      toolbar.setTool(tool);
      return;
    }

    if (key >= '1' && key <= '6') {
      e.preventDefault();
      e.stopPropagation();
      const c = toolbar.cycleColor(Number(key) - 1);
      if (c) canvasEngine.setColor(c);
      return;
    }

    if (key === '[') {
      e.preventDefault();
      e.stopPropagation();
      const next = Math.max(1, canvasEngine.size - 1);
      canvasEngine.setSize(next);
      toolbar.setSize(next);
      return;
    }

    if (key === ']') {
      e.preventDefault();
      e.stopPropagation();
      const next = Math.min(20, canvasEngine.size + 1);
      canvasEngine.setSize(next);
      toolbar.setSize(next);
      return;
    }

    if (key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      const video = getVideo();
      if (video) {
        if (video.paused) video.play().catch(() => {});
        else video.pause();
      }
    }
  }

  async function init() {
    injectCanvasStyles();
    settings = await Storage.getSettings();

    // Capture phase so we beat Chrome autoscroll and YouTube player handlers
    window.addEventListener('mousedown', onMiddleMouseDown, true);
    window.addEventListener('auxclick', onMiddleAuxClick, true);
    window.addEventListener('keydown', onKeyDown, true);

    document.addEventListener('fullscreenchange', () => {
      // Wait one frame for fullscreen layout to settle before resizing canvas
      requestAnimationFrame(() => {
        ensureMounted();
        canvasEngine?.resize();
      });
    });

    window.addEventListener('yt-navigate-finish', () => {
      setTimeout(ensureMounted, 150);
    });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local' || !changes.ytb_settings) return;
      const next = { ...Storage.DEFAULT_SETTINGS, ...(changes.ytb_settings.newValue || {}) };
      const modeChanged = next.captureMode !== settings.captureMode;
      settings = next;
      ensureMounted();
      if (modeChanged && toolbar) {
        toolbar.setCaptureMode(settings.captureMode);
        applyBoardBackground(settings.captureMode);
      }
    });

    ensureMounted();
  }

  init();
})();
