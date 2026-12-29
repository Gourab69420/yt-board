(() => {
  const DEFAULTS = {
    enabled: true,
    middleClickScope: 'fullscreen',
    autoPauseOnDraw: true,
    autoClearOnExit: false,
    captureMode: 'video',
    pdfLayout: 'fit',
    defaultColor: '#ff4d6d',
    defaultSize: 4
  };

  const els = {
    enabled: document.getElementById('enabled'),
    autoPauseOnDraw: document.getElementById('autoPauseOnDraw'),
    autoClearOnExit: document.getElementById('autoClearOnExit'),
    middleClickScope: document.getElementById('middleClickScope'),
    captureMode: document.getElementById('captureMode'),
    pdfLayout: document.getElementById('pdfLayout'),
    status: document.getElementById('status')
  };

  let current = { ...DEFAULTS };
  let statusTimer = null;

  function showSaved() {
    clearTimeout(statusTimer);
    els.status.textContent = 'Settings updated';
    statusTimer = setTimeout(() => {
      els.status.textContent = 'Saved locally in your browser';
    }, 1200);
  }

  async function save(partial) {
    current = { ...current, ...partial };
    await chrome.storage.local.set({ ytb_settings: current });
    showSaved();
  }

  async function init() {
    const res = await chrome.storage.local.get('ytb_settings');
    current = { ...DEFAULTS, ...(res.ytb_settings || {}) };

    els.enabled.checked = Boolean(current.enabled);
    els.autoPauseOnDraw.checked = Boolean(current.autoPauseOnDraw);
    els.autoClearOnExit.checked = Boolean(current.autoClearOnExit);
    els.middleClickScope.value = current.middleClickScope;
    els.captureMode.value = current.captureMode;
    els.pdfLayout.value = current.pdfLayout;

    els.enabled.addEventListener('change', () => save({ enabled: els.enabled.checked }));
    els.autoPauseOnDraw.addEventListener('change', () =>
      save({ autoPauseOnDraw: els.autoPauseOnDraw.checked })
    );
    els.autoClearOnExit.addEventListener('change', () =>
      save({ autoClearOnExit: els.autoClearOnExit.checked })
    );
    els.middleClickScope.addEventListener('change', () =>
      save({ middleClickScope: els.middleClickScope.value })
    );
    els.captureMode.addEventListener('change', () =>
      save({ captureMode: els.captureMode.value })
    );
    els.pdfLayout.addEventListener('change', () =>
      save({ pdfLayout: els.pdfLayout.value })
    );
  }

  init();
})();
