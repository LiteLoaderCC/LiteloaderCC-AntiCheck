'use strict';
// Hardware and region values shared by the CLI transformer and the
// browser-beacon rewriter. Both read fixed rules from the generated profile,
// so values such as architecture, CPU threads, memory, display, language and
// time zone stay consistent.
function fixedRuleValue(rules, id) {
  const rule = rules && rules[id];
  if (!rule || rule.mode !== 'fixed') return null;
  return rule.value === undefined || rule.value === null || rule.value === '' ? null : String(rule.value);
}

function parseDisplay(value) {
  if (!value) return null;
  const first = String(value).split(',')[0].split(':')[0];
  const match = /^(\d{2,5})x(\d{2,5})$/.exec(first.trim());
  if (!match) return null;
  const width = Number(match[1]);
  const height = Number(match[2]);
  if (!(width >= 800 && width <= 7680 && height >= 600 && height <= 4320)) return null;
  return [width, height];
}

const LANGUAGE_TAG_RE = /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;

function validLanguage(value) {
  if (typeof value !== 'string') return false;
  const v = value.trim();
  return v.length >= 2 && v.length <= 35 && LANGUAGE_TAG_RE.test(v);
}

function parseLanguages(value) {
  if (!value) return [];
  const tags = String(value).split(/[,\s;]+/).map((part) => part.trim()).filter(validLanguage);
  return Array.from(new Set(tags)).slice(0, 4);
}

function validTimezone(value) {
  if (typeof value !== 'string') return false;
  const v = value.trim();
  if (!v || v.length > 64) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: v }).format();
    return true;
  } catch {
    return false;
  }
}

function deviceMemoryBucket(mb) {
  if (!Number.isFinite(mb) || mb <= 0) return null;
  if (mb >= 65536) return 64;
  if (mb >= 32768) return 32;
  if (mb >= 16384) return 16;
  if (mb >= 8192) return 8;
  if (mb >= 4096) return 4;
  if (mb >= 2048) return 2;
  if (mb >= 1024) return 1;
  if (mb >= 512) return 0.5;
  if (mb >= 256) return 0.25;
  return null;
}

function resolveProfile(rules) {
  const archRaw = fixedRuleValue(rules, 'fact.d3');
  const arch = archRaw === 'x64' || archRaw === 'arm64' ? archRaw : null;
  const coresRaw = Number(fixedRuleValue(rules, 'fact.d6'));
  const cores = Number.isFinite(coresRaw) && coresRaw >= 2 && coresRaw <= 64 ? Math.round(coresRaw) : null;
  const memoryRaw = Number(fixedRuleValue(rules, 'fact.d7'));
  const memoryMB = Number.isFinite(memoryRaw) && memoryRaw > 0 ? Math.round(memoryRaw) : null;
  const localeRaw = fixedRuleValue(rules, 'fact.d18');
  const locale = localeRaw && validLanguage(localeRaw) ? localeRaw.trim() : null;
  const languages = parseLanguages(fixedRuleValue(rules, 'fact.d20'));
  const language = languages[0] || locale || null;
  const timezoneRaw = fixedRuleValue(rules, 'fact.d21');
  const timezone = timezoneRaw && validTimezone(timezoneRaw) ? timezoneRaw.trim() : null;
  return {
    arch,
    cores,
    memoryMB,
    deviceMemory: deviceMemoryBucket(memoryMB),
    display: parseDisplay(fixedRuleValue(rules, 'fact.d11')),
    locale,
    languages,
    language,
    timezone,
  };
}

module.exports = {
  resolveProfile, parseDisplay, parseLanguages, validLanguage, validTimezone,
  deviceMemoryBucket, fixedRuleValue,
};
