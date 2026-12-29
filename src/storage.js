(() => {
  const DB_NAME = 'yt_board_db';
  const DB_VERSION = 1;
  const STORE_PAGES = 'pages';
  const STORE_DRAFTS = 'drafts';

  const DEFAULT_SETTINGS = {
    enabled: true,
    middleClickScope: 'fullscreen', // 'fullscreen' | 'always'
    autoPauseOnDraw: true,
    autoClearOnExit: false,
    captureMode: 'video', // 'video' | 'dark' | 'light'
    pdfLayout: 'fit', // 'fit' | 'a4_landscape'
    defaultColor: '#ff4d6d',
    defaultSize: 4
  };

  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_PAGES)) {
          const store = db.createObjectStore(STORE_PAGES, { keyPath: 'id' });
          store.createIndex('videoId', 'videoId', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_DRAFTS)) {
          db.createObjectStore(STORE_DRAFTS, { keyPath: 'videoId' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  function txDone(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  async function getSettings() {
    try {
      const res = await chrome.storage.local.get('ytb_settings');
      return { ...DEFAULT_SETTINGS, ...(res.ytb_settings || {}) };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  async function saveSettings(partial) {
    const current = await getSettings();
    const next = { ...current, ...partial };
    await chrome.storage.local.set({ ytb_settings: next });
    return next;
  }

  async function getPages(videoId) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PAGES, 'readonly');
      const idx = tx.objectStore(STORE_PAGES).index('videoId');
      const req = idx.getAll(videoId);
      req.onsuccess = () => {
        const items = req.result || [];
        items.sort((a, b) => (a.order ?? a.createdAt) - (b.order ?? b.createdAt));
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async function savePage(page) {
    const db = await openDB();
    const tx = db.transaction(STORE_PAGES, 'readwrite');
    tx.objectStore(STORE_PAGES).put(page);
    await txDone(tx);
    return page;
  }

  async function savePagesBatch(pages) {
    const db = await openDB();
    const tx = db.transaction(STORE_PAGES, 'readwrite');
    const store = tx.objectStore(STORE_PAGES);
    for (const p of pages) {
      store.put(p);
    }
    await txDone(tx);
  }

  async function deletePage(id) {
    const db = await openDB();
    const tx = db.transaction(STORE_PAGES, 'readwrite');
    tx.objectStore(STORE_PAGES).delete(id);
    await txDone(tx);
  }

  async function clearPages(videoId) {
    const pages = await getPages(videoId);
    const db = await openDB();
    const tx = db.transaction(STORE_PAGES, 'readwrite');
    const store = tx.objectStore(STORE_PAGES);
    for (const p of pages) {
      store.delete(p.id);
    }
    await txDone(tx);
  }

  async function getDraft(videoId) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_DRAFTS, 'readonly');
      const req = tx.objectStore(STORE_DRAFTS).get(videoId);
      req.onsuccess = () => resolve(req.result ? req.result.strokes || [] : []);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveDraft(videoId, strokes) {
    if (!videoId) return;
    const db = await openDB();
    const tx = db.transaction(STORE_DRAFTS, 'readwrite');
    if (!strokes || strokes.length === 0) {
      tx.objectStore(STORE_DRAFTS).delete(videoId);
    } else {
      tx.objectStore(STORE_DRAFTS).put({
        videoId,
        strokes,
        updatedAt: Date.now()
      });
    }
    await txDone(tx);
  }

  window.YTBoardStorage = {
    DEFAULT_SETTINGS,
    getSettings,
    saveSettings,
    getPages,
    savePage,
    savePagesBatch,
    deletePage,
    clearPages,
    getDraft,
    saveDraft
  };
})();
