<h1 align="center">Anti Check</h1>

<p align="center"><strong>简体中文</strong> · <a href="README.en.md">English</a></p>

<p align="center">
  <img src="docs/images/anti-check-mark.svg" width="180" height="180" alt="anti-check">
</p>

<p align="center"><strong>Claude 在查我的电脑，我也要看它查了什么。</strong></p>

<p align="center">
  <a href="#为什么写这个插件">为什么写</a> ·
  <a href="#打开面板">打开面板</a> ·
  <a href="#读懂原样值">读懂原样值</a> ·
  <a href="#查看证据">查看证据</a> ·
  <a href="https://github.com/LiteLoaderCC/LiteloaderCC/blob/main/README.md">回到 LiteLoaderCC</a>
</p>

## 为什么写这个插件

显卡驱动、主板型号、电脑开了多久……我本来只想问 Claude 一个编程问题，没想到它对我的电脑也有这么多问题。

最让我火大的是 **`umber-finch`**。在我分析的 Windows 版本里，一部分设备检查代码加密存放在本机，密钥由服务端提供。想弄清它在查什么，我还得先把这段代码单独跑一遍。

**Fuck Claude!** 我想把这些检查项摆到用户眼前。

所以我给 [LiteLoaderCC](https://github.com/LiteLoaderCC/LiteloaderCC/blob/main/README.md) 写了 **anti-check**。加载器负责管理插件，anti-check 负责展示设备检查项和本机取值。插件列表里找 `anti-check`，设置里写的 **Anti-block** 是它的功能开关。只看原始值，保持默认设置就行。

## 打开面板

<table>
  <tr>
    <td width="40%"><img src="docs/images/login.png" alt="登录页的设置 LiteLoaderCC 插件入口"></td>
    <td width="60%"><img src="docs/images/panel.png" alt="LiteLoaderCC 面板左侧，盾牌图标旁是 anti-check"></td>
  </tr>
  <tr>
    <td align="center">① 登录页就有插件入口</td>
    <td align="center">② 左侧找到盾牌图标和 anti-check</td>
  </tr>
</table>

1. **进入 LiteLoaderCC。** 在登录页点「设置 LiteLoaderCC 插件」，或在 Claude 的设置里打开「LiteLoaderCC」。
2. **点左侧的 Anti Check。** 如果列表里没有，把本仓库放进 LiteLoaderCC 的插件目录（Windows 为 `%APPDATA%\LiteLoaderCC\plugins\anti-check`，macOS 为 `~/Library/Application Support/LiteLoaderCC/plugins/anti-check`），然后重启 Claude。
3. **先看「桌面端设备检查」。** 挑一条你熟悉的信息，例如系统版本，和电脑设置里的版本号对照一下。字段太多时用列表上方的筛选框，名称、编号、说明和注册表项都能搜，也支持模糊匹配。

![Anti Check 插件主页面：配置方案、解密状态、Hook 状态、密钥与规则统计](docs/images/anti-check-panel.png)

## 读懂原样值

| 你在面板里看到的 | 它是什么意思 |
| --- | --- |
| 原样 | 这一项保留本机的取值。旁边的只读框用来显示观察到的值。 |
| 尚未观察到原样值 | 插件还没看到这一项的取值。先留空，别把它当成数字 0。 |
| Umber Finch 模块 | 桌面端设备检查组件相关的信息。 |
| Claude Code CLI | 命令行端的单独分区。比如 CPU 和内存，使用事件里记录的是进程用量。 |

**发截图前，先遮住用户名、完整路径和机器标识。** 面板里能看到的是真实的本机信息。

时区、locale、国家代码、首选语言列表、显示器列表、空闲时长分档、应用版本和启动耗时现在也都在可自定义字段里，可以保留原样、固定成自定义值或随机生成。随机配置下方可以选择**地区偏好**（默认美国，另有英国、加拿大、澳大利亚、新西兰、爱尔兰、德国、法国、荷兰、瑞士、瑞典、挪威、丹麦、芬兰、波兰、西班牙、意大利、日本、韩国、新加坡，覆盖常见 VPN 出口地区）和**硬件档位**（均衡 / 入门 / 高性能；只控制 CPU/主板/显卡/内存/硬盘的性能档位，显示器预设固定为单屏），点击「生成随机配置」时会按这些偏好生成配套字段。随机配置的地区池不会生成中国相关的时区、语言或国家代码（如 `zh-CN`、`Asia/Shanghai`、`CN`、`HK`、`MO`、`TW`）；手动固定值不受这个池限制。时区/语言/国家最好跟实际出口地区保持一致，否则字段之间或与网络出口不一致反而更显眼。

内层 umber-finch 方面，除原有 29 个详细字段外，其余 110 条已知原生查询也都有自然合成编码器：生成随机配置时按当前画像生成对应的内存/电源/显示器/CPU/注册表/令牌/TPM/固件表/网络表等结构，单条仍可填 hex/文本覆盖；未生成规则或设为原样时原样透传，不再用全零响应兜底。应用版本 `d224` 默认保持真实值。CLI 改写不修改 `device_id`、`rh`、`session_id` 和 `account_uuid`，只调整 process 画像、env、tengu_init、CLI flags、权限字段和路径用户名。

桌面端网页里还有第三方反欺诈 Sift 的 1×1 GIF 信标（发往 `s-cdn.anthropic.com/images/*.gif?...`）。面板里的**「改写 Sift 浏览器上报」**开关默认关闭；打开后，插件通过 CDP `Fetch` 在主进程拦截这类信标请求，在发出前把 38 个设备/环境字段（`uu`、`hc`、`fhc`、`fdm`、`sw`、`sh`、`fsw`、`fsh`、`ow`、`oh`、`cd`、`fcd`、`tp`、`ftp`、`ft`、`to`、`d`、`l`、`fl`、`fte`、`fts`、`fcg`、`fc`、`fic`、`ffc`、`fm`、`frm`、`fhdr`、`cf`、`fad`、`fvch`、`fmf`、`ph`、`fph`、`mh`、`np`、`nm`、`fpdf`）替换为与当前随机配置配套的一套稳定画像，并同步写入 `__ssid` cookie；控制面板按这 38 个 query 字段逐项列出，其余账号/会话/页面/环境参数在列表底部说明。不改 `ui`、`S` 等账号/会话字段，也不修改浏览器原生 API；点击「生成随机配置」会同时轮换 Sift 画像和 cookie，「全部恢复原样」会关闭并清理 `__ssid`。这会改变反欺诈风控信号，且只改写客户端发出的信标，服务端事件不在范围内。

## 查看证据

![一次抓包中服务端指定 26 项检查；另一次离线运行中程序发起 153 次系统查询，生成 136 个报告字段。](docs/images/intro-evidence.svg)

我在一次抓包里看到，服务器指定了 **26 项检查**。把同一版本的检查组件单独跑一遍，它向本机系统查询了 **153 次**，最后生成一份包含 **136 个字段**的报告。图里的 153 数的是本机查询次数。

[三端字段清单](https://github.com/LiteLoaderCC/LiteloaderCC/blob/main/docs/field-reference.zh-CN.md) · [桌面端隐私图解](https://github.com/LiteLoaderCC/LiteloaderCC/blob/main/docs/desktop-privacy-guide.md) · [插件界面文案](renderer.js) · [项目首页](https://github.com/LiteLoaderCC/LiteloaderCC/blob/main/README.md)

---

<p align="center"><strong>友情链接</strong> · <a href="https://linux.do/">LINUX DO</a></p>
