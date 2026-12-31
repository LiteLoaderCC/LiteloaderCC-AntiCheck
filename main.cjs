'use strict';
// anti-check: mock device-check report fields and native probes.
// It observes two points:
//   1. Electron net.fetch for device_check_token (outer facts in sync.r, optional v filtering)
//   2. utilityProcess.fork, wrapping heavyWorkWorker so its native ask function is mocked.
const fs = require('node:fs');
const path = require('node:path');
const nodeCrypto = require('node:crypto');
const { createRequire } = require('node:module');
const electron = require('electron');
const catalog = require('./catalog.cjs');
const outer = require('./outer.cjs');
const decrypt = require('./decrypt.cjs');
const proof = require('./proof.cjs');
const sift = require('./sift.cjs');
const createSiftHook = require('./sift-hook.cjs');

const PLUGIN_ID = 'anti-check';
const wrappedFunctions = new WeakSet();
// Known-working 32-byte umber-finch payload key (first 32 bytes of a captured
// device_check_token grant). Used first so a fresh install can decrypt a
// supported payload before waiting for a new grant. When a future app version
// changes the payload key, refreshCrypto() fails over to a captured grant.
const BUILTIN_KEY_HEX = '89908c13caebf57114fc8ce7b4462821854f10c2a8d5213b2037b73d28920a62';

// Off until the user turns it on: a new installation reports the original values.
function defaultSettings() {
  return {
    enabled: false,
    antiBlock: false,
    rules: {},
    rawRules: [],
    preferences: catalog.normalizePreferences(),
    sift: { enabled: false, profile: null },
  };
}

function normalizeSettings(value) {
  const src = value && typeof value === 'object' ? value : {};
  const rules = {};
  const sourceRules = sift.migrateLegacySiftRules(src.rules);
  if (sourceRules && typeof sourceRules === 'object') {
    for (const [id, raw] of Object.entries(sourceRules)) {
      const item = catalog.BY_ID.get(id);
      if (!item) continue;
      const rule = catalog.normalizeRule(raw);
      if (rule.mode !== 'pass' || item.layer === 'cli') rules[id] = rule;
    }
  }
  // Older generated profiles pinned d224 to a synthetic version. Keep the
  // real app.getVersion() value now unless the user explicitly changed it.
  if (rules['fact.d224'] && rules['fact.d224'].mode === 'fixed' && rules['fact.d224'].value === '20.3155.1') {
    delete rules['fact.d224'];
  }
  const enabled = src.antiBlock !== undefined ? src.antiBlock === true : src.enabled === true;
  if (enabled) {
    for (const item of catalog.ITEMS) {
      if (item.extraQuery && item.natural && !Object.prototype.hasOwnProperty.call(rules, item.id)) {
        rules[item.id] = { mode: 'fixed', value: '' };
      }
    }
  }
  const siftSrc = src.sift && typeof src.sift === 'object' && !Array.isArray(src.sift) ? src.sift : {};
  const siftSettings = {
    enabled: siftSrc.enabled === true,
    profile: sift.normalizeProfile(siftSrc.profile),
  };
  return {
    enabled,
    antiBlock: enabled,
    rules,
    rawRules: catalog.normalizeRawRules(src.rawRules),
    preferences: catalog.normalizePreferences(src.preferences),
    sift: siftSettings,
  };
}

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}

function writeAtomic(file, text, mode = 0o600) {
  const temp = file + '.' + process.pid + '.tmp';
  fs.writeFileSync(temp, text, { encoding: 'utf8', mode });
  fs.renameSync(temp, file);
}

function dropContentLength(init) {
  if (!init || !init.headers) return { ...(init || {}) };
  try {
    if (typeof Headers !== 'undefined' && init.headers instanceof Headers) {
      const headers = new Headers(init.headers);
      headers.delete('content-length');
      return { ...init, headers };
    }
    if (Array.isArray(init.headers)) {
      return { ...init, headers: init.headers.filter(([name]) => String(name).toLowerCase() !== 'content-length') };
    }
    if (typeof init.headers === 'object') {
      const headers = {};
      for (const [name, value] of Object.entries(init.headers)) {
        if (String(name).toLowerCase() !== 'content-length') headers[name] = value;
      }
      return { ...init, headers };
    }
  } catch {}
  return { ...init };
}

