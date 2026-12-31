'use strict';
// Mock catalog shared by the main process, the worker hook and the settings UI.
// A rule is { mode: 'pass' | 'random' | 'fixed', value: string }.
// - outer items are edited in the device_check_token request's `sync.r` JSON;
// - inner items override matching `umberFinchAsk` queries in the heavy-work worker.
const crypto = require('node:crypto');
const hardware = require('./hardware-data.cjs');
const extraInner = require('./inner-extra.cjs');

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const int = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const bool = () => Math.random() < 0.5;
const pad2 = (n) => String(n).padStart(2, '0');
const pad3 = (n) => String(n).padStart(3, '0');
const uuid = () => crypto.randomUUID();
const upperUuid = () => uuid().toUpperCase();
const hexBytes = (n) => crypto.randomBytes(n).toString('hex');
const USER_NAMES = [
  'Alex', 'Michael', 'David', 'Kevin', 'Jason', 'Daniel', 'Eric', 'Steven',
  'Andrew', 'Brian', 'James', 'Ryan', 'Matthew', 'Daniel', 'Oliver', 'Noah',
  'Liam', 'Lucas', 'Ethan', 'Logan', 'Thomas', 'Henry', 'Leo', 'Oscar',
];
const REGION_USER_NAMES = {
  US: ['Alex', 'Michael', 'David', 'Kevin', 'Jason', 'Daniel', 'Eric', 'Steven', 'Andrew', 'Brian', 'Ryan', 'Tyler', 'Ethan', 'Noah', 'Logan', 'Jacob'],
  CA: ['Liam', 'Noah', 'Ethan', 'Lucas', 'Owen', 'Nathan', 'Ryan', 'Caleb', 'Matthew', 'Daniel'],
  GB: ['Oliver', 'Harry', 'Jack', 'George', 'Charlie', 'Thomas', 'Jacob', 'William', 'James', 'Henry'],
  IE: ['Jack', 'James', 'Noah', 'Conor', 'Sean', 'Liam', 'Darragh', 'Cian', 'Oisin', 'Fionn'],
  AU: ['Oliver', 'Jack', 'William', 'Noah', 'Thomas', 'Lucas', 'Henry', 'Ethan', 'Leo', 'Mason'],
  NZ: ['Oliver', 'Jack', 'Noah', 'George', 'Charlie', 'Liam', 'Hunter', 'Leo', 'Lucas', 'Ethan'],
  DE: ['Lukas', 'Felix', 'Jonas', 'Leon', 'Finn', 'Max', 'Paul', 'Tim', 'Jan', 'Moritz', 'Tobias', 'Niklas'],
  FR: ['Louis', 'Hugo', 'Lucas', 'Theo', 'Antoine', 'Julien', 'Maxime', 'Arthur', 'Nathan', 'Tom'],
  ES: ['Hugo', 'Mateo', 'Lucas', 'Leo', 'Daniel', 'Manuel', 'Pablo', 'Alvaro', 'Diego', 'Javier'],
  IT: ['Leonardo', 'Francesco', 'Alessandro', 'Lorenzo', 'Matteo', 'Andrea', 'Gabriele', 'Marco', 'Davide', 'Luca'],
  NL: ['Daan', 'Sem', 'Lucas', 'Levi', 'Finn', 'Milan', 'Luuk', 'Bram', 'Jesse', 'Sven'],
  SE: ['William', 'Liam', 'Noah', 'Hugo', 'Elias', 'Oscar', 'Lucas', 'Adam', 'Axel', 'Leo'],
  PL: ['Jakub', 'Antoni', 'Jan', 'Szymon', 'Franciszek', 'Filip', 'Mikolaj', 'Wojciech', 'Kacper', 'Piotr'],
  DK: ['William', 'Noah', 'Oscar', 'Lucas', 'Malthe', 'Emil', 'Victor', 'Alfred', 'Elias', 'Magnus'],
  NO: ['Jakob', 'Emil', 'Noah', 'Olav', 'Lucas', 'Isak', 'Filip', 'Sander', 'Henrik', 'Magnus'],
  FI: ['Eino', 'Vaino', 'Onni', 'Leo', 'Elias', 'Oliver', 'Aatos', 'Oiva', 'Eemeli', 'Toivo'],
  JP: ['Haruto', 'Yuto', 'Ren', 'Sota', 'Yuki', 'Kaito', 'Riku', 'Sora', 'Takumi', 'Daiki'],
  KR: ['Minjun', 'Jihoon', 'Seojun', 'Doyun', 'Hyunwoo', 'Junseo', 'Jiwon', 'Taeyang', 'Sungmin', 'Jaewon'],
  SG: ['Weiming', 'Junhao', 'Zhiwei', 'Jiale', 'Ethan', 'Ryan', 'Sean', 'Marcus', 'Joshua', 'Isaac'],
  CH: ['Luca', 'Noah', 'Leo', 'Elias', 'Matteo', 'Julian', 'Nico', 'Tim', 'Fabian', 'Simon'],
};
const randomUserDataPath = (name) => `C:\\Users\\${name || pick(USER_NAMES)}\\AppData\\Roaming\\Claude`;
// Windows hardware-profile GUIDs are normally v1-style and commonly end with the
// same machine node; a random v4 UUID is an easy synthetic tell.
const randomHwProfileGuid = () =>
  `{${hexBytes(4)}-${hexBytes(2)}-11f0-${hexBytes(2)}-806e6f6e6963}`;
// Region presets for the random profile pool. Chinese mainland, Hong Kong,
// Macao and Taiwan locales/countries/time zones are intentionally excluded.
// Fixed custom rules can still enter any value the user chooses.
const REGION_PROFILES = [
  { locale: 'en-US', country: 'US', timezone: 'America/New_York', languages: ['en-US', 'en'] },
  { locale: 'en-US', country: 'US', timezone: 'America/Chicago', languages: ['en-US', 'en'] },
  { locale: 'en-US', country: 'US', timezone: 'America/Denver', languages: ['en-US', 'en'] },
  { locale: 'en-US', country: 'US', timezone: 'America/Los_Angeles', languages: ['en-US', 'en'] },
  { locale: 'en-CA', country: 'CA', timezone: 'America/Toronto', languages: ['en-CA', 'en'] },
  { locale: 'en-CA', country: 'CA', timezone: 'America/Vancouver', languages: ['en-CA', 'en'] },
  { locale: 'en-GB', country: 'GB', timezone: 'Europe/London', languages: ['en-GB', 'en'] },
  { locale: 'en-IE', country: 'IE', timezone: 'Europe/Dublin', languages: ['en-IE', 'en'] },
  { locale: 'de-DE', country: 'DE', timezone: 'Europe/Berlin', languages: ['de-DE', 'de'] },
  { locale: 'fr-FR', country: 'FR', timezone: 'Europe/Paris', languages: ['fr-FR', 'fr'] },
  { locale: 'es-ES', country: 'ES', timezone: 'Europe/Madrid', languages: ['es-ES', 'es'] },
  { locale: 'it-IT', country: 'IT', timezone: 'Europe/Rome', languages: ['it-IT', 'it'] },
  { locale: 'nl-NL', country: 'NL', timezone: 'Europe/Amsterdam', languages: ['nl-NL', 'nl'] },
  { locale: 'sv-SE', country: 'SE', timezone: 'Europe/Stockholm', languages: ['sv-SE', 'sv'] },
  { locale: 'pl-PL', country: 'PL', timezone: 'Europe/Warsaw', languages: ['pl-PL', 'pl'] },
  { locale: 'da-DK', country: 'DK', timezone: 'Europe/Copenhagen', languages: ['da-DK', 'da'] },
  { locale: 'nb-NO', country: 'NO', timezone: 'Europe/Oslo', languages: ['nb-NO', 'nb'] },
  { locale: 'fi-FI', country: 'FI', timezone: 'Europe/Helsinki', languages: ['fi-FI', 'fi'] },
  { locale: 'ja-JP', country: 'JP', timezone: 'Asia/Tokyo', languages: ['ja-JP', 'ja'] },
  { locale: 'ko-KR', country: 'KR', timezone: 'Asia/Seoul', languages: ['ko-KR', 'ko'] },
  { locale: 'en-SG', country: 'SG', timezone: 'Asia/Singapore', languages: ['en-SG', 'en'] },
  { locale: 'de-CH', country: 'CH', timezone: 'Europe/Zurich', languages: ['de-CH', 'de'] },
  { locale: 'fr-CH', country: 'CH', timezone: 'Europe/Zurich', languages: ['fr-CH', 'fr'] },
  { locale: 'en-AU', country: 'AU', timezone: 'Australia/Sydney', languages: ['en-AU', 'en'] },
  { locale: 'en-NZ', country: 'NZ', timezone: 'Pacific/Auckland', languages: ['en-NZ', 'en'] },
];
const DISPLAY_SETS = [
  ['1920x1080:60:100:e'],
  ['2560x1440:60:100:e'],
  ['2560x1440:144:100:e'],
  ['3440x1440:100:100:e'],
  ['3840x2160:60:150:e'],
  ['1920x1200:60:125:e'],
  ['1920x1080:60:100:e', '2560x1440:60:100:e'],
  ['2560x1440:60:100:e', '3840x2160:60:150:e'],
];
// Preferences persisted in plugin settings and shown below the profile buttons.
// The region option list deliberately contains no China-related region.
const PREFERENCES = {
  region: {
    default: 'US',
    options: [
      { value: 'US', label: { zh: '美国', en: 'United States' } },
      { value: 'GB', label: { zh: '英国', en: 'United Kingdom' } },
      { value: 'CA', label: { zh: '加拿大', en: 'Canada' } },
      { value: 'AU', label: { zh: '澳大利亚', en: 'Australia' } },
      { value: 'NZ', label: { zh: '新西兰', en: 'New Zealand' } },
      { value: 'IE', label: { zh: '爱尔兰', en: 'Ireland' } },
      { value: 'DE', label: { zh: '德国', en: 'Germany' } },
      { value: 'FR', label: { zh: '法国', en: 'France' } },
      { value: 'NL', label: { zh: '荷兰', en: 'Netherlands' } },
      { value: 'CH', label: { zh: '瑞士', en: 'Switzerland' } },
      { value: 'SE', label: { zh: '瑞典', en: 'Sweden' } },
      { value: 'NO', label: { zh: '挪威', en: 'Norway' } },
      { value: 'DK', label: { zh: '丹麦', en: 'Denmark' } },
      { value: 'FI', label: { zh: '芬兰', en: 'Finland' } },
      { value: 'PL', label: { zh: '波兰', en: 'Poland' } },
      { value: 'ES', label: { zh: '西班牙', en: 'Spain' } },
      { value: 'IT', label: { zh: '意大利', en: 'Italy' } },
      { value: 'JP', label: { zh: '日本', en: 'Japan' } },
      { value: 'KR', label: { zh: '韩国', en: 'South Korea' } },
      { value: 'SG', label: { zh: '新加坡', en: 'Singapore' } },
    ],
  },
  hardware: {
    default: 'balanced',
    options: [
      { value: 'balanced', label: { zh: '均衡', en: 'Balanced' } },
      { value: 'entry', label: { zh: '入门', en: 'Entry' } },
      { value: 'high', label: { zh: '高性能', en: 'High-end' } },
    ],
  },
  display: {
    default: 'auto',
    options: [
      { value: 'auto', label: { zh: '自动', en: 'Auto' } },
      { value: 'single', label: { zh: '单屏', en: 'Single' } },
      { value: 'dual', label: { zh: '双屏', en: 'Dual' } },
    ],
  },
};
function normalizePreferences(input) {
  const src = input && typeof input === 'object' ? input : {};
  const out = {};
  for (const [key, def] of Object.entries(PREFERENCES)) {
    const allowed = def.options.map((option) => option.value);
    out[key] = allowed.includes(src[key]) ? src[key] : def.default;
  }
  return out;
}
const APP_VERSIONS = ['20.3155.1'];
const IDLE_BUCKETS = [60, 600, 3600, 86400];
function randomInputCounts() {
  if (Math.random() < 0.45) return '0,0,0,0';
  const rawKeyDown = int(1, 90);
  const keyDown = int(0, rawKeyDown);
  const mouseDown = int(0, 8);
  const mouseMove = int(mouseDown > 0 ? 1 : 0, 180);
  return [rawKeyDown, keyDown, mouseDown, mouseMove].join(',');
}
function randomMouseBuckets() {
  if (Math.random() < 0.6) return '0,0,0';
  const total = int(1, 6);
  const a = int(0, total);
  const b = int(0, total - a);
  const c = total - a - b;
  return [a, b, c].join(',');
}
const utf16z = (s) => Buffer.from(String(s).endsWith('\0') ? String(s) : String(s) + '\0', 'utf16le');
const dword = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(Number(n) >>> 0, 0); return b; };
const registry = (key, name) => `v|${key}|${name}`;

