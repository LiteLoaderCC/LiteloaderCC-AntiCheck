'use strict';
// Entry wrapper injected into the heavy-work utility process by main.cjs.
// It tries to patch the native addon before the original worker loads, but any
// failure here must leave the original worker fully working.
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const { createRequire } = Module;

const entry = process.env.ANTI_CHECK_ENTRY;
const configPath = process.env.ANTI_CHECK_CONFIG;
delete process.env.ANTI_CHECK_ENTRY;
delete process.env.ANTI_CHECK_CONFIG;
let logCount = 0;
let mockCore = null;
let mockCoreTried = false;
const wrappedFunctions = new WeakSet();
const patchedPorts = new WeakSet();
const patchedParents = new WeakSet();
const MESSAGE_METHODS = ['on', 'once', 'addListener', 'addEventListener'];

function log(message) {
  if (logCount++ < 10) console.error('[anti-check] ' + message);
}

function getMockCore() {
  if (mockCoreTried) return mockCore;
  mockCoreTried = true;
  try {
    mockCore = require('./mock-core.cjs');
  } catch (err) {
    mockCore = null;
    log('mock modules unavailable: ' + (err && err.message ? err.message : String(err)));
  }
  return mockCore;
}

function writeStatus(ok, detail) {
  if (!configPath) return;
  try {
    const file = configPath + '.status.json';
    const temp = file + '.' + process.pid + '.tmp';
    const status = {
      ok: ok === true,
      at: Date.now(),
      pid: process.pid,
      detail: detail || '',
    };
    fs.writeFileSync(temp, JSON.stringify(status), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(temp, file);
  } catch {}
}

function wrapAddon(addon) {
  const core = getMockCore();
  if (!core || !addon || typeof addon.umberFinchAsk !== 'function') return false;
  if (wrappedFunctions.has(addon.umberFinchAsk)) return true;
  const wrapped = core.wrapAsk(addon.umberFinchAsk, configPath, log);
  wrappedFunctions.add(wrapped);
  addon.umberFinchAsk = wrapped;
  return true;
}

function patchAddon() {
  if (!entry || !configPath) return false;
  if (!getMockCore()) return false;
  const candidates = [];
  try {
    // Resolve the same @ant/claude-native module from the original worker's location.
    const req = createRequire(entry);
    candidates.push(req.resolve('@ant/claude-native'));
  } catch {}
  const dir = path.dirname(entry);
  candidates.push(
    path.resolve(dir, '..', '..', '..', 'node_modules', '@ant', 'claude-native'),
    path.resolve(dir, '..', '..', '..', 'node_modules', '@ant', 'claude-native', 'index.js'),
    path.resolve(dir, '..', '..', '..', 'node_modules', '@ant', 'claude-native', 'claude-native-binding.node'));
  const seen = new Set();
  for (const candidate of candidates) {
    if (!candidate || seen.has(candidate)) continue;
    seen.add(candidate);
    try {
      // fs.existsSync understands app.asar paths inside Electron.
      if (!fs.existsSync(candidate)) continue;
      const addon = require(candidate);
      if (!wrapAddon(addon)) continue;
      log('patched native addon at ' + candidate);
      return true;
    } catch (err) {
      log('candidate failed ' + candidate + ': ' + (err && err.message ? err.message : String(err)));
    }
  }
  return false;
}

let patched = false;
try {
  patched = patchAddon();
  if (!patched) log('native addon was not patched; running worker unmodified');
} catch (err) {
  log('hook setup failed: ' + (err && err.stack ? err.stack : String(err)));
}
writeStatus(patched, patched ? 'patched before worker entry' : 'not patched');

// Catch a second module instance if the worker resolves the addon differently.
try {
  const originalLoad = Module._load;
  Module._load = function antiCheckModuleLoad(request, parent, isMain) {
    const result = originalLoad.apply(this, arguments);
    try {
      if ((request === '@ant/claude-native' || (typeof request === 'string' && request.endsWith('claude-native-binding.node'))) && result) {
        if (wrapAddon(result)) { patched = true; writeStatus(true, 'patched on module load'); }
      }
    } catch {}
    return result;
  };
} catch {}

// Each task arrives on a transferred MessagePort. Wrap message listener
// registration methods so `umberFinch` given values are replaced before the
// original worker reads them.
function wrapMessageMethod(original, onMessageEvent) {
  const wrapped = function antiCheckMessageRegister(event, listener) {
    if (event !== 'message' || typeof listener !== 'function') {
      return original.apply(this, arguments);
    }
    const rest = Array.prototype.slice.call(arguments, 2);
    const wrappedListener = function antiCheckMessageHandler(eventObj) {
      try {
        onMessageEvent(eventObj);
      } catch (err) {
        log('message hook error: ' + (err && err.message ? err.message : String(err)));
      }
      return listener.call(this, eventObj);
    };
    return original.call(this, event, wrappedListener, ...rest);
  };
  wrappedFunctions.add(wrapped);
  return wrapped;
}

function patchTargetMethods(target, tracked, onMessageEvent) {
  if (!target || tracked.has(target)) return false;
  let patchedAny = false;
  for (const method of MESSAGE_METHODS) {
    let original;
    try { original = target[method]; } catch { continue; }
    if (typeof original !== 'function' || wrappedFunctions.has(original)) continue;
    try {
      const wrapped = wrapMessageMethod(original, onMessageEvent);
      target[method] = wrapped;
      if (target[method] === wrapped) {
        patchedAny = true;
        continue;
      }
    } catch {}
    try {
      const proto = Object.getPrototypeOf(target);
      if (proto && typeof proto[method] === 'function' && !wrappedFunctions.has(proto[method])) {
        const wrapped = wrapMessageMethod(proto[method], onMessageEvent);
        proto[method] = wrapped;
        if (proto[method] === wrapped) patchedAny = true;
      }
    } catch {}
  }
  if (patchedAny) tracked.add(target);
  return patchedAny;
}

function patchMessagePort(port) {
  if (!port) return;
  patchTargetMethods(port, patchedPorts, (eventObj) => {
    const core = getMockCore();
    if (core && eventObj && eventObj.data) {
      core.applyGivenToTask(eventObj.data, configPath, log);
    }
  });
}

function patchParentPort() {
  const parentPort = process.parentPort;
  if (!parentPort) return;
  patchTargetMethods(parentPort, patchedParents, (eventObj) => {
    const ports = eventObj && eventObj.ports;
    if (!ports || typeof ports.length !== 'number') return;
    for (let i = 0; i < ports.length; i++) {
      if (ports[i]) patchMessagePort(ports[i]);
    }
  });
}

try {
  patchParentPort();
  log('given hook ready');
} catch (err) {
  log('given hook setup failed: ' + (err && err.message ? err.message : String(err)));
}

if (entry) {
  try {
    require(entry);
  } catch (err) {
    console.error('[anti-check] failed to load worker entry: ' + (err && err.stack ? err.stack : String(err)));
    throw err;
  }
} else {
  console.error('[anti-check] ANTI_CHECK_ENTRY is missing');
  process.exitCode = 1;
}
