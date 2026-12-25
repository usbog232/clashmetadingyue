# Clash Meta (Mihomo) & OpenClash 旁路由分流优化配置

本仓库提供一套经过实测优化的 **OpenWrt 旁路由 + OpenClash（Mihomo Meta 内核）** 完整配置与订阅转换分流模板，开箱即用，支持 **ChatGPT / Gemini / Claude / 各类海外应用独立分流**。

---

## 📁 仓库文件说明

| 文件路径 | 说明 |
| --- | --- |
| `openclash/openclash.uci` | **OpenClash 插件完整配置（已脱敏）**，直接替换 OpenWrt 的 `/etc/config/openclash` 即可一键复刻全部优化开关与分流模板 |
| `openclash/openclash-runtime.yaml` | **Mihomo/Clash 运行时 YAML 模板（已脱敏）**，包含完整 `dns`、`tun`、`sniffer`、`proxy-groups`、`rule-providers` 与 `rules` |
| `new-meta.ini` | Subconverter 订阅转换分流模板（每个应用组均提供 `五区 / 冷门节点 / 全部节点 / 自动选择 / Default`，已含 `✨ Gemini`、`✴️ Claude`、`🤖 ChatGPT`） |
| `metafenliu.ini` | Subconverter 精简分流模板（应用组不提供全节点越权，全节点仅放在 `Default / 漏网之鱼`，同样已含 `✨ Gemini`、`✴️ Claude`） |
| `clash-verge-override.js` | **Clash Verge / Clash Verge Rev 专用 JS 扩展覆写脚本**，1:1 复刻 `new-meta.ini` + `base-meta.yaml`，零第三方订阅转换、本地直接覆写原始订阅 |

---

## ✨ 已内置的核心优化（替换即 100% 完全复刻界面全部设置）

> **重点说明**：使用本仓库的 **`openclash/openclash.uci`** 直接覆盖软路由上的 **`/etc/config/openclash`**，即可 **100% 完全复刻 OpenClash 网页后台界面上的全部设置**（无需手动逐页勾选，仅需填入你自己的机场订阅链接和密码即可生效）。

### 📋 界面配置完整覆盖清单

| OpenClash 界面标签 | 是否 100% 复刻 | 覆盖内容说明 |
| --- | :---: | --- |
| **插件设置**（全部 12 个子标签） | ✅ **完全复刻** | `模式设置`（Fake-IP Mix + 混合栈）、`流量控制`（旁路由兼容、绕过大陆 IP）、`DNS 设置`、`流媒体增强`、`黑白名单`、`外部控制`、`IPv6 设置`、`GEO 数据库订阅`、`大陆白名单订阅`、`定时重启`、`内核测试`、`开发者选项` 的所有开关与参数 |
| **覆写设置** | ✅ **完全复刻** | 自定义上游 DNS 列表（国内 DoH + 双 DoT Fallback）、Fake-IP 过滤开关、HTTPS 测速地址与 300s 间隔、Sniffer 域名嗅探、TCP 并发、统一延迟等全部覆写项 |
| **配置订阅** | ✅ **完全复刻** | 订阅转换后端、`new-meta.ini` 分流模板地址、节点关键词过滤正则、UDP / 跳过证书校验等全部参数（已脱敏，填入你的订阅链接即可） |
| **配置管理** | 自动生成 | 填好订阅链接并点击一次「更新配置」后自动生成对应 `.yaml` 节点文件 |

### 🔧 核心调优亮点

- **AI 独立分流**：`🤖 ChatGPT`（`openai`）、`✨ Gemini`（`google-gemini` + `google-deepmind`）、`✴️ Claude`（`anthropic`）、`🧠 AI`（`category-ai-!cn`）各自独立选择地区节点，优先级高于 `Google`。
- **HTTPS 测速防劫持**：`urltest` 统一使用 `https://www.gstatic.com/generate_204`（间隔 `300s`），避免明文 HTTP 测速被机场劫持导致大量误判超时。
- **全加密 Fallback DNS**：`nameserver` 使用国内 DoH（`doh.pub` + `dns.alidns.com`），`fallback` 使用双 DoT（`tls://dns.google` + `tls://1.1.1.1`），淘汰易被污染的明文 UDP `8.8.8.8`。
- **高性能 TUN 栈**：`fake-ip-mix` + `mixed` 协议栈（TCP 走内核 system 栈、UDP 走 gvisor，兼顾高吞吐与游戏/UDP 兼容性）。
- **错峰自动更新、防进程残留**：Geo / Chnroute 更新任务错峰在周一凌晨 `02:00 / 03:00 / 04:00` 执行，关闭定时强制重启，避免并发重启导致旧 `clash` 进程残留占用端口。

