/**
 * Clash Verge / Clash Verge Rev 扩展脚本（通用版：同时兼容单订阅 proxies + 多机场 proxy-providers）
 * 1:1 复刻 usbog232/clashmetadingyue/new-meta.ini（2026-09-27 修订版）+ base-meta.yaml
 */

// 1. 节点清洗：剔除机场展示 / 说明 / 防失联 / 流量提示节点
const EXCLUDE_PATTERN =
  "流量|套餐|到期|剩余|重置|官网|网站|最新网址|防失联|失联|官网地址|公告|通知|TG|Telegram|电报|群|频道|说明|使用说明|QQ群|客服|工单|订阅|Expire|Traffic|Reset|Remaining|Official|Website";
const EXCLUDE_PROXY_REGEX = new RegExp(EXCLUDE_PATTERN, "i");
const EXCLUDE_FILTER_RE2 = `(?i)(${EXCLUDE_PATTERN})`;

// 2. 测速参数（与 new-meta.ini 一致：300s 间隔，300ms 容差）
const TEST_URL = "https://www.gstatic.com/generate_204";
const TEST_INTERVAL = 300;
const TEST_TOLERANCE = 300;

// 3. 五大地区测速组定义（同时兼容 JS RegExp 与 Mihomo Go RE2 filter）
const REGION_DEFS = [
  {
    name: "🇭🇰 HK",
    pattern: "🇭🇰|香港|\\bHK\\b|hong\\s*kong",
    regex: /(🇭🇰|香港|\bHK\b|hong\s*kong)/i,
  },
  {
    name: "🇹🇼 TW",
    pattern: "🇹🇼|台湾|\\bTW\\b|taiwan|taipei|hinet",
    regex: /(🇹🇼|台湾|\bTW\b|taiwan|taipei|hinet)/i,
  },
  {
    name: "🇯🇵 JP",
    pattern: "🇯🇵|日本|\\bJP\\b|tokyo|osaka",
    regex: /(🇯🇵|日本|\bJP\b|tokyo|osaka)/i,
  },
  {
    name: "🇸🇬 SG",
    pattern: "🇸🇬|新加坡|\\bSG\\b|singapore",
    regex: /(🇸🇬|新加坡|\bSG\b|singapore)/i,
  },
  {
    name: "🇺🇸 US",
    pattern: "🇺🇸|美国|\\bUS\\b|united\\s*states|los\\s*angeles|san\\s*jose|seattle|new\\s*york",
    regex: /(🇺🇸|美国|\bUS\b|united\s*states|los\s*angeles|san\s*jose|seattle|new\s*york)/i,
  },
];

// 冷门节点排除正则（排除五大地区 + 机场提示节点，兼容 Mihomo Go RE2）
const COLD_EXCLUDE_RE2 = `(?i)(${REGION_DEFS.map((d) => d.pattern).join("|")}|${EXCLUDE_PATTERN})`;

// 4. 外部规则集（对应 new-meta.ini 中 5 条 Aethersailor 补丁，由 Mihomo 内核定时更新）
const RULE_PROVIDERS = {
  Custom_Direct_Domain: {
    type: "http",
    behavior: "domain",
    format: "yaml",
    url: "https://testingcf.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule/Custom_Direct_Domain.yaml",
    path: "./ruleset/Custom_Direct_Domain.yaml",
    interval: 28800,
  },
  Custom_Direct_Classical_IP: {
    type: "http",
    behavior: "classical",
    format: "yaml",
    url: "https://testingcf.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule/Custom_Direct_Classical_IP.yaml",
    path: "./ruleset/Custom_Direct_Classical_IP.yaml",
    interval: 28800,
  },
  Custom_Proxy_Domain: {
    type: "http",
    behavior: "domain",
    format: "yaml",
    url: "https://testingcf.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule/Custom_Proxy_Domain.yaml",
    path: "./ruleset/Custom_Proxy_Domain.yaml",
    interval: 28800,
  },
  Custom_Proxy_Classical_IP: {
    type: "http",
    behavior: "classical",
    format: "yaml",
    url: "https://testingcf.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule/Custom_Proxy_Classical_IP.yaml",
    path: "./ruleset/Custom_Proxy_Classical_IP.yaml",
    interval: 28800,
  },
  Custom_Port_Direct: {
    type: "http",
    behavior: "classical",
    format: "yaml",
    url: "https://testingcf.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule/Custom_Port_Direct.yaml",
    path: "./ruleset/Custom_Port_Direct.yaml",
    interval: 28800,
  },
};