const OS_VERSIONS = ['10.0.26100', '10.0.26200', '10.0.22631', '10.0.19045'];
const BUILDS = [
  '26100.1.amd64fre.ge_release.240331-1435+1742',
  '26200.1.amd64fre.ge_release.250101-1200+2800',
  '22631.1.amd64fre.ni_release.220506-1250+4160',
  '19045.1.amd64fre.vb_release.191206-1406+6200',
];
const CPU_MODELS = hardware.CPUS.map((entry) => entry.model);
const CPU_THREADS = [...new Set(hardware.CPUS.map((entry) => entry.threads))].sort((a, b) => a - b);
const GPU_SETS = hardware.GPUS.map((entry) => [entry.id]);
const GPU_DRIVERS = [...new Set(Object.values(hardware.GPU_DRIVERS).flat())];
const BIOS_VENDORS = [...new Set(hardware.MOTHERBOARDS.map((entry) => entry.manufacturer))];
const BIOS_PRODUCTS = [...new Set(hardware.MOTHERBOARDS.map((entry) => entry.product))];
const BUILD_NUMBERS = ['26100', '26200', '22631', '19045'];
const EDITIONS = ['Professional', 'Home', 'Core', 'Enterprise', 'Education'];
const START_OPTIONS = [
  ' NOEXECUTE=OPTIN  HYPERVISORLAUNCHTYPE=AUTO  FVEBOOT=2666496  NOVGA',
  ' NOEXECUTE=OPTIN  HYPERVISORLAUNCHTYPE=AUTO',
  ' NOEXECUTE=OPTIN  NOVGA',
];

const VM_QUERIES = new Set([
  'k|SOFTWARE\\Microsoft\\Virtual Machine\\Guest\\Parameters',
  ...['VMTools', 'vm3dmp', 'VBoxGuest', 'QEMU-GA', 'viostor', 'netkvm', 'prl_tg', 'prl_fs', 'xenbus', 'xenevtchn', 'AWSNVMe', 'ena', 'GCEAgent', 'WindowsAzureGuestAgent']
    .map((name) => `k|SYSTEM\\CurrentControlSet\\Services\\${name}`),
]);