module.exports = function (ctx) {
  let settings = normalizeSettings(ctx.getSettings());
  const log = (...args) => ctx.log(...args);
  const stats = {
    factPatches: 0, filteredResponses: 0, lastFactAt: null, lastFilterAt: null,
    netHook: false, forkHook: false,
  };

  // ------------------------------------------------------------ runtime config
  function runtimeConfig() {
    return {
      enabled: settings.enabled,
      antiBlock: settings.enabled,
      hostPid: process.pid,
      rules: settings.rules,
      rawRules: settings.rawRules,
    };
  }
  // Anti-block is the single master switch for desktop + CLI. If it is on
  // without an explicit profile yet, create a fixed random profile once so
  // enabling the switch actually masks desktop fields as well as CLI reports.
  if (settings.enabled && Object.keys(settings.rules).length === 0) {
    const generated = catalog.generateRandomProfileRules(settings.preferences);
    try {
      const saved = ctx.setSettings({
        enabled: true,
        antiBlock: true,
        rules: generated,
        rawRules: settings.rawRules,
        preferences: settings.preferences,
      });
      settings = normalizeSettings(saved && typeof saved === 'object' ? saved : { ...settings, rules: generated });
    } catch (err) {
      settings = normalizeSettings({ ...settings, rules: generated });
      log('auto profile failed:', err && err.message ? err.message : err);
    }
  }
  // Migrate older profiles that predate the CLI rewrite switches. If any CLI
  // switch already exists (including an explicit passthrough), leave the set
  // untouched so user choices are preserved.
  const cliItemIds = catalog.ITEMS.filter((item) => item.layer === 'cli').map((item) => item.id);
  if (settings.enabled && cliItemIds.length && !cliItemIds.some((id) => Object.prototype.hasOwnProperty.call(settings.rules, id))) {
    const rules = { ...settings.rules };
    for (const id of cliItemIds) rules[id] = { mode: 'fixed', value: 'true' };
    try {
      const saved = ctx.setSettings({ ...settings, rules });
      settings = normalizeSettings(saved && typeof saved === 'object' ? saved : { ...settings, rules });
    } catch {
      settings = normalizeSettings({ ...settings, rules });
    }
  }
  // Put runtime files beside the plugin directory (pluginHome), not inside the
  // shipped plugin folder, so an installer build never packages them.
  let configPath = path.join(path.dirname(ctx.dir), 'anti-check-runtime.json');
  try {
    writeAtomic(configPath, JSON.stringify(runtimeConfig(), null, 2));
  } catch (err) {
    try {
      configPath = path.join(electron.app.getPath('userData'), 'anti-check-runtime.json');
      writeAtomic(configPath, JSON.stringify(runtimeConfig(), null, 2));
    } catch (err2) {
      log('cannot write runtime config:', err2 && err2.message ? err2.message : err2);
    }
  }
  try { fs.unlinkSync(configPath + '.status.json'); } catch {}

  function writeRuntimeConfig() {
    const text = JSON.stringify(runtimeConfig(), null, 2);
    try {
      writeAtomic(configPath, text);
    } catch (err) {
      log('cannot write runtime config:', err && err.message ? err.message : err);
    }
  }

  const observedFactsPath = configPath + '.observed-facts.json';
  const observedInnerPath = configPath + '.observed-inner.json';
  const observedGivenPath = configPath + '.observed-given.json';
  const keyPath = path.join(path.dirname(configPath), 'anti-check-key.json');
  const proofKeyPath = path.join(path.dirname(configPath), 'anti-check-proof-key.pem');
  let proofKey = null;
  let nativeAddonPatched = false;
  let hardwareHookStarted = false;

  let keyInfo = null;
  let activeKeyInfo = null;
  let cryptoState = { state: 'waiting-key', checkedAt: Date.now() };
  const builtinKeyInfo = /^[0-9a-f]{64}$/i.test(BUILTIN_KEY_HEX)
    ? {
      keyHex: BUILTIN_KEY_HEX.toLowerCase(),
      keyBase64: Buffer.from(BUILTIN_KEY_HEX, 'hex').toString('base64url'),
      capturedAt: null,
      source: 'builtin',
    }
    : null;
  try {
    const stored = readJson(keyPath);
    if (stored && typeof stored.keyHex === 'string' && /^[0-9a-f]{64}$/i.test(stored.keyHex)) {
      const key = Buffer.from(stored.keyHex, 'hex');
      keyInfo = {
        keyHex: key.toString('hex'),
        keyBase64: key.toString('base64url'),
        capturedAt: Number.isFinite(stored.capturedAt) ? stored.capturedAt : null,
        source: stored.source || 'stored',
      };
    }
  } catch {}

  function keyBuffer(info) {
    return info ? Buffer.from(info.keyHex, 'hex') : null;
  }

  function payloadCandidates() {
    const out = [];
    const add = (p) => { if (p) out.push(p); };
    let appPath = '';
    try {
      appPath = electron.app && typeof electron.app.getAppPath === 'function' ? electron.app.getAppPath() : '';
    } catch {}
    if (appPath) add(path.join(appPath, 'resources', 'umber-finch.bin'));
    try {
      const resources = process.resourcesPath;
      if (resources) {
        add(path.join(resources, 'umber-finch.bin'));
        add(path.join(resources, 'app', 'resources', 'umber-finch.bin'));
        add(path.join(resources, 'app.asar', 'resources', 'umber-finch.bin'));
      }
    } catch {}
    return [...new Set(out)];
  }

  function findPayload() {
    for (const candidate of payloadCandidates()) {
      try {
        const buffer = fs.readFileSync(candidate);
        if (buffer.length > 8) return { path: candidate, buffer };
      } catch {}
    }
    return null;
  }

  function refreshCrypto() {
    let appVersion = '';
    try {
      appVersion = electron.app && typeof electron.app.getVersion === 'function' ? electron.app.getVersion() : '';
    } catch {}
    const found = findPayload();
    if (!found) {
      activeKeyInfo = keyInfo || builtinKeyInfo;
      cryptoState = { state: 'payload-error', error: 'umber-finch.bin not found', appVersion, checkedAt: Date.now() };
      return cryptoState;
    }
    const common = {
      appVersion,
      payloadPath: found.path,
      payloadSize: found.buffer.length,
      payloadSha256: nodeCrypto.createHash('sha256').update(found.buffer).digest('hex'),
      checkedAt: Date.now(),
    };
    const candidates = [];
    if (builtinKeyInfo) candidates.push(builtinKeyInfo);
    if (keyInfo && (!builtinKeyInfo || keyInfo.keyHex !== builtinKeyInfo.keyHex)) candidates.push(keyInfo);
    if (!candidates.length) {
      activeKeyInfo = null;
      cryptoState = { ...common, state: 'waiting-key' };
      return cryptoState;
    }
    let firstFailure = null;
    for (const candidate of candidates) {
      const result = decrypt.decryptPayload(found.buffer, keyBuffer(candidate));
      if (result.ok) {
        activeKeyInfo = candidate;
        cryptoState = {
          ...decrypt.summary(result),
          ...common,
          state: 'ok',
        };
        return cryptoState;
      }
      if (!firstFailure) firstFailure = result;
    }
    activeKeyInfo = keyInfo || builtinKeyInfo;
    cryptoState = {
      ...decrypt.summary(firstFailure),
      ...common,
      state: firstFailure && firstFailure.chunkCount ? 'key-mismatch' : 'payload-error',
    };
    return cryptoState;
  }

  function captureGrant(grant) {
    try {
      if (typeof grant !== 'string' || grant.length < 131) return;
      const raw = Buffer.from(grant, 'base64url');
      if (raw.length < 98) return;
      const key = raw.subarray(0, 32);
      keyInfo = {
        keyHex: key.toString('hex'),
        keyBase64: key.toString('base64url'),
        capturedAt: Date.now(),
        source: 'device_check_token',
      };
      try {
        writeAtomic(keyPath, JSON.stringify(keyInfo, null, 2), 0o600);
      } catch (err) {
        log('cannot persist key:', err && err.message ? err.message : err);
      }
      refreshCrypto();
      log('grant captured; decrypt state=' + cryptoState.state +
        (cryptoState.chunkIndex !== undefined ? ' chunk=' + (cryptoState.chunkIndex + 1) + '/' + cryptoState.chunkCount : ''));
      if (typeof ctx.emit === 'function') ctx.emit('grant-captured', { state: cryptoState.state });
    } catch (err) {
      log('grant capture failed:', err && err.message ? err.message : err);
    }
  }

  function recordObservedFacts(facts) {
    try {
      if (!facts || typeof facts !== 'object' || Array.isArray(facts)) return;
      const updates = {};
      for (const item of catalog.ITEMS) {
        if (item.layer !== 'outer') continue;
        if (!Object.prototype.hasOwnProperty.call(facts, item.field)) continue;
        updates[item.id] = { value: catalog.valueToText(item, facts[item.field]), at: Date.now() };
      }
      if (!Object.keys(updates).length) return;
      const existing = readJson(observedFactsPath) || {};
      writeAtomic(observedFactsPath, JSON.stringify({ ...existing, ...updates }));
    } catch {}
  }

  function observedState() {
    const flatten = (file) => {
      const data = readJson(file) || {};
      const out = {};
      for (const [id, entry] of Object.entries(data)) {
        if (entry && typeof entry === 'object' && 'value' in entry) out[id] = String(entry.value);
        else if (entry !== undefined && entry !== null) out[id] = String(entry);
      }
      return out;
    };
    return { facts: flatten(observedFactsPath), inner: flatten(observedInnerPath), given: flatten(observedGivenPath) };
  }

  function rewriteDesktopDeviceHeader(input, init) {
    if (!settings.enabled) return null;
    const headers = (init && init.headers)
      || (input && typeof input === 'object' ? input.headers : null);
    if (!headers) return null;
    let fake = null;
    try { fake = require('./cli-transform.cjs').desktopDeviceId(); } catch { return null; }
    if (!fake) return null;
    try {
      const baseInit = init && typeof init === 'object' ? init : {};
      if (typeof Headers !== 'undefined' && headers instanceof Headers) {
        if (!headers.has('anthropic-device-id')) return null;
        const next = new Headers(headers);
        next.set('anthropic-device-id', fake);
        return { ...baseInit, headers: next };
      }
      if (Array.isArray(headers)) {
        let changed = false;
        const next = [];
        for (let i = 0; i + 1 < headers.length; i += 2) {
          if (String(headers[i]).toLowerCase() === 'anthropic-device-id') {
            next.push(headers[i], fake);
            changed = true;
          } else {
            next.push(headers[i], headers[i + 1]);
          }
        }
        return changed ? { ...baseInit, headers: next } : null;
      }
      if (typeof headers === 'object') {
        let changed = false;
        const next = {};
        for (const [name, value] of Object.entries(headers)) {
          if (name.toLowerCase() === 'anthropic-device-id') {
            next[name] = fake;
            changed = true;
          } else {
            next[name] = value;
          }
        }
        return changed ? { ...baseInit, headers: next } : null;
      }
    } catch {}
    return null;
  }

  // ------------------------------------------- d39 software proof (main addon)
  function ensureProofKey() {
    if (!proofKey) proofKey = proof.loadOrCreateKey(proofKeyPath);
    return proofKey;
  }

  function shouldFakeD39(alias) {
    if (!settings.enabled || typeof alias !== 'string' || !alias.startsWith('umber-finch')) return false;
    const item = catalog.BY_ID.get('given.d39');
    const rule = catalog.normalizeRule(settings.rules['given.d39']);
    if (rule.mode === 'pass') return false;
    if (rule.mode === 'random') return true;
    return catalog.parseValue(item, rule.value) === true;
  }

  function patchHardwareAddon(addon) {
    if (!addon) return false;
    if (addon.hardwareKeyGetOrCreate && wrappedFunctions.has(addon.hardwareKeyGetOrCreate)) {
      nativeAddonPatched = true;
      return true;
    }
    if (typeof addon.hardwareKeyGetOrCreate !== 'function' || typeof addon.hardwareKeySign !== 'function') return false;
    const originalGet = addon.hardwareKeyGetOrCreate;
    const originalSign = addon.hardwareKeySign;
    const wrappedGet = async function antiCheckHardwareGet(alias, ...rest) {
      if (shouldFakeD39(alias)) {
        try {
          const key = ensureProofKey();
          return { publicKeySpki: key.spki, isHardwareBacked: false, isMlDsa: false };
        } catch (err) {
          log('d39 proof key failed:', err && err.message ? err.message : err);
        }
      }
      return originalGet.call(this, alias, ...rest);
    };
    const wrappedSign = async function antiCheckHardwareSign(alias, digest, ...rest) {
      if (shouldFakeD39(alias)) {
        try {
          return proof.signDigest(ensureProofKey(), digest);
        } catch (err) {
          log('d39 proof sign failed:', err && err.message ? err.message : err);
        }
      }
      return originalSign.call(this, alias, digest, ...rest);
    };
    wrappedFunctions.add(wrappedGet);
    wrappedFunctions.add(wrappedSign);
    try {
      addon.hardwareKeyGetOrCreate = wrappedGet;
      addon.hardwareKeySign = wrappedSign;
      nativeAddonPatched = true;
      return true;
    } catch (err) {
      log('hardware addon patch failed:', err && err.message ? err.message : err);
      return false;
    }
  }

  function findMainNativeAddon() {
    const candidates = [];
    try {
      const appPath = electron.app.getAppPath();
      candidates.push(createRequire(path.join(appPath, 'package.json')).resolve('@ant/claude-native'));
    } catch {}
    try {
      const resources = process.resourcesPath;
      if (resources) {
        candidates.push(
          path.join(resources, 'app.asar', 'node_modules', '@ant', 'claude-native'),
          path.join(resources, 'app', 'node_modules', '@ant', 'claude-native'),
          path.join(resources, 'app', 'node_modules', '@ant', 'claude-native', 'index.js'));
      }
    } catch {}
    const seen = new Set();
    for (const candidate of candidates) {
      if (!candidate || seen.has(candidate)) continue;
      seen.add(candidate);
      try {
        if (!fs.existsSync(candidate)) continue;
        const addon = require(candidate);
        if (patchHardwareAddon(addon)) return addon;
      } catch (err) {
        log('hardware addon candidate failed:', err && err.message ? err.message : err);
      }
    }
    return null;
  }

  function installHardwareHook() {
    try {
      if (findMainNativeAddon()) log('hardware key hook installed');
      else log('hardware key hook deferred to module load');
    } catch (err) {
      log('hardware key hook setup failed:', err && err.message ? err.message : err);
    }
    try {
      const Module = require('node:module');
      if (!wrappedFunctions.has(Module._load)) {
        const originalLoad = Module._load;
        const wrappedLoad = function antiCheckHardwareModuleLoad(request, parent, isMain) {
          const result = originalLoad.apply(this, arguments);
          try {
            if ((request === '@ant/claude-native' || (typeof request === 'string' && request.endsWith('claude-native-binding.node'))) && result) {
              if (patchHardwareAddon(result)) log('hardware key hook patched on module load');
            }
          } catch {}
          return result;
        };
        wrappedFunctions.add(wrappedLoad);
        Module._load = wrappedLoad;
      }
    } catch {}
  }

  const siftHook = createSiftHook({
    electron,
    log,
    getEnabled: () => !!(settings.sift && settings.sift.enabled),
    getProfile: () => sift.effectiveProfile(settings.sift && settings.sift.profile, settings.rules),
    getRules: () => settings.rules,
  });

  function siftCookieTargets() {
    return [
      { url: 'https://claude.ai/', domain: '.claude.ai' },
      { url: 'https://claude.com/', domain: '.claude.com' },
    ];
  }

  async function syncSiftCookies(profile) {
    let sessions;
    try { sessions = electron.session && electron.session.defaultSession; } catch { sessions = null; }
    if (!sessions || !sessions.cookies) return;
    const cookies = sessions.cookies;
    let existing = [];
    try { existing = await cookies.get({ name: '__ssid' }); } catch { existing = []; }
    for (const cookie of existing || []) {
      if (profile && cookie.value === profile.uuid) continue;
      const host = String(cookie.domain || '').replace(/^\./, '');
      if (!host) continue;
      const scheme = cookie.secure === false ? 'http://' : 'https://';
      const url = scheme + host + (cookie.path || '/');
      try { await cookies.remove(url, cookie.name); } catch {}
    }
    if (!profile || !profile.uuid) return;
    const expirationDate = Math.floor(Date.now() / 1000) + 4 * 365 * 24 * 60 * 60;
    for (const target of siftCookieTargets()) {
      try {
        await cookies.set({
          url: target.url,
          domain: target.domain,
          name: '__ssid',
          value: profile.uuid,
          path: '/',
          secure: true,
          expirationDate,
        });
      } catch (err) {
        log('sift cookie set failed:', err && err.message ? err.message : err);
      }
    }
  }

  let siftCookieQueue = Promise.resolve();
  let appliedSiftCookieUuid = null;

  function queueSiftCookies(profile) {
    siftCookieQueue = siftCookieQueue.then(() => syncSiftCookies(profile)).catch(() => {});
    return siftCookieQueue;
  }

  function desiredSiftCookieUuid() {
    if (!settings.sift || !settings.sift.enabled) return null;
    const rule = settings.rules && settings.rules['sift.uu'];
    if (!rule || rule.mode !== 'fixed') return null;
    const profile = sift.effectiveProfile(settings.sift.profile, settings.rules);
    if (!profile) return null;
    const value = sift.resolveFieldValue('sift.uu', profile, rule);
    return typeof value === 'string' ? value : null;
  }

  function updateSiftCookies() {
    const desired = desiredSiftCookieUuid();
    if (desired === appliedSiftCookieUuid) return;
    appliedSiftCookieUuid = desired;
    if (desired) queueSiftCookies({ uuid: desired });
    else queueSiftCookies(null);
  }

  function ensureSiftRules(rules) {
    const source = rules || {};
    const siftItems = catalog.ITEMS.filter((item) => item.layer === 'sift');
    const hasAny = siftItems.some((item) => Object.prototype.hasOwnProperty.call(source, item.id));
    if (hasAny) return { ...source };
    const next = { ...source };
    for (const item of siftItems) next[item.id] = { mode: 'fixed', value: '' };
    return next;
  }

  function applySiftRuntime() {
    try { siftHook.refresh(); } catch {}
    updateSiftCookies();
  }

  function save(next) {
    const normalized = normalizeSettings(next);
    const saved = ctx.setSettings({
      enabled: normalized.enabled,
      antiBlock: normalized.antiBlock,
      rules: normalized.rules,
      rawRules: normalized.rawRules,
      preferences: normalized.preferences,
      sift: normalized.sift,
    });
    settings = normalizeSettings(saved && typeof saved === 'object' ? saved : normalized);
    applySiftRuntime();
    writeRuntimeConfig();
    return viewState();
  }

  function versionParts(text) {
    return String(text || '').split(/[.+-]/).slice(0, 3).map((part) => {
      const n = Number.parseInt(part, 10);
      return Number.isFinite(n) ? n : 0;
    });
  }

  function compareVersions(a, b) {
    const left = versionParts(a);
    const right = versionParts(b);
    for (let i = 0; i < 3; i += 1) {
      const x = left[i] || 0;
      const y = right[i] || 0;
      if (x !== y) return x > y ? 1 : -1;
    }
    return 0;
  }

  function umberFinchState() {
    let appVersion = cryptoState && cryptoState.appVersion;
    if (!appVersion) {
      try { appVersion = electron.app && typeof electron.app.getVersion === 'function' ? electron.app.getVersion() : ''; } catch {}
    }
    const removed = compareVersions(appVersion, '20.3155.2') >= 0;
    return { removed, removedFrom: '20.3155.2', appVersion: appVersion || '' };
  }

  function viewState() {
    let workerStatus = null;
    try { workerStatus = JSON.parse(fs.readFileSync(configPath + '.status.json', 'utf8')); } catch {}
    const shownKey = activeKeyInfo || keyInfo || builtinKeyInfo;
    const crypto = {
      ...cryptoState,
      keyHex: shownKey ? shownKey.keyHex : null,
      keyBase64: shownKey ? shownKey.keyBase64 : null,
      keyCapturedAt: shownKey ? shownKey.capturedAt : null,
      keySource: shownKey ? shownKey.source : null,
    };
    const naturalPreviews = catalog.naturalPreviews(settings.rules);
    const effectiveSift = sift.effectiveProfile(settings.sift.profile, settings.rules);
    if (effectiveSift) Object.assign(naturalPreviews, sift.naturalPreviews(effectiveSift, settings.rules));
    return {
      enabled: settings.enabled,
      antiBlock: settings.enabled,
      rules: settings.rules,
      rawRules: settings.rawRules,
      preferences: settings.preferences,
      sift: {
        enabled: settings.sift.enabled,
        profile: sift.profileSummary(effectiveSift),
        stats: siftHook.status(),
      },
      umberFinch: umberFinchState(),
      naturalValues: naturalPreviews,
      crypto,
      observed: observedState(),
      stats: {
        factPatches: stats.factPatches,
        filteredResponses: stats.filteredResponses,
        lastFactAt: stats.lastFactAt,
        lastFilterAt: stats.lastFilterAt,
        netHook: stats.netHook,
        forkHook: stats.forkHook,
        workerPatch: workerStatus ? workerStatus.ok === true : null,
        workerHookAt: workerStatus && Number.isFinite(workerStatus.at) ? workerStatus.at : null,
        workerHookDetail: workerStatus && typeof workerStatus.detail === 'string' ? workerStatus.detail : '',
      },
    };
  }

  // -------------------------------------------------------- outer facts (net.fetch)
  function installNetHook() {
    try {
      const net = electron.net;
      if (!net || typeof net.fetch !== 'function') { log('electron.net.fetch is unavailable'); return; }
      if (wrappedFunctions.has(net.fetch)) { stats.netHook = true; return; }
      const originalFetch = net.fetch;
      const wrapped = async function antiCheckFetch(input, init) {
        if (!outer.isDeviceCheckUrl(input)) {
          return originalFetch.apply(this, arguments);
        }
        let nextInput = input;
        let nextInit = init;
        if (settings.enabled) {
          const rewritten = rewriteDesktopDeviceHeader(input, nextInit);
          if (rewritten) nextInit = rewritten;
        }
        let parsed = null;
        const bodyInfo = await outer.readRequestBodyText(input, nextInit);
        const text = bodyInfo && bodyInfo.text;
        if (text) {
          try { parsed = JSON.parse(text); } catch { parsed = null; }
          const syncR = parsed && parsed.sync && typeof parsed.sync.r === 'string' ? parsed.sync.r : null;
          if (syncR) {
            try { recordObservedFacts(JSON.parse(syncR)); } catch {}
          }
          const patched = outer.patchRequestBody(text, settings);
          if (patched.changed) {
            parsed = JSON.parse(patched.text);
            const baseInit = nextInit && typeof nextInit === 'object' ? nextInit : {};
            if (bodyInfo.fromRequest && input && typeof input === 'object' && input.url) {
              nextInput = input.url;
              nextInit = dropContentLength({
                method: baseInit.method || input.method,
                headers: baseInit.headers || input.headers,
                credentials: baseInit.credentials || input.credentials,
                cache: baseInit.cache || input.cache,
                redirect: baseInit.redirect || input.redirect,
                referrer: baseInit.referrer || input.referrer,
                referrerPolicy: baseInit.referrerPolicy || input.referrerPolicy,
                mode: baseInit.mode || input.mode,
                signal: baseInit.signal || input.signal,
                ...baseInit,
                body: patched.text,
              });
            } else {
              nextInit = dropContentLength({ ...baseInit, body: patched.text });
            }
            stats.factPatches++;
            stats.lastFactAt = Date.now();
          }
        }
        const response = await originalFetch.call(this, nextInput, nextInit);
        let responseData = null;
        try { responseData = await response.clone().json(); } catch {}
        if (responseData && typeof responseData.g === 'string') captureGrant(responseData.g);
        return response;
      };
      wrappedFunctions.add(wrapped);
      net.fetch = wrapped;
      stats.netHook = true;
      log('net.fetch hook installed');
    } catch (err) {
      log('net.fetch hook failed:', err && err.message ? err.message : err);
    }
  }

  // ------------------------------------------- worker ask mock (utilityProcess.fork)
  function installForkHook() {
    try {
      const utilityProcess = electron.utilityProcess;
      if (!utilityProcess || typeof utilityProcess.fork !== 'function') {
        log('electron.utilityProcess.fork is unavailable');
        return;
      }
      const originalFork = utilityProcess.fork;
      if (wrappedFunctions.has(originalFork)) { stats.forkHook = true; return; }
      const hookPath = path.join(__dirname, 'worker-hook.cjs');
      if (!fs.existsSync(hookPath)) { log('worker-hook.cjs is missing'); return; }
      const wrapped = function antiCheckFork(modulePath, args, options) {
        try {
          const name = String(modulePath || '').replace(/[\\/]+$/, '').split(/[\\/]/).pop();
          if (name === 'heavyWorkWorker.js') {
            let realArgs = args;
            let realOptions = options;
            if (realArgs && !Array.isArray(realArgs)) { realOptions = realArgs; realArgs = []; }
            const nextOptions = { ...(realOptions && typeof realOptions === 'object' ? realOptions : {}) };
            const baseEnv = realOptions && realOptions.env && typeof realOptions.env === 'object'
              ? realOptions.env
              : process.env;
            nextOptions.env = {
              ...baseEnv,
              ANTI_CHECK_ENTRY: modulePath,
              ANTI_CHECK_CONFIG: configPath,
            };
            return originalFork.call(this, hookPath, Array.isArray(realArgs) ? realArgs : [], nextOptions);
          }
        } catch (err) {
          log('fork hook fallback:', err && err.message ? err.message : err);
        }
        return originalFork.apply(this, arguments);
      };
      wrappedFunctions.add(wrapped);
      utilityProcess.fork = wrapped;
      stats.forkHook = true;
      log('utilityProcess.fork hook installed');
    } catch (err) {
      log('fork hook failed:', err && err.message ? err.message : err);
    }
  }

  installHardwareHook();
  installNetHook();
  installForkHook();
  try { siftHook.start(); } catch (err) { log('sift hook failed:', err && err.message ? err.message : err); }
  refreshCrypto();
  log('crypto state=' + cryptoState.state +
    (cryptoState.chunkIndex !== undefined ? ' chunk=' + (cryptoState.chunkIndex + 1) + '/' + cryptoState.chunkCount : '') +
    ' key=' + (activeKeyInfo || keyInfo || builtinKeyInfo ? 'present' : 'none'));

  // --------------------------------------------------------------- RPC / settings
  ctx.rpc.handle('getCatalog', () => catalog.publicCatalog());
  ctx.rpc.handle('getState', () => viewState());
  ctx.rpc.handle('setFlag', (name, value) => {
    if (!['enabled', 'antiBlock'].includes(name)) throw new Error('unknown flag: ' + name);
    const on = value === true;
    const next = { ...settings, enabled: on, antiBlock: on };
    if (on && Object.keys(settings.rules).length === 0) next.rules = catalog.generateRandomProfileRules(settings.preferences);
    if (on && !cliItemIds.some((id) => Object.prototype.hasOwnProperty.call(next.rules || {}, id))) {
      next.rules = { ...(next.rules || {}) };
      for (const id of cliItemIds) next.rules[id] = { mode: 'fixed', value: 'true' };
    }
    return save(next);
  });
  ctx.rpc.handle('setRule', (id, rule) => {
    if (typeof id !== 'string' || !catalog.BY_ID.has(id)) throw new Error('unknown item: ' + id);
    const item = catalog.BY_ID.get(id);
    const normalized = catalog.normalizeRule(rule);
    const rules = { ...settings.rules };
    if (normalized.mode === 'pass' && item.layer !== 'cli') delete rules[id]; else rules[id] = normalized;
    return save({ ...settings, rules });
  });
  ctx.rpc.handle('setRules', (input) => {
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('rules must be an object');
    const rules = { ...settings.rules };
    for (const [id, rule] of Object.entries(input)) {
      if (!catalog.BY_ID.has(id)) throw new Error('unknown item: ' + id);
      const item = catalog.BY_ID.get(id);
      const normalized = catalog.normalizeRule(rule);
      if (normalized.mode === 'pass' && item.layer !== 'cli') delete rules[id]; else rules[id] = normalized;
    }
    return save({ ...settings, rules });
  });
  ctx.rpc.handle('generateRandomProfile', () => {
    const rules = catalog.generateRandomProfileRules(settings.preferences);
    return save({
      ...settings,
      enabled: true,
      antiBlock: true,
      rules,
      sift: {
        enabled: settings.sift.enabled,
        profile: settings.sift.enabled ? sift.createProfile(rules, settings.preferences) : null,
      },
    });
  });
  ctx.rpc.handle('applyRecommended', () => {
    const rules = catalog.generateRandomProfileRules(settings.preferences);
    return save({
      ...settings,
      enabled: true,
      antiBlock: true,
      rules,
      sift: {
        enabled: settings.sift.enabled,
        profile: settings.sift.enabled ? sift.createProfile(rules, settings.preferences) : null,
      },
    });
  });
  ctx.rpc.handle('setSift', (value) => {
    const on = value === true;
    let profile = settings.sift.profile;
    if (on && !profile) profile = sift.createProfile(settings.rules, settings.preferences);
    const rules = on ? ensureSiftRules(settings.rules) : settings.rules;
    return save({ ...settings, rules, sift: { enabled: on, profile } });
  });
  ctx.rpc.handle('setPreference', (key, value) => {
    if (!catalog.PREFERENCES[key]) throw new Error('unknown preference: ' + key);
    const preferences = catalog.normalizePreferences({ ...(settings.preferences || {}), [key]: value });
    return save({ ...settings, preferences });
  });
  ctx.rpc.handle('resetAll', () => save(defaultSettings()));
  ctx.rpc.handle('setRawRules', (list) => {
    return save({ ...settings, rawRules: catalog.normalizeRawRules(list) });
  });
  ctx.rpc.handle('getStatus', () => viewState());
  ctx.rpc.handle('refreshCrypto', () => {
    refreshCrypto();
    return viewState();
  });
  ctx.rpc.handle('copyKey', () => {
    const shownKey = activeKeyInfo || keyInfo || builtinKeyInfo;
    if (!shownKey) throw new Error('no key available');
    electron.clipboard.writeText(shownKey.keyHex);
    return { ok: true };
  });

  ctx.onReady(() => {
    refreshCrypto();
    if (!nativeAddonPatched) {
      try { if (findMainNativeAddon()) log('hardware key hook installed on ready'); } catch {}
    }
    if (settings.sift.enabled) {
      let changed = false;
      const beforeCount = Object.keys(settings.rules).length;
      const migratedRules = ensureSiftRules(settings.rules);
      if (Object.keys(migratedRules).length !== beforeCount) {
        settings = normalizeSettings({ ...settings, rules: migratedRules });
        changed = true;
      }
      if (!settings.sift.profile) {
        const profile = sift.createProfile(settings.rules, settings.preferences);
        settings = normalizeSettings({ ...settings, sift: { enabled: true, profile } });
        changed = true;
      }
      if (changed) {
        try {
          ctx.setSettings({
            enabled: settings.enabled,
            antiBlock: settings.antiBlock,
            rules: settings.rules,
            rawRules: settings.rawRules,
            preferences: settings.preferences,
            sift: settings.sift,
          });
        } catch {}
        writeRuntimeConfig();
      }
      updateSiftCookies();
    }
    try { siftHook.refresh(); } catch {}
    ctx.log('anti-check ready; rules=' + Object.keys(settings.rules).length +
      ' raw=' + settings.rawRules.length + ' netHook=' + stats.netHook +
      ' forkHook=' + stats.forkHook + ' decrypt=' + cryptoState.state +
      ' sift=' + (settings.sift.enabled ? 'on' : 'off'));
  });
};