// 5. DNS 配置（Fake-IP 增强，适配 Clash Verge 桌面端 / TUN 模式）
const DNS_CONFIG = {
  enable: true,
  ipv6: false,
  "prefer-h3": false,
  "respect-rules": true,
  "enhanced-mode": "fake-ip",
  "fake-ip-range": "198.18.0.1/16",
  "fake-ip-filter": [
    "*.lan",
    "*.local",
    "*.localdomain",
    "localhost",
    "localhost.ptlogin2.qq.com",
    "+.msftconnecttest.com",
    "+.msftncsi.com",
    "time.*",
    "ntp.*",
    "time.windows.com",
    "time.apple.com",
    "time.cloudflare.com",
    "router.asus.com",
    "routerlogin.net",
  ],
  "default-nameserver": ["223.5.5.5", "119.29.29.29"],
  nameserver: [
    "https://dns.alidns.com/dns-query",
    "https://doh.pub/dns-query",
  ],
  "proxy-server-nameserver": [
    "https://dns.alidns.com/dns-query",
    "https://doh.pub/dns-query",
  ],
  fallback: ["tls://1.1.1.1:853", "tls://8.8.8.8:853"],
  "fallback-filter": {
    geoip: true,
    "geoip-code": "CN",
    ipcidr: ["240.0.0.0/4"],
  },
  "nameserver-policy": {
    "geosite:cn,private": [
      "https://dns.alidns.com/dns-query",
      "https://doh.pub/dns-query",
    ],
    "geosite:geolocation-!cn": [
      "https://dns.cloudflare.com/dns-query",
      "https://dns.google/dns-query",
    ],
  },
};