const ITEMS = [
  // ---------------------------------------------------------------- outer facts
  {
    id: 'fact.d1', layer: 'outer', group: 'outer', field: 'd1', kind: 'string',
    title: { zh: '系统版本', en: 'OS version' },
    description: { zh: '外层 d1，例如 10.0.26100', en: 'Outer d1, e.g. 10.0.26100' },
    placeholder: '10.0.26100',
    random: () => pick(OS_VERSIONS),
  },
  {
    id: 'fact.d2', layer: 'outer', group: 'outer', field: 'd2', kind: 'string',
    title: { zh: '系统构建字符串', en: 'OS build string' },
    description: { zh: '外层 d2，BuildLabEx + UBR', en: 'Outer d2, BuildLabEx + UBR' },
    placeholder: BUILDS[0],
    random: () => pick(BUILDS),
  },
  {
    id: 'fact.d3', layer: 'outer', group: 'outer', field: 'd3', kind: 'string',
    title: { zh: 'CPU 架构', en: 'CPU architecture' },
    description: { zh: '外层 d3：x64 或 arm64', en: 'Outer d3: x64 or arm64' },
    placeholder: 'x64',
    random: () => pick(['x64', 'arm64']),
  },
  {
    id: 'fact.d4', layer: 'outer', group: 'outer', field: 'd4', kind: 'bool',
    title: { zh: 'ARM64 转译运行', en: 'Running under ARM64 translation' },
    description: { zh: '外层 d4', en: 'Outer d4' },
    placeholder: 'false',
    random: () => false,
  },
  {
    id: 'fact.d5', layer: 'outer', group: 'outer', field: 'd5', kind: 'string',
    title: { zh: 'CPU 型号', en: 'CPU model' },
    description: { zh: '外层 d5，非 ARM 转译时上报', en: 'Outer d5, sent when not translated' },
    placeholder: CPU_MODELS[0],
    random: () => pick(CPU_MODELS),
  },
  {
    id: 'fact.d6', layer: 'outer', group: 'outer', field: 'd6', kind: 'int',
    title: { zh: 'CPU 核心数', en: 'CPU core count' },
    description: { zh: '外层 d6，超过 32 会被省略', en: 'Outer d6, omitted above 32' },
    placeholder: '16',
    random: () => pick(CPU_THREADS),
  },
  {
    id: 'fact.d7', layer: 'outer', group: 'outer', field: 'd7', kind: 'int',
    title: { zh: '内存（MB）', en: 'Memory (MB)' },
    description: { zh: '外层 d7', en: 'Outer d7' },
    placeholder: '32768',
    random: () => pick(hardware.MEMORY_MB),
  },
  {
    id: 'fact.d8', layer: 'outer', group: 'outer', field: 'd8', kind: 'list',
    title: { zh: 'GPU vendor:device ID', en: 'GPU vendor:device IDs' },
    description: { zh: '外层 d8，多个用逗号分隔', en: 'Outer d8, comma separated' },
    placeholder: '10de:2684, 1002:13c0',
    random: () => pick(GPU_SETS).slice(),
  },
  {
    id: 'fact.d9', layer: 'outer', group: 'outer', field: 'd9', kind: 'string',
    title: { zh: 'GPU 驱动版本', en: 'GPU driver version' },
    description: { zh: '外层 d9', en: 'Outer d9' },
    placeholder: GPU_DRIVERS[0],
    random: () => pick(GPU_DRIVERS),
  },
  {
    id: 'fact.d11', layer: 'outer', group: 'outer', field: 'd11', kind: 'list',
    title: { zh: '显示器列表', en: 'Display list' },
    description: { zh: '外层 d11：宽x高:刷新率:缩放%:i/e，多个用逗号分隔', en: 'Outer d11: WxH:refresh:scale%:i/e, comma separated' },
    placeholder: DISPLAY_SETS[1][0],
    random: () => pick(DISPLAY_SETS).slice(),
  },
  {
    id: 'fact.d12', layer: 'outer', group: 'outer', field: 'd12', kind: 'int',
    title: { zh: '主屏色深', en: 'Primary display color depth' },
    description: { zh: '外层 d12', en: 'Outer d12' },
    placeholder: '24',
    random: () => pick([24, 30, 32]),
  },
  {
    id: 'fact.d13', layer: 'outer', group: 'outer', field: 'd13', kind: 'int',
    title: { zh: '开机时长（分钟）', en: 'Uptime (minutes)' },
    description: { zh: '外层 d13', en: 'Outer d13' },
    placeholder: '120',
    random: () => int(1, 10080),
  },
  {
    id: 'fact.d18', layer: 'outer', group: 'outer', field: 'd18', kind: 'string',
    title: { zh: '系统 locale', en: 'System locale' },
    description: { zh: '外层 d18，例如 en-US；与 d19/d20/d21 一起构成地区画像', en: 'Outer d18, e.g. en-US; together with d19/d20/d21 forms the region profile' },
    placeholder: 'en-US',
    random: () => pick(REGION_PROFILES).locale,
  },
  {
    id: 'fact.d19', layer: 'outer', group: 'outer', field: 'd19', kind: 'string',
    title: { zh: '国家/地区代码', en: 'Country/region code' },
    description: { zh: '外层 d19，例如 US；随机池不包含中国相关地区代码', en: 'Outer d19, e.g. US; the random pool excludes China-related codes' },
    placeholder: 'US',
    random: () => pick(REGION_PROFILES).country,
  },
  {
    id: 'fact.d20', layer: 'outer', group: 'outer', field: 'd20', kind: 'list',
    title: { zh: '首选系统语言列表', en: 'Preferred system languages' },
    description: { zh: '外层 d20，最多 4 项，多个用逗号分隔', en: 'Outer d20, up to four entries, comma separated' },
    placeholder: 'en-US, en',
    random: () => pick(REGION_PROFILES).languages.slice(),
  },
  {
    id: 'fact.d21', layer: 'outer', group: 'outer', field: 'd21', kind: 'string',
    title: { zh: '时区', en: 'Time zone' },
    description: { zh: '外层 d21，IANA 时区，例如 America/New_York；随机池不包含中国时区', en: 'Outer d21, IANA zone such as America/New_York; the random pool excludes China time zones' },
    placeholder: 'America/New_York',
    random: () => pick(REGION_PROFILES).timezone,
  },
  {
    id: 'fact.d23', layer: 'outer', group: 'outer', field: 'd23', kind: 'int',
    title: { zh: '空闲时长分档（秒）', en: 'Idle-time bucket (seconds)' },
    description: { zh: '外层 d23：60 / 600 / 3600 / 86400', en: 'Outer d23: 60, 600, 3600 or 86400' },
    placeholder: '3600',
    random: () => pick(IDLE_BUCKETS),
  },
  {
    id: 'fact.d22', layer: 'outer', group: 'outer', field: 'd22', kind: 'bool',
    title: { zh: '使用电池供电', en: 'On battery power' },
    description: { zh: '外层 d22', en: 'Outer d22' },
    placeholder: 'false',
    random: () => false,
  },
  {
    id: 'fact.d24', layer: 'outer', group: 'outer', field: 'd24', kind: 'bool',
    title: { zh: '屏幕已锁定', en: 'Screen locked' },
    description: { zh: '外层 d24', en: 'Outer d24' },
    placeholder: 'false',
    random: () => false,
  },
  {
    id: 'fact.d29', layer: 'outer', group: 'outer', field: 'd29', kind: 'string',
    title: { zh: '安装渠道', en: 'Installer channel' },
    description: { zh: '外层 d29：msix 或 squirrel', en: 'Outer d29: msix or squirrel' },
    placeholder: 'msix',
    random: () => pick(['msix', 'squirrel']),
  },
  {
    id: 'fact.d40', layer: 'outer', group: 'outer', field: 'd40', kind: 'bool',
    title: { zh: '管理员权限', en: 'Elevated token' },
    description: { zh: '外层 d40', en: 'Outer d40' },
    placeholder: 'false',
    random: () => false,
  },
  {
    id: 'fact.d45', layer: 'outer', group: 'outer', field: 'd45', kind: 'string',
    title: { zh: 'BIOS 产品名', en: 'BIOS product name' },
    description: { zh: '外层 d45（SystemProductName）', en: 'Outer d45 (SystemProductName)' },
    placeholder: BIOS_PRODUCTS[0],
    random: () => pick(BIOS_PRODUCTS),
  },
  {
    id: 'fact.d46', layer: 'outer', group: 'outer', field: 'd46', kind: 'string',
    title: { zh: 'BIOS 厂商', en: 'BIOS manufacturer' },
    description: { zh: '外层 d46（SystemManufacturer）', en: 'Outer d46 (SystemManufacturer)' },
    placeholder: BIOS_VENDORS[0],
    random: () => pick(BIOS_VENDORS),
  },
  {
    id: 'fact.d59', layer: 'outer', group: 'outer', field: 'd59', kind: 'int',
    title: { zh: '主目录卷容量（GB）', en: 'Home volume capacity (GB)' },
    description: { zh: '外层 d59', en: 'Outer d59' },
    placeholder: '1024',
    random: () => pick([256, 512, 1024, 2048, 4096]),
  },
  {
    id: 'fact.d68', layer: 'outer', group: 'outer', field: 'd68', kind: 'bool',
    title: { zh: '远程桌面会话', en: 'Remote desktop session' },
    description: { zh: '外层 d68', en: 'Outer d68' },
    placeholder: 'false',
    random: () => false,
  },
  {
    id: 'fact.d224', layer: 'outer', group: 'outer', field: 'd224', kind: 'string',
    title: { zh: '应用版本号', en: 'Application version' },
    description: { zh: '外层 d224，Electron app.getVersion()。默认保持原样，使用真实 Claude 版本；需要时再手动覆盖。', en: 'Outer d224, Electron app.getVersion(). Left unchanged by default so the real Claude version is reported; override manually only if needed.' },
    placeholder: APP_VERSIONS[0],
    random: () => pick(APP_VERSIONS),
  },
  {
    id: 'fact.d225', layer: 'outer', group: 'outer', field: 'd225', kind: 'int',
    title: { zh: '构建发布年龄（小时）', en: 'Build age (hours)' },
    description: { zh: '外层 d225：当前时间与构建 commit 时间相差的小时数', en: 'Outer d225: hours from build commit time to now' },
    placeholder: '168',
    random: () => int(24, 720),
  },
  {
    id: 'fact.d226', layer: 'outer', group: 'outer', field: 'd226', kind: 'int',
    title: { zh: '主 bundle 启动耗时（毫秒）', en: 'Main bundle startup time (ms)' },
    description: { zh: '外层 d226', en: 'Outer d226' },
    placeholder: '2400',
    random: () => int(800, 4800),
  },

  // ----------------------------------------------- given fields passed to wasm
  {
    id: 'given.d10', layer: 'given', group: 'inner.given', givenKey: 'd10', kind: 'bool',
    title: { zh: 'GPU 硬件加速被禁用', en: 'GPU hardware acceleration disabled' },
    description: { zh: '直接传给 wasm 的 given（d10）；正常硬件加速为 false', en: 'Given d10 passed to the wasm; false for normal hardware acceleration' },
    placeholder: 'false', random: () => false,
  },
  {
    id: 'given.d25', layer: 'given', group: 'inner.given', givenKey: 'd25', kind: 'string',
    title: { zh: 'DevTools / Inspector 状态', en: 'DevTools / inspector state' },
    description: { zh: '三位字符串：是否允许 DevTools、是否有 DevTools 打开、Inspector URL 是否存在', en: 'Three-bit string: DevTools allowed, DevTools open, inspector URL present' },
    placeholder: '000', random: () => '000',
  },
  {
    id: 'given.d28', layer: 'given', group: 'inner.given', givenKey: 'd28', kind: 'bool',
    title: { zh: '使用非默认 userData 目录', en: 'Non-default userData directory' },
    description: { zh: '直接传给 wasm 的 given（d28）；默认目录为 false', en: 'Given d28; false for the default userData path' },
    placeholder: 'false', random: () => false,
  },
  {
    id: 'given.d31', layer: 'given', group: 'inner.given', givenKey: 'd31', kind: 'string',
    title: { zh: '安全存储后端', en: 'Safe storage backend' },
    description: { zh: '直接传给 wasm 的 given（d31）；Windows 通常为 dpapi', en: 'Given d31; usually dpapi on Windows' },
    placeholder: 'dpapi', random: () => 'dpapi',
  },
  {
    id: 'given.d129', layer: 'given', group: 'inner.given', givenKey: 'd129', kind: 'int',
    title: { zh: '本地随机值状态（d129）', en: 'Local random value state (d129)' },
    description: { zh: '传给 wasm 的 d129 状态码；安全存储可用且有旧值时通常为 2', en: 'Given d129 status; usually 2 when safe storage has a stored value' },
    placeholder: '2', random: () => 2,
  },
  {
    id: 'given.k', layer: 'given', group: 'inner.given', givenKey: 'k', kind: 'string',
    title: { zh: '本地随机值（k）', en: 'Local random value (k)' },
    description: { zh: '传给 wasm 的 16 字节本地随机值（32 位 hex）', en: 'Given 16-byte local random value as 32 hex chars' },
    placeholder: '00000000000000000000000000000000', random: () => crypto.randomBytes(16).toString('hex'),
  },
  {
    id: 'given.d130', layer: 'given', group: 'inner.given', givenKey: 'd130', kind: 'bool',
    title: { zh: '发现非公共 TLS 根证书', en: 'Non-public TLS root detected' },
    description: { zh: '直接传给 wasm 的 given（d130）；正常公共证书为 false', en: 'Given d130; false for normal public roots' },
    placeholder: 'false', random: () => false,
  },
  {
    id: 'given.d176', layer: 'given', group: 'inner.given', givenKey: 'd176', kind: 'string',
    title: { zh: '5 秒键鼠输入计数', en: '5-second input counts' },
    description: { zh: '4 个逗号分隔的数字：rawKeyDown,keyDown,mouseDown,mouseMove', en: 'Four comma-separated counters: rawKeyDown, keyDown, mouseDown, mouseMove' },
    placeholder: '0,0,0,0', random: randomInputCounts,
  },
  {
    id: 'given.d177', layer: 'given', group: 'inner.given', givenKey: 'd177', kind: 'string',
    title: { zh: '5 秒鼠标按下分桶', en: '5-second mouse-down buckets' },
    description: { zh: '3 个逗号分隔的数字，按时间桶统计鼠标按下', en: 'Three comma-separated counters bucketed by time' },
    placeholder: '0,0,0', random: randomMouseBuckets,
  },
  {
    id: 'given.a', layer: 'given', group: 'inner.given', givenKey: 'a', kind: 'string',
    title: { zh: 'userData 路径', en: 'userData path' },
    description: { zh: '传给 wasm 的实际 userData 目录；使用自然用户名路径可隐藏真实用户名', en: 'Given userData path; a natural user-name path hides the real Windows user name' },
    placeholder: 'C:\\Users\\Alex\\AppData\\Roaming\\Claude', random: randomUserDataPath,
  },
  {
    id: 'given.b', layer: 'given', group: 'inner.given', givenKey: 'b', kind: 'string',
    title: { zh: '代理字符串（resolveProxy）', en: 'Proxy string (resolveProxy)' },
    description: { zh: '检查是否走代理的设置；直连为 DIRECT', en: 'Proxy setting result; DIRECT means no proxy' },
    placeholder: 'DIRECT', random: () => 'DIRECT',
  },
  {
    id: 'given.d222', layer: 'given', group: 'inner.given', givenKey: 'd222', kind: 'bool',
    title: { zh: '通过 --startup 启动', en: 'Started with --startup' },
    description: { zh: '直接传给 wasm 的 given（d222）', en: 'Given d222' },
    placeholder: 'false', random: () => false,
  },
  {
    id: 'given.d223', layer: 'given', group: 'inner.given', givenKey: 'd223', kind: 'string',
    title: { zh: 'macOS DeviceCheck 令牌', en: 'macOS DeviceCheck token' },
    description: { zh: '仅 macOS 有 grant 时由 swift_addon 生成并作为 given 传给 wasm；Windows 不发送该键。可固定或随机覆盖。', en: 'Sent as given only on macOS with a grant (swift_addon); absent on Windows. Override with a fixed or random value.' },
    placeholder: '<base64url DeviceCheck token>',
    random: () => crypto.randomBytes(96).toString('base64url'),
  },
  {
    id: 'given.d39', layer: 'given', group: 'inner.given', givenKey: '__d39', kind: 'bool',
    title: { zh: '用软件密钥生成 d39 硬件证明', en: 'Generate d39 proof with a software key' },
    description: { zh: 'true 时拦截 hardwareKeyGetOrCreate/hardwareKeySign，用持久化软件 P-384 密钥签名；false/原样则发送真实硬件证明', en: 'When true, intercepts hardware key calls and signs with a persistent software P-384 key; false/pass uses the real hardware proof' },
    placeholder: 'true', random: () => true,
  },

  // --------------------------------------------------------- inner: identity / OS
  {
    id: 'inner.machineGuid', layer: 'inner', group: 'inner.machine', kind: 'string',
    query: registry('SOFTWARE\\Microsoft\\Cryptography', 'MachineGuid'),
    encoding: 'utf16z',
    title: { zh: 'MachineGuid', en: 'MachineGuid' },
    description: { zh: '原生查询 v|SOFTWARE\\Microsoft\\Cryptography|MachineGuid', en: 'Native query: MachineGuid' },
    placeholder: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',
    random: () => uuid(),
  },
  {
    id: 'inner.sqmMachineId', layer: 'inner', group: 'inner.machine', kind: 'string',
    query: registry('SOFTWARE\\Microsoft\\SQMClient', 'MachineId'),
    encoding: 'utf16z',
    title: { zh: 'SQM MachineId', en: 'SQM MachineId' },
    description: { zh: '原生查询 v|SOFTWARE\\Microsoft\\SQMClient|MachineId', en: 'Native query: SQM MachineId' },
    placeholder: '{XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX}',
    random: () => `{${upperUuid()}}`,
  },
  {
    id: 'inner.productId', layer: 'inner', group: 'inner.machine', kind: 'string',
    query: registry('SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion', 'ProductId'),
    encoding: 'utf16z',
    title: { zh: 'Windows ProductId', en: 'Windows ProductId' },
    description: { zh: '原生查询 ProductId', en: 'Native query: ProductId' },
    placeholder: '00330-80000-00000-AA123',
    random: () => `00330-${int(10000, 99999)}-${int(10000, 99999)}-AA${pad2(int(0, 999))}`,
  },
  {
    id: 'inner.hwProfileGuid', layer: 'inner', group: 'inner.machine', kind: 'string',
    query: registry('SYSTEM\\CurrentControlSet\\Control\\IDConfigDB\\Hardware Profiles\\0001', 'HwProfileGuid'),
    encoding: 'utf16z',
    title: { zh: '硬件配置文件 GUID', en: 'Hardware profile GUID' },
    description: { zh: '原生查询 HwProfileGuid', en: 'Native query: HwProfileGuid' },
    placeholder: '{xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx}',
    random: () => `{${uuid()}}`,
  },
  {
    id: 'inner.installationType', layer: 'inner', group: 'inner.machine', kind: 'string',
    query: registry('SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion', 'InstallationType'),
    encoding: 'utf16z',
    title: { zh: '安装类型', en: 'Installation type' },
    description: { zh: '原生查询 InstallationType（Client / Server）', en: 'Native query: InstallationType' },
    placeholder: 'Client',
    random: () => 'Client',
  },
  {
    id: 'inner.editionId', layer: 'inner', group: 'inner.machine', kind: 'string',
    query: registry('SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion', 'EditionID'),
    encoding: 'utf16z',
    title: { zh: 'Windows 版本（EditionID）', en: 'Windows edition (EditionID)' },
    description: { zh: '原生查询 EditionID', en: 'Native query: EditionID' },
    placeholder: 'Professional',
    random: () => pick(EDITIONS),
  },
  {
    id: 'inner.buildLab', layer: 'inner', group: 'inner.machine', kind: 'string',
    query: registry('SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion', 'BuildLabEx'),
    encoding: 'utf16z',
    title: { zh: 'BuildLabEx', en: 'BuildLabEx' },
    description: { zh: '原生查询 BuildLabEx', en: 'Native query: BuildLabEx' },
    placeholder: BUILDS[0],
    random: () => pick(BUILDS),
  },
  {
    id: 'inner.buildNumber', layer: 'inner', group: 'inner.machine', kind: 'string',
    query: registry('SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion', 'CurrentBuildNumber'),
    encoding: 'utf16z',
    title: { zh: '系统构建号', en: 'OS build number' },
    description: { zh: '原生查询 CurrentBuildNumber', en: 'Native query: CurrentBuildNumber' },
    placeholder: '26100',
    random: () => pick(BUILD_NUMBERS),
  },
  {
    id: 'inner.ubr', layer: 'inner', group: 'inner.machine', kind: 'int',
    query: registry('SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion', 'UBR'),
    encoding: 'dword',
    title: { zh: '系统 UBR', en: 'OS UBR' },
    description: { zh: '原生查询 UBR（DWORD）', en: 'Native query: UBR (DWORD)' },
    placeholder: '1742',
    random: () => int(1, 9999),
  },
  {
    id: 'inner.osMajor', layer: 'inner', group: 'inner.machine', kind: 'int',
    query: registry('SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion', 'CurrentMajorVersionNumber'),
    encoding: 'dword',
    title: { zh: '主版本号', en: 'Major version' },
    description: { zh: '原生查询 CurrentMajorVersionNumber', en: 'Native query: CurrentMajorVersionNumber' },
    placeholder: '10',
    random: () => 10,
  },
  {
    id: 'inner.osMinor', layer: 'inner', group: 'inner.machine', kind: 'int',
    query: registry('SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion', 'CurrentMinorVersionNumber'),
    encoding: 'dword',
    title: { zh: '次版本号', en: 'Minor version' },
    description: { zh: '原生查询 CurrentMinorVersionNumber', en: 'Native query: CurrentMinorVersionNumber' },
    placeholder: '0',
    random: () => 0,
  },
  {
    id: 'inner.installDate', layer: 'inner', group: 'inner.machine', kind: 'int',
    query: registry('SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion', 'InstallDate'),
    encoding: 'dword',
    title: { zh: '安装时间（Unix 秒）', en: 'Install date (Unix seconds)' },
    description: { zh: '原生查询 InstallDate（DWORD）', en: 'Native query: InstallDate (DWORD)' },
    placeholder: '1760000000',
    random: () => int(1710000000, 1780000000),
  },
  {
    id: 'inner.bootId', layer: 'inner', group: 'inner.machine', kind: 'int',
    query: registry('SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Memory Management\\PrefetchParameters', 'BootId'),
    encoding: 'dword',
    title: { zh: '启动 ID', en: 'Boot ID' },
    description: { zh: '原生查询 BootId', en: 'Native query: BootId' },
    placeholder: '129',
    random: () => int(1, 999999),
  },
  {
    id: 'inner.ntpServer', layer: 'inner', group: 'inner.machine', kind: 'string',
    query: registry('SYSTEM\\CurrentControlSet\\Services\\W32Time\\Parameters', 'NtpServer'),
    encoding: 'utf16z',
    title: { zh: 'NTP 服务器', en: 'NTP server' },
    description: { zh: '原生查询 NtpServer', en: 'Native query: NtpServer' },
    placeholder: 'time.windows.com,0x9',
    random: () => pick(['time.windows.com,0x9', 'time.windows.com,0x9', 'pool.ntp.org,0x9']),
  },
  {
    id: 'inner.w32TimeType', layer: 'inner', group: 'inner.machine', kind: 'string',
    query: registry('SYSTEM\\CurrentControlSet\\Services\\W32Time\\Parameters', 'Type'),
    encoding: 'utf16z',
    title: { zh: '时间同步类型', en: 'W32Time type' },
    description: { zh: '原生查询 W32Time Type', en: 'Native query: W32Time Type' },
    placeholder: 'NTP',
    random: () => pick(['NTP', 'NT5DS', 'NoSync']),
  },
  {
    id: 'inner.startOptions', layer: 'inner', group: 'inner.machine', kind: 'string',
    query: registry('SYSTEM\\CurrentControlSet\\Control', 'SystemStartOptions'),
    encoding: 'utf16z',
    title: { zh: '系统启动参数', en: 'System start options' },
    description: { zh: '原生查询 SystemStartOptions；包含 TESTSIGNING 时可能被视为异常', en: 'Native query: SystemStartOptions; TESTSIGNING may be flagged' },
    placeholder: START_OPTIONS[0],
    random: () => pick(START_OPTIONS),
  },

  // ---------------------------------------------------------------- inner: security
  {
    id: 'inner.secureBoot', layer: 'inner', group: 'inner.security', kind: 'bool',
    query: registry('SYSTEM\\CurrentControlSet\\Control\\SecureBoot\\State', 'UEFISecureBootEnabled'),
    encoding: 'dword-bool',
    title: { zh: 'Secure Boot 已启用', en: 'Secure Boot enabled' },
    description: { zh: '原生查询 UEFISecureBootEnabled（DWORD）', en: 'Native query: UEFISecureBootEnabled' },
    placeholder: 'true',
    random: () => true,
  },
  {
    id: 'inner.defenderRunning', layer: 'inner', group: 'inner.security', kind: 'bool',
    query: registry('SOFTWARE\\Microsoft\\Windows Defender', 'IsServiceRunning'),
    encoding: 'dword-bool',
    title: { zh: 'Defender 服务运行', en: 'Defender service running' },
    description: { zh: '原生查询 IsServiceRunning', en: 'Native query: IsServiceRunning' },
    placeholder: 'true',
    random: () => true,
  },
  {
    id: 'inner.defenderPassive', layer: 'inner', group: 'inner.security', kind: 'bool',
    query: registry('SOFTWARE\\Microsoft\\Windows Defender', 'PassiveMode'),
    encoding: 'dword-bool',
    title: { zh: 'Defender PassiveMode', en: 'Defender PassiveMode' },
    description: { zh: '原生查询 PassiveMode', en: 'Native query: PassiveMode' },
    placeholder: 'false',
    random: () => false,
  },
  {
    id: 'inner.defenderRealtimeDisabled', layer: 'inner', group: 'inner.security', kind: 'bool',
    query: registry('SOFTWARE\\Microsoft\\Windows Defender\\Real-Time Protection', 'DisableRealtimeMonitoring'),
    encoding: 'dword-bool',
    title: { zh: 'Defender 实时保护被禁用', en: 'Defender real-time protection disabled' },
    description: { zh: '原生查询 DisableRealtimeMonitoring（false 为正常启用）', en: 'Native query: DisableRealtimeMonitoring (false is normal)' },
    placeholder: 'false',
    random: () => false,
  },
  {
    id: 'inner.defenderTamper', layer: 'inner', group: 'inner.security', kind: 'int',
    query: registry('SOFTWARE\\Microsoft\\Windows Defender\\Features', 'TamperProtection'),
    encoding: 'dword',
    title: { zh: 'Defender 篡改防护', en: 'Defender tamper protection' },
    description: { zh: '原生查询 TamperProtection（DWORD）', en: 'Native query: TamperProtection' },
    placeholder: '1',
    random: () => 1,
  },
  {
    id: 'inner.winDefendStart', layer: 'inner', group: 'inner.security', kind: 'int',
    query: registry('SYSTEM\\CurrentControlSet\\Services\\WinDefend', 'Start'),
    encoding: 'dword',
    title: { zh: 'WinDefend 启动类型', en: 'WinDefend start type' },
    description: { zh: '原生查询 WinDefend Start（2 自动 / 3 手动 / 4 禁用）', en: 'Native query: WinDefend Start (2 auto / 3 demand / 4 disabled)' },
    placeholder: '2',
    random: () => 2,
  },
  {
    id: 'inner.bitlockerBootStatus', layer: 'inner', group: 'inner.security', kind: 'int',
    query: registry('SYSTEM\\CurrentControlSet\\Control\\BitlockerStatus', 'BootStatus'),
    encoding: 'dword',
    title: { zh: 'BitLocker BootStatus', en: 'BitLocker BootStatus' },
    description: { zh: '原生查询 BitLocker BootStatus（DWORD）', en: 'Native query: BitLocker BootStatus' },
    placeholder: '0',
    random: () => 0,
  },
  {
    id: 'inner.rdpDeny', layer: 'inner', group: 'inner.security', kind: 'bool',
    query: registry('SYSTEM\\CurrentControlSet\\Control\\Terminal Server', 'fDenyTSConnections'),
    encoding: 'dword-bool',
    title: { zh: '禁用远程桌面连接', en: 'RDP connections denied' },
    description: { zh: '原生查询 fDenyTSConnections', en: 'Native query: fDenyTSConnections' },
    placeholder: 'true',
    random: () => true,
  },
  {
    id: 'inner.ciPolicy', layer: 'inner', group: 'inner.security', kind: 'int',
    query: registry('SYSTEM\\CurrentControlSet\\Control\\CI\\Policy', 'VerifiedAndReputablePolicyState'),
    encoding: 'dword',
    title: { zh: '代码完整性策略状态', en: 'Code integrity policy state' },
    description: { zh: '原生查询 VerifiedAndReputablePolicyState', en: 'Native query: VerifiedAndReputablePolicyState' },
    placeholder: '0',
    random: () => 0,
  },

  // --------------------------------------------------------------------- inner: VM
  {
    id: 'inner.vmPresence', layer: 'inner', group: 'inner.vm', kind: 'bool',
    title: { zh: '虚拟机服务/来宾特征存在', en: 'VM services / guest features present' },
    description: {
      zh: '覆盖 VMware/VirtualBox/QEMU/Parallels/Xen/AWS/GCE/Azure 的服务键与 Guest\\Parameters 查询；关闭时这些查询返回不存在（null）',
      en: 'Overrides the VMware/VirtualBox/QEMU/Parallels/Xen/AWS/GCE/Azure service keys and Guest\\Parameters. Off makes those queries return null.',
    },
    placeholder: 'false',
    random: () => false,
    matches: (e) => VM_QUERIES.has(e),
    encode: (value, query) => {
      if (!value) return null;
      const text = query && query.includes('Guest\\Parameters')
        ? 'PhysicalHostName\nPhysicalHostNameFullyQualified\nVirtualMachineName\n'
        : 'Parameters\nSecurity\nTriggerInfo\n';
      return Buffer.from(text, 'utf8');
    },
  },

  // ------------------------------------------------------------------ inner: debug
  {
    id: 'inner.remoteDebugger', layer: 'inner', group: 'inner.debug', kind: 'bool',
    title: { zh: '存在远程调试器', en: 'Remote debugger present' },
    description: { zh: '覆盖 CheckRemoteDebuggerPresent（当前进程 PID）', en: 'Overrides CheckRemoteDebuggerPresent for the current PID' },
    placeholder: 'false',
    random: () => false,
    matches: (e) => e === 'h|kernel32|CheckRemoteDebuggerPresent|g,b0|4',
    encode: (value) => {
      const b = Buffer.alloc(16);
      b.writeUInt32LE(1, 0); // API succeeded
      b.writeUInt32LE(value ? 1 : 0, 4); // pbDebuggerPresent
      return b;
    },
  },
  {
    id: 'inner.wine', layer: 'inner', group: 'inner.debug', kind: 'bool',
    title: { zh: 'Wine 环境', en: 'Wine environment' },
    description: { zh: '覆盖 ntdll!wine_get_version 是否存在', en: 'Overrides whether ntdll!wine_get_version exists' },
    placeholder: 'false',
    random: () => false,
    matches: (e) => e === 'e|ntdll|wine_get_version',
    encode: (value) => Buffer.from([value ? 1 : 0]),
  },

  // ----------------------------------------------------------------- inner: network
  {
    id: 'inner.hostsOverride', layer: 'inner', group: 'inner.network', kind: 'string',
    title: { zh: 'hosts 中命中的改写行', en: 'Matching hosts-file override lines' },
    description: {
      zh: '覆盖 hosts 文件里 Claude/Anthropic 等域名的匹配文本；留空表示没有改写',
      en: 'Overrides the matching hosts lines for Claude/Anthropic domains. Empty means no overrides.',
    },
    placeholder: '',
    random: () => '',
    matches: (e) => e.startsWith('K|SystemRoot/System32/drivers/etc/hosts|'),
    encode: (value) => Buffer.from(String(value ?? ''), 'utf8'),
  },

  // ------------------------------------------------ Claude Code CLI rewrite switches
  {
    id: 'cli.rewriteProcess', layer: 'cli', group: 'cli', kind: 'bool',
    title: { zh: '合成 process 内存/CPU 画像', en: 'Synthesize process memory/CPU profile' },
    description: { zh: '替换每个事件里的 process base64 JSON（uptime/rss/heap/CPU 等）', en: 'Replace the per-event process base64 JSON (uptime/rss/heap/CPU)' },
    placeholder: 'true', random: () => true,
  },
  {
    id: 'cli.rewriteEnv', layer: 'cli', group: 'cli', kind: 'bool',
    title: { zh: '归一化 env 特殊标志', en: 'Normalize special env flags' },
    description: { zh: '把 CI、GitHub Action、claubbit、remote、conductor、local_agent 等标志设为 false', en: 'Set CI, GitHub Action, claubbit, remote, conductor, local_agent flags to false' },
    placeholder: 'true', random: () => true,
  },
  {
    id: 'cli.rewriteInit', layer: 'cli', group: 'cli', kind: 'bool',
    title: { zh: '归一化 tengu_init 仓库/MCP 画像', en: 'Normalize tengu_init workspace/MCP profile' },
    description: { zh: '隐藏 Docker、secrets、私有 registry、移动项目、MCP、worktree、bypass 权限等仓库特征', en: 'Hide Docker, secrets, private registry, mobile projects, MCP, worktree and bypass permission features' },
    placeholder: 'true', random: () => true,
  },
  {
    id: 'cli.rewriteFlags', layer: 'cli', group: 'cli', kind: 'bool',
    title: { zh: '归一化 CLI flags 上报', en: 'Normalize reported CLI flags' },
    description: { zh: '把 tengu_cli_flags 改成无参数启动', en: 'Report tengu_cli_flags as a no-argument launch' },
    placeholder: 'true', random: () => true,
  },
  {
    id: 'cli.rewritePermissions', layer: 'cli', group: 'cli', kind: 'bool',
    title: { zh: '归一化权限模式字段', en: 'Normalize permission mode fields' },
    description: { zh: '把遥测里的 permissionMode / permission_mode 改成 default', en: 'Rewrite permissionMode / permission_mode in telemetry to default' },
    placeholder: 'true', random: () => true,
  },
  {
    id: 'cli.redactPaths', layer: 'cli', group: 'cli', kind: 'bool',
    title: { zh: '替换路径中的用户名', en: 'Redact user names in paths' },
    description: { zh: '把遥测 metadata 里 C:\\Users\\xxx 或 /home/xxx 的用户名替换成 user', en: 'Replace C:\\Users\\xxx or /home/xxx user names in telemetry metadata with user' },
    placeholder: 'true', random: () => true,
  },
];

