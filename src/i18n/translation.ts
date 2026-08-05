export type Locale = "zh-CN" | "en-US"

type TranslationParams = Record<string, number | string>

export type Translate = (
  key: string,
  params?: TranslationParams,
  fallback?: string
) => string

export const DEFAULT_LOCALE: Locale = "zh-CN"

const messages: Record<Locale, Record<string, string>> = {
  "zh-CN": {
    "a11y.skipToContent": "跳到主要内容",
    "locale.label": "语言",
    "locale.zh": "中文",
    "locale.en": "English",
    "catalog.loaded": "{count} 个效果器已加载",
    "catalog.heroAlt": "舞台上的吉他效果器踏板板",
    "catalog.searchLabel": "搜索音色或型号",
    "catalog.searchPlaceholder": "氛围延迟、Dispatch Master、fuzz…",
    "catalog.availableOnly": "仅看有库存",
    "catalog.filters": "筛选",
    "catalog.typeFilters": "效果器类型",
    "catalog.toneFilters": "音色特征",
    "catalog.allTypes": "全部类型",
    "catalog.allTones": "全部音色",
    "catalog.requestFailed": "目录请求失败",
    "catalog.filtersFailed": "筛选项加载失败",
    "catalog.retry": "重试",
    "catalog.loading": "正在加载器材库…",
    "catalog.emptyTitle": "没有匹配这个声音方向的效果器。",
    "catalog.emptyBody": "清空一个筛选条件，或者换一个更宽的音色词试试。",
    "card.daily": "日租",
    "card.deposit": "押金",
    "card.available": "{count} 件可租",
    "card.outOfStock": "暂无库存",
    "card.viewDetail": "查看详情",
    "card.openDetail": "查看 {name} 详情",
    "media.referencePhoto": "型号参考图",
    "media.inventoryPhoto": "实物图",
    "media.photoPending": "照片待补",
    "media.photoUnavailable": "照片暂不可用",
    "media.pendingDescription": "等待实物拍摄或取得可用授权。",
    "media.unavailableDescription": "图片加载失败，产品信息仍可正常查看。",
    "media.placeholderLabel": "{name}：{status}",
    "media.credit": "图片作者",
    "media.source": "查看图片来源",
    "media.referenceNotice":
      "型号参考图用于识别产品；实际出租单元可能有正常使用痕迹。",
    "detail.back": "返回列表",
    "detail.loading": "正在加载详情",
    "detail.requestFailed": "详情请求失败",
    "detail.type": "类型",
    "detail.daily": "日租",
    "detail.stock": "库存",
    "routes.login": "登录",
    "routes.orders": "我的订单",
    "routes.orderDetail": "订单详情",
    "routes.adminOrders": "订单管理",
    "routes.notFound": "页面不存在",
    "auth.accountNavigation": "账户导航",
    "auth.loading": "正在加载账户",
    "auth.login": "登录",
    "auth.logout": "退出",
    "auth.loggingOut": "正在退出…",
    "auth.logoutFailed": "退出失败，请重试。",
    "auth.myOrders": "我的订单",
    "auth.adminOrders": "订单管理",
    "auth.loginTitle": "继续你的 ToneBox 租赁流程",
    "auth.loginDescription":
      "使用开发种子账号进入承租人或运营角色。身份与权限由服务端 session 验证。",
    "auth.backToCatalog": "返回器材库",
    "auth.seedAccountHint": "输入已配置的开发账号",
    "auth.username": "用户名",
    "auth.password": "密码",
    "auth.loggingIn": "正在登录…",
    "auth.invalidCredentials": "用户名或密码不正确",
    "auth.loginFailed": "登录失败，请重试。",
    "auth.checkingSession": "正在验证登录状态",
    "auth.sessionFailed": "无法验证登录状态",
    "auth.forbidden": "无权访问",
    "pedalTypes.drive": "过载",
    "pedalTypes.delay": "延迟",
    "pedalTypes.reverb": "混响",
    "pedalTypes.modulation": "调制",
    "pedalTypes.fuzz": "法兹",
    "pedalTypes.tuner": "调音",
    "toneTags.warm": "温暖",
    "toneTags.bright": "明亮",
    "toneTags.grainy": "颗粒",
    "toneTags.wide": "宽阔",
    "toneTags.slapback": "短回声",
    "toneTags.sustain": "延音",
    "toneTags.wash": "铺底",
    "toneTags.punchy": "有冲击",
    "pedals.earthquaker-dispatch-master.description":
      "紧凑的延迟与混响声音，适合氛围尾音、柔和重复和干净的渐强。",
    "pedals.boss-bd-2-blues-driver.description":
      "触感灵敏的粗粝过载，可以从干净 boost 过渡到松弛的节奏破音。",
    "pedals.boss-rv-6.description":
      "紧凑的 Boss 混响踏板，覆盖 room、hall、plate、shimmer 与动态空间音色。",
    "pedals.electro-harmonix-big-muff-pi.description":
      "厚实、延音充足的法兹，适合车库 riff、盯鞋音墙和歌唱性 lead。",
    "pedals.strymon-blue-sky.description":
      "录音室级 room、plate 和 shimmer 风格混响，适合精致的空间声部。",
    "pedals.mxr-carbon-copy.description":
      "偏暗的模拟延迟，会藏在节奏声部和短回声线条后面。",
    "pedals.walrus-julia.description":
      "合唱与颤音质感，适合宽阔干净声部和微晃的 indie 动态。",
    "pedals.walrus-audio-voyager.description":
      "温暖、低增益的前级过载，适合为干净音色增加厚度与动态。",
    "pedals.boss-tu-3-chromatic-tuner.description":
      "带高亮度指针表的缓冲式半音调音器，支持吉他与贝斯调音模式。",
  },
  "en-US": {
    "a11y.skipToContent": "Skip to main content",
    "locale.label": "Language",
    "locale.zh": "中文",
    "locale.en": "English",
    "catalog.loaded": "{count} pedals loaded",
    "catalog.heroAlt": "Guitar pedalboard on stage",
    "catalog.searchLabel": "Search tone or model",
    "catalog.searchPlaceholder": "ambient trails, Dispatch Master, fuzz…",
    "catalog.availableOnly": "Available only",
    "catalog.filters": "Filters",
    "catalog.typeFilters": "Pedal types",
    "catalog.toneFilters": "Tone characteristics",
    "catalog.allTypes": "All types",
    "catalog.allTones": "All tones",
    "catalog.requestFailed": "Catalog request failed",
    "catalog.filtersFailed": "Catalog filters failed",
    "catalog.retry": "Retry",
    "catalog.loading": "Loading catalog…",
    "catalog.emptyTitle": "No pedals match this patch.",
    "catalog.emptyBody":
      "Clear a filter or search for a broader tone direction.",
    "card.daily": "daily",
    "card.deposit": "deposit",
    "card.available": "{count} available",
    "card.outOfStock": "out of stock",
    "card.viewDetail": "View details",
    "card.openDetail": "View {name} details",
    "media.referencePhoto": "Reference photo",
    "media.inventoryPhoto": "Actual unit",
    "media.photoPending": "Photo pending",
    "media.photoUnavailable": "Photo unavailable",
    "media.pendingDescription":
      "Waiting for an inventory photo or licensed reference.",
    "media.unavailableDescription":
      "The image failed to load. Product details remain available.",
    "media.placeholderLabel": "{name}: {status}",
    "media.credit": "Photo by",
    "media.source": "View image source",
    "media.referenceNotice":
      "Reference photo for model identification; the rental unit may show normal wear.",
    "detail.back": "Back to catalog",
    "detail.loading": "Loading pedal detail",
    "detail.requestFailed": "Pedal request failed",
    "detail.type": "type",
    "detail.daily": "daily",
    "detail.stock": "stock",
    "routes.login": "Sign in",
    "routes.orders": "My orders",
    "routes.orderDetail": "Order details",
    "routes.adminOrders": "Order management",
    "routes.notFound": "Page not found",
    "auth.accountNavigation": "Account navigation",
    "auth.loading": "Loading account",
    "auth.login": "Sign in",
    "auth.logout": "Sign out",
    "auth.loggingOut": "Signing out…",
    "auth.logoutFailed": "Sign out failed. Try again.",
    "auth.myOrders": "My orders",
    "auth.adminOrders": "Order management",
    "auth.loginTitle": "Continue your ToneBox rental flow",
    "auth.loginDescription":
      "Use a configured development account to enter the renter or operations role. The server session enforces identity and permissions.",
    "auth.backToCatalog": "Back to catalog",
    "auth.seedAccountHint": "Enter a configured development account",
    "auth.username": "Username",
    "auth.password": "Password",
    "auth.loggingIn": "Signing in…",
    "auth.invalidCredentials": "The username or password is incorrect",
    "auth.loginFailed": "Sign in failed. Try again.",
    "auth.checkingSession": "Checking your session",
    "auth.sessionFailed": "Unable to verify your session",
    "auth.forbidden": "Access denied",
  },
}

function resolveLocale(value: string | null): Locale | null {
  if (!value) {
    return null
  }

  const normalized = value.trim().toLowerCase().replace("_", "-")

  if (normalized === "zh" || normalized === "zh-cn" || normalized === "cn") {
    return "zh-CN"
  }

  if (normalized === "en" || normalized === "en-us") {
    return "en-US"
  }

  return null
}

export function readInitialLocale() {
  if (typeof window === "undefined") {
    return DEFAULT_LOCALE
  }

  const urlLocale = new URLSearchParams(window.location.search).get("lang")

  return resolveLocale(urlLocale) ?? DEFAULT_LOCALE
}

function interpolate(message: string, params: TranslationParams = {}) {
  return message.replace(/\{(\w+)\}/g, (_, key: string) =>
    params[key] === undefined ? `{${key}}` : String(params[key])
  )
}

export function translate(
  locale: Locale,
  key: string,
  params?: TranslationParams,
  fallback?: string
) {
  const message =
    messages[locale][key] ?? messages["en-US"][key] ?? fallback ?? key

  return interpolate(message, params)
}
