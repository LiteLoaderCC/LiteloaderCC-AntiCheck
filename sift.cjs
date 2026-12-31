'use strict';
// Builds a stable synthetic profile for the browser beacon rewriter and
// substitutes its fields into the beacon query string before the request
// leaves the renderer. No browser APIs are patched. Shared hardware values
// come from profile-values.cjs, the same module used by the CLI transformer.
const crypto = require('node:crypto');
const profileValues = require('./profile-values.cjs');

const md5 = (text) => crypto.createHash('md5').update(String(text)).digest('hex');
const hex32 = () => crypto.randomBytes(16).toString('hex');
const pick = (list) => list[crypto.randomInt(list.length)];
const even = (n, min, max) => {
  const v = Math.round(n / 2) * 2;
  return Math.max(min, Math.min(max, Number.isFinite(v) ? v : min));
};
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MEMORY_VALUES = [0.25, 0.5, 1, 2, 4, 8, 16, 32, 64];
const COLOR_DEPTHS = [24, 30, 32];
const COLOR_GAMUTS = ['srgb', 'p3', 'rec2020'];
const CONTRAST_VALUES = [-1, 0, 1, 10];
const TIMEZONE_PRESETS = [
  'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'America/Toronto', 'Europe/London', 'Europe/Berlin', 'Europe/Paris', 'Europe/Zurich',
  'Asia/Tokyo', 'Asia/Singapore', 'Asia/Seoul', 'Australia/Sydney', 'Pacific/Auckland',
];
const LANGUAGE_PRESETS = [
  'en-US', 'en-GB', 'en-CA', 'en-AU', 'en-SG', 'de-DE', 'fr-FR', 'es-ES',
  'it-IT', 'nl-NL', 'ja-JP', 'ko-KR', 'sv-SE', 'pl-PL',
];

const SCREEN_PRESETS = [
  [1920, 1080], [2560, 1440], [1440, 900], [1680, 1050], [2880, 1800], [3840, 2160],
];
const CORE_PRESETS = [4, 6, 8, 10, 12, 16];
const MEMORY_PRESETS = [4, 8, 16, 32];
// Renderer strings whose MD5 matches the shape Sift computes for fvch.
const GPU_RENDERERS = [
  { vendor: 'Google Inc. (Apple)', renderer: 'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)' },
  { vendor: 'Google Inc. (Apple)', renderer: 'ANGLE (Apple, ANGLE Metal Renderer: Apple M3, Unspecified Version)' },
  { vendor: 'Google Inc. (Intel)', renderer: 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11 vs_5_0 ps_5_0, D3D11)' },
  { vendor: 'Google Inc. (NVIDIA)', renderer: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)' },
  { vendor: 'Google Inc. (AMD)', renderer: 'ANGLE (AMD, AMD Radeon RX 6600 Direct3D11 vs_5_0 ps_5_0, D3D11)' },
];

function randomAudio() {
  return Math.round((35 + crypto.randomInt(1000000) / 10000) * 1e12) / 1e12;
}

function parseResolution(text) {
  const value = String(text || '').trim();
  const match = /^(\d{2,5})\s*[x×]\s*(\d{2,5})$/i.exec(value) || /^(\d{2,5})x(\d{2,5})/.exec(value);
  if (!match) return null;
  const width = Number(match[1]);
  const height = Number(match[2]);
  if (!(width >= 800 && width <= 7680 && height >= 600 && height <= 4320)) return null;
  return [width, height];
}

function parseWindowSize(text) {
  const match = /^(\d{2,5})\s*[x×]\s*(\d{2,5})$/i.exec(String(text || '').trim());
  if (!match) return null;
  const width = Number(match[1]);
  const height = Number(match[2]);
  if (!(width >= 200 && width <= 7680 && height >= 200 && height <= 4320)) return null;
  return [width, height];
}

function randomWindow() {
  const [screenW, screenH] = pick(SCREEN_PRESETS);
  return [
    even(screenW * (0.62 + crypto.randomInt(25) / 100), 800, screenW),
    even(screenH * (0.58 + crypto.randomInt(25) / 100), 600, screenH),
  ];
}

function parseHashText(text) {
  const value = String(text ?? '').trim();
  if (/^[0-9a-f]{32}$/i.test(value)) return value.toLowerCase();
  return md5(value);
}