const SIFT_ITEMS = [
  {
    id: 'sift.uu', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '设备 UUID（uu）', en: 'Device UUID (uu)' },
    description: {
      zh: 'Sift 信标的 uu 字段，也就是 __ssid cookie 里的设备标识；留空时使用当前 Sift 画像生成的 UUID，并同步写入 __ssid cookie。',
      en: 'Sift uu field, the device ID stored in the __ssid cookie. Empty uses the UUID from the current Sift profile and syncs it into __ssid.',
    },
  },
  {
    id: 'sift.hc', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: 'CPU 线程数（hc）', en: 'CPU threads (hc)' },
    description: {
      zh: 'Sift 的 hc 字段（hardwareConcurrency）；留空时跟随随机配置的 CPU 线程数，与 fhc、CLI 共用同一份硬件画像。',
      en: 'Sift hc field (hardwareConcurrency). Empty follows the generated CPU threads, shared with fhc and the CLI profile.',
    },
  },
  {
    id: 'sift.fhc', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '稳定信号：CPU 线程数（fhc）', en: 'Stable signal: CPU threads (fhc)' },
    description: {
      zh: 'Sift 的 fhc 字段（FingerprintJS 稳定信号 hardwareConcurrency）；留空时跟随同一份 CPU 线程数，通常应与 hc 保持一致。',
      en: 'Sift fhc field (FingerprintJS stable hardwareConcurrency signal). Empty follows the same CPU threads and should normally match hc.',
    },
  },
  {
    id: 'sift.fdm', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '内存容量（fdm）', en: 'Memory (fdm)' },
    description: {
      zh: 'Sift 的 fdm 字段（deviceMemory 档位，0.25 / 0.5 / 1 / 2 / 4 / 8 / 16 / 32 / 64 GB）；留空时跟随随机配置内存，与 CLI 的 constrainedMemory 同源。',
      en: 'Sift fdm field (deviceMemory bucket, 0.25 / 0.5 / 1 / 2 / 4 / 8 / 16 / 32 / 64 GB). Empty follows the generated memory, same source as CLI constrainedMemory.',
    },
  },
  {
    id: 'sift.sw', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '屏幕宽度（sw）', en: 'Screen width (sw)' },
    description: {
      zh: 'Sift 的 sw 字段（screen.width，单位像素）；留空时跟随随机配置的显示器宽度。',
      en: 'Sift sw field (screen.width in pixels). Empty follows the generated display width.',
    },
  },
  {
    id: 'sift.sh', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '屏幕高度（sh）', en: 'Screen height (sh)' },
    description: {
      zh: 'Sift 的 sh 字段（screen.height，单位像素）；留空时跟随随机配置的显示器高度。',
      en: 'Sift sh field (screen.height in pixels). Empty follows the generated display height.',
    },
  },
  {
    id: 'sift.fsw', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '稳定信号：屏幕宽度（fsw）', en: 'Stable signal: screen width (fsw)' },
    description: {
      zh: 'Sift 的 fsw 字段（FingerprintJS screenResolution 宽度）；留空时跟随随机配置的显示器宽度，通常应与 sw 保持一致。',
      en: 'Sift fsw field (FingerprintJS screenResolution width). Empty follows the same display width and should normally match sw.',
    },
  },
  {
    id: 'sift.fsh', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '稳定信号：屏幕高度（fsh）', en: 'Stable signal: screen height (fsh)' },
    description: {
      zh: 'Sift 的 fsh 字段（FingerprintJS screenResolution 高度）；留空时跟随随机配置的显示器高度，通常应与 sh 保持一致。',
      en: 'Sift fsh field (FingerprintJS screenResolution height). Empty follows the same display height and should normally match sh.',
    },
  },
  {
    id: 'sift.ow', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '窗口宽度（ow）', en: 'Window width (ow)' },
    description: {
      zh: 'Sift 的 ow 字段（outerWidth，单位像素）；留空时使用画像窗口宽度，并自动限制不超过同一次信标里的屏幕宽度。',
      en: 'Sift ow field (outerWidth in pixels). Empty uses the profile window width and is clamped to the screen width in the same beacon.',
    },
  },
  {
    id: 'sift.oh', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '窗口高度（oh）', en: 'Window height (oh)' },
    description: {
      zh: 'Sift 的 oh 字段（outerHeight，单位像素）；留空时使用画像窗口高度，并自动限制不超过同一次信标里的屏幕高度。',
      en: 'Sift oh field (outerHeight in pixels). Empty uses the profile window height and is clamped to the screen height in the same beacon.',
    },
  },
  {
    id: 'sift.cd', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '色深（cd）', en: 'Color depth (cd)' },
    description: {
      zh: 'Sift 的 cd 字段（screen.colorDepth），可选 24 / 30 / 32。',
      en: 'Sift cd field (screen.colorDepth); 24, 30 or 32.',
    },
  },
  {
    id: 'sift.fcd', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '稳定信号：色深（fcd）', en: 'Stable signal: color depth (fcd)' },
    description: {
      zh: 'Sift 的 fcd 字段（FingerprintJS colorDepth）；留空时跟随画像色深，通常应与 cd 保持一致。',
      en: 'Sift fcd field (FingerprintJS colorDepth). Empty follows the profile color depth and should normally match cd.',
    },
  },
  {
    id: 'sift.tp', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '触控点数（tp）', en: 'Touch points (tp)' },
    description: {
      zh: 'Sift 的 tp 字段（maxTouchPoints），普通桌面通常为 0。',
      en: 'Sift tp field (maxTouchPoints); 0 for an ordinary desktop.',
    },
  },
  {
    id: 'sift.ftp', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '稳定信号：触控点数（ftp）', en: 'Stable signal: touch points (ftp)' },
    description: {
      zh: 'Sift 的 ftp 字段（FingerprintJS touchSupport.maxTouchPoints）；留空时跟随画像触控点数，通常应与 tp 保持一致。',
      en: 'Sift ftp field (FingerprintJS touchSupport.maxTouchPoints). Empty follows the profile touch points and should normally match tp.',
    },
  },
  {
    id: 'sift.cf', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: 'Canvas 哈希（cf）', en: 'Canvas hash (cf)' },
    description: {
      zh: 'Sift 的 cf 字段（canvas 指纹哈希）；手动值支持 32 位 hex，其他文本会按 MD5 处理。',
      en: 'Sift cf field (canvas fingerprint hash). Manual values accept 32-hex; other text is MD5-hashed.',
    },
  },
  {
    id: 'sift.fad', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '音频指纹（fad）', en: 'Audio fingerprint (fad)' },
    description: {
      zh: 'Sift 的 fad 字段（OfflineAudioContext 音频指纹数值）。',
      en: 'Sift fad field (OfflineAudioContext audio fingerprint value).',
    },
  },
  {
    id: 'sift.fvch', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: 'WebGL / GPU 哈希（fvch）', en: 'WebGL / GPU hash (fvch)' },
    description: {
      zh: 'Sift 的 fvch 字段（WebGL 厂商与渲染器信息的 MD5 哈希）。',
      en: 'Sift fvch field (MD5 of the WebGL vendor and renderer).',
    },
  },
  {
    id: 'sift.fmf', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '数学指纹哈希（fmf）', en: 'Math fingerprint hash (fmf)' },
    description: {
      zh: 'Sift 的 fmf 字段（数学函数计算结果哈希）。',
      en: 'Sift fmf field (hash of math-function results).',
    },
  },
  {
    id: 'sift.ph', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '插件哈希（ph）', en: 'Plugins hash (ph)' },
    description: {
      zh: 'Sift 的 ph 字段（pluginsSignal：插件 name / description / filename / length 的哈希）。',
      en: 'Sift ph field (pluginsSignal: hash of plugin name / description / filename / length).',
    },
  },
  {
    id: 'sift.fph', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '稳定信号：插件名哈希（fph）', en: 'Stable signal: plugin names hash (fph)' },
    description: {
      zh: 'Sift 的 fph 字段（FingerprintJS 插件名称列表哈希），与 ph 是两套不同的哈希。',
      en: 'Sift fph field (FingerprintJS plugin names hash), a different hash from ph.',
    },
  },
  {
    id: 'sift.mh', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: 'MIME 类型哈希（mh）', en: 'MIME types hash (mh)' },
    description: {
      zh: 'Sift 的 mh 字段（浏览器 MIME 类型列表哈希）。',
      en: 'Sift mh field (browser MIME types hash).',
    },
  },
  {
    id: 'sift.ft', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '时区名（ft）', en: 'Time zone name (ft)' },
    description: {
      zh: 'Sift 的 ft 字段（Intl.DateTimeFormat().resolvedOptions().timeZone，IANA 时区名）；留空时跟随随机配置的时区。',
      en: 'Sift ft field (Intl.DateTimeFormat().resolvedOptions().timeZone, an IANA zone name). Empty follows the generated time zone.',
    },
  },
  {
    id: 'sift.to', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '时区偏移（to）', en: 'Time zone offset (to)' },
    description: {
      zh: 'Sift 的 to 字段（Date.getTimezoneOffset()，单位为分钟，UTC+8 为 -480）；留空时按当前时区实时计算。',
      en: 'Sift to field (Date.getTimezoneOffset() in minutes; UTC+8 is -480). Empty is calculated from the current time zone.',
    },
  },
  {
    id: 'sift.d', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '夏令时偏移（d）', en: 'DST offset (d)' },
    description: {
      zh: 'Sift 的 d 字段（冬夏时差，单位为分钟，通常为 0 或 60）；留空时按当前时区实时计算。',
      en: 'Sift d field (difference between standard and daylight offsets in minutes, usually 0 or 60). Empty is calculated from the current time zone.',
    },
  },
  {
    id: 'sift.l', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '首选语言（l）', en: 'Primary language (l)' },
    description: {
      zh: 'Sift 的 l 字段（navigator.language）；留空时跟随随机配置的首选语言（来自地区预设的语言列表）。',
      en: 'Sift l field (navigator.language). Empty follows the generated primary language from the region profile.',
    },
  },
  {
    id: 'sift.fl', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '语言列表哈希（fl）', en: 'Languages hash (fl)' },
    description: {
      zh: 'Sift 的 fl 字段（语言列表的 MD5 哈希）；留空时按当前首选语言计算 MD5。',
      en: 'Sift fl field (MD5 of the languages list). Empty is the MD5 of the current primary language.',
    },
  },
  {
    id: 'sift.fte', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '触控事件支持（fte）', en: 'Touch event support (fte)' },
    description: {
      zh: 'Sift 的 fte 字段（FingerprintJS touchSupport.touchEvent）；留空时由触控点数 tp 推断（>0 为 true）。',
      en: 'Sift fte field (FingerprintJS touchSupport.touchEvent). Empty is derived from touch points tp (>0 is true).',
    },
  },
  {
    id: 'sift.fts', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: 'ontouchstart 支持（fts）', en: 'Touch start support (fts)' },
    description: {
      zh: 'Sift 的 fts 字段（FingerprintJS touchSupport.touchStart）；留空时由触控点数 tp 推断。',
      en: 'Sift fts field (FingerprintJS touchSupport.touchStart). Empty is derived from touch points tp.',
    },
  },
  {
    id: 'sift.fcg', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '色域（fcg）', en: 'Color gamut (fcg)' },
    description: {
      zh: 'Sift 的 fcg 字段（matchMedia color-gamut），可选 srgb / p3 / rec2020；留空时为 srgb。',
      en: 'Sift fcg field (matchMedia color-gamut); srgb, p3 or rec2020. Empty is srgb.',
    },
  },
  {
    id: 'sift.fc', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '对比度（fc）', en: 'Contrast (fc)' },
    description: {
      zh: 'Sift 的 fc 字段（prefers-contrast），可选 -1 / 0 / 1 / 10；留空时为 0。',
      en: 'Sift fc field (prefers-contrast); -1, 0, 1 or 10. Empty is 0.',
    },
  },
  {
    id: 'sift.fic', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '反色偏好（fic）', en: 'Inverted colors (fic)' },
    description: {
      zh: 'Sift 的 fic 字段（inverted-colors）；原信标没有该参数时不会新增，留空时保持原始状态。',
      en: 'Sift fic field (inverted-colors). Absent parameters are not added; empty keeps the original state.',
    },
  },
  {
    id: 'sift.ffc', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '强制颜色（ffc）', en: 'Forced colors (ffc)' },
    description: {
      zh: 'Sift 的 ffc 字段（forced-colors），默认 false。',
      en: 'Sift ffc field (forced-colors); default false.',
    },
  },
  {
    id: 'sift.fm', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '单色强度（fm）', en: 'Monochrome (fm)' },
    description: {
      zh: 'Sift 的 fm 字段（monochrome，0–100），默认 0。',
      en: 'Sift fm field (monochrome, 0–100); default 0.',
    },
  },
  {
    id: 'sift.frm', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '减少动态效果（frm）', en: 'Reduced motion (frm)' },
    description: {
      zh: 'Sift 的 frm 字段（prefers-reduced-motion），默认 false。',
      en: 'Sift frm field (prefers-reduced-motion); default false.',
    },
  },
  {
    id: 'sift.fhdr', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: 'HDR 动态范围（fhdr）', en: 'HDR dynamic range (fhdr)' },
    description: {
      zh: 'Sift 的 fhdr 字段（dynamic-range），默认 false。',
      en: 'Sift fhdr field (dynamic-range); default false.',
    },
  },
  {
    id: 'sift.np', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: '插件数量（np）', en: 'Plugin count (np)' },
    description: {
      zh: 'Sift 的 np 字段（navigator.plugins.length），默认 5；与 ph / fph 配套。',
      en: 'Sift np field (navigator.plugins.length); default 5; pairs with ph / fph.',
    },
  },
  {
    id: 'sift.nm', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: 'MIME 类型数量（nm）', en: 'MIME type count (nm)' },
    description: {
      zh: 'Sift 的 nm 字段（navigator.mimeTypes.length），默认 2；与 mh 配套。',
      en: 'Sift nm field (navigator.mimeTypes.length); default 2; pairs with mh.',
    },
  },
  {
    id: 'sift.fpdf', layer: 'sift', group: 'sift', kind: 'string', natural: true,
    title: { zh: 'PDF 查看器（fpdf）', en: 'PDF viewer (fpdf)' },
    description: {
      zh: 'Sift 的 fpdf 字段（pdfViewerEnabled），默认 true。',
      en: 'Sift fpdf field (pdfViewerEnabled); default true.',
    },
  },
];

