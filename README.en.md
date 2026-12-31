<h1 align="center">Anti Check</h1>

<p align="center"><a href="README.md">简体中文</a> · <strong>English</strong></p>

<p align="center">
  <img src="docs/images/anti-check-mark.svg" width="180" height="180" alt="anti-check">
</p>

<p align="center"><strong>If Claude checks my computer, I want to see what it checks.</strong></p>

<p align="center">
  <a href="#why-i-wrote-this-plugin">Why I built it</a> ·
  <a href="#open-the-panel">Open the panel</a> ·
  <a href="#read-the-values">Read the values</a> ·
  <a href="#evidence">Evidence</a> ·
  <a href="https://github.com/LiteLoaderCC/LiteloaderCC/blob/main/README.en.md">Back to LiteLoaderCC</a>
</p>

## Why I wrote this plugin

My graphics driver, my motherboard, how long my computer has been running… I came to Claude with a programming question. It turns out Claude had a few questions about my computer, too.

What bothered me most was **`umber-finch`**. In the Windows version I examined, part of the device check code is stored locally in encrypted form. The server supplies the key. To see what the component actually queried, I had to run it separately.

**Fuck Claude!** I wanted those checks out in the open.

That's why I wrote **anti-check** for [LiteLoaderCC](https://github.com/LiteLoaderCC/LiteloaderCC). The loader manages plugins. This plugin shows device checks and the values observed on your computer. **anti-check** is the name in the sidebar; **Anti-block** is a switch in its settings. Leave the defaults in place to view original values.

## Open the panel

<table>
  <tr>
    <td width="40%"><img src="docs/images/login.png" alt="Set up LiteLoaderCC plugins on the sign-in screen"></td>
    <td width="60%"><img src="docs/images/panel.png" alt="The shield icon next to anti-check in the LiteLoaderCC sidebar"></td>
  </tr>
  <tr>
    <td align="center">① Open the panel before signing in</td>
    <td align="center">② Look for the shield next to anti-check</td>
  </tr>
</table>

1. **Open LiteLoaderCC.** Choose **Set up LiteLoaderCC plugins** on the sign-in screen, or open **LiteLoaderCC** in Claude's settings.
2. **Select Anti Check** in the sidebar. If it is not listed, copy this repository into the LiteLoaderCC plugins directory (Windows: `%APPDATA%\LiteLoaderCC\plugins\anti-check`, macOS: `~/Library/Application Support/LiteLoaderCC/plugins/anti-check`) and restart Claude.
3. **Start with Desktop device check.** Pick something familiar, such as your operating system version, and compare it with the version shown in your system settings. The filter box above the list finds fields by name, id, description or registry key, and also shows similar matches.

![Anti Check plugin main page: profile scheme, decryption status, hook status, key and rule statistics](docs/images/anti-check-panel.png)

## Read the values

| Label in the panel | Meaning |
| --- | --- |
| Passthrough | The original value is left unchanged. The read-only box shows what the plugin observed. |
| Real value not observed yet | The plugin hasn't seen a value for this item. A blank field doesn't mean zero. |
| Umber Finch module | Information about the desktop device check component. |
| Claude Code CLI | A separate section for the command line. CPU and memory figures in usage events describe the process's resource use. |

**Before sharing screenshots, hide usernames, full paths, and device identifiers.** The panel can display real values from your computer.

Time zone, locale, country code, preferred languages, display list, idle bucket, app version, and startup time are now customizable fields too: keep the original value, fix a custom value, or generate a random one. Below the profile actions you can choose a **region preference** (United States by default, plus United Kingdom, Canada, Australia, New Zealand, Ireland, Germany, France, Netherlands, Switzerland, Sweden, Norway, Denmark, Finland, Poland, Spain, Italy, Japan, South Korea, and Singapore — covering common VPN exit regions) and a **hardware tier** (Balanced / Entry / High-end; it only controls CPU/motherboard/GPU/memory/disk tiers, and display presets are always single-screen); Generate random profile uses these preferences to produce matching fields. The random profile pool never generates China-related time zones, locales, or country codes (such as `zh-CN`, `Asia/Shanghai`, `CN`, `HK`, `MO`, `TW`); fixed custom values are not restricted by that pool. Keep time zone, language, and country aligned with your actual egress region, otherwise the mismatch between fields or with the network exit can stand out even more.

For the inner umber-finch module, beyond the original 29 detailed fields, the other 110 known native queries now have natural synthetic encoders too: generating a random profile builds profile-matching memory, power, display, CPU, registry, token, TPM, firmware-table, and network-table structures, while each query can still be overridden with hex/text. Queries without a generated rule or set to Passthrough keep their original value; all-zero fallbacks are no longer used. `d224` keeps the real Claude version by default. CLI rewriting never changes `device_id`, `rh`, `session_id`, or `account_uuid`; it only adjusts the process profile, env, tengu_init, CLI flags, permission fields, and path user names.

The desktop web pages also carry a third-party Sift anti-fraud 1×1 GIF beacon (to `s-cdn.anthropic.com/images/*.gif?...`). The **Rewrite Sift browser beacons** switch defaults to off. When enabled, the plugin intercepts those beacon requests in the main process through CDP `Fetch` and replaces 38 device/environment fields (`uu`, `hc`, `fhc`, `fdm`, `sw`, `sh`, `fsw`, `fsh`, `ow`, `oh`, `cd`, `fcd`, `tp`, `ftp`, `ft`, `to`, `d`, `l`, `fl`, `fte`, `fts`, `fcg`, `fc`, `fic`, `ffc`, `fm`, `frm`, `fhdr`, `cf`, `fad`, `fvch`, `fmf`, `ph`, `fph`, `mh`, `np`, `nm`, `fpdf`) with a stable synthetic profile tied to the current random configuration, and writes the matching `__ssid` cookie. The panel lists these 38 query fields one by one and summarizes the remaining account/session/page/environment parameters at the bottom. It leaves account/session fields such as `ui` and `S` unchanged and does not patch browser APIs. Generating a random profile rotates both the Sift profile and cookie; Reset to passthrough disables rewriting and clears `__ssid`. This changes anti-fraud risk signals, and it only rewrites client-side beacons, not server-side events.

## Evidence

![One captured response requested 26 checks. A separate offline run made 153 local queries and produced 136 report fields.](docs/images/intro-evidence.en.svg)

In one captured response, the server requested **26 checks**. When I ran the same version of the component offline, it made **153 queries** to the local system and produced a report with **136 fields**. That's 153 local queries, not 153 network requests.

[Field guide](https://github.com/LiteLoaderCC/LiteloaderCC/blob/main/docs/field-reference.md) · [Desktop privacy guide (Chinese)](https://github.com/LiteLoaderCC/LiteloaderCC/blob/main/docs/desktop-privacy-guide.md) · [UI labels](renderer.js) · [LiteLoaderCC home](https://github.com/LiteLoaderCC/LiteloaderCC/blob/main/README.en.md)

---

<p align="center"><strong>Community links</strong> · <a href="https://linux.do/">LINUX DO</a></p>