function parseBoolean(text) {
  const v = String(text).trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(v)) return true;
  if (['false', '0', 'no', 'off'].includes(v)) return false;
  return null;
}

function timezoneOffsetEast(timeZone, date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' }).formatToParts(date);
    const name = (parts.find((part) => part.type === 'timeZoneName') || {}).value || '';
    if (!name || name === 'GMT' || name === 'UTC') return 0;
    const match = /GMT([+-])(\d{2}):?(\d{2})?/.exec(name);
    if (!match) return 0;
    return (match[1] === '-' ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3] || 0));
  } catch {
    return 0;
  }
}

function jsTimezoneOffset(timeZone, date = new Date()) {
  return -timezoneOffsetEast(timeZone, date);
}

function dstOffsetFor(timeZone, date = new Date()) {
  const year = date.getFullYear();
  const jan = timezoneOffsetEast(timeZone, new Date(Date.UTC(year, 0, 1)));
  const jul = timezoneOffsetEast(timeZone, new Date(Date.UTC(year, 6, 1)));
  return Math.abs(Math.abs(jan) - Math.abs(jul));
}

// Each beacon query key has its own rule. Natural values come from the shared
// profile (which itself follows the hardware/display rules from the CLI).
function sampleBundle(ctx, key, make) {
  if (ctx && ctx[key] !== undefined) return ctx[key];
  const value = make();
  if (ctx) ctx[key] = value;
  return value;
}

const parseDimension = (text, min, max) => {
  const n = Number.parseInt(String(text).trim(), 10);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};