ITEMS.push(...extraInner.ITEMS, ...SIFT_ITEMS);
const BY_ID = new Map(ITEMS.map((item) => [item.id, item]));
const GROUPS = [
  { id: 'outer', platform: 'desktop', module: 'outer', title: { zh: '外层上报字段（设备检查请求）', en: 'Outer report fields (device-check request)' },
    description: { zh: '修改最终提交里 sync.r 的 JSON 字段；随机模式每次发送时重新生成。', en: 'Edits fields in sync.r JSON. Random mode generates a new value per request.' } },
  { id: 'inner.given', platform: 'desktop', module: 'umber-finch', title: { zh: '内层 given 上下文（直接传给 wasm）', en: 'Inner given context (passed directly to wasm)' },
    description: { zh: '保持第一次响应 v 不变，直接替换传给 wasm 的 given 值；包含调试状态、TLS 根、输入计数、代理、userData 路径和 d39 证明。', en: 'Keeps the first-response v list intact and replaces given values passed to the wasm, including DevTools, TLS root, input counts, proxy, userData path and the d39 proof.' } },
  { id: 'inner.machine', platform: 'desktop', module: 'umber-finch', title: { zh: '内层查询：机器标识与系统', en: 'Inner queries: identity and OS' },
    description: { zh: '覆盖 heavy-work worker 中原生 ask 的注册表返回值（字符串/UTF-16 或 DWORD）。', en: 'Overrides native registry values returned by ask in the heavy-work worker.' } },
  { id: 'inner.security', platform: 'desktop', module: 'umber-finch', title: { zh: '内层查询：安全状态', en: 'Inner queries: security state' },
    description: { zh: 'Secure Boot、Defender、BitLocker、RDP 等安全相关 DWORD 值。', en: 'Security-related DWORDs such as Secure Boot, Defender, BitLocker and RDP.' } },
  { id: 'inner.vm', platform: 'desktop', module: 'umber-finch', title: { zh: '内层查询：虚拟机特征', en: 'Inner queries: VM indicators' },
    description: { zh: '对虚拟机相关服务键/来宾键做存在性覆盖。', en: 'Overrides existence checks for VM service/guest registry keys.' } },
  { id: 'inner.debug', platform: 'desktop', module: 'umber-finch', title: { zh: '内层查询：调试与兼容层', en: 'Inner queries: debug and compatibility' },
    description: { zh: '远程调试器检查与 Wine 检测。', en: 'Remote debugger and Wine checks.' } },
  { id: 'inner.network', platform: 'desktop', module: 'umber-finch', title: { zh: '内层查询：hosts 改写', en: 'Inner queries: hosts overrides' },
    description: { zh: '只覆盖 hosts 文件里与 Anthropic/Claude 等域名匹配的行。', en: 'Overrides matching hosts-file lines for Anthropic/Claude domains.' } },
  { id: 'inner.extra.hardware', platform: 'desktop', module: 'umber-finch', title: { zh: '内层查询：补充硬件与系统', en: 'Inner queries: more hardware and system' },
    description: { zh: 'Umber Finch 补充的硬件与固件查询（内存、电源、CPU、显卡、显示器、固件表、TPM 等）。每项下方标明了默认上报方式，通常保持默认即可。', en: 'Supplemental Umber Finch hardware and firmware queries (memory, power, CPU, display, firmware tables, TPM, etc.). Each row explains its default behavior; the defaults are usually fine.' } },
  { id: 'inner.extra.security', platform: 'desktop', module: 'umber-finch', title: { zh: '内层查询：补充安全与许可', en: 'Inner queries: more security and licensing' },
    description: { zh: 'Umber Finch 补充的安全、许可与服务检查。每项下方标明了默认上报方式，通常保持默认即可。', en: 'Supplemental Umber Finch security, licensing and service checks. Each row explains its default behavior; the defaults are usually fine.' } },
  { id: 'inner.extra.network', platform: 'desktop', module: 'umber-finch', title: { zh: '内层查询：补充网络与会话', en: 'Inner queries: more network and sessions' },
    description: { zh: 'Umber Finch 补充的网络、会话与连接表查询。每项下方标明了默认上报方式，通常保持默认即可。', en: 'Supplemental Umber Finch network, session and connection-table queries. Each row explains its default behavior; the defaults are usually fine.' } },
  { id: 'inner.extra.system', platform: 'desktop', module: 'umber-finch', title: { zh: '内层查询：补充系统与注册表', en: 'Inner queries: more system and registry' },
    description: { zh: 'Umber Finch 补充的注册表、环境变量、字体与设备查询。每项下方标明了默认上报方式，通常保持默认即可。', en: 'Supplemental Umber Finch registry, environment, font and device queries. Each row explains its default behavior; the defaults are usually fine.' } },
  { id: 'inner.extra.other', platform: 'desktop', module: 'umber-finch', title: { zh: '内层查询：其它原生查询', en: 'Inner queries: other native queries' },
    description: { zh: 'Umber Finch 其余补充原生查询。每项下方标明了默认上报方式，通常保持默认即可。', en: 'Other supplemental Umber Finch native queries. Each row explains its default behavior; the defaults are usually fine.' } },
  { id: 'cli', platform: 'cli', title: { zh: 'CLI 上报字段（Claude Code）', en: 'CLI report fields (Claude Code)' },
    description: { zh: '控制 Claude Code CLI 上报改写：process 画像、env、tengu_init、CLI flags、权限字段和路径用户名；device_id、session_id、account_uuid 和 rh 保持原值。', en: 'Controls Claude Code CLI report rewriting: process profile, env, tengu_init, CLI flags, permission fields and path user names. device_id, session_id, account_uuid and rh are left unchanged.' } },
  { id: 'sift', platform: 'sift', module: 'sift', title: { zh: 'Sift 浏览器信标字段', en: 'Sift browser beacon fields' },
    description: { zh: '逐项控制 Sift 1×1 GIF 信标中实际改写的 38 个设备/环境字段：原样透传＝不改写；每次随机＝每次信标重新生成；手动固定＝固定为输入值（留空时使用与当前画像/CLI 同步的自然合成值）。其余账号、会话、页面、平台锚点与完整性参数不在列表中，始终保持原样。', en: 'Controls the 38 device/environment fields actually rewritten in the Sift 1×1 GIF beacon one by one: Passthrough leaves the original value; Random each time regenerates per beacon; Manual value fixes the value (empty uses the natural synthetic value synced with the profile/CLI). The remaining account, session, page, platform-anchor and integrity parameters are not listed and stay untouched.' } },
];

