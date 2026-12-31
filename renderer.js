// anti-check settings page. Runs in LiteLoaderCC's isolated world on Claude pages.
(() => {
  'use strict';

  const PLUGIN_ID = 'anti-check';
  const REFRESH_TIME = 5000;
  const TEXT = {
    en: {
      settingsTitle: 'Detection and filtering',
      desktopSection: 'Desktop device check',
      desktopSectionHint: 'Fields collected and evaluated by Claude Desktop device-check: outer facts, inner native queries, given context and d39 proof.',
      umberFinchSection: 'Umber Finch module',
      umberFinchSectionHint: 'Inner encrypted wasm: given context, native queries and raw overrides.',
      cliSection: 'Claude Code CLI',
      cliSectionHint: 'Switches for rewriting Claude Code CLI telemetry and /v1/messages identifiers before they are sent.',
      enable: 'Enable Anti-block (desktop + CLI)',
      enableHint: 'One master switch for desktop device-check mocking and Claude Code CLI telemetry rewriting. Off passes everything through.',
      siftTitle: 'Rewrite Sift browser beacons',
      siftHint: 'Rewrites the {n} device fields that can be changed in Sift 1×1 GIF beacons before they are sent (device UUID, CPU threads, memory, screen/window size, color depth, touch points, canvas/audio/WebGL/math/plugins/MIME hashes). Account, session, page and environment fields stay untouched; takes effect for later beacons. May affect anti-fraud risk signals.',
      cardSift: 'Sift beacon',
      siftSection: 'Sift browser beacon fields',
      siftSectionHint: 'Controls the {n} device fields that can be rewritten in the Sift 1×1 GIF beacon (each row takes effect independently; paired fields stay consistent by default but do not auto-sync when edited manually). The remaining account, session, page and environment parameters are described at the bottom and stay untouched.',
      siftOthersTitle: 'Parameters not rewritten',
      siftOthersNote: 'From the two live captures, the remaining ~56 (login page) / 58 (after login) parameters stay untouched: account and session (bk, ui, S, P), page (t, u, rf, h, l, cs, v, r), basic browser environment (ua, platform, product, vendor, cookie/storage, notification, webdriver, adBlock, incognito detection), environment signals (fl, ft, fvf, fcg, fce, fpdf, fss, fls, fin, etc.), and timing/tamper checks (pfe, pf, pri, sri, tl, tr, ts, tb, z=z).',
      siftPassPlaceholder: 'Original beacon value, not rewritten',
      siftPassHint: 'Passthrough: this field is not rewritten',
      siftOn: 'Rewriting',
      siftOff: 'Not modified',
      siftDetail: '{cores} threads · {memory} GB · {width}×{height} · rewritten {n}',
      umberFinchRemovedDetail: 'Umber Finch removed since {version}',
      removedThanksTitle: '🎉 Umber Finch has got the fuck out of Claude! (╯°□°）╯︵ ┻━┻',
      removedThanksBody: 'Since 20.3155.2, Claude Desktop has kicked the Umber Finch device-check module the fuck out! Thank you to everyone who followed, shared, verified, and reported — it was our collective effort that forced Claude to remove this risk-control module. o(*≧▽≦)ツ',
      enableCli: 'Enable CLI report rewriting',
      enableCliHint: 'Controls Claude Code CLI telemetry and /v1/messages rewriting. The desktop Umber Finch device check has been removed.',
      pageGuideRemoved: 'Umber Finch has been removed from Claude Desktop. These options control Claude Code CLI report rewriting and Sift browser beacon rewriting; leave anything you do not understand at its default.',
      randomConfigHintRemoved: 'Generates a coherent profile for CLI rewriting and the Sift profile and stores it as fixed values. Clicking again rotates the Sift profile and cookie together.',
      randomConfig: 'Generate random profile',
      randomConfigHint: 'Generates a coherent ordinary-desktop profile and stores it as fixed values, and enables the two filters. Clicking again generates another profile; values do not change between checks.',
      regionPref: 'Region preference',
      regionPrefHint: 'Generates matching locale, country code, time zone and language list for the chosen region.',
      hardwarePref: 'Hardware tier',
      hardwarePrefHint: 'Controls the performance tier of CPU, motherboard, GPU, memory and disk in the random profile.',
      displayPref: 'Display layout',
      displayPrefHint: 'Controls how many displays the random profile reports.',
      prefNote: 'Preferences apply the next time you click Generate random profile; existing fixed fields are not rewritten automatically.',
      resetAll: 'Reset to passthrough',
      profileTitle: 'Profile',
      generated: 'Generated and saved a new profile',
      restored: 'Everything is back to passthrough',
      cardDecrypt: 'Decryption',
      stateOk: 'Full payload decrypted',
      stateWaiting: 'Waiting for key',
      stateMismatch: 'Key does not match',
      statePayloadError: 'Payload not found',
      stateUnknown: 'Checking',
      okDetail: 'wasm {wasm} · matched candidate chunk {chunk}/{count}',
      chunkNote: 'Candidate chunks are mutually exclusive; decrypting one chunk already restores the complete payload. The other chunks are not data waiting to be decrypted.',
      waitingDetail: 'Waiting for a device_check_token grant',
      mismatchDetail: 'No chunk authenticated; waiting for a new grant',
      cardVersion: 'Claude version',
      versionEmpty: 'unknown',
      versionDetail: 'payload {size} · sha256 {hash}',
      cardHooks: 'Hook status',
      cardCounts: 'Request processing',
      hookNet: 'net.fetch',
      hookFork: 'worker redirect',
      hookNative: 'native patch',
      installed: 'installed',
      missing: 'missing',
      patched: 'patched',
      failed: 'failed',
      unconfirmed: 'not seen yet',
      countFacts: 'outer patched {n}',
      countRules: 'active rules {n}',
      keyLabel: 'Umber Finch encryption module key',
      keyDesc: '32-byte AES-256-GCM key for decrypting the umber-finch.bin payload built into Claude device checks (the first 32 bytes of a device_check_token grant). It is used only locally.',
      keyEmpty: 'No working key yet — the built-in key did not match this payload; waiting for a new grant in a device_check_token response.',
      keySourceBuiltin: 'built-in known key',
      keySourceCaptured: 'from device_check_token grant',
      keyCaptured: 'captured {time}',
      keyNote: 'Saved locally in anti-check-key.json. Do not share it.',
      copyKey: 'Copy key',
      pass: 'Passthrough',
      random: 'Random each time',
      fixed: 'Manual value',
      randomPlaceholder: 'New random value each time',
      notObserved: 'Real value not observed yet',
      passReadonlyHint: 'Real value (read-only); switch to Manual value to edit',
      pageGuide: 'These options control what Claude desktop checks and the CLI report contain. Defaults are usually fine; rows you do not understand can be left untouched.',
      modeLegend: 'Modes: Passthrough reports the real value; Random each time regenerates on every check; Manual value fixes the value in the box (leave empty to use the row default).',
      naturalPlaceholder: 'Uses a natural synthetic value when reporting',
      naturalFixedLong: 'Fixed natural synthetic value when reporting',
      naturalNull: 'Reports null (not present)',
      naturalOverrideHint: 'Empty = generated natural synthetic value; enter hex or text to override',
      naturalDynamicHint: 'Natural synthetic value, regenerated on every check',
      randomFixedHint: 'Random mode always yields this fixed value',
      fixedHint: 'Fixed to the value in the box; edits are saved automatically',
      advanced: 'Advanced',
      rawTitle: 'Raw query overrides (JSON)',
      rawHint: 'Array of {match, encoding, value}. match is exact or a prefix ending with *; encoding is hex, base64, utf8, utf16le or null (returns null). The template below uses real query strings; entries with an empty value do not take effect.',
      saveRaw: 'Save raw rules',
      invalidJson: 'Raw rules must be a JSON array',
      filterLabel: 'Filter fields',
      filterPlaceholder: 'Filter by name, id, description or registry key',
      filterClear: 'Clear filter',
      filterCount: '{n} matching',
      filterFuzzy: 'No exact match, showing {n} similar',
      filterEmpty: 'No matching fields',
    },
    'zh-CN': {
      settingsTitle: '检测与过滤',
      desktopSection: '桌面端设备检查',
      desktopSectionHint: 'Claude Desktop 设备检查采集的字段：外层 facts、内层原生查询、given 上下文和 d39 证明。',
      umberFinchSection: 'Umber Finch 模块',
      umberFinchSectionHint: '内层加密 wasm：given 上下文、原生查询与高级原始覆盖。',
      cliSection: 'Claude Code CLI',
      cliSectionHint: 'Claude Code CLI 上报改写开关：遥测字段和 /v1/messages 中的设备/环境标识。',
      enable: '启用 Anti-block（桌面端 + CLI）',
      enableHint: '同时控制桌面设备检查 mock 和 Claude Code CLI 上报改写；关闭时全部透传。',
      siftTitle: '改写 Sift 浏览器上报',
      siftHint: '在 Sift 的 1×1 GIF 信标发出前改写其中的 {n} 个可修改设备字段（设备 UUID、CPU 线程、内存、屏幕/窗口尺寸、色深、触控点、Canvas/音频/WebGL/数学/插件/MIME 哈希）；账号、会话、页面和环境字段保持原样。对之后发出的信标生效；可能影响反欺诈风险信号。',
      cardSift: 'Sift 浏览器信标',
      siftSection: 'Sift 浏览器信标字段',
      siftSectionHint: '逐项控制 Sift 1×1 GIF 信标中可改写的 {n} 个设备字段（每行独立生效；成对字段默认由同一画像生成，手动修改不会联动）；其余账号、会话、页面与环境参数在列表底部说明，始终保持原样。',
      siftOthersTitle: '未改写的信标参数',
      siftOthersNote: '按两次实机抓包，其余约 56 个（登录页）/ 58 个（登录后）参数保持原样：账号与会话（bk、ui、S、P）、页面（t、u、rf、h、l、cs、v、r）、浏览器基础环境（ua、platform、product、vendor、cookie/storage、notification、webdriver、adBlock、无痕检测等）、环境信号（fl、ft、fvf、fcg、fce、fpdf、fss、fls、fin 等）以及时序/篡改检测（pfe、pf、pri、sri、tl、tr、ts、tb、z=z）。',
      siftPassPlaceholder: '保持原始信标值，不改写',
      siftPassHint: '原样透传：该字段不参与改写',
      siftOn: '改写中',
      siftOff: '未修改',
      siftDetail: '{cores} 线程 · {memory} GB · {width}×{height} · 已改写 {n} 次',
      umberFinchRemovedDetail: '自 {version} 起已移除 Umber Finch',
      removedThanksTitle: '🎉 Umber Finch 滚出 Claude 了！(╯°□°）╯︵ ┻━┻',
      removedThanksBody: '自 20.3155.2 起，Claude 桌面端已经彻底把 Umber Finch 设备检查模块踢了出去！感谢每一位关注、转发、验证和反馈的朋友——是大家的共同努力，逼着 Claude 被迫去掉了这个风控模块。o(*≧▽≦)ツ',
      enableCli: '启用 CLI 上报改写',
      enableCliHint: '控制 Claude Code CLI 遥测和 /v1/messages 的上报改写；桌面端 Umber Finch 设备检查已被移除。',
      pageGuideRemoved: 'Umber Finch 已从 Claude 桌面端移除。这里的选项控制 Claude Code CLI 上报改写和 Sift 浏览器信标改写；不确定的项保持默认即可。',
      randomConfigHintRemoved: '生成一套用于 CLI 上报改写和 Sift 画像的随机配置并保存为固定值；再次点击会同时轮换 Sift 画像和 cookie。',
      randomConfig: '生成随机配置',
      randomConfigHint: '随机生成一套相互搭配的普通桌面环境并固定下来，同时打开两个过滤开关。再次点击会换一套；生成后每次检查不会变化。',
      regionPref: '地区偏好',
      regionPrefHint: '生成随机配置时按所选地区生成一致的 locale、国家代码、时区和首选语言列表。',
      hardwarePref: '硬件档位',
      hardwarePrefHint: '控制随机配置里 CPU、主板、显卡、内存和硬盘的性能档位。',
      displayPref: '显示器布局',
      displayPrefHint: '控制随机配置生成的显示器数量（单屏或双屏）。',
      prefNote: '偏好只影响之后点击「生成随机配置」的结果，不会自动改写当前已经固定的字段。',
      resetAll: '全部恢复原样',
      profileTitle: '配置方案',
      generated: '已生成并保存新的配置',
      restored: '已全部恢复原样',
      cardDecrypt: '解密状态',
      stateOk: '完整载荷已解密',
      stateWaiting: '等待密钥',
      stateMismatch: '密钥不匹配',
      statePayloadError: '未找到加密载荷',
      stateUnknown: '检测中',
      okDetail: 'wasm {wasm} · 命中候选块 {chunk}/{count}',
      chunkNote: '候选块是互斥的，只需解密一个块就已经还原完整载荷；其余块不是等待解密的数据。',
      waitingDetail: '等待 device_check_token 响应下发 grant',
      mismatchDetail: '没有块能通过认证，等待新的 grant',
      cardVersion: 'Claude 版本',
      versionEmpty: '未知',
      versionDetail: '载荷 {size} · sha256 {hash}',
      cardHooks: 'Hook 状态',
      cardCounts: '请求处理',
      hookNet: 'net.fetch',
      hookFork: 'worker 重定向',
      hookNative: 'worker 原生补丁',
      installed: '已安装',
      missing: '未安装',
      patched: '已打补丁',
      failed: '失败',
      unconfirmed: '尚未观察到',
      countFacts: '外层改写 {n} 次',
      countRules: '启用规则 {n} 项',
      keyLabel: 'Umber Finch 加密模块密钥',
      keyDesc: '用于解密 Claude 设备检查内置的 umber-finch.bin 载荷的 32 字节 AES-256-GCM 密钥（device_check_token grant 的前 32 字节）。仅在本机使用，不会发送给其他插件。',
      keyEmpty: '尚无可用密钥 —— 内置已知密钥无法解密当前载荷，正在等待 device_check_token 下发新的 grant。',
      keySourceBuiltin: '内置已知密钥',
      keySourceCaptured: '来自 device_check_token grant',
      keyCaptured: '捕获于 {time}',
      keyNote: '仅保存在本机插件目录的 anti-check-key.json，不要分享。',
      copyKey: '复制密钥',
      pass: '原样透传',
      random: '每次随机',
      fixed: '手动固定',
      randomPlaceholder: '每次随机生成',
      notObserved: '尚未观察到原样值',
      passReadonlyHint: '按本机真实值上报（只读）；切换为“手动固定”后可编辑',
      pageGuide: '这些选项控制 Claude 设备检查与 CLI 上报的内容。不确定的项保持默认即可，看不懂的可以不改。',
      modeLegend: '上报方式：原样透传＝上报本机真实值；每次随机＝每次检查重新生成；手动固定＝固定为输入框中的内容（留空时按该行默认方式处理）。',
      naturalPlaceholder: '上报时用自然合成值',
      naturalFixedLong: '上报时用自然合成值（固定，自动生成）',
      naturalNull: '上报时返回空值（null）',
      naturalOverrideHint: '留空时上报自动生成的自然合成值；填写 hex 或文本则覆盖',
      naturalDynamicHint: '上报时用自然合成值，每次检查重新生成',
      randomFixedHint: '每次随机的结果都是这个固定值',
      fixedHint: '固定为输入框中的内容，修改后自动保存',
      advanced: '高级',
      rawTitle: '原始查询覆盖（JSON）',
      rawHint: '数组，每项 {match, encoding, value}。match 写完整查询或以 * 结尾的前缀；encoding 为 hex、base64、utf8、utf16le 或 null（返回 null）。下面默认列出真实查询格式，value 留空的条目不会生效，填上值后才会保存。',
      saveRaw: '保存原始规则',
      invalidJson: '原始规则必须是 JSON 数组',
      filterLabel: '筛选字段',
      filterPlaceholder: '筛选字段：名称、编号、说明或注册表项，支持模糊匹配',
      filterClear: '清除筛选',
      filterCount: '{n} 项匹配',
      filterFuzzy: '没有完全匹配，显示 {n} 项相近的字段',
      filterEmpty: '没有匹配的字段',
    },
    'zh-TW': {
      settingsTitle: '檢測與過濾',
      desktopSection: '桌面端裝置檢查',
      desktopSectionHint: 'Claude Desktop 裝置檢查採集的欄位：外層 facts、內層原生查詢、given 上下文和 d39 證明。',
      umberFinchSection: 'Umber Finch 模組',
      umberFinchSectionHint: '內層加密 wasm：given 上下文、原生查詢與進階原始覆寫。',
      cliSection: 'Claude Code CLI',
      cliSectionHint: 'Claude Code CLI 上報改寫開關：遙測欄位和 /v1/messages 中的裝置/環境識別。',
      enable: '啟用 Anti-block（桌面端 + CLI）',
      enableHint: '同時控制桌面裝置檢查 mock 和 Claude Code CLI 上報改寫；關閉時全部透傳。',
      siftTitle: '改寫 Sift 瀏覽器上報',
      siftHint: '在 Sift 的 1×1 GIF 信標發出前改寫其中的 {n} 個可修改裝置欄位（裝置 UUID、CPU 執行緒、記憶體、螢幕/視窗尺寸、色深、觸控點、Canvas/音訊/WebGL/數學/外掛/MIME 雜湊）；帳號、會話、頁面和環境欄位保持原樣。對之後發出的信標生效；可能影響反詐欺風險訊號。',
      cardSift: 'Sift 瀏覽器信標',
      siftSection: 'Sift 瀏覽器信標欄位',
      siftSectionHint: '逐項控制 Sift 1×1 GIF 信標中可改寫的 {n} 個裝置欄位（每列獨立生效；成對欄位預設由同一畫像產生，手動修改不會連動）；其餘帳號、會話、頁面與環境參數在列表底部說明，始終保持原樣。',
      siftOthersTitle: '未改寫的信標參數',
      siftOthersNote: '按兩次實機抓包，其餘約 56 個（登入頁）/ 58 個（登入後）參數保持原樣：帳號與會話（bk、ui、S、P）、頁面（t、u、rf、h、l、cs、v、r）、瀏覽器基礎環境（ua、platform、product、vendor、cookie/storage、notification、webdriver、adBlock、無痕偵測等）、環境訊號（fl、ft、fvf、fcg、fce、fpdf、fss、fls、fin 等）以及時序/篡改偵測（pfe、pf、pri、sri、tl、tr、ts、tb、z=z）。',
      siftPassPlaceholder: '保持原始信標值，不改寫',
      siftPassHint: '原樣透傳：該欄位不參與改寫',
      siftOn: '改寫中',
      siftOff: '未修改',
      siftDetail: '{cores} 執行緒 · {memory} GB · {width}×{height} · 已改寫 {n} 次',
      umberFinchRemovedDetail: '自 {version} 起已移除 Umber Finch',
      removedThanksTitle: '🎉 Umber Finch 滾出 Claude 了！(╯°□°）╯︵ ┻━┻',
      removedThanksBody: '自 20.3155.2 起，Claude 桌面端已經徹底把 Umber Finch 裝置檢查模組踢了出去！感謝每一位關注、轉發、驗證和回報的朋友——是大家的共同努力，逼著 Claude 被迫去掉了這個風控模組。o(*≧▽≦)ツ',
      enableCli: '啟用 CLI 上報改寫',
      enableCliHint: '控制 Claude Code CLI 遙測和 /v1/messages 的上報改寫；桌面端 Umber Finch 裝置檢查已被移除。',
      pageGuideRemoved: 'Umber Finch 已從 Claude 桌面端移除。這裡的選項控制 Claude Code CLI 上報改寫和 Sift 瀏覽器信標改寫；不確定的項目保持預設即可。',
      randomConfigHintRemoved: '產生一套用於 CLI 上報改寫和 Sift 畫像的隨機設定並儲存為固定值；再次點擊會同時輪換 Sift 畫像和 cookie。',
      randomConfig: '產生隨機設定',
      randomConfigHint: '隨機產生一套相互搭配的普通桌面環境並固定下來，同時開啟兩個過濾開關。再次點擊會換一套；產生後每次檢查不會變化。',
      regionPref: '地區偏好',
      regionPrefHint: '產生隨機設定時按所選地區產生一致的 locale、國家代碼、時區和首選語言列表。',
      hardwarePref: '硬體檔位',
      hardwarePrefHint: '控制隨機設定裡 CPU、主機板、顯示卡、記憶體和硬碟的效能檔位。',
      displayPref: '顯示器布局',
      displayPrefHint: '控制隨機設定產生的顯示器數量（單螢幕或雙螢幕）。',
      prefNote: '偏好只影響之後點擊「產生隨機設定」的結果，不會自動改寫目前已經固定的欄位。',
      resetAll: '全部恢復原樣',
      profileTitle: '設定方案',
      generated: '已產生並儲存新的設定',
      restored: '已全部恢復原樣',
      cardDecrypt: '解密狀態',
      stateOk: '完整載荷已解密',
      stateWaiting: '等待金鑰',
      stateMismatch: '金鑰不匹配',
      statePayloadError: '找不到加密載荷',
      stateUnknown: '檢測中',
      okDetail: 'wasm {wasm} · 命中候選區塊 {chunk}/{count}',
      chunkNote: '候選區塊是互斥的，只需解密一個區塊就已經還原完整載荷；其餘區塊不是等待解密的資料。',
      waitingDetail: '等待 device_check_token 回應下發 grant',
      mismatchDetail: '沒有區塊能通過認證，等待新的 grant',
      cardVersion: 'Claude 版本',
      versionEmpty: '未知',
      versionDetail: '載荷 {size} · sha256 {hash}',
      cardHooks: 'Hook 狀態',
      cardCounts: '請求處理',
      hookNet: 'net.fetch',
      hookFork: 'worker 重新導向',
      hookNative: 'worker 原生修補',
      installed: '已安裝',
      missing: '未安裝',
      patched: '已修補',
      failed: '失敗',
      unconfirmed: '尚未觀察到',
      countFacts: '外層改寫 {n} 次',
      countRules: '啟用規則 {n} 項',
      keyLabel: 'Umber Finch 加密模組金鑰',
      keyDesc: '用於解密 Claude 裝置檢查內建 umber-finch.bin 載荷的 32 位元組 AES-256-GCM 金鑰（device_check_token grant 的前 32 位元組）。僅在本機使用，不會傳送給其他外掛。',
      keyEmpty: '尚無可用金鑰 —— 內建已知金鑰無法解密目前載荷，正在等待 device_check_token 下發新的 grant。',
      keySourceBuiltin: '內建已知金鑰',
      keySourceCaptured: '來自 device_check_token grant',
      keyCaptured: '捕獲於 {time}',
      keyNote: '僅保存在本機外掛目錄的 anti-check-key.json，不要分享。',
      copyKey: '複製金鑰',
      pass: '原樣透傳',
      random: '每次隨機',
      fixed: '手動固定',
      randomPlaceholder: '每次隨機產生',
      notObserved: '尚未觀察到原樣值',
      passReadonlyHint: '按本機真實值上報（唯讀）；切換為「手動固定」後可編輯',
      pageGuide: '這些選項控制 Claude 裝置檢查與 CLI 上報的內容。不確定的項目保持預設即可，看不懂的可以不改。',
      modeLegend: '上報方式：原樣透傳＝上報本機真實值；每次隨機＝每次檢查重新產生；手動固定＝固定為輸入框中的內容（留空時按該列預設方式處理）。',
      naturalPlaceholder: '上報時用自然合成值',
      naturalFixedLong: '上報時用自然合成值（固定，自動產生）',
      naturalNull: '上報時回傳空值（null）',
      naturalOverrideHint: '留空時上報自動產生的自然合成值；填寫 hex 或文字則覆蓋',
      naturalDynamicHint: '上報時用自然合成值，每次檢查重新產生',
      randomFixedHint: '每次隨機的結果都是這個固定值',
      fixedHint: '固定為輸入框中的內容，修改後自動儲存',
      advanced: '進階',
      rawTitle: '原始查詢覆寫（JSON）',
      rawHint: '陣列，每項 {match, encoding, value}。match 寫完整查詢或以 * 結尾的前綴；encoding 為 hex、base64、utf8、utf16le 或 null（回傳 null）。下面預設列出真實查詢格式，value 留空的項目不會生效，填上值後才會儲存。',
      saveRaw: '儲存原始規則',
      invalidJson: '原始規則必須是 JSON 陣列',
      filterLabel: '篩選欄位',
      filterPlaceholder: '篩選欄位：名稱、編號、說明或登錄機碼，支援模糊比對',
      filterClear: '清除篩選',
      filterCount: '{n} 項符合',
      filterFuzzy: '沒有完全符合，顯示 {n} 項相近的欄位',
      filterEmpty: '沒有符合的欄位',
    },
  };

  const HTML = (tag, attrs, ...children) => {
    const node = document.createElement(tag);
    if (attrs) for (const [key, value] of Object.entries(attrs)) {
      if (key === 'class') node.className = value;
      else if (key === 'style') node.style.cssText = value;
      else if (key === 'text') node.textContent = value;
      else node.setAttribute(key, value);
    }
    for (const child of children) if (child !== null && child !== undefined) {
      node.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
    return node;
  };

  const formatBytes = (bytes) => {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n < 0) return '—';
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(n % 1024 === 0 ? 0 : 1) + ' KB';
    return (n / 1024 / 1024).toFixed(1) + ' MB';
  };
  const fmt = (template, vars) => template.replace(/\{(\w+)\}/g, (_, key) => vars[key] === undefined ? '' : String(vars[key]));

  // ---- filtering of the fields

  /** Only letters and digits count: "secureboot" finds "Secure Boot". */
  const plain = (value) => String(value || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const termsOf = (query) => query.split(/\s+/).map(plain).filter(Boolean);

  /** What a field is found by: `all` for exact matches, the short `names` for similar ones. */
  const searchable = (names, more = []) => {
    const short = names.map(plain).filter(Boolean);
    return { names: short, all: [...short, ...more.map(plain)].join('\n') };
  };
  const itemWords = (item, group) => searchable(
    [item.title.zh, item.title.en, item.id, String(item.query || '').split('|').pop()],
    [item.description?.zh, item.description?.en, item.query, group.title.zh, group.title.en]);

  /** The letters of the term in this order, with few others in between. */
  const similar = (term, name) => {
    if (term.length < 2) return false;
    for (let start = name.indexOf(term[0]); start !== -1; start = name.indexOf(term[0], start + 1)) {
      let at = start;
      for (let i = 1; i < term.length && at !== -1; i += 1) at = name.indexOf(term[i], at + 1);
      if (at === -1) return false;
      if (at - start < term.length * 3) return true;
    }
    return false;
  };
  const matchesExactly = (terms, words) => terms.every((term) => words.all.includes(term));
  const matchesRoughly = (terms, words) => terms.every((term) => words.all.includes(term)
    || words.names.some((name) => similar(term, name)));

  const svgIcon = (path) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const attrs = { viewBox: '0 0 16 16', width: 16, height: 16, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'aria-hidden': 'true' };
    for (const [key, value] of Object.entries(attrs)) svg.setAttribute(key, value);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    line.setAttribute('d', path);
    svg.append(line);
    return svg;
  };

  claudePlugins.registerSettingsPage(PLUGIN_ID, {
    async render(container, ui) {
      const lang = ui.lang || 'zh-CN';
      const text = TEXT[lang] || TEXT.en;
      const localize = (value) => {
        if (!value) return '';
        if (typeof value === 'string') return value;
        return lang.startsWith('zh') ? value.zh : value.en;
      };
      let catalog;
      let state;
      try {
        [catalog, state] = await Promise.all([
          claudePlugins.invoke(PLUGIN_ID, 'getCatalog'),
          claudePlugins.invoke(PLUGIN_ID, 'getState'),
        ]);
      } catch (err) {
        container.append(HTML('div', { class: 'llcc-muted', text: 'anti-check: ' + (err && err.message ? err.message : err) }));
        return;
      }

      const siftItemCount = (catalog.items || []).filter((item) => item.layer === 'sift').length;
      const card = (label, valueNode, detailNode) => HTML('div', {
        class: 'llcc-card',
        style: 'flex-direction:column;gap:5px;padding:11px 13px;min-width:0;',
      },
        HTML('span', { class: 'llcc-muted', style: 'font-size:11px;line-height:16px;', text: label }),
        valueNode,
        detailNode || null);
      const statusIcon = (ok) => {
        const color = ok === true ? '#3fb950' : ok === false ? '#f85149' : '#8b949e';
        const glyph = ok === true ? '✓' : ok === false ? '✕' : '…';
        return HTML('span', {
          style: 'display:inline-flex;align-items:center;justify-content:center;width:17px;height:17px;flex:none;border-radius:50%;background:' + color + '1f;color:' + color + ';font-size:12px;font-weight:700;line-height:1;',
          text: glyph,
        });
      };
      const hookChip = (label, ok, stateLabel) => HTML('span', {
        title: label + ': ' + stateLabel,
        style: 'display:inline-flex;align-items:center;gap:6px;min-height:24px;padding:2px 9px 2px 5px;border-radius:999px;background:rgba(127,127,127,.12);font-size:12px;line-height:18px;white-space:nowrap;',
      }, statusIcon(ok), HTML('span', { text: label }));
      const plainPill = (label) => HTML('span', {
        style: 'display:inline-flex;align-items:center;min-height:24px;padding:2px 9px;border-radius:999px;background:rgba(127,127,127,.12);font-size:12px;line-height:18px;white-space:nowrap;color:var(--cds-text-secondary);',
        text: label,
      });

      const buildSiftCard = () => {
        const siftState = state.sift || {};
        const siftStats = siftState.stats || {};
        const siftProfile = siftState.profile;
        const siftDetail = siftState.enabled && siftProfile
          ? fmt(text.siftDetail, {
            cores: siftProfile.cores,
            memory: siftProfile.memory,
            width: siftProfile.screenW,
            height: siftProfile.screenH,
            n: siftStats.rewrites || 0,
          })
          : '—';
        return card(text.cardSift,
          HTML('div', { style: 'display:flex;align-items:center;gap:7px;min-width:0;' },
            statusIcon(siftState.enabled === true ? true : null),
            HTML('strong', { style: 'font-size:14px;font-weight:600;', text: siftState.enabled ? text.siftOn : text.siftOff })),
          HTML('span', { class: 'llcc-muted', style: 'font-size:12px;line-height:17px;', text: siftDetail }));
      };

      function header() {
        const c = state.crypto || {};
        const stats = state.stats || {};
        const removed = !!(state.umberFinch && state.umberFinch.removed);
        let statusLabel = text.stateUnknown;
        let statusOk = null;
        let statusDetail = '';
        if (c.state === 'ok') {
          statusLabel = text.stateOk;
          statusOk = true;
          statusDetail = fmt(text.okDetail, {
            chunk: (Number(c.chunkIndex) + 1) || '?',
            count: c.chunkCount || '?',
            wasm: formatBytes(c.wasmSize),
          });
        } else if (c.state === 'waiting-key') {
          statusLabel = text.stateWaiting;
          statusOk = null;
          statusDetail = text.waitingDetail;
        } else if (c.state === 'key-mismatch') {
          statusLabel = text.stateMismatch;
          statusOk = false;
          statusDetail = text.mismatchDetail;
        } else if (c.state === 'payload-error') {
          statusLabel = text.statePayloadError;
          statusOk = false;
          statusDetail = c.error || '';
        } else if (c.state === 'unknown') {
          statusLabel = text.stateUnknown;
          statusDetail = c.error || '';
        }
        const decryptCard = card(text.cardDecrypt,
          HTML('div', { style: 'display:flex;align-items:center;gap:7px;min-width:0;' },
            statusIcon(statusOk),
            HTML('strong', { style: 'font-size:14px;font-weight:600;', text: statusLabel })),
          HTML('span', { class: 'llcc-muted', style: 'font-size:12px;line-height:17px;', text: statusDetail || '—' }));

        const versionValue = c.appVersion || (state.umberFinch && state.umberFinch.appVersion) || text.versionEmpty;
        const versionDetail = removed
          ? fmt(text.umberFinchRemovedDetail, { version: (state.umberFinch && state.umberFinch.removedFrom) || '20.3155.2' })
          : c.payloadSize
            ? fmt(text.versionDetail, { size: formatBytes(c.payloadSize), hash: (c.payloadSha256 || '').slice(0, 12) + '…' })
            : (c.payloadPath || '');
        const versionCard = card(text.cardVersion,
          HTML('strong', { style: 'font-size:14px;font-weight:600;', text: versionValue }),
          HTML('span', { class: 'llcc-muted', style: 'font-size:12px;line-height:17px;overflow-wrap:anywhere;', text: versionDetail || '—' }));
        if (removed) {
          return HTML('div', { style: 'display:flex;flex-direction:column;gap:10px;' },
            HTML('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;' },
              versionCard, buildSiftCard()));
        }

        const nativePatch = stats.workerPatch === true ? true : stats.workerPatch === false ? false : null;
        const hooksCard = card(text.cardHooks,
          HTML('div', { style: 'display:flex;flex-wrap:wrap;gap:6px 10px;' },
            hookChip(text.hookNet, stats.netHook === true, stats.netHook ? text.installed : text.missing),
            hookChip(text.hookFork, stats.forkHook === true, stats.forkHook ? text.installed : text.missing),
            hookChip(text.hookNative, nativePatch,
              nativePatch === true ? text.patched : nativePatch === false ? text.failed : text.unconfirmed)));

        const countsCard = card(text.cardCounts,
          HTML('div', { style: 'display:flex;flex-wrap:wrap;gap:6px;' },
            plainPill(fmt(text.countFacts, { n: stats.factPatches || 0 })),
            plainPill(fmt(text.countRules, { n: Object.keys(state.rules || {}).length }))));

        const siftCard = buildSiftCard();

        const keyHex = c.keyHex || null;
        const keyBase64 = c.keyBase64 || null;
        let keyBody;
        if (keyHex) {
          const keyLines = HTML('div', {
            style: 'display:flex;flex-direction:column;gap:4px;padding:9px 10px;border-radius:8px;background:rgba(127,127,127,.10);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:18px;overflow-wrap:anywhere;word-break:break-all;user-select:text;',
          },
            HTML('div', { text: 'HEX  ' + keyHex }),
            keyBase64 ? HTML('div', { class: 'llcc-muted', text: 'B64  ' + keyBase64 }) : null);
          const captured = c.keyCapturedAt ? fmt(text.keyCaptured, { time: new Date(c.keyCapturedAt).toLocaleString() }) : '';
          const sourceLabel = c.keySource === 'builtin' ? text.keySourceBuiltin : text.keySourceCaptured;
          keyBody = HTML('div', { style: 'display:flex;flex-direction:column;gap:6px;min-width:0;' },
            HTML('div', { style: 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;' },
              HTML('div', { style: 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;' },
                HTML('span', { class: 'llcc-name', style: 'font-size:13px;', text: text.keyLabel }),
                plainPill(sourceLabel)),
              HTML('div', { style: 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;' },
                captured ? HTML('span', { class: 'llcc-muted', style: 'font-size:12px;', text: captured }) : null,
                ui.button(text.copyKey, async () => {
                  await claudePlugins.invoke(PLUGIN_ID, 'copyKey');
                }))),
            HTML('span', { class: 'llcc-muted', style: 'font-size:12px;line-height:18px;', text: text.keyDesc }),
            keyLines);
        } else {
          keyBody = HTML('div', { style: 'display:flex;flex-direction:column;gap:4px;min-width:0;' },
            HTML('span', { class: 'llcc-name', style: 'font-size:13px;', text: text.keyLabel }),
            HTML('span', { class: 'llcc-muted', style: 'font-size:12px;line-height:18px;', text: text.keyDesc }),
            HTML('span', { class: 'llcc-muted', style: 'font-size:12px;line-height:18px;', text: text.keyEmpty }));
        }
        const keyCard = HTML('div', { class: 'llcc-card', style: 'flex-direction:column;gap:6px;padding:11px 13px;min-width:0;' },
          keyBody,
          HTML('span', { class: 'llcc-muted', style: 'font-size:11px;line-height:16px;', text: text.keyNote }));

        return HTML('div', { style: 'display:flex;flex-direction:column;gap:10px;' },
          HTML('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;' },
            decryptCard, versionCard, hooksCard, countsCard, siftCard),
          c.state === 'ok'
            ? HTML('span', { class: 'llcc-muted', style: 'font-size:11px;line-height:16px;padding:0 2px;', text: text.chunkNote })
            : null,
          keyCard);
      }

      // Created once, so that the buttons keep their focus when the page is redrawn.
      const profileResult = HTML('span', {
        role: 'status', style: 'font-size:12px;line-height:18px;color:var(--cds-text-success);',
      });
      let resultTimer = 0;
      const profileButton = (label, method, done, options) => {
        const node = ui.button(label, async () => {
          state = await claudePlugins.invoke(PLUGIN_ID, method);
          draw();
          node.focus({ preventScroll: true });
          profileResult.textContent = '✓ ' + done;
          clearTimeout(resultTimer);
          resultTimer = setTimeout(() => { profileResult.textContent = ''; }, 4000);
        }, options);
        node.style.cssText = 'justify-content:center;min-height:36px;padding:8px 16px;font-weight:600;';
        return node;
      };
      const preferenceHost = HTML('div', {
        style: 'display:flex;flex-direction:column;gap:10px;width:100%;',
      });
      const refreshPreferences = () => {
        const defs = catalog.preferences || {};
        const prefs = state.preferences || {};
        const rows = [];
        const removed = !!(state.umberFinch && state.umberFinch.removed);
        const keys = removed ? ['hardware', 'display'] : ['region', 'hardware', 'display'];
        for (const key of keys) {
          const def = defs[key];
          if (!def || !Array.isArray(def.options)) continue;
          const current = prefs[key] !== undefined ? prefs[key] : def.default;
          const title = text[key + 'Pref'] || key;
          const hint = text[key + 'PrefHint'] || '';
          const options = def.options.map((opt) => {
            const active = opt.value === current;
            const button = HTML('button', {
              type: 'button',
              'aria-pressed': active ? 'true' : 'false',
              title: localize(opt.label),
              style: 'font:inherit;min-height:28px;padding:4px 11px;border-radius:999px;cursor:pointer;line-height:18px;font-size:12px;white-space:nowrap;' +
                (active
                  ? 'border:1px solid var(--cds-fill-accent,#c96442);background:color-mix(in srgb,var(--cds-fill-accent,#c96442) 16%, transparent);color:var(--cds-text-primary,#111);font-weight:600;'
                  : 'border:1px solid color-mix(in srgb,currentColor 22%, transparent);background:transparent;color:var(--cds-text-secondary,#666);font-weight:500;'),
            }, localize(opt.label));
            button.addEventListener('click', async () => {
              if (active) return;
              try {
                state = await claudePlugins.invoke(PLUGIN_ID, 'setPreference', key, opt.value);
                draw();
              } catch (err) {
                profileResult.textContent = '✕ ' + (err && err.message ? err.message : err);
                clearTimeout(resultTimer);
                resultTimer = setTimeout(() => { profileResult.textContent = ''; }, 4000);
              }
            });
            return button;
          });
          rows.push(HTML('div', {
            style: 'display:flex;align-items:center;justify-content:space-between;gap:12px 18px;flex-wrap:wrap;width:100%;',
          },
            HTML('div', { style: 'display:flex;flex-direction:column;gap:2px;flex:1 1 220px;min-width:0;' },
              HTML('span', { style: 'font-size:13px;line-height:18px;font-weight:600;', text: title }),
              hint ? HTML('span', { class: 'llcc-muted', style: 'font-size:12px;line-height:18px;', text: hint }) : null),
            HTML('div', {
              role: 'group',
              'aria-label': title,
              style: 'display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px;',
            }, ...options)));
        }
        rows.push(HTML('span', {
          class: 'llcc-muted', style: 'font-size:11px;line-height:16px;', text: text.prefNote,
        }));
        preferenceHost.replaceChildren(...rows);
      };
      const profileHint = HTML('span', {
        class: 'llcc-muted', style: 'font-size:12px;line-height:18px;', text: text.randomConfigHint,
      });
      const profileTop = HTML('div', {
        style: 'display:flex;flex-wrap:wrap;align-items:center;gap:14px 20px;width:100%;',
      },
        HTML('div', { style: 'display:flex;flex-direction:column;gap:4px;flex:1 1 260px;min-width:0;' },
          HTML('h3', { style: 'margin:0;font-size:16px;line-height:22px;font-weight:700;', text: text.profileTitle }),
          profileHint,
          profileResult),
        HTML('div', { style: 'display:flex;flex-wrap:wrap;gap:10px;' },
          profileButton(text.randomConfig, 'generateRandomProfile', text.generated, { primary: true }),
          profileButton(text.resetAll, 'resetAll', text.restored)));
      const profileCard = HTML('div', {
        class: 'llcc-card',
        style: 'flex-direction:column;align-items:stretch;gap:14px;padding:18px;border-color:color-mix(in srgb,#d97757 45%,transparent);background:color-mix(in srgb,#d97757 9%,transparent);',
      },
        profileTop,
        HTML('div', {
          style: 'display:flex;flex-direction:column;gap:10px;width:100%;padding-top:12px;border-top:1px solid color-mix(in srgb,currentColor 12%, transparent);',
        }, preferenceHost));

      let statusNode = null;
      let rawArea = null;

      // Also created once: the text stays when the page is redrawn.
      let sections = []; // { node, card, rows: [{ node, words }] }
      let headings = []; // { node, sections }
      const filterInput = HTML('input', {
        type: 'text', class: 'llcc-field', spellcheck: 'false', autocomplete: 'off', maxlength: '100',
        placeholder: text.filterPlaceholder, 'aria-label': text.filterLabel,
        style: 'width:100%;height:36px;padding:0 36px 0 34px;',
      });
      const filterClear = HTML('button', {
        type: 'button', title: text.filterClear, 'aria-label': text.filterClear,
        style: 'position:absolute;right:6px;top:6px;display:none;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:6px;background:none;color:var(--cds-text-secondary);',
      }, svgIcon('M4.5 4.5l7 7M11.5 4.5l-7 7'));
      const filterStatus = HTML('span', {
        role: 'status', class: 'llcc-muted', style: 'font-size:12px;line-height:18px;padding:0 2px;',
      });
      const filterBox = HTML('div', {
        role: 'search',
        style: 'position:sticky;top:0;z-index:5;display:flex;flex-direction:column;gap:6px;margin:-10px 0;padding:10px 0;background:var(--cds-surface-2);',
      },
        HTML('div', { style: 'position:relative;' },
          HTML('span', {
            style: 'position:absolute;left:11px;top:10px;display:flex;pointer-events:none;color:var(--cds-text-secondary);',
          }, svgIcon('M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10ZM10.7 10.7 14 14')),
          filterInput, filterClear),
        filterStatus);

      function applyFilter() {
        const terms = termsOf(filterInput.value);
        const rows = sections.flatMap((section) => section.rows);
        let matches = matchesExactly;
        let message = '';
        if (terms.length) {
          let count = rows.filter((row) => matches(terms, row.words)).length;
          message = text.filterCount;
          if (!count) {
            matches = matchesRoughly;
            count = rows.filter((row) => matches(terms, row.words)).length;
            message = count ? text.filterFuzzy : text.filterEmpty;
          }
          message = fmt(message, { n: count });
        }
        for (const section of sections) {
          // Taken out instead of hidden, as the lines between rows depend on their neighbours.
          const shown = section.rows.filter((row) => matches(terms, row.words)).map((row) => row.node);
          section.card.replaceChildren(...shown);
          section.node.style.display = shown.length ? '' : 'none';
        }
        for (const heading of headings) {
          const shown = heading.sections.some((section) => section.card.hasChildNodes());
          heading.node.style.display = shown ? 'flex' : 'none';
          if (heading.footer) heading.footer.style.display = shown ? '' : 'none';
        }
        filterClear.style.display = filterInput.value ? 'flex' : 'none';
        filterStatus.style.display = message ? '' : 'none';
        filterStatus.textContent = message;
      }
      const clearFilter = () => {
        filterInput.value = '';
        applyFilter();
        filterInput.focus({ preventScroll: true });
      };
      let composing = false; // an input method is being used
      filterInput.addEventListener('compositionstart', () => { composing = true; });
      filterInput.addEventListener('compositionend', () => { composing = false; applyFilter(); });
      filterInput.addEventListener('blur', () => { composing = false; });
      filterInput.addEventListener('input', () => { if (!composing) applyFilter(); });
      filterClear.addEventListener('click', clearFilter);
      // Escape clears the filter first; without one it closes Claude's dialog as usual.
      const onKeyDown = (event) => {
        if (event.key !== 'Escape' || event.isComposing || !filterInput.value || document.activeElement !== filterInput) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        clearFilter();
      };
      window.addEventListener('keydown', onKeyDown, true);
      /** Stick to the very top: the padding of the scrolling element would leave a gap. */
      const placeFilter = () => {
        let scroller = container.parentElement;
        while (scroller && !/auto|scroll/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
        filterBox.style.top = scroller ? '-' + getComputedStyle(scroller).paddingTop : '0';
      };
      window.addEventListener('resize', placeFilter);

      function draw() {
        const next = document.createDocumentFragment();
        sections = [];
        headings = [];
        const add = (node) => next.append(node);
        refreshPreferences();
        add(profileCard);
        const removed = !!(state.umberFinch && state.umberFinch.removed);
        profileHint.textContent = removed ? text.randomConfigHintRemoved : text.randomConfigHint;
        statusNode = header();
        add(statusNode);
        if (removed) {
          add(HTML('div', {
            class: 'llcc-card',
            style: 'flex-direction:column;gap:4px;padding:12px 14px;border-color:color-mix(in srgb,#3fb950 45%,transparent);background:color-mix(in srgb,#3fb950 9%,transparent);',
          },
            HTML('strong', { style: 'font-size:14px;line-height:20px;font-weight:700;', text: text.removedThanksTitle }),
            HTML('span', { class: 'llcc-muted', style: 'font-size:12px;line-height:18px;', text: text.removedThanksBody })));
        }

        const observedFor = (item) => {
          if (item.layer === 'sift') return undefined;
          const bucket = item.layer === 'outer'
            ? state.observed && state.observed.facts
            : item.layer === 'given'
              ? state.observed && state.observed.given
              : state.observed && state.observed.inner;
          return bucket ? bucket[item.id] : undefined;
        };

        const itemRow = (item) => {
          const rule = state.rules[item.id] || { mode: 'pass', value: '' };
          const observed = observedFor(item);
          const observedText = observed === undefined || observed === null ? '' : String(observed);
          const mode = rule.mode || 'pass';
          const siftItem = item.layer === 'sift';
          const natural = item.natural === true;
          const naturalPreview = state.naturalValues && state.naturalValues[item.id];
          let value = '';
          let placeholder = '';
          let hint = '';
          if (mode === 'pass') {
            value = observedText;
            placeholder = siftItem
              ? text.siftPassPlaceholder
              : observedText !== ''
                ? (item.placeholder || '')
                : (natural ? text.naturalPlaceholder : text.notObserved);
            hint = siftItem ? text.siftPassHint : text.passReadonlyHint;
          } else if (mode === 'random') {
            if (item.randomFixed !== undefined) {
              value = String(item.randomFixed);
              hint = text.randomFixedHint;
            } else {
              placeholder = text.randomPlaceholder;
              hint = text.randomPlaceholder;
            }
          } else {
            value = rule.value || '';
            if (!value && natural) {
              if (naturalPreview && naturalPreview.dynamic) {
                placeholder = text.randomPlaceholder;
                hint = text.naturalDynamicHint;
              } else if (naturalPreview && naturalPreview.text !== undefined) {
                value = String(naturalPreview.text);
                placeholder = text.naturalPlaceholder;
                hint = text.naturalOverrideHint;
              } else if (naturalPreview && naturalPreview.hex) {
                value = naturalPreview.hex;
                placeholder = text.naturalPlaceholder;
                hint = text.naturalOverrideHint;
              } else if (naturalPreview && naturalPreview.empty) {
                placeholder = text.naturalNull;
                hint = text.naturalOverrideHint;
              } else if (item.naturalDynamic) {
                placeholder = text.randomPlaceholder;
                hint = text.naturalDynamicHint;
              } else {
                placeholder = text.naturalFixedLong;
                hint = text.naturalOverrideHint;
              }
            } else {
              placeholder = item.placeholder || '';
              hint = text.fixedHint;
            }
          }
          const input = ui.text({ value, placeholder, maxLength: 800 }, async (next) => {
            const current = state.rules[item.id] || { mode: 'pass', value: '' };
            if (current.mode !== 'fixed') return;
            state = await claudePlugins.invoke(PLUGIN_ID, 'setRule', item.id, { mode: 'fixed', value: next });
          });
          input.style.width = natural ? '260px' : '200px';
          input.readOnly = mode !== 'fixed';
          input.title = hint;
          input.setAttribute('aria-label', localize(item.title));
          if (mode !== 'fixed') input.style.opacity = '0.86';

          const select = ui.select([
            ['pass', text.pass],
            ['random', text.random],
            ['fixed', text.fixed],
          ], mode, async (nextMode) => {
            const current = state.rules[item.id] || { mode: 'pass', value: '' };
            let next = input.value;
            if (nextMode === 'fixed') {
              if (next === '') next = observedText || (natural ? '' : (item.placeholder || ''));
            } else {
              next = current.value || '';
            }
            try {
              state = await claudePlugins.invoke(PLUGIN_ID, 'setRule', item.id, { mode: nextMode, value: next });
            } catch (err) {
              draw();
              throw err;
            }
            draw();
          });
          select.style.minWidth = '112px';
          select.title = text.modeLegend;
          select.setAttribute('aria-label', localize(item.title) + ' mode');
          const control = HTML('div', {
            style: 'display:flex;gap:8px;align-items:center;justify-content:flex-end;flex-wrap:wrap;max-width:480px;min-width:0;',
          }, select, input);
          return ui.row({ title: localize(item.title), description: localize(item.description) }, control);
        };

        const styleGroup = (node) => {
          try {
            const head = node.querySelector && node.querySelector('.llcc-section-head');
            if (head) head.style.marginBottom = '12px';
            const heading = node.querySelector && node.querySelector('.llcc-section-head h3');
            if (heading) {
              heading.style.fontSize = '16px';
              heading.style.lineHeight = '22px';
              heading.style.fontWeight = '700';
              heading.style.letterSpacing = '.01em';
            }
          } catch {}
          return node;
        };

        const addSection = (title, rows) => {
          const node = styleGroup(ui.group(title, ...rows.map((row) => row.node)));
          sections.push({ node, card: rows[0].node.parentElement, rows });
          add(node);
        };
        /** A heading that is shown as long as one of the sections added by `fill` is. */
        const addHeading = (node, fill, footer) => {
          const first = sections.length;
          add(node);
          fill();
          if (footer) add(footer);
          headings.push({ node, sections: sections.slice(first), footer: footer || null });
        };

        const addGroup = (id) => {
          const group = catalog.groups.find((g) => g.id === id);
          if (!group) return;
          const items = catalog.items.filter((item) => item.group === id);
          if (!items.length) return;
          addSection(localize(group.title), items.map((item) => ({ node: itemRow(item), words: itemWords(item, group) })));
        };

        add(styleGroup(ui.group(text.settingsTitle,
          ui.row({ title: removed ? text.enableCli : text.enable, description: removed ? text.enableCliHint : text.enableHint },
            ui.toggle(state.antiBlock !== undefined ? state.antiBlock : state.enabled, async (on) => {
              state = await claudePlugins.invoke(PLUGIN_ID, 'setFlag', 'antiBlock', on);
            })),
          ui.row({ title: text.siftTitle, description: fmt(text.siftHint, { n: siftItemCount }) },
            ui.toggle(state.sift && state.sift.enabled === true, async (on) => {
              state = await claudePlugins.invoke(PLUGIN_ID, 'setSift', on);
              draw();
            })))));

        add(HTML('div', {
          class: 'llcc-muted',
          style: 'display:flex;flex-direction:column;gap:4px;padding:0 2px;font-size:12px;line-height:18px;',
        },
          HTML('span', { text: removed ? text.pageGuideRemoved : text.pageGuide }),
          HTML('span', { text: text.modeLegend })));

        const allGroups = catalog.groups || [];
        const desktopGroups = allGroups.filter((group) => group.platform === 'desktop');
        const cliGroups = allGroups.filter((group) => group.platform === 'cli');
        const siftGroups = allGroups.filter((group) => group.platform === 'sift');
        const desktopOuterGroups = desktopGroups.filter((group) => group.module !== 'umber-finch');
        const desktopFinchGroups = desktopGroups.filter((group) => group.module === 'umber-finch');
        const platformHeading = (title, hint) => HTML('div', {
          class: 'anti-check-platform-head',
          style: 'display:flex;flex-direction:column;gap:3px;padding-top:4px;',
        },
          HTML('h2', { style: 'margin:0;font-size:20px;line-height:26px;font-weight:700;letter-spacing:.01em;', text: title }),
          hint ? HTML('span', { class: 'llcc-muted', style: 'font-size:12px;line-height:18px;', text: hint }) : null);
        const moduleHeading = (title, hint) => HTML('div', {
          class: 'anti-check-module-head',
          style: 'display:flex;align-items:center;gap:8px;padding-top:2px;flex-wrap:wrap;',
        },
          HTML('span', { style: 'width:3px;height:20px;border-radius:2px;flex:none;background:var(--cds-fill-accent,#c96442);' }),
          HTML('h3', { style: 'margin:0;font-size:17px;line-height:23px;font-weight:700;letter-spacing:.01em;', text: title }),
          hint ? HTML('span', { class: 'llcc-muted', style: 'font-size:12px;line-height:18px;', text: hint }) : null);

        add(filterBox);
        if (!removed) {
          addHeading(platformHeading(text.desktopSection, text.desktopSectionHint), () => {
            for (const group of desktopOuterGroups) addGroup(group.id);
            if (desktopFinchGroups.length) {
              addHeading(moduleHeading(text.umberFinchSection, text.umberFinchSectionHint), () => {
                for (const group of desktopFinchGroups) addGroup(group.id);
              });
            }
          });

          const rawTemplate = state.rawRules && state.rawRules.length
            ? state.rawRules
            : (catalog.rawTemplate || []);
          rawArea = HTML('textarea', {
            class: 'llcc-field',
            spellcheck: 'false',
            style: 'width:min(720px,100%);height:160px;padding:8px 10px;resize:vertical;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:1.45;',
          });
          rawArea.value = JSON.stringify(rawTemplate, null, 2);
          rawArea.defaultValue = rawArea.value; // to notice edits that are not saved
          const rawControl = HTML('div', {
            style: 'display:flex;flex-direction:column;gap:8px;align-items:flex-end;width:min(720px,100%);',
          }, rawArea, HTML('div', { style: 'display:flex;justify-content:flex-end;' },
            ui.button(text.saveRaw, async () => {
              let parsed;
              try { parsed = JSON.parse(rawArea.value || '[]'); } catch { throw new Error(text.invalidJson); }
              if (!Array.isArray(parsed)) throw new Error(text.invalidJson);
              state = await claudePlugins.invoke(PLUGIN_ID, 'setRawRules', parsed);
              draw();
            })));
          addSection(text.advanced, [{
            node: ui.row({ title: text.rawTitle, description: text.rawHint }, rawControl),
            words: searchable([text.rawTitle, text.advanced]),
          }]);
        }

        if (cliGroups.length) {
          addHeading(platformHeading(text.cliSection, text.cliSectionHint), () => {
            for (const group of cliGroups) addGroup(group.id);
          });
        }

        if (siftGroups.length) {
          const siftOthersNote = HTML('div', {
            class: 'llcc-muted',
            style: 'display:flex;flex-direction:column;gap:3px;padding:0 2px;font-size:12px;line-height:18px;',
          },
            HTML('strong', { style: 'font-size:12px;line-height:18px;font-weight:600;', text: text.siftOthersTitle }),
            HTML('span', { text: text.siftOthersNote }));
          addHeading(moduleHeading(text.siftSection, fmt(text.siftSectionHint, { n: siftItemCount })), () => {
            for (const group of siftGroups) addGroup(group.id);
          }, siftOthersNote);
        }

        applyFilter();
        container.replaceChildren(next);
        placeFilter();
      }

      draw();

      // Follow the main process while the page is shown. The rows are only drawn
      // again when that cannot interrupt someone who is editing them.
      const statusOf = (s) => JSON.stringify([s.crypto, s.stats, s.rules, s.sift, s.umberFinch]);
      const rowsOf = (s) => JSON.stringify([s.observed, s.rules, s.rawRules, s.antiBlock, s.preferences, s.sift && s.sift.enabled, s.umberFinch && s.umberFinch.removed]);
      let reading = false;
      const timer = setInterval(async () => {
        if (reading || document.visibilityState !== 'visible') return;
        reading = true;
        try {
          const before = state;
          const next = await claudePlugins.invoke(PLUGIN_ID, 'getState');
          if (state !== before) return; // changed here in the meantime
          const active = container.contains(document.activeElement) ? document.activeElement : null;
          const editing = (active === filterInput ? composing : active?.matches('input, select, textarea'))
            || !!(rawArea && rawArea.value !== rawArea.defaultValue);
          if (rowsOf(next) !== rowsOf(state) && !editing) {
            state = next;
            const { selectionStart, selectionEnd } = filterInput;
            draw();
            if (active?.isConnected) active.focus({ preventScroll: true });
            if (active === filterInput) filterInput.setSelectionRange(selectionStart, selectionEnd);
          } else if (statusOf(next) !== statusOf(state)) {
            state = { ...state, crypto: next.crypto, stats: next.stats };
            const status = header();
            statusNode.replaceWith(status);
            statusNode = status;
          }
        } catch { /* tried again at the next turn */ } finally {
          reading = false;
        }
      }, REFRESH_TIME);
      return () => {
        clearInterval(timer);
        clearTimeout(resultTimer);
        window.removeEventListener('keydown', onKeyDown, true);
        window.removeEventListener('resize', placeFilter);
      };
    },
  });
})();