const FIELD_DEFS = {
  'sift.uu': {
    natural: (p) => p.uuid,
    random: () => crypto.randomUUID(),
    parse: (text) => { const v = String(text).trim(); return UUID_RE.test(v) ? v.toLowerCase() : null; },
    entries: (v) => ({ uu: v }),
    preview: (v) => String(v),
  },
  'sift.hc': {
    natural: (p) => p.cores,
    random: (ctx) => sampleBundle(ctx, 'cores', () => pick(CORE_PRESETS)),
    parse: (text) => {
      const n = Number.parseInt(String(text).trim(), 10);
      return Number.isFinite(n) && n >= 2 && n <= 64 ? n : null;
    },
    entries: (v) => ({ hc: v }),
    preview: (v) => String(v),
  },
  'sift.fhc': {
    natural: (p) => p.cores,
    random: (ctx) => sampleBundle(ctx, 'cores', () => pick(CORE_PRESETS)),
    parse: (text) => {
      const n = Number.parseInt(String(text).trim(), 10);
      return Number.isFinite(n) && n >= 2 && n <= 64 ? n : null;
    },
    entries: (v) => ({ fhc: v }),
    preview: (v) => String(v),
  },
  'sift.fdm': {
    natural: (p) => p.memory,
    random: () => pick(MEMORY_PRESETS),
    parse: (text) => {
      const n = Number(String(text).trim());
      if (!Number.isFinite(n) || n <= 0) return null;
      if (MEMORY_VALUES.includes(n)) return n;
      return profileValues.deviceMemoryBucket(n);
    },
    entries: (v) => ({ fdm: v }),
    preview: (v) => String(v),
  },
  'sift.sw': {
    natural: (p) => p.screenW,
    random: (ctx) => sampleBundle(ctx, 'screen', () => pick(SCREEN_PRESETS))[0],
    parse: (text) => parseDimension(text, 800, 7680),
    entries: (v) => ({ sw: v }),
    preview: (v) => String(v),
  },
  'sift.sh': {
    natural: (p) => p.screenH,
    random: (ctx) => sampleBundle(ctx, 'screen', () => pick(SCREEN_PRESETS))[1],
    parse: (text) => parseDimension(text, 600, 4320),
    entries: (v) => ({ sh: v }),
    preview: (v) => String(v),
  },
  'sift.fsw': {
    natural: (p) => p.screenW,
    random: (ctx) => sampleBundle(ctx, 'screen', () => pick(SCREEN_PRESETS))[0],
    parse: (text) => parseDimension(text, 800, 7680),
    entries: (v) => ({ fsw: v }),
    preview: (v) => String(v),
  },
  'sift.fsh': {
    natural: (p) => p.screenH,
    random: (ctx) => sampleBundle(ctx, 'screen', () => pick(SCREEN_PRESETS))[1],
    parse: (text) => parseDimension(text, 600, 4320),
    entries: (v) => ({ fsh: v }),
    preview: (v) => String(v),
  },
  'sift.ow': {
    natural: (p) => p.outerW,
    random: (ctx) => sampleBundle(ctx, 'window', () => randomWindow())[0],
    parse: (text) => parseDimension(text, 200, 7680),
    entries: (v) => ({ ow: v }),
    preview: (v) => String(v),
  },
  'sift.oh': {
    natural: (p) => p.outerH,
    random: (ctx) => sampleBundle(ctx, 'window', () => randomWindow())[1],
    parse: (text) => parseDimension(text, 200, 4320),
    entries: (v) => ({ oh: v }),
    preview: (v) => String(v),
  },
  'sift.cd': {
    natural: (p) => p.colorDepth,
    random: (ctx) => sampleBundle(ctx, 'colorDepth', () => pick([24, 30])),
    parse: (text) => { const n = Number(String(text).trim()); return COLOR_DEPTHS.includes(n) ? n : null; },
    entries: (v) => ({ cd: v }),
    preview: (v) => String(v),
  },
  'sift.fcd': {
    natural: (p) => p.colorDepth,
    random: (ctx) => sampleBundle(ctx, 'colorDepth', () => pick([24, 30])),
    parse: (text) => { const n = Number(String(text).trim()); return COLOR_DEPTHS.includes(n) ? n : null; },
    entries: (v) => ({ fcd: v }),
    preview: (v) => String(v),
  },
  'sift.tp': {
    natural: (p) => p.touchPoints,
    random: (ctx) => sampleBundle(ctx, 'touchPoints', () => pick([0, 0, 0, 1, 5, 10])),
    parse: (text) => {
      const n = Number.parseInt(String(text).trim(), 10);
      return Number.isFinite(n) && n >= 0 && n <= 20 ? n : null;
    },
    entries: (v) => ({ tp: v }),
    preview: (v) => String(v),
  },
  'sift.ftp': {
    natural: (p) => p.touchPoints,
    random: (ctx) => sampleBundle(ctx, 'touchPoints', () => pick([0, 0, 0, 1, 5, 10])),
    parse: (text) => {
      const n = Number.parseInt(String(text).trim(), 10);
      return Number.isFinite(n) && n >= 0 && n <= 20 ? n : null;
    },
    entries: (v) => ({ ftp: v }),
    preview: (v) => String(v),
  },
  'sift.cf': {
    natural: (p) => p.canvasHash,
    random: () => hex32(),
    parse: (text) => parseHashText(text),
    entries: (v) => ({ cf: v }),
    preview: (v) => String(v),
  },
  'sift.fad': {
    natural: (p) => p.audioHash,
    random: () => randomAudio(),
    parse: (text) => {
      const n = Number(String(text).trim());
      return Number.isFinite(n) && n >= 0 && n <= 1e6 ? Math.round(n * 1e12) / 1e12 : null;
    },
    entries: (v) => ({ fad: v }),
    preview: (v) => String(v),
  },
  'sift.fvch': {
    natural: (p) => p.gpuHash,
    random: () => hex32(),
    parse: (text) => parseHashText(text),
    entries: (v) => ({ fvch: v }),
    preview: (v) => String(v),
  },
  'sift.fmf': {
    natural: (p) => p.mathHash,
    random: () => hex32(),
    parse: (text) => parseHashText(text),
    entries: (v) => ({ fmf: v }),
    preview: (v) => String(v),
  },
  'sift.ph': {
    natural: (p) => p.pluginsHash,
    random: (ctx) => sampleBundle(ctx, 'plugins', () => ({ ph: hex32(), fph: hex32() })).ph,
    parse: (text) => parseHashText(text),
    entries: (v) => ({ ph: v }),
    preview: (v) => String(v),
  },
  'sift.fph': {
    natural: (p) => p.pluginsStableHash,
    random: (ctx) => sampleBundle(ctx, 'plugins', () => ({ ph: hex32(), fph: hex32() })).fph,
    parse: (text) => parseHashText(text),
    entries: (v) => ({ fph: v }),
    preview: (v) => String(v),
  },
  'sift.mh': {
    natural: (p) => p.mimeHash,
    random: () => hex32(),
    parse: (text) => parseHashText(text),
    entries: (v) => ({ mh: v }),
    preview: (v) => String(v),
  },
  'sift.ft': {
    natural: (p) => p.timezone,
    random: (ctx) => sampleBundle(ctx, 'timezone', () => pick(TIMEZONE_PRESETS)),
    parse: (text) => { const v = String(text).trim(); return profileValues.validTimezone(v) ? v : null; },
    entries: (v) => ({ ft: v }),
    preview: (v) => String(v),
  },
  'sift.to': {
    natural: (p) => jsTimezoneOffset(p.timezone),
    random: (ctx) => jsTimezoneOffset(sampleBundle(ctx, 'timezone', () => pick(TIMEZONE_PRESETS))),
    parse: (text) => {
      const n = Number.parseInt(String(text).trim(), 10);
      return Number.isFinite(n) && n >= -840 && n <= 840 ? n : null;
    },
    entries: (v) => ({ to: v }),
    preview: (v) => String(v),
  },
  'sift.d': {
    natural: (p) => dstOffsetFor(p.timezone),
    random: (ctx) => dstOffsetFor(sampleBundle(ctx, 'timezone', () => pick(TIMEZONE_PRESETS))),
    parse: (text) => {
      const n = Number.parseInt(String(text).trim(), 10);
      return Number.isFinite(n) && n >= 0 && n <= 180 ? n : null;
    },
    entries: (v) => ({ d: v }),
    preview: (v) => String(v),
  },
  'sift.l': {
    natural: (p) => p.language,
    random: (ctx) => sampleBundle(ctx, 'language', () => pick(LANGUAGE_PRESETS)),
    parse: (text) => { const v = String(text).trim(); return profileValues.validLanguage(v) ? v : null; },
    entries: (v) => ({ l: v }),
    preview: (v) => String(v),
  },
  'sift.fl': {
    natural: (p) => md5(p.language),
    random: (ctx) => md5(sampleBundle(ctx, 'language', () => pick(LANGUAGE_PRESETS))),
    parse: (text) => parseHashText(text),
    entries: (v) => ({ fl: v }),
    preview: (v) => String(v),
  },
  'sift.fte': {
    natural: (p) => p.touchPoints > 0,
    random: (ctx) => sampleBundle(ctx, 'touchPoints', () => pick([0, 0, 0, 1, 5, 10])) > 0,
    parse: (text) => parseBoolean(text),
    entries: (v) => ({ fte: v }),
    preview: (v) => String(v),
  },
  'sift.fts': {
    natural: (p) => p.touchPoints > 0,
    random: (ctx) => sampleBundle(ctx, 'touchPoints', () => pick([0, 0, 0, 1, 5, 10])) > 0,
    parse: (text) => parseBoolean(text),
    entries: (v) => ({ fts: v }),
    preview: (v) => String(v),
  },
  'sift.fcg': {
    natural: () => 'srgb',
    random: () => pick(['srgb', 'srgb', 'p3']),
    parse: (text) => { const v = String(text).trim().toLowerCase(); return COLOR_GAMUTS.includes(v) ? v : null; },
    entries: (v) => ({ fcg: v }),
    preview: (v) => String(v),
  },
  'sift.fc': {
    natural: () => 0,
    random: () => pick([0, 0, 0, 1]),
    parse: (text) => { const n = Number(String(text).trim()); return CONTRAST_VALUES.includes(n) ? n : null; },
    entries: (v) => ({ fc: v }),
    preview: (v) => String(v),
  },
  'sift.fic': {
    natural: () => undefined,
    random: () => false,
    parse: (text) => parseBoolean(text),
    entries: (v) => ({ fic: v }),
    preview: (v) => String(v),
  },
  'sift.ffc': {
    natural: () => false,
    random: () => false,
    parse: (text) => parseBoolean(text),
    entries: (v) => ({ ffc: v }),
    preview: (v) => String(v),
  },
  'sift.fm': {
    natural: () => 0,
    random: () => 0,
    parse: (text) => {
      const n = Number.parseInt(String(text).trim(), 10);
      return Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
    },
    entries: (v) => ({ fm: v }),
    preview: (v) => String(v),
  },
  'sift.frm': {
    natural: () => false,
    random: () => false,
    parse: (text) => parseBoolean(text),
    entries: (v) => ({ frm: v }),
    preview: (v) => String(v),
  },
  'sift.fhdr': {
    natural: () => false,
    random: () => false,
    parse: (text) => parseBoolean(text),
    entries: (v) => ({ fhdr: v }),
    preview: (v) => String(v),
  },
  'sift.np': {
    natural: () => 5,
    random: () => 5,
    parse: (text) => {
      const n = Number.parseInt(String(text).trim(), 10);
      return Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
    },
    entries: (v) => ({ np: v }),
    preview: (v) => String(v),
  },
  'sift.nm': {
    natural: () => 2,
    random: () => 2,
    parse: (text) => {
      const n = Number.parseInt(String(text).trim(), 10);
      return Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
    },
    entries: (v) => ({ nm: v }),
    preview: (v) => String(v),
  },
  'sift.fpdf': {
    natural: () => true,
    random: () => true,
    parse: (text) => parseBoolean(text),
    entries: (v) => ({ fpdf: v }),
    preview: (v) => String(v),
  },
};
const FIELD_IDS = Object.keys(FIELD_DEFS);