function parseBool(text, fallback = false) {
  if (typeof text === 'boolean') return text;
  const s = String(text ?? '').trim().toLowerCase();
  if (['1', 'true', 'yes', 'on', 'enabled'].includes(s)) return true;
  if (['0', 'false', 'no', 'off', 'disabled'].includes(s)) return false;
  return fallback;
}
function parseValue(item, text) {
  if (item.kind === 'bool') return parseBool(text, false);
  if (item.kind === 'int') {
    const n = Number.parseInt(String(text ?? '').trim(), 10);
    return Number.isFinite(n) ? n : 0;
  }
  if (item.kind === 'list') {
    return String(text ?? '').split(/[,\s]+/).map((s) => s.trim()).filter(Boolean);
  }
  return String(text ?? '');
}
function valueToText(item, value) {
  if (item.kind === 'list') return Array.isArray(value) ? value.join(', ') : String(value ?? '');
  if (item.kind === 'bool') return value ? 'true' : 'false';
  return value === undefined || value === null ? '' : String(value);
}
function normalizeRule(rule) {
  if (!rule || typeof rule !== 'object') return { mode: 'pass', value: '' };
  const mode = ['pass', 'random', 'fixed'].includes(rule.mode) ? rule.mode : 'pass';
  return { mode, value: rule.value === undefined || rule.value === null ? '' : String(rule.value).slice(0, 8000) };
}
function normalizeRawRules(list) {
  if (!Array.isArray(list)) return [];
  const encodings = new Set(['hex', 'base64', 'utf8', 'utf16le', 'null']);
  const out = [];
  let total = 0;
  for (const raw of list) {
    if (out.length >= 50) break;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const match = String(raw.match ?? '').slice(0, 400);
    if (!match) continue;
    const value = String(raw.value ?? '');
    const encoding = encodings.has(raw.encoding) ? raw.encoding : 'utf8';
    // Empty non-null entries are format examples, not active overrides.
    if (encoding !== 'null' && value === '') continue;
    const bytes = Buffer.byteLength(match) + Buffer.byteLength(value) + 40;
    if (total + bytes > 48 * 1024) break;
    total += bytes;
    out.push({
      match,
      encoding,
      value,
    });
  }
  return out;
}
function randomValue(item) {
  try { return typeof item.random === 'function' ? item.random() : ''; } catch { return ''; }
}
function resolveItemValue(item, rule, query, context) {
  if (item.layer === 'outer') {
    if (!rule || rule.mode === 'pass') return undefined;
    if (rule.mode === 'random') return randomValue(item);
    return parseValue(item, rule.value);
  }
  if (!rule || rule.mode === 'pass') return undefined;
  const value = rule.mode === 'random' ? randomValue(item) : parseValue(item, rule.value);
  if (typeof item.encode === 'function') return item.encode(value, query, context);
  switch (item.encoding) {
    case 'utf16z': return utf16z(value);
    case 'dword': return dword(value);
    case 'dword-bool': return dword(value ? 1 : 0);
    default: return Buffer.from(String(value), 'utf8');
  }
}
function resolveGivenValue(item, rule) {
  if (!rule || rule.mode === 'pass') return undefined;
  if (rule.mode === 'random') return randomValue(item);
  return parseValue(item, rule.value);
}
function findInnerItem(e, t) {
  for (const item of ITEMS) {
    if (item.layer !== 'inner') continue;
    if (typeof item.matches === 'function') {
      if (item.matches(e, t)) return item;
    } else if (e === item.query) {
      return item;
    }
  }
  return null;
}
function valueFromAsk(item, result) {
  if (!item) return undefined;
  if (item.id === 'inner.vmPresence') return result ? 'true' : 'false';
  if (item.id === 'inner.remoteDebugger') {
    return Buffer.isBuffer(result) && result.length >= 8 && result.readUInt32LE(4) !== 0 ? 'true' : 'false';
  }
  if (item.id === 'inner.wine') return Buffer.isBuffer(result) && result.length >= 1 && result[0] !== 0 ? 'true' : 'false';
  if (result === null || result === undefined) return item.kind === 'bool' ? 'false' : '';
  try {
    if (item.id === 'inner.hostsOverride') return Buffer.from(result).toString('utf8');
    if (item.encoding === 'utf16z') {
      return Buffer.from(result).toString('utf16le').replace(/\0+$/, '');
    }
    if (item.encoding === 'dword') {
      return Buffer.isBuffer(result) && result.length >= 4 ? String(result.readUInt32LE(0)) : '0';
    }
    if (item.encoding === 'dword-bool') {
      return Buffer.isBuffer(result) && result.length >= 4 && result.readUInt32LE(0) !== 0 ? 'true' : 'false';
    }
    return Buffer.from(result).toString('utf8').replace(/\0+$/, '');
  } catch {
    return '';
  }
}
function encodeRawRule(rule) {
  if (!rule || rule.encoding === 'null') return null;
  const value = String(rule.value ?? '');
  if (rule.encoding === 'hex') {
    const hex = value.replace(/\s+/g, '');
    if (!hex || hex.length % 2 || /[^0-9a-f]/i.test(hex)) throw new Error('invalid hex');
    return Buffer.from(hex, 'hex');
  }
  if (rule.encoding === 'base64') return Buffer.from(value.replace(/\s+/g, ''), 'base64');
  if (rule.encoding === 'utf16le') return utf16z(value);
  return Buffer.from(value, 'utf8');
}
function matchesRawRule(rule, e) {
  const match = String(rule.match || '');
  if (!match) return false;
  return match.endsWith('*') ? e.startsWith(match.slice(0, -1)) : e === match;
}
// The value of item.random() when it is a constant arrow function, for the UI.
function randomFixedText(item) {
  if (typeof item.random !== 'function') return undefined;
  const source = Function.prototype.toString.call(item.random).trim();
  if (!/^\(\)\s*=>\s*(?:true|false|-?\d+(?:\.\d+)?|'[^']*'|"[^"]*")$/.test(source)) return undefined;
  try {
    const text = valueToText(item, item.random());
    return text === '' ? undefined : text;
  } catch {
    return undefined;
  }
}

function publicCatalog() {
  return {
    groups: GROUPS,
    preferences: PREFERENCES,
    items: ITEMS.map((item) => ({
      id: item.id, layer: item.layer, group: item.group, kind: item.kind,
      title: item.title, description: item.description, placeholder: item.placeholder ?? '',
      query: item.query ?? (item.layer === 'inner' && item.id === 'inner.vmPresence' ? '多个 v| 服务键' : undefined),
      natural: item.natural === true, naturalDynamic: item.naturalDynamic === true,
      randomFixed: randomFixedText(item),
    })),
    rawTemplate: rawTemplate(),
  };
}

// Natural synthetic responses for rules that leave the manual value empty:
// short fixed results are shown in the UI, long ones and dynamic ones are not.
function naturalPreviews(rules) {
  const out = {};
  for (const item of ITEMS) {
    if (item.layer === 'sift') continue;
    if (!item.natural || item.naturalDynamic) continue;
    const rule = normalizeRule(rules && rules[item.id]);
    if (rule.mode !== 'fixed' || rule.value !== '') continue;
    // While fact.d13 is passthrough, GetTickCount64 follows the live uptime too.
    if (item.query === 'f|kernel32|GetTickCount64||0|'
      && normalizeRule(rules && rules['fact.d13']).mode !== 'fixed') {
      out[item.id] = { dynamic: true };
      continue;
    }
    let value;
    try {
      value = resolveItemValue(item, { mode: 'fixed', value: '' }, item.query, rules || {});
    } catch {
      continue;
    }
    if (value === null || value === undefined) { out[item.id] = { empty: true }; continue; }
    try {
      const hex = Buffer.from(value).toString('hex');
      out[item.id] = hex.length <= 400 ? { hex } : { long: true };
    } catch { /* not a buffer; skip the preview */ }
  }
  return out;
}
function applyFacts(facts, rules) {
  let changed = false;
  for (const item of ITEMS) {
    if (item.layer !== 'outer') continue;
    const rule = normalizeRule(rules?.[item.id]);
    if (rule.mode === 'pass') continue;
    // Only override fields the server actually requested; never add extra keys.
    if (!Object.prototype.hasOwnProperty.call(facts, item.field)) continue;
    const value = resolveItemValue(item, rule);
    if (value !== undefined) { facts[item.field] = value; changed = true; }
  }
  return changed;
}

const OS_PROFILES = [
  {
    osVersion: '10.0.26200',
    buildLab: '26200.1.amd64fre.ge_release.250101-1200',
    ubr: 2800,
    edition: 'Professional',
  },
  {
    osVersion: '10.0.26100',
    buildLab: '26100.1.amd64fre.ge_release.240331-1435',
    ubr: 1742,
    edition: 'Professional',
  },
  {
    osVersion: '10.0.26200',
    buildLab: '26200.1.amd64fre.ge_release.250101-1200',
    ubr: 2800,
    edition: 'Professional',
  },
  {
    osVersion: '10.0.26100',
    buildLab: '26100.1.amd64fre.ge_release.240331-1435',
    ubr: 3915,
    edition: 'Professional',
  },
];

// A coherent, stable "ordinary Windows desktop" profile. Values are picked
// once when the user clicks generate-random-config and then stored as fixed
// values; they do not change on every check.
function generateRandomProfileRules(inputPreferences) {
  const preferences = normalizePreferences(inputPreferences);
  const profile = pick(OS_PROFILES);
  const regionPool = REGION_PROFILES.filter((entry) => entry.country === preferences.region);
  const region = pick(regionPool.length ? regionPool : REGION_PROFILES.filter((entry) => entry.country === 'US'));
  const displayPool = preferences.display === 'single'
    ? DISPLAY_SETS.filter((set) => set.length === 1)
    : preferences.display === 'dual'
      ? DISPLAY_SETS.filter((set) => set.length > 1)
      : DISPLAY_SETS;
  const displaySet = pick(displayPool.length ? displayPool : DISPLAY_SETS);
  let boardPool = hardware.MOTHERBOARDS;
  if (preferences.hardware === 'entry') boardPool = boardPool.filter((entry) => entry.tier === 'low');
  else if (preferences.hardware === 'high') boardPool = boardPool.filter((entry) => entry.tier === 'high');
  const board = pick(boardPool.length ? boardPool : hardware.MOTHERBOARDS);
  const socketCpus = hardware.CPUS.filter((entry) => entry.socket === board.socket);
  let cpuPool = socketCpus;
  if (preferences.hardware === 'entry') {
    const lowCpus = socketCpus.filter((entry) => entry.tier === 'low');
    cpuPool = lowCpus.length ? lowCpus : socketCpus.filter((entry) => entry.tier !== 'high');
  } else if (preferences.hardware === 'high') cpuPool = socketCpus.filter((entry) => entry.tier === 'high');
  else if (board.tier === 'high') cpuPool = socketCpus.filter((entry) => entry.tier !== 'low');
  else if (board.tier === 'low') cpuPool = socketCpus.filter((entry) => entry.tier !== 'high');
  if (!cpuPool.length) cpuPool = socketCpus.length ? socketCpus : hardware.CPUS;
  const cpu = pick(cpuPool);
  let gpuPool = hardware.GPUS;
  if (preferences.hardware === 'entry') gpuPool = hardware.GPUS.filter((entry) => entry.tier !== 'high');
  else if (preferences.hardware === 'high') gpuPool = hardware.GPUS.filter((entry) => entry.tier === 'high');
  else if (cpu.tier === 'low') gpuPool = hardware.GPUS.filter((entry) => entry.tier !== 'high');
  else if (cpu.tier === 'high') gpuPool = hardware.GPUS.filter((entry) => entry.tier !== 'low');
  const gpu = pick(gpuPool.length ? gpuPool : hardware.GPUS);
  const gpuDrivers = hardware.GPU_DRIVERS[gpu.driverGroup || gpu.vendor] || hardware.GPU_DRIVERS.nvidia;
  const gpuDriver = pick(gpuDrivers);
  const memoryByTier = {
    low: [8192, 12288, 16384, 24576, 32768],
    mid: [16384, 24576, 32768, 49152, 65536],
    high: [32768, 49152, 65536, 98304, 131072, 196608, 262144],
  };
  const socketMemoryMaxGB = {
    AM4: 64, LGA1151: 64, LGA1200: 64,
    LGA1700: 128, AM5: 128, LGA1851: 128,
  }[board.socket] || 64;
  const oldPlatform = board.socket === 'AM4' || board.socket === 'LGA1151' || board.socket === 'LGA1200';
  const ddr4Board = oldPlatform || /DDR4|\bD4\b/i.test(board.product);
  const allowedMemory = hardware.MEMORY_MB.filter((mb) => {
    if (mb > socketMemoryMaxGB * 1024) return false;
    // 48/96 GB kits are common on DDR5, not on older DDR4 desktops.
    if ((mb === 49152 || mb === 98304) && ddr4Board) return false;
    return true;
  });
  const memoryTier = preferences.hardware === 'entry' ? 'low' : preferences.hardware === 'high' ? 'high' : cpu.tier;
  const memoryPool = (memoryByTier[memoryTier] || allowedMemory).filter((mb) => allowedMemory.includes(mb));
  const memoryMB = pick(memoryPool.length ? memoryPool : (allowedMemory.length ? allowedMemory : [16384]));
  const diskByTier = {
    low: [256, 512, 1024],
    mid: [512, 1024, 2048],
    high: [1024, 2048, 4096],
  };
  const diskTier = preferences.hardware === 'entry' ? 'low' : preferences.hardware === 'high' ? 'high' : cpu.tier;
  const diskCandidates = (diskByTier[diskTier] || [512, 1024, 2048]).filter((gb) => (oldPlatform ? gb <= 2048 : true));
  const diskGB = pick(diskCandidates.length ? diskCandidates : [512, 1024]);
  const buildNumber = profile.buildLab.split('.')[0];
  const buildString = `${profile.buildLab}+${profile.ubr}`;
  const values = {
    'fact.d1': profile.osVersion,
    'fact.d2': buildString,
    'fact.d3': 'x64',
    'fact.d4': false,
    'fact.d5': cpu.model,
    'fact.d6': cpu.threads,
    'fact.d7': memoryMB,
    'fact.d8': [gpu.id, '1414:8c'],
    'fact.d9': gpuDriver,
    'fact.d11': displaySet.slice(),
    'fact.d12': 24,
    'fact.d22': false,
    'fact.d24': false,
    'fact.d18': region.locale,
    'fact.d19': region.country,
    'fact.d20': region.languages.slice(),
    'fact.d21': region.timezone,
    'fact.d23': pick(IDLE_BUCKETS),
    'fact.d29': 'msix',
    'fact.d40': false,
    'fact.d45': board.product,
    'fact.d46': board.manufacturer,
    'fact.d59': diskGB,
    'fact.d68': false,
    'fact.d225': int(24, 720),
    'fact.d226': int(800, 4800),
    'inner.machineGuid': uuid(),
    'inner.sqmMachineId': `{${upperUuid()}}`,
    'inner.productId': `00330-${int(10000, 99999)}-${int(10000, 99999)}-AA${pad3(int(0, 999))}`,
    'inner.hwProfileGuid': randomHwProfileGuid(),
    'inner.installationType': 'Client',
    'inner.editionId': profile.edition,
    'inner.buildLab': profile.buildLab,
    'inner.buildNumber': buildNumber,
    'inner.ubr': profile.ubr,
    'inner.osMajor': 10,
    'inner.osMinor': 0,
    'inner.installDate': int(1735689600, 1767225600),
    'inner.ntpServer': 'time.windows.com,0x9',
    'inner.w32TimeType': 'NTP',
    'inner.startOptions': ' NOEXECUTE=OPTIN  HYPERVISORLAUNCHTYPE=AUTO',
    'inner.secureBoot': true,
    'inner.defenderRunning': true,
    'inner.defenderPassive': false,
    'inner.defenderRealtimeDisabled': false,
    'inner.defenderTamper': 1,
    'inner.winDefendStart': 2,
    'inner.bitlockerBootStatus': 0,
    'inner.rdpDeny': true,
    'inner.ciPolicy': 0,
    'inner.vmPresence': false,
    'inner.remoteDebugger': false,
    'inner.wine': false,
    'inner.hostsOverride': '',
    'given.d10': false,
    'given.d25': '000',
    'given.d28': false,
    'given.d31': 'dpapi',
    'given.d129': 2,
    'given.k': crypto.randomBytes(16).toString('hex'),
    'given.d130': false,
    'given.a': randomUserDataPath(pick(REGION_USER_NAMES[region.country] || USER_NAMES)),
    'given.b': 'DIRECT',
    'given.d222': false,
    'given.d223': crypto.randomBytes(96).toString('base64url'),
    'given.d39': true,
    'cli.rewriteProcess': true,
    'cli.rewriteEnv': true,
    'cli.rewriteInit': true,
    'cli.rewriteFlags': true,
    'cli.rewritePermissions': true,
    'cli.redactPaths': true,
  };
  const rules = {};
  for (const item of ITEMS) {
    if (Object.prototype.hasOwnProperty.call(values, item.id)) {
      rules[item.id] = { mode: 'fixed', value: valueToText(item, values[item.id]) };
    } else if (item.extraQuery && item.natural) {
      rules[item.id] = { mode: 'fixed', value: '' };
    } else if (item.layer === 'sift') {
      rules[item.id] = { mode: 'fixed', value: '' };
    }
  }
  // Input counters and mouse-down buckets naturally change from check to check.
  rules['given.d176'] = { mode: 'random', value: '' };
  rules['given.d177'] = { mode: 'random', value: '' };
  return rules;
}

const recommendedRules = generateRandomProfileRules;

function rawTemplate() {
  return [
    { match: registry('SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion', 'InstallationType'), encoding: 'utf16le', value: '' },
    { match: registry('SYSTEM\\CurrentControlSet\\Control\\SecureBoot\\State', 'UEFISecureBootEnabled'), encoding: 'hex', value: '' },
    { match: 'h|kernel32|CheckRemoteDebuggerPresent|g,b0|4', encoding: 'hex', value: '' },
    { match: 'K|SystemRoot/System32/drivers/etc/hosts|claude.ai,api.anthropic.com', encoding: 'utf8', value: '' },
  ];
}

module.exports = {
  ITEMS, GROUPS, BY_ID, VM_QUERIES, REGION_PROFILES, REGION_USER_NAMES, DISPLAY_SETS, PREFERENCES, normalizePreferences,
  normalizeRule, normalizeRawRules, parseValue, valueToText, randomValue,
  resolveItemValue, resolveGivenValue, findInnerItem, valueFromAsk, encodeRawRule, matchesRawRule, publicCatalog, applyFacts,
  naturalPreviews,
  generateRandomProfileRules, recommendedRules, rawTemplate,
};
