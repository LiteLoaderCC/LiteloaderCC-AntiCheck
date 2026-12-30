'use strict';
// Attaches a CDP Fetch interceptor to trusted Electron windows and rewrites
// Sift beacon URLs before they leave the page. Kept separate from main.cjs so
// the Electron glue can be mocked in tests.
const sift = require('./sift.cjs');

const PATTERNS = [
  { urlPattern: '*://s-cdn.anthropic.com/images/*', requestStage: 'Request' },
  { urlPattern: '*://hexagon-analytics.com/images/*', requestStage: 'Request' },
  { urlPattern: '*://*.hexagon-analytics.com/images/*', requestStage: 'Request' },
  { urlPattern: '*://*.hexagon-cdn.com/images/*', requestStage: 'Request' },
  { urlPattern: '*://*.sift.com/images/*', requestStage: 'Request' },
  { urlPattern: '*://*.siftscience.com/images/*', requestStage: 'Request' },
];
const TYPES = new Set(['window', 'webview', 'browserView']);

module.exports = function createSiftHook(options) {
  const {
    electron,
    log = () => {},
    getEnabled,
    getProfile,
    getRules,
    onRewrite,
  } = options || {};
  const tracked = new Map();
  const stats = {
    installed: false,
    rewrites: 0,
    lastRewriteAt: null,
    lastFields: [],
    errors: 0,
  };
  let appHooked = false;

  function errText(err) {
    return err && err.message ? err.message : String(err);
  }

  function enabled() {
    try { return getEnabled() === true; } catch { return false; }
  }

  function currentProfile() {
    try { return getProfile() || null; } catch { return null; }
  }

  function currentRules() {
    try { return typeof getRules === 'function' ? (getRules() || {}) : {}; } catch { return {}; }
  }

  function attachedCount() {
    let count = 0;
    for (const st of tracked.values()) if (st.attached) count += 1;
    return count;
  }

  function status() {
    return {
      installed: stats.installed,
      attached: attachedCount(),
      rewrites: stats.rewrites,
      lastRewriteAt: stats.lastRewriteAt,
      lastFields: stats.lastFields.slice(),
      errors: stats.errors,
    };
  }

  function shouldTrack(contents) {
    if (!contents || typeof contents.on !== 'function') return false;
    try {
      const type = typeof contents.getType === 'function' ? contents.getType() : 'window';
      return TYPES.has(type);
    } catch {
      return false;
    }
  }

  function debuggerOf(contents) {
    try { return contents && contents.debugger ? contents.debugger : null; } catch { return null; }
  }

  function detachOwned(contents, st) {
    const debuggerApi = debuggerOf(contents);
    try {
      if (st.fetchEnabled && debuggerApi && typeof debuggerApi.sendCommand === 'function') {
        debuggerApi.sendCommand('Fetch.disable').catch(() => {});
      }
    } catch {}
    st.fetchEnabled = false;
    try {
      if (st.attached && st.owned && debuggerApi && debuggerApi.isAttached()) {
        debuggerApi.detach();
      }
    } catch {}
    st.attached = false;
    st.owned = false;
  }

  function handlePaused(contents, params) {
    const requestId = params && params.requestId;
    if (!requestId) return;
    const rawUrl = params && params.request && params.request.url ? String(params.request.url) : '';
    let nextUrl = null;
    let fields = [];
    try {
      if (enabled()) {
        const profile = currentProfile();
        if (profile && sift.isBeaconUrl(rawUrl)) {
          const result = sift.rewriteBeaconUrl(rawUrl, profile, currentRules());
          if (result && result.changed) {
            nextUrl = result.url;
            fields = result.fields || [];
          }
        }
      }
    } catch (err) {
      stats.errors += 1;
      log('sift rewrite failed:', errText(err));
    }
    const debuggerApi = debuggerOf(contents);
    if (!debuggerApi || typeof debuggerApi.sendCommand !== 'function') return;
    const done = () => {
      if (!nextUrl) return;
      stats.rewrites += 1;
      stats.lastRewriteAt = Date.now();
      stats.lastFields = fields;
      if (typeof onRewrite === 'function') {
        try { onRewrite({ originalUrl: rawUrl, rewrittenUrl: nextUrl, fields, at: stats.lastRewriteAt }); } catch {}
      }
    };
    if (nextUrl) {
      debuggerApi.sendCommand('Fetch.continueRequest', { requestId, url: nextUrl }).then(done).catch(() => {
        debuggerApi.sendCommand('Fetch.continueRequest', { requestId }).catch(() => { stats.errors += 1; });
      });
    } else {
      debuggerApi.sendCommand('Fetch.continueRequest', { requestId }).catch(() => { stats.errors += 1; });
    }
  }

  function ensure(contents) {
    const st = tracked.get(contents);
    if (!st || !enabled() || (typeof contents.isDestroyed === 'function' && contents.isDestroyed())) return;
    const debuggerApi = debuggerOf(contents);
    if (!debuggerApi || typeof debuggerApi.attach !== 'function') return;
    try {
      if (!st.listenersAdded) {
        debuggerApi.on('message', (event, method, params) => {
          if (method === 'Fetch.requestPaused') handlePaused(contents, params);
        });
        debuggerApi.on('detach', () => {
          st.attached = false;
          st.owned = false;
          st.fetchEnabled = false;
        });
        st.listenersAdded = true;
      }
      if (!debuggerApi.isAttached()) {
        if (st.devToolsOpen) return;
        debuggerApi.attach('1.3');
        st.attached = true;
        st.owned = true;
      } else if (!st.attached) {
        // Someone else's debugger is already attached; don't interfere.
        return;
      }
    } catch (err) {
      // Usually a DevTools window (or another plugin) already attached.
      stats.errors += 1;
      return;
    }
    if (st.fetchEnabled) return;
    debuggerApi.sendCommand('Fetch.enable', { patterns: PATTERNS }).then(() => {
      if (tracked.get(contents) === st) st.fetchEnabled = true;
    }).catch((err) => {
      stats.errors += 1;
      log('sift Fetch.enable failed:', errText(err));
    });
  }

  function track(contents) {
    if (!shouldTrack(contents) || tracked.has(contents)) return;
    const st = { attached: false, owned: false, fetchEnabled: false, devToolsOpen: false };
    tracked.set(contents, st);
    const maybe = () => { if (enabled()) ensure(contents); };
    try {
      const on = typeof contents.once === 'function' ? contents.once.bind(contents) : contents.on.bind(contents);
      on('destroyed', () => {
        detachOwned(contents, st);
        const debuggerApi = debuggerOf(contents);
        if (debuggerApi && typeof debuggerApi.removeAllListeners === 'function') {
          try { debuggerApi.removeAllListeners(); } catch {}
        }
        tracked.delete(contents);
      });
      contents.on('did-start-navigation', (event, url, isInPlace, isMainFrame) => {
        if (isMainFrame === false) return;
        maybe();
      });
      contents.on('did-navigate', maybe);
      contents.on('dom-ready', maybe);
      contents.on('dev-tools-opened', () => {
        st.devToolsOpen = true;
        detachOwned(contents, st);
      });
      contents.on('dev-tools-closed', () => {
        st.devToolsOpen = false;
        maybe();
      });
    } catch {}
    if (enabled()) ensure(contents);
  }

  function refresh() {
    const on = enabled();
    if (on) {
      let existing = [];
      try {
        if (electron && electron.webContents && typeof electron.webContents.getAllWebContents === 'function') {
          existing = electron.webContents.getAllWebContents() || [];
        }
      } catch {}
      for (const contents of existing) track(contents);
      for (const contents of tracked.keys()) ensure(contents);
    } else {
      for (const [contents, st] of tracked.entries()) detachOwned(contents, st);
    }
  }

  function start() {
    if (appHooked) return;
    appHooked = true;
    try {
      const app = electron && electron.app;
      if (app && typeof app.on === 'function') {
        app.on('web-contents-created', (event, contents) => {
          track(contents);
        });
        if (typeof app.whenReady === 'function') {
          app.whenReady().then(() => { stats.installed = true; refresh(); }).catch(() => {});
        } else {
          stats.installed = true;
        }
      }
    } catch (err) {
      log('sift hook start failed:', errText(err));
    }
    refresh();
  }

  return { start, refresh, status, PATTERNS };
};