function createProfile(rules, preferences) {
  const shared = profileValues.resolveProfile(rules);
  const cores = shared.cores ?? pick(CORE_PRESETS);
  const memory = shared.deviceMemory ?? pick(MEMORY_PRESETS);
  const [screenW, screenH] = shared.display || pick(SCREEN_PRESETS);
  const outerW = even(screenW * (0.62 + crypto.randomInt(25) / 100), 800, screenW);
  const outerH = even(screenH * (0.58 + crypto.randomInt(25) / 100), 600, screenH);
  const gpu = pick(GPU_RENDERERS);
  const timezone = shared.timezone || 'America/New_York';
  const language = shared.language || 'en-US';
  return {
    version: 1,
    uuid: crypto.randomUUID(),
    cores,
    memory,
    screenW,
    screenH,
    outerW,
    outerH,
    colorDepth: 24,
    touchPoints: 0,
    canvasHash: hex32(),
    audioHash: randomAudio(),
    gpuHash: md5(`vendor=${gpu.vendor};renderer=${gpu.renderer}`),
    mathHash: hex32(),
    pluginsHash: hex32(),
    pluginsStableHash: hex32(),
    mimeHash: hex32(),
    timezone,
    language,
    createdAt: Date.now(),
  };
}

function normalizeProfile(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const num = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
  const hex = (v) => typeof v === 'string' && /^[0-9a-f]{32}$/i.test(v);
  if (input.version !== undefined && input.version !== 1) return null;
  if (typeof input.uuid !== 'string' || !UUID_RE.test(input.uuid)) return null;
  if (!num(input.cores, 2, 64) || !MEMORY_VALUES.includes(input.memory)) return null;
  if (!num(input.screenW, 800, 7680) || !num(input.screenH, 600, 4320)) return null;
  if (!num(input.outerW, 1, input.screenW) || !num(input.outerH, 1, input.screenH)) return null;
  if (!COLOR_DEPTHS.includes(input.colorDepth) || !num(input.touchPoints, 0, 20)) return null;
  if (!hex(input.canvasHash) || !hex(input.gpuHash) || !hex(input.mathHash)) return null;
  if (!hex(input.pluginsHash) || !hex(input.pluginsStableHash) || !hex(input.mimeHash)) return null;
  if (!num(input.audioHash, 0, 1e6)) return null;
  const timezone = typeof input.timezone === 'string' && profileValues.validTimezone(input.timezone)
    ? input.timezone.trim() : 'America/New_York';
  const language = typeof input.language === 'string' && profileValues.validLanguage(input.language)
    ? input.language.trim() : 'en-US';
  return {
    version: 1,
    uuid: input.uuid.toLowerCase(),
    cores: Math.round(input.cores),
    memory: input.memory,
    screenW: Math.round(input.screenW),
    screenH: Math.round(input.screenH),
    outerW: Math.round(input.outerW),
    outerH: Math.round(input.outerH),
    colorDepth: input.colorDepth,
    touchPoints: Math.round(input.touchPoints),
    canvasHash: input.canvasHash.toLowerCase(),
    audioHash: input.audioHash,
    gpuHash: input.gpuHash.toLowerCase(),
    mathHash: input.mathHash.toLowerCase(),
    pluginsHash: input.pluginsHash.toLowerCase(),
    pluginsStableHash: input.pluginsStableHash.toLowerCase(),
    mimeHash: input.mimeHash.toLowerCase(),
    timezone,
    language,
    createdAt: num(input.createdAt, 0, 9e15) ? input.createdAt : Date.now(),
  };
}

