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
    "catalog.reset": "清除搜索和筛选",
    "catalog.loaded": "{count} 个效果器",
    "catalog.heroAlt": "舞台上的吉他效果器踏板",
    "catalog.searchLabel": "搜索品牌、型号或音色",
    "catalog.searchPlaceholder": "Boss、RV-6、混响…",
    "catalog.filters": "筛选",
    "catalog.typeFilters": "效果器类型",
    "catalog.toneFilters": "音色特征",
    "catalog.allTypes": "全部类型",
    "catalog.allTones": "全部音色",
    "catalog.requestFailed": "目录请求失败",
    "catalog.filtersFailed": "筛选项加载失败",
    "catalog.retry": "重试",
    "catalog.loading": "正在加载器材库…",
    "catalog.emptyTitle": "没有找到匹配的效果器",
    "catalog.emptyBody": "试试其他品牌或型号，或减少筛选条件。",
    "card.daily": "日租",
    "card.deposit": "押金",
    "card.available": "库存 {count} 件",
    "card.outOfStock": "暂无库存",
    "card.viewDetail": "查看详情",
    "media.referencePhoto": "型号参考图",
    "media.inventoryPhoto": "实物图",
    "media.photoPending": "照片待补",
    "media.photoUnavailable": "照片暂不可用",
    "media.placeholderLabel": "{name}：{status}",
    "media.credit": "图片作者",
    "media.source": "查看图片来源",
    "media.referenceNotice":
      "型号参考图用于识别产品；实际出租单元可能有正常使用痕迹。",
    "detail.missing": "找不到这个型号，可能已下架。",
    "detail.back": "返回列表",
    "detail.loading": "正在加载详情",
    "detail.requestFailed": "详情请求失败",
    "detail.type": "类型",
    "detail.daily": "日租",
    "detail.stock": "型号库存",
    "detail.quantity": "{count} 件",
    "routes.pedalDetail": "效果器详情",
    "routes.login": "登录",
    "routes.orders": "我的订单",
    "routes.orderDetail": "订单详情",
    "routes.adminOrders": "订单管理",
    "routes.adminInventory": "单件库存",
    "routes.notFound": "页面不存在",
    "auth.accountNavigation": "账户导航",
    "auth.loading": "正在加载账户",
    "auth.login": "登录",
    "auth.logout": "退出",
    "auth.loggingOut": "正在退出…",
    "auth.logoutFailed": "退出失败，请重试。",
    "auth.myOrders": "我的订单",
    "auth.adminOrders": "订单管理",
    "auth.adminInventory": "单件库存",
    "auth.loginBannerAlt": "连接吉他与绿色效果器的演奏场景",
    "auth.chooseRole": "选择体验身份",
    "auth.chooseRoleDescription": "一键进入对应工作区，手动跑通完整租赁流程。",
    "auth.customerRole": "租客",
    "auth.customerRoleDescription": "选器材、提交申请、查看订单",
    "auth.enterAsCustomer": "以租客身份进入",
    "auth.adminRole": "运营人员",
    "auth.adminRoleDescription": "确认申请、分配器材、推进履约",
    "auth.enterAsAdmin": "以运营人员身份进入",
    "auth.loggingInAsCustomer": "正在进入租客端…",
    "auth.loggingInAsAdmin": "正在进入运营端…",
    "auth.continueAsGuest": "先以游客身份浏览",
    "auth.devAccountUnavailable":
      "开发账号尚未就绪，请先在后端运行 pnpm db:seed。",
    "auth.devLoginFailed": "开发身份登录失败，请重试。",
    "auth.username": "用户名",
    "auth.password": "密码",
    "auth.loggingIn": "正在登录…",
    "auth.invalidCredentials": "用户名或密码不正确",
    "auth.loginFailed": "登录失败，请重试。",
    "auth.checkingSession": "正在验证登录状态",
    "auth.sessionFailed": "无法验证登录状态",
    "auth.forbidden": "无权访问",
    "orders.missing": "找不到此订单。",
    "orders.backToQueue": "返回订单管理",
    "orders.requestTitle": "申请租赁",
    "orders.pendingNotice":
      "运营确认时会按租期核对库存。提交申请不会预留器材。",
    "orders.checkingAvailability": "正在查询租期库存…",
    "orders.availableForDates": "所选租期可租 {count} 件",
    "orders.noneAvailable": "所选租期暂无空闲器材，建议更换日期。",
    "orders.availabilityFailed": "暂时无法查询该租期的库存，仍可提交申请。",
    "orders.startDate": "开始日期",
    "orders.endDate": "结束日期",
    "orders.rentalDays": "租赁天数",
    "orders.days": "{count} 天",
    "orders.rent": "租金",
    "orders.deposit": "押金",
    "orders.totalDue": "应付合计",
    "orders.shippingName": "收件人",
    "orders.shippingPhone": "手机号",
    "orders.shippingAddress": "邮寄地址",
    "orders.allocatedUnit": "已分配单件",
    "orders.assetTag": "内部资产标签",
    "orders.serialNumber": "厂家序列号",
    "orders.serialNotRecorded": "未录入厂家序列号",
    "orders.pedalUnavailable": "这个型号当前无法提交租赁申请",
    "orders.submitFailed": "租赁申请提交失败，请重试。",
    "orders.submitting": "正在提交…",
    "orders.submit": "提交租赁申请",
    "orders.validation.startRequired": "请选择开始日期",
    "orders.validation.startPast": "开始日期不能早于今天",
    "orders.validation.endRequired": "请选择结束日期",
    "orders.validation.endBeforeStart": "结束日期不能早于开始日期",
    "orders.validation.shippingName": "请填写收件人（最多 80 个字符）",
    "orders.validation.shippingPhone": "请填写有效的手机号",
    "orders.validation.shippingAddress": "请填写完整的邮寄地址",
    "orders.authLoading": "正在验证租赁权限",
    "orders.outOfStockRequest": "该型号暂无库存，暂时不能提交租赁申请。",
    "orders.loginToRequest": "登录后申请租赁",
    "orders.adminCannotRequest": "运营账号不能创建租赁申请。",
    "orders.backToCatalog": "返回器材库",
    "orders.myOrdersTitle": "我的订单",
    "orders.myOrdersDescription":
      "查看租赁申请、运营确认状态与每笔订单的时间线。",
    "orders.loading": "正在加载订单",
    "orders.loadFailed": "订单列表加载失败，请重试。",
    "orders.emptyTitle": "还没有租赁订单",
    "orders.emptyDescription": "从器材库选择一个效果器，提交你的第一笔申请。",
    "orders.orderNumber": "订单 {id}",
    "orders.backToOrders": "返回我的订单",
    "orders.loadingDetail": "正在加载订单详情",
    "orders.detailFailed": "订单详情加载失败，请重试。",
    "orders.period": "租赁日期",
    "orders.timeline": "订单时间线",
    "orders.timelineNewestFirst": "最新在上",
    "orders.timelineLatest": "最新进展",
    "orders.timelineEmpty": "暂无订单进展。",
    "orders.shippingTitle": "邮寄信息",
    "orders.shippingNotice": "运营确认后将按以下信息安排寄送。",
    "orders.status.pending": "等待确认",
    "orders.status.confirmed": "已确认",
    "orders.status.packing": "备货中",
    "orders.status.shipped": "已寄出",
    "orders.status.delivered": "已送达",
    "orders.status.returned": "已归还",
    "orders.status.cancelled": "已取消",
    "orders.event.order_created": "租赁申请已提交",
    "orders.event.order_confirmed": "租赁申请已确认",
    "orders.event.order_cancelled": "租赁申请已取消",
    "orders.event.order_packing": "订单备货中",
    "orders.event.order_shipped": "订单已发货",
    "orders.event.order_delivered": "订单已送达",
    "orders.event.order_returned": "订单已归还",
    "adminOrders.title": "订单管理",
    "adminOrders.description":
      "按状态处理租赁申请与履约进度；确认时会重新检查租期库存。",
    "adminOrders.statusFilters": "订单状态",
    "adminOrders.queueCount": "{status}：{count} 笔",
    "adminOrders.queue": "订单队列",
    "adminOrders.loading": "正在加载订单",
    "adminOrders.loadFailed": "订单加载失败，请重试。",
    "adminOrders.emptyTitle": "当前状态没有订单",
    "adminOrders.emptyDescription":
      "切换其他状态查看订单，或等待新的流程更新。",
    "adminOrders.customer": "客户",
    "adminOrders.action.confirmed": "确认租赁",
    "adminOrders.action.cancelled": "取消申请",
    "adminOrders.action.packing": "开始备货",
    "adminOrders.action.shipped": "标记已发货",
    "adminOrders.action.delivered": "标记已送达",
    "adminOrders.action.returned": "确认已归还",
    "adminOrders.actionPending.confirmed": "正在确认…",
    "adminOrders.actionPending.cancelled": "正在取消…",
    "adminOrders.actionPending.packing": "正在开始备货…",
    "adminOrders.actionPending.shipped": "正在标记发货…",
    "adminOrders.actionPending.delivered": "正在标记送达…",
    "adminOrders.actionPending.returned": "正在确认归还…",
    "adminOrders.transitioned": "订单已更新为“{status}”",
    "adminOrders.cancelPrompt":
      "确定取消这笔租赁申请吗？此操作不能在当前流程中撤销。",
    "adminOrders.availabilityConflict": "该租期的库存刚刚被其他订单占用",
    "adminOrders.transitionConflict": "订单状态已变化，请刷新后重试。",
    "adminOrders.decisionFailed": "订单状态更新失败，请重试。",
    "adminInventory.title": "单件库存",
    "adminInventory.description":
      "按型号核对实际器材的内部资产标签、厂家序列号和当前状态。",
    "adminInventory.summary": "{models} 个型号，{units} 台单件",
    "adminInventory.loading": "正在加载单件库存",
    "adminInventory.loadFailed": "单件库存加载失败，请重试。",
    "adminInventory.emptyTitle": "尚未登记单件",
    "adminInventory.catalogActive": "目录已启用",
    "adminInventory.catalogInactive": "目录已停用",
    "adminInventory.unitCount": "{count} 台单件",
    "adminInventory.assetTag": "资产标签",
    "adminInventory.serialNumber": "厂家序列号",
    "adminInventory.serialNotRecorded": "未录入",
    "adminInventory.status": "单件状态",
    "adminInventory.status.available": "可用",
    "adminInventory.status.maintenance": "维护中",
    "adminInventory.status.retired": "已退役",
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
    "catalog.reset": "Clear search and filters",
    "catalog.loaded": "{count} pedals",
    "catalog.heroAlt": "Guitar pedalboard on stage",
    "catalog.searchLabel": "Search brand, model or tone",
    "catalog.searchPlaceholder": "Boss, RV-6, reverb…",
    "catalog.filters": "Filters",
    "catalog.typeFilters": "Pedal types",
    "catalog.toneFilters": "Tone characteristics",
    "catalog.allTypes": "All types",
    "catalog.allTones": "All tones",
    "catalog.requestFailed": "Catalog request failed",
    "catalog.filtersFailed": "Catalog filters failed",
    "catalog.retry": "Retry",
    "catalog.loading": "Loading catalog…",
    "catalog.emptyTitle": "No matching pedals",
    "catalog.emptyBody": "Try a different brand or model, or remove a filter.",
    "card.daily": "daily",
    "card.deposit": "deposit",
    "card.available": "{count} in stock",
    "card.outOfStock": "out of stock",
    "card.viewDetail": "View details",
    "media.referencePhoto": "Reference photo",
    "media.inventoryPhoto": "Inventory photo",
    "media.photoPending": "Photo pending",
    "media.photoUnavailable": "Photo unavailable",
    "media.placeholderLabel": "{name}: {status}",
    "media.credit": "Photo by",
    "media.source": "View image source",
    "media.referenceNotice":
      "Reference photo for model identification; the rental unit may show normal wear.",
    "detail.missing": "This pedal is no longer listed.",
    "detail.back": "Back to catalog",
    "detail.loading": "Loading pedal detail",
    "detail.requestFailed": "Pedal request failed",
    "detail.type": "type",
    "detail.daily": "daily",
    "detail.stock": "total stock",
    "detail.quantity": "{count}",
    "routes.pedalDetail": "Pedal details",
    "routes.login": "Sign in",
    "routes.orders": "My orders",
    "routes.orderDetail": "Order details",
    "routes.adminOrders": "Order management",
    "routes.adminInventory": "Unit inventory",
    "routes.notFound": "Page not found",
    "auth.accountNavigation": "Account navigation",
    "auth.loading": "Loading account",
    "auth.login": "Sign in",
    "auth.logout": "Sign out",
    "auth.loggingOut": "Signing out…",
    "auth.logoutFailed": "Sign out failed. Try again.",
    "auth.myOrders": "My orders",
    "auth.adminOrders": "Orders",
    "auth.adminInventory": "Inventory",
    "auth.loginBannerAlt":
      "A player connecting a guitar to a green effects pedal",
    "auth.chooseRole": "Choose an experience",
    "auth.chooseRoleDescription":
      "Enter a workspace in one click to test the complete rental flow.",
    "auth.customerRole": "Renter",
    "auth.customerRoleDescription":
      "Choose gear, submit requests, and track orders",
    "auth.enterAsCustomer": "Enter as renter",
    "auth.adminRole": "Operations",
    "auth.adminRoleDescription":
      "Confirm requests, allocate gear, and manage fulfillment",
    "auth.enterAsAdmin": "Enter as operations",
    "auth.loggingInAsCustomer": "Entering renter workspace…",
    "auth.loggingInAsAdmin": "Entering operations workspace…",
    "auth.continueAsGuest": "Browse as a guest",
    "auth.devAccountUnavailable":
      "Development accounts are not ready. Run pnpm db:seed in the server repository.",
    "auth.devLoginFailed": "Development login failed. Try again.",
    "auth.username": "Username",
    "auth.password": "Password",
    "auth.loggingIn": "Signing in…",
    "auth.invalidCredentials": "The username or password is incorrect",
    "auth.loginFailed": "Sign in failed. Try again.",
    "auth.checkingSession": "Checking your session",
    "auth.sessionFailed": "Unable to verify your session",
    "auth.forbidden": "Access denied",
    "orders.missing": "Order not found.",
    "orders.backToQueue": "Back to order management",
    "orders.requestTitle": "Request rental",
    "orders.pendingNotice":
      "We check availability for your dates at confirmation. Pending requests do not reserve a pedal.",
    "orders.checkingAvailability": "Checking availability…",
    "orders.availableForDates": "{count} available for these dates",
    "orders.noneAvailable":
      "None available for these dates. Try different dates.",
    "orders.availabilityFailed":
      "Availability could not be checked. You can still submit your request.",
    "orders.startDate": "Start date",
    "orders.endDate": "End date",
    "orders.rentalDays": "Rental days",
    "orders.days": "{count} days",
    "orders.rent": "Rent",
    "orders.deposit": "Deposit",
    "orders.totalDue": "Total due",
    "orders.shippingName": "Recipient",
    "orders.shippingPhone": "Phone",
    "orders.shippingAddress": "Shipping address",
    "orders.allocatedUnit": "Allocated unit",
    "orders.assetTag": "Asset tag",
    "orders.serialNumber": "Manufacturer serial",
    "orders.serialNotRecorded": "Manufacturer serial not recorded",
    "orders.pedalUnavailable":
      "This model is no longer available for a rental request",
    "orders.submitFailed": "Rental request failed. Try again.",
    "orders.submitting": "Submitting…",
    "orders.submit": "Submit rental request",
    "orders.validation.startRequired": "Choose a start date",
    "orders.validation.startPast": "The start date cannot be in the past",
    "orders.validation.endRequired": "Choose an end date",
    "orders.validation.endBeforeStart":
      "The end date cannot be before the start date",
    "orders.validation.shippingName":
      "Enter a recipient name of up to 80 characters",
    "orders.validation.shippingPhone": "Enter a valid phone number",
    "orders.validation.shippingAddress": "Enter a complete shipping address",
    "orders.authLoading": "Checking rental access",
    "orders.outOfStockRequest":
      "This model is out of stock and cannot accept rental requests.",
    "orders.loginToRequest": "Sign in to request rental",
    "orders.adminCannotRequest":
      "Operations accounts cannot create rental requests.",
    "orders.backToCatalog": "Back to catalog",
    "orders.myOrdersTitle": "My orders",
    "orders.myOrdersDescription":
      "Track rental requests, operations decisions, and each order timeline.",
    "orders.loading": "Loading orders",
    "orders.loadFailed": "Orders failed to load. Try again.",
    "orders.emptyTitle": "No rental orders yet",
    "orders.emptyDescription":
      "Choose a pedal from the catalog to submit your first request.",
    "orders.orderNumber": "Order {id}",
    "orders.backToOrders": "Back to my orders",
    "orders.loadingDetail": "Loading order details",
    "orders.detailFailed": "Order details failed to load. Try again.",
    "orders.period": "Rental period",
    "orders.timeline": "Order timeline",
    "orders.timelineNewestFirst": "Newest first",
    "orders.timelineLatest": "Latest update",
    "orders.timelineEmpty": "No order updates yet.",
    "orders.shippingTitle": "Shipping details",
    "orders.shippingNotice":
      "Operations will use these details after confirming the request.",
    "orders.status.pending": "Pending",
    "orders.status.confirmed": "Confirmed",
    "orders.status.packing": "Packing",
    "orders.status.shipped": "Shipped",
    "orders.status.delivered": "Delivered",
    "orders.status.returned": "Returned",
    "orders.status.cancelled": "Cancelled",
    "orders.event.order_created": "Rental request submitted",
    "orders.event.order_confirmed": "Rental request confirmed",
    "orders.event.order_cancelled": "Rental request cancelled",
    "orders.event.order_packing": "Order is being packed",
    "orders.event.order_shipped": "Order shipped",
    "orders.event.order_delivered": "Order delivered",
    "orders.event.order_returned": "Order returned",
    "adminOrders.title": "Order management",
    "adminOrders.description":
      "Process rental requests and fulfillment by status. Confirmation rechecks availability for the rental period.",
    "adminOrders.statusFilters": "Order status",
    "adminOrders.queueCount": "{status}: {count}",
    "adminOrders.queue": "Order queue",
    "adminOrders.loading": "Loading orders",
    "adminOrders.loadFailed": "Orders failed to load. Try again.",
    "adminOrders.emptyTitle": "No orders in this status",
    "adminOrders.emptyDescription":
      "Choose another status or wait for the workflow to advance.",
    "adminOrders.customer": "Customer",
    "adminOrders.action.confirmed": "Confirm rental",
    "adminOrders.action.cancelled": "Cancel request",
    "adminOrders.action.packing": "Start packing",
    "adminOrders.action.shipped": "Mark shipped",
    "adminOrders.action.delivered": "Mark delivered",
    "adminOrders.action.returned": "Confirm returned",
    "adminOrders.actionPending.confirmed": "Confirming…",
    "adminOrders.actionPending.cancelled": "Cancelling…",
    "adminOrders.actionPending.packing": "Starting packing…",
    "adminOrders.actionPending.shipped": "Marking shipped…",
    "adminOrders.actionPending.delivered": "Marking delivered…",
    "adminOrders.actionPending.returned": "Confirming return…",
    "adminOrders.transitioned": "Order updated to “{status}”",
    "adminOrders.cancelPrompt":
      "Cancel this rental request? This action cannot be reversed in the current workflow.",
    "adminOrders.availabilityConflict":
      "Another order just claimed the inventory for this rental period",
    "adminOrders.transitionConflict":
      "The order status changed. Refresh and try again.",
    "adminOrders.decisionFailed": "The order status update failed. Try again.",
    "adminInventory.title": "Unit inventory",
    "adminInventory.description":
      "Review each physical unit's internal asset tag, manufacturer serial, and current state by model.",
    "adminInventory.summary": "Models {models} · Units {units}",
    "adminInventory.loading": "Loading unit inventory",
    "adminInventory.loadFailed": "Unit inventory failed to load. Try again.",
    "adminInventory.emptyTitle": "No physical units recorded",
    "adminInventory.catalogActive": "Catalog enabled",
    "adminInventory.catalogInactive": "Hidden from catalog",
    "adminInventory.unitCount": "{count} physical units",
    "adminInventory.assetTag": "Asset tag",
    "adminInventory.serialNumber": "Manufacturer serial",
    "adminInventory.serialNotRecorded": "Not recorded",
    "adminInventory.status": "Unit status",
    "adminInventory.status.available": "Available",
    "adminInventory.status.maintenance": "Maintenance",
    "adminInventory.status.retired": "Retired",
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

  if (locale === "en-US" && params?.count === 1) {
    if (key === "orders.days") return "1 day"
    if (key === "catalog.loaded") return "1 pedal"
    if (key === "adminInventory.unitCount") return "1 physical unit"
  }
  return interpolate(message, params)
}
