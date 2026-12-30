'use strict';
// Hardware values shared by the CLI transformer and the browser-beacon
// rewriter. Both read fixed rules from the generated profile, so values such
// as architecture, CPU threads, memory and display stay consistent.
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
  return {
    arch,
    cores,
    memoryMB,
    deviceMemory: deviceMemoryBucket(memoryMB),
    display: parseDisplay(fixedRuleValue(rules, 'fact.d11')),
  };
}

module.exports = { resolveProfile, parseDisplay, deviceMemoryBucket, fixedRuleValue };