function normalizeRuleLike(rule) {
  const mode = rule && ['pass', 'random', 'fixed'].includes(rule.mode) ? rule.mode : 'pass';
  return { mode, value: String(rule && rule.value !== undefined && rule.value !== null ? rule.value : '') };
}

function resolveFieldValue(id, profile, rule, ctx) {
  const def = FIELD_DEFS[id];
  if (!def || !profile) return undefined;
  const r = normalizeRuleLike(rule);
  if (r.mode === 'pass') return undefined;
  if (r.mode === 'random') return def.random(ctx);
  if (r.value.trim() !== '') {
    const parsed = def.parse(r.value);
    if (parsed !== null && parsed !== undefined) return parsed;
  }
  return def.natural(profile);
}

function resolveValues(profile, rules) {
  const values = {};
  if (!profile) return values;
  const ctx = {};
  for (const id of FIELD_IDS) {
    const value = resolveFieldValue(id, profile, rules && rules[id], ctx);
    if (value === undefined || value === null) continue;
    let entries;
    try { entries = FIELD_DEFS[id].entries(value); } catch { continue; }
    for (const [key, entry] of Object.entries(entries)) {
      if (entry !== undefined && entry !== null) values[key] = entry;
    }
  }
  // A window cannot be larger than the screen reported in the same beacon.
  if (values.sw !== undefined && values.ow !== undefined && values.ow > values.sw) values.ow = values.sw;
  if (values.sh !== undefined && values.oh !== undefined && values.oh > values.sh) values.oh = values.sh;
  return values;
}