function main(config, profileName) {
  if (!config || typeof config !== "object") {
    return config;
  }

  const rawProxies = Array.isArray(config.proxies) ? config.proxies : [];
  const rawProviders =
    config["proxy-providers"] && typeof config["proxy-providers"] === "object"
      ? config["proxy-providers"]
      : {};
  const providerNames = Object.keys(rawProviders);

  const hasProxies = rawProxies.length > 0;
  const hasProviders = providerNames.length > 0;

  // 容错：既没有 proxies 也没有 proxy-providers 时原样返回
  if (!hasProxies && !hasProviders) {
    return config;
  }

  // 若存在 proxy-providers（多机场合并模式），自动补齐健康检查与默认过滤词
  if (hasProviders) {
    for (const pName of providerNames) {
      const provider = rawProviders[pName];
      if (!provider || typeof provider !== "object") continue;
      if (!provider["health-check"]) {
        provider["health-check"] = {
          enable: true,
          url: TEST_URL,
          interval: TEST_INTERVAL,
        };
      }
      if (!provider["exclude-filter"]) {
        provider["exclude-filter"] = EXCLUDE_FILTER_RE2;
      }
    }
  }

  // 清洗静态 proxies 中的无效节点（如有）
  let allProxyNames = [];
  if (hasProxies) {
    const cleanedProxies = rawProxies.filter(
      (p) => p && p.name && !EXCLUDE_PROXY_REGEX.test(p.name)
    );
    const effectiveProxies = cleanedProxies.length > 0 ? cleanedProxies : rawProxies;
    config.proxies = effectiveProxies;
    allProxyNames = effectiveProxies.map((p) => p.name);
  }

  // 构建五大地区测速组
  const regionGroups = [];
  const matchedMajorSet = new Set();

  for (const def of REGION_DEFS) {
    const matched = allProxyNames.filter((name) => def.regex.test(name));
    matched.forEach((n) => matchedMajorSet.add(n));

    if (hasProviders) {
      const group = {
        name: def.name,
        type: "url-test",
        use: providerNames,
        filter: `(?i)(${def.pattern})`,
        "exclude-filter": EXCLUDE_FILTER_RE2,
        url: TEST_URL,
        interval: TEST_INTERVAL,
        tolerance: TEST_TOLERANCE,
      };
      if (matched.length > 0) {
        group.proxies = matched;
      }
      regionGroups.push(group);
    } else if (matched.length > 0) {
      // 纯单订阅模式：自动跳过没有节点的空地区，避免 Mihomo 报错
      regionGroups.push({
        name: def.name,
        type: "url-test",
        url: TEST_URL,
        interval: TEST_INTERVAL,
        tolerance: TEST_TOLERANCE,
        proxies: matched,
      });
    }
  }

  // 冷门节点池（排除 HK/TW/JP/SG/US 五大区，selector 手动选择）
  const coldProxies = allProxyNames.filter((name) => !matchedMajorSet.has(name));
  if (hasProviders) {
    const coldGroup = {
      name: "🧊 冷门节点",
      type: "select",
      use: providerNames,
      "exclude-filter": COLD_EXCLUDE_RE2,
    };
    if (coldProxies.length > 0) {
      coldGroup.proxies = coldProxies;
    }
    regionGroups.push(coldGroup);
  } else if (coldProxies.length > 0) {
    regionGroups.push({
      name: "🧊 冷门节点",
      type: "select",
      proxies: coldProxies,
    });
  }

  // 记录所有真实存在的底层组名，确保上层 select 引用永不悬空
  const availableSubGroups = new Set([
    ...regionGroups.map((g) => g.name),
    "🧭 全部节点",
    "♻️ 自动选择",
    "🚀 手动选择",
    "🌐 Default",
    "🐟 漏网之鱼",
    "🐟 遵循规则",
    "DIRECT",
    "REJECT",
  ]);

  const filterExisting = (list) => {
    const out = [];
    for (const item of list) {
      if (availableSubGroups.has(item) && !out.includes(item)) {
        out.push(item);
      }
    }
    return out;
  };

  // 五大区 + 冷门节点的标准顺序
  const FIVE_AND_COLD = ["🇭🇰 HK", "🇹🇼 TW", "🇯🇵 JP", "🇸🇬 SG", "🇺🇸 US", "🧊 冷门节点"];

  // 标准应用组选项（无 DIRECT）
  const STD_PROXY_ONLY = filterExisting([
    ...FIVE_AND_COLD,
    "🧭 全部节点",
    "♻️ 自动选择",
    "🌐 Default",
  ]);

  // 标准应用组选项（含 DIRECT 在后）
  const STD_WITH_DIRECT = filterExisting([
    ...FIVE_AND_COLD,
    "🧭 全部节点",
    "♻️ 自动选择",
    "DIRECT",
    "🌐 Default",
  ]);

  // 直连优先应用组选项（DIRECT 在最前）
  const DIRECT_FIRST = filterExisting([
    "DIRECT",
    ...FIVE_AND_COLD,
    "🧭 全部节点",
    "♻️ 自动选择",
    "🌐 Default",
  ]);

  // 2) 应用分流策略组（完整对应 new-meta.ini 第 2 节）
  const appGroups = [
    { name: "📦 Notion", type: "select", proxies: STD_WITH_DIRECT },
    { name: "🍎 Apple", type: "select", proxies: STD_WITH_DIRECT },
    { name: "🤖 ChatGPT", type: "select", proxies: STD_PROXY_ONLY },
    { name: "✨ Gemini", type: "select", proxies: STD_PROXY_ONLY },
    { name: "✴️ Claude", type: "select", proxies: STD_PROXY_ONLY },
    { name: "🧠 AI", type: "select", proxies: STD_PROXY_ONLY },
    { name: "📨 Telegram", type: "select", proxies: STD_PROXY_ONLY },
    { name: "📞 即时通讯", type: "select", proxies: STD_PROXY_ONLY },
    { name: "💬 社交媒体", type: "select", proxies: STD_PROXY_ONLY },
    { name: "↔️ teamviewer", type: "select", proxies: STD_PROXY_ONLY },

    { name: "🎬 YouTube", type: "select", proxies: STD_PROXY_ONLY },
    { name: "🎥 Netflix", type: "select", proxies: STD_PROXY_ONLY },

    { name: "🎵 TikTok", type: "select", proxies: STD_PROXY_ONLY },
    { name: "📸 Instagram", type: "select", proxies: STD_PROXY_ONLY },
    { name: "🐦 X", type: "select", proxies: STD_PROXY_ONLY },

    { name: "🧑‍💻 GitHub", type: "select", proxies: STD_PROXY_ONLY },
    { name: "🚝 测速工具", type: "select", proxies: DIRECT_FIRST },
    { name: "🎮 Steam", type: "select", proxies: DIRECT_FIRST },

    {
      name: "🟦 OKX",
      type: "select",
      proxies: filterExisting([
        ...FIVE_AND_COLD,
        "DIRECT",
        "🧭 全部节点",
        "♻️ 自动选择",
        "🌐 Default",
      ]),
    },
    { name: "🟨 Binance", type: "select", proxies: STD_WITH_DIRECT },
    { name: "🟪 Bybit", type: "select", proxies: STD_WITH_DIRECT },

    // Adobe：支持一键 REJECT 禁止联网
    {
      name: "🟥 Adobe",
      type: "select",
      proxies: filterExisting([
        ...FIVE_AND_COLD,
        "🧭 全部节点",
        "♻️ 自动选择",
        "DIRECT",
        "REJECT",
        "🌐 Default",
      ]),
    },
    { name: "🔎 Google", type: "select", proxies: STD_PROXY_ONLY },
    { name: "☁️ cloudflare", type: "select", proxies: STD_PROXY_ONLY },
    {
      name: "🪟 Microsoft",
      type: "select",
      proxies: filterExisting([
        "DIRECT",
        ...FIVE_AND_COLD,
        "♻️ 自动选择",
        "🧭 全部节点",
        "🌐 Default",
      ]),
    },
  ];

  // 3) Default / 漏网之鱼 + 4) 非标端口（完整对应 new-meta.ini 第 3、4 节）
  const fallbackGroups = [
    {
      name: "🚀 手动选择",
      type: "select",
      proxies: filterExisting([
        "♻️ 自动选择",
        ...FIVE_AND_COLD,
        "🧭 全部节点",
        "DIRECT",
      ]),
    },
    {
      name: "🌐 Default",
      type: "select",
      proxies: filterExisting([
        ...FIVE_AND_COLD,
        "♻️ 自动选择",
        "🧭 全部节点",
        "DIRECT",
      ]),
    },
    {
      name: "🐟 漏网之鱼",
      type: "select",
      proxies: filterExisting([
        "🌐 Default",
        "DIRECT",
        "♻️ 自动选择",
        "🧊 冷门节点",
        "🚀 手动选择",
      ]),
    },
    {
      name: "🔀 非标端口",
      type: "select",
      proxies: ["🐟 遵循规则", "DIRECT"],
    },
    {
      name: "🐟 遵循规则",
      type: "select",
      proxies: ["🐟 漏网之鱼"],
    },
  ];

  // 5) 全部节点 & 自动测速 + 地区测速组
  const allNodesGroup = {
    name: "🧭 全部节点",
    type: "select",
  };
  const autoSelectGroup = {
    name: "♻️ 自动选择",
    type: "url-test",
    url: TEST_URL,
    interval: TEST_INTERVAL,
    tolerance: TEST_TOLERANCE,
  };
  if (hasProxies) {
    allNodesGroup.proxies = allProxyNames;
    autoSelectGroup.proxies = allProxyNames;
  }
  if (hasProviders) {
    allNodesGroup.use = providerNames;
    allNodesGroup["exclude-filter"] = EXCLUDE_FILTER_RE2;
    autoSelectGroup.use = providerNames;
    autoSelectGroup["exclude-filter"] = EXCLUDE_FILTER_RE2;
  }

  const baseNodeGroups = [allNodesGroup, autoSelectGroup, ...regionGroups];

  // 汇总全部策略组
  config["proxy-groups"] = [...appGroups, ...fallbackGroups, ...baseNodeGroups];

  // 写入 rule-providers
  config["rule-providers"] = Object.assign(
    {},
    config["rule-providers"] || {},
    RULE_PROVIDERS
  );

  // 1) 规则（严格保持 new-meta.ini 自上而下优先级）
  config.rules = [
    // Adobe 优先（允许一键禁网）
    "GEOSITE,adobe,🟥 Adobe",

    // 私网直连
    "GEOSITE,private,DIRECT",
    "GEOIP,private,DIRECT,no-resolve",

    // Aethersailor 直连补丁
    "RULE-SET,Custom_Direct_Domain,DIRECT",
    "RULE-SET,Custom_Direct_Classical_IP,DIRECT",

    // Aethersailor 代理补丁（仅兜底，不越权）
    "RULE-SET,Custom_Proxy_Domain,🚀 手动选择",
    "RULE-SET,Custom_Proxy_Classical_IP,🚀 手动选择",

    // 国内直连
    "GEOSITE,cn,DIRECT",
    "GEOIP,cn,DIRECT,no-resolve",

    // 国内可用 / 游戏下载 / BT
    "GEOSITE,google-cn,DIRECT",
    "GEOSITE,category-games,DIRECT",
    "GEOSITE,category-public-tracker,DIRECT",

    // 核心应用
    "GEOSITE,notion,📦 Notion",
    "GEOSITE,telegram,📨 Telegram",

    "GEOSITE,openai,🤖 ChatGPT",
    "GEOSITE,google-gemini,✨ Gemini",
    "GEOSITE,google-deepmind,✨ Gemini",
    "GEOSITE,anthropic,✴️ Claude",
    "GEOSITE,category-ai-!cn,🧠 AI",

    "GEOSITE,apple,🍎 Apple",
    "GEOSITE,youtube,🎬 YouTube",
    "GEOSITE,netflix,🎥 Netflix",

    // 海外主流应用补充
    "GEOSITE,tiktok,🎵 TikTok",
    "GEOSITE,instagram,📸 Instagram",
    "GEOSITE,twitter,🐦 X",

    // 开发 / 工具
    "GEOSITE,github,🧑‍💻 GitHub",
    "GEOSITE,category-speedtest,🚝 测速工具",
    "GEOSITE,steam,🎮 Steam",

    // 交易所
    "GEOSITE,okx,🟦 OKX",
    "GEOSITE,binance,🟨 Binance",
    "GEOSITE,bybit,🟪 Bybit",

    // 社交 / 通讯
    "GEOSITE,category-communication,📞 即时通讯",
    "GEOSITE,category-social-media-!cn,💬 社交媒体",
    "GEOSITE,teamviewer,↔️ teamviewer",

    // Cloudflare / Google / Microsoft
    "GEOSITE,cloudflare,☁️ cloudflare",
    "GEOSITE,google,🔎 Google",
    "GEOSITE,microsoft,🪟 Microsoft",

    // GFW 兜底
    "GEOSITE,gfw,🚀 手动选择",

    // 非标端口
    "RULE-SET,Custom_Port_Direct,🔀 非标端口",

    // 最终兜底
    "MATCH,🐟 漏网之鱼",
  ];

  // 基础性能与 GEO 数据库配置（对齐 base-meta.yaml）
  config["unified-delay"] = true;
  config["tcp-concurrent"] = true;
  config["geodata-mode"] = true;
  config["geo-auto-update"] = true;
  config["geo-update-interval"] = 24;
  config["geox-url"] = {
    geoip: "https://github.com/Loyalsoldier/v2ray-rules-dat/releases/latest/download/geoip.dat",
    geosite: "https://github.com/MetaCubeX/meta-rules-dat/releases/latest/download/geosite.dat",
  };

  // DNS 统一决策
  config.dns = DNS_CONFIG;

  return config;
}