---

## 🚀 快速使用：通过 SSH 一键替换 OpenClash 配置（推荐）

> 前提：你的 OpenWrt 已安装 `luci-app-openclash` 和 Mihomo Meta 内核，并已设为旁路由模式（关闭 LAN 口 DHCP、开启 LAN 口 IP 动态伪装）。

### 1. 先做 OpenWrt 系统层 3 项必改优化（SSH 登录软路由执行）

```sh
# 1. 关闭防火墙软件流量卸载（必须关闭，否则会绕过 OpenClash TUN/分流导致断流）
uci set firewall.@defaults[0].flow_offloading='0'
uci set firewall.@zone[0].masq='1'
uci commit firewall

# 2. 删除会破坏 Fake-IP 的最小 DNS TTL 限制
uci -q delete dhcp.@dnsmasq[0].min_ttl || true
uci commit dhcp

# 3. 为软路由自身配置双上游 DNS
uci -q delete network.lan.dns || true
uci add_list network.lan.dns='223.5.5.5'
uci add_list network.lan.dns='119.29.29.29'
uci commit network

/etc/init.d/firewall reload
/etc/init.d/dnsmasq restart
```

### 2. 备份原配置并直接下载覆盖 `/etc/config/openclash`

SSH 登录 OpenWrt 软路由后执行：

```sh
# 1. 备份你原有的 OpenClash 配置
cp -a /etc/config/openclash /etc/config/openclash.bak.$(date +%Y%m%d)

# 2. 下载本仓库优化好的配置直接覆盖 /etc/config/openclash
curl -fsSL "https://raw.githubusercontent.com/usbog232/clashmetadingyue/main/openclash/openclash.uci" -o /etc/config/openclash
chmod 600 /etc/config/openclash
```

*(如果软路由本地拉取 GitHub 较慢，可先把 `openclash/openclash.uci` 下载到电脑，再执行 `scp openclash.uci root@<软路由IP>:/etc/config/openclash` 上传覆盖。)*

### 3. 填入你自己的订阅链接与密码（共 3 处）

编辑 `/etc/config/openclash`（或直接在 OpenWrt 网页后台修改）：

- `YOUR_SUBSCRIPTION_URL_HERE` → 替换为**你自己的机场订阅链接**
- `YOUR_DASHBOARD_SECRET` → 替换为**你自定义的 Clash 面板密码**
- `YOUR_PROXY_PASSWORD` → 替换为**你自定义的本地代理认证密码**（如不需要可在网页后台关闭认证）

也可以直接用 `uci` 命令在 SSH 中快速替换：

```sh
uci set openclash.@config_subscribe[0].address='你的机场订阅链接'
uci set openclash.config.dashboard_password='你的面板密码'
uci set openclash.@authentication[0].password='你的代理密码'
uci commit openclash
```

### 4. 重启 OpenClash 并更新一次订阅

```sh
/etc/init.d/openclash stop
sleep 2
killall -9 clash 2>/dev/null || true
/etc/init.d/openclash start
```

然后打开 OpenWrt 网页后台 → **`服务` → `OpenClash` → `配置订阅`** → 点击 **更新配置**，等待自动拉取并启动完成后，打开控制面板即可看到所有分流策略组。

---

## 🧩 方式 B（备选）：仅使用 YAML 运行时配置

如果你不想覆盖自己的 `/etc/config/openclash`，只想单独套用本仓库的 YAML 配置：

1. 下载 `openclash/openclash-runtime.yaml`，将其中的 `YOUR_SUBSCRIPTION_URL_HERE`、`YOUR_DASHBOARD_SECRET`、`YOUR_PROXY_PASSWORD` 替换为你自己的信息。
2. 上传到软路由的 **`/etc/openclash/config/`** 目录（例如 `/etc/openclash/config/my-config.yaml`）。
3. 进入 OpenWrt 后台 → `服务` → `OpenClash` → `配置管理` → 勾选该配置并点击 **应用配置**。

---

## ✅ 验证与排错

```sh
# 1. 确认只有一个 clash 进程运行（避免旧进程残留占端口）
ps w | grep "/etc/openclash/clash" | grep -v grep

# 2. 确认 9090 / 7874 / 7890-7895 端口已正常监听
netstat -tlpn | grep clash

# 3. 测试国内外 DNS 分流
nslookup baidu.com 127.0.0.1         # 应返回真实国内 IP
nslookup gemini.google.com 127.0.0.1 # 应返回 Fake-IP (198.18.x.x)
```

> **一键还原**：如果替换后想恢复原配置，执行：
> ```sh
> cp -a /etc/config/openclash.bak.* /etc/config/openclash
> /etc/init.d/openclash restart
> ```