function naturalPreviews(profile, rules) {
  const out = {};
  if (!profile) return out;
  for (const id of FIELD_IDS) {
    const r = normalizeRuleLike(rules && rules[id]);
    if (r.mode !== 'fixed' || r.value.trim() !== '') continue;
    try {
      const raw = FIELD_DEFS[id].natural(profile);
      if (raw === undefined || raw === null) { out[id] = { empty: true }; continue; }
      const text = FIELD_DEFS[id].preview(raw);
      if (text !== undefined && text !== null) out[id] = { text: String(text) };
    } catch {}
  }
  return out;
}

const BEACON_HOSTS = [
  's-cdn.anthropic.com', 'hexagon-analytics.com', 'cdn.sift.com', 'cdn.siftscience.com',
];
const BEACON_SUFFIXES = ['.hexagon-cdn.com', '.hexagon-analytics.com', '.sift.com', '.siftscience.com'];

function isBeaconUrl(rawUrl) {
  try {
    const url = new URL(String(rawUrl));
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
    const host = url.hostname.toLowerCase();
    if (!BEACON_HOSTS.includes(host) && !BEACON_SUFFIXES.some((suffix) => host.endsWith(suffix))) return false;
    if (!/\/images\/[^/]+\.gif$/i.test(url.pathname)) return false;
    if (!url.searchParams.has('bk') && !url.searchParams.has('uu') && !url.searchParams.has('ua')) return false;
    return true;
  } catch {
    return false;
  }
}

function rewriteBeaconUrl(rawUrl, profile, rules) {
  const raw = typeof rawUrl === 'string' ? rawUrl : String(rawUrl ?? '');
  if (!profile || typeof profile !== 'object' || !isBeaconUrl(raw)) return { changed: false, url: raw, fields: [] };
  let url;
  try { url = new URL(raw); } catch { return { changed: false, url: raw, fields: [] }; }
  const values = resolveValues(profile, rules || {});
  const fields = [];
  for (const [key, value] of Object.entries(values)) {
    if (!url.searchParams.has(key)) continue;
    const next = String(value);
    const current = url.searchParams.getAll(key);
    if (current.length === 1 && current[0] === next) continue;
    url.searchParams.set(key, next);
    fields.push(key);
  }
  if (!fields.length) return { changed: false, url: raw, fields: [] };
  const nextUrl = url.toString();
  return { changed: nextUrl !== raw, url: nextUrl, fields };
}

// Migrate the previous 13 grouped Sift rule ids to the per-query-key rules.
const LEGACY_SIFT_FIELDS = {
  'sift.uuid': ['sift.uu'],
  'sift.cores': ['sift.hc', 'sift.fhc'],
  'sift.memory': ['sift.fdm'],
  'sift.screen': ['sift.sw', 'sift.sh', 'sift.fsw', 'sift.fsh'],
  'sift.window': ['sift.ow', 'sift.oh'],
  'sift.colorDepth': ['sift.cd', 'sift.fcd'],
  'sift.touchPoints': ['sift.tp', 'sift.ftp'],
  'sift.canvas': ['sift.cf'],
  'sift.audio': ['sift.fad'],
  'sift.gpu': ['sift.fvch'],
  'sift.math': ['sift.fmf'],
  'sift.plugins': ['sift.ph', 'sift.fph'],
  'sift.mime': ['sift.mh'],
};

function legacyTargetRules(oldId, oldRule) {
  const r = normalizeRuleLike(oldRule);
  const ids = LEGACY_SIFT_FIELDS[oldId];
  const same = (values) => ids.map((id, i) => [id, { mode: 'fixed', value: String(values[i]) }]);
  const invalid = () => ids.map((id) => [id, { mode: 'fixed', value: '' }]);
  if (r.mode !== 'fixed') return ids.map((id) => [id, { mode: r.mode, value: '' }]);
  const raw = r.value.trim();
  if (!raw) return invalid();
  if (oldId === 'sift.uuid' || oldId === 'sift.memory' || oldId === 'sift.canvas'
    || oldId === 'sift.audio' || oldId === 'sift.gpu' || oldId === 'sift.math' || oldId === 'sift.mime') {
    return ids.map((id) => [id, { mode: 'fixed', value: raw }]);
  }
  if (oldId === 'sift.cores') {
    const n = Number.parseInt(raw, 10);
    return Number.isFinite(n) && n >= 2 && n <= 64 ? same([n, n]) : invalid();
  }
  if (oldId === 'sift.screen') {
    const pair = parseResolution(raw);
    return pair ? same([pair[0], pair[1], pair[0], pair[1]]) : invalid();
  }
  if (oldId === 'sift.window') {
    const pair = parseWindowSize(raw);
    return pair ? same([pair[0], pair[1]]) : invalid();
  }
  if (oldId === 'sift.colorDepth') {
    const n = Number(raw);
    return COLOR_DEPTHS.includes(n) ? same([n, n]) : invalid();
  }
  if (oldId === 'sift.touchPoints') {
    const n = Number.parseInt(raw, 10);
    return Number.isFinite(n) && n >= 0 && n <= 20 ? same([n, n]) : invalid();
  }
  if (oldId === 'sift.plugins') {
    const ph = parseHashText(raw);
    return same([ph, md5('fph:' + ph)]);
  }
  return invalid();
}

function migrateLegacySiftRules(rules) {
  if (!rules || typeof rules !== 'object' || Array.isArray(rules)) return rules;
  const out = { ...rules };
  let changed = false;
  for (const oldId of Object.keys(LEGACY_SIFT_FIELDS)) {
    if (!Object.prototype.hasOwnProperty.call(out, oldId)) continue;
    const migrated = legacyTargetRules(oldId, out[oldId]);
    delete out[oldId];
    changed = true;
    for (const [id, rule] of migrated) {
      if (!Object.prototype.hasOwnProperty.call(out, id)) out[id] = rule;
    }
  }
  return changed ? out : rules;
}

// Merge hardware values from the current generated rules into a stored profile
// so the browser beacon and the CLI transformer always read the same values.
function effectiveProfile(profile, rules) {
  const base = normalizeProfile(profile);
  if (!base) return null;
  const shared = profileValues.resolveProfile(rules || {});
  const next = { ...base };
  if (shared.cores !== null) next.cores = shared.cores;
  if (shared.deviceMemory !== null) next.memory = shared.deviceMemory;
  if (shared.display) {
    next.screenW = shared.display[0];
    next.screenH = shared.display[1];
  }
  if (shared.timezone !== null) next.timezone = shared.timezone;
  if (shared.language !== null) next.language = shared.language;
  next.outerW = Math.min(next.outerW, next.screenW);
  next.outerH = Math.min(next.outerH, next.screenH);
  return normalizeProfile(next) || base;
}

function profileSummary(profile) {
  if (!profile) return null;
  return {
    uuid: profile.uuid,
    cores: profile.cores,
    memory: profile.memory,
    screenW: profile.screenW,
    screenH: profile.screenH,
  };
}

module.exports = {
  createProfile, normalizeProfile, rewriteBeaconUrl, isBeaconUrl, profileSummary,
  effectiveProfile, resolveFieldValue, resolveValues, naturalPreviews, migrateLegacySiftRules, FIELD_IDS,
};
