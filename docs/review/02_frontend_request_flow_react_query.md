# 02 前端请求链路：React Query 接管遥控器

这一章只看前端请求链路。你有 React 基础，所以我们不重复讲 `useState`、props、条件渲染这些基础用法，而是把注意力放在：数据怎么从后端进入页面，以及 React Query 在中间做了什么。

## 这一章先看哪些文件

建议按这个顺序打开：

1. `/Users/yangdanping/Desktop/personal_project/tonebox/src/main.tsx`
2. `/Users/yangdanping/Desktop/personal_project/tonebox/src/query-client.ts`
3. `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/queries.ts`
4. `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/api.ts`
5. `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/CatalogPage.tsx`
6. `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalCard.tsx`
7. `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalDetailPage.tsx`
8. `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/queries.test.ts`
9. `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/components.test.tsx`

## 第一步：全局装上 QueryClientProvider

入口在 `main.tsx`：

```txt
createQueryClient()
  -> <QueryClientProvider client={queryClient}>
  -> <ThemeProvider>
  -> <App />
```

这一步相当于告诉整棵 React 树：“以后服务端数据的缓存、请求状态、重试策略，都由这个 QueryClient 统一管理。”

对照 `coderx`：

- `coderx` 是 Vue 项目，会在 app 初始化阶段装插件、装 router、装全局能力。
- ToneBox 这里的 `QueryClientProvider`，角色上有点像你在 Vue app 初始化时把 `@tanstack/vue-query` 的客户端挂进去。

上述代码逻辑遵循了 `tanstack-query` skill 的 Setup 内容：应用根部创建 `QueryClient`，再用 `QueryClientProvider` 包裹业务组件。

## 第二步：query-client.ts 定义全局请求习惯

`query-client.ts` 目前很短：

```txt
retry: 1
refetchOnWindowFocus: false
```

通俗解释：

- `retry: 1`：接口失败后最多再试一次，避免临时网络抖动直接让用户看到错误。
- `refetchOnWindowFocus: false`：用户切回浏览器窗口时，不强制自动刷新，减少当前 catalog 阶段的“突然变动感”。

这不是唯一正确答案，但符合当前小项目的节奏：先稳住、少魔法、可理解。

后续可以考虑：

- 给生产环境加入 React Query Devtools 以外的错误监控。
- 给测试 QueryClient 明确设置 `gcTime: Infinity`，这与 TanStack Query 官方 testing 文档和本地 skill 中“测试环境要隔离 QueryClient、关闭 retry”的方向一致。

## 第三步：queries.ts 是请求说明书

`queries.ts` 是这次最值得重点看的文件。它做了三件事：

1. 统一 query key。
2. 统一 queryFn。
3. 统一 staleTime。

当前结构：

```txt
pedalKeys.list(filters)
pedalKeys.detail(id)
pedalKeys.filters()

pedalsListQueryOptions(filters)
pedalDetailQueryOptions(id)
catalogFiltersQueryOptions()
```

### query key 是缓存钥匙

比如列表 query key 大致是：

```txt
["pedals", "list", { type, toneTag, q, availableOnly }]
```

React Query 会用这把钥匙判断：

- 这次请求和上次是不是同一份数据？
- 要不要复用缓存？
- filter 变了以后是不是应该发新请求？

对照 `coderx`：

`coderx/src/composables/useArticleList.ts` 里有：

```txt
articleKeys.list(params)
```

ToneBox 的 `pedalKeys.list(filters)` 和它非常像。都是给“某个业务列表 + 参数”生成缓存钥匙。

上述代码逻辑遵循了 `tanstack-query` skill 的 Query Keys 内容：query key 使用可序列化数组，并把变量放进 key 里。

### queryOptions 是可复用配置

`pedalsListQueryOptions(filters)` 返回的是一整份 `useQuery` 配置：

```txt
queryKey
queryFn
staleTime
```

这让 `CatalogPage` 里不用散落各种请求细节，只要写：

```txt
useQuery(pedalsListQueryOptions(filters))
```

对照 `coderx`：

- `coderx` 的 `useArticleList` 是一个 composable，把列表请求、分页、缓存钥匙、下一页计算包在一起。
- ToneBox 当前没有无限滚动，所以没有 `useInfiniteQuery`，但“把请求规则抽出去”的思路是一致的。

上述代码逻辑遵循了 TanStack Query 官方 Query Options 指南和 `tanstack-query` skill 的 queryOptions Helper 内容：把 `queryKey` 和 `queryFn` 抽成可复用、类型友好的配置。

### AbortSignal 是自动取消的接口

`queryFn` 里写的是：

```txt
({ signal }) => listPedals(normalized, { signal })
```

这表示 React Query 如果判断旧请求没用了，可以把取消信号传给 fetch。比如用户快速切换筛选条件，旧请求就不必继续占着结果入口。

上述代码逻辑遵循了 `tanstack-query` skill 的 Query Functions 内容：query function 接收 `signal`，并把它传给真实 fetch。

## 第四步：api.ts 是真正发 fetch 的地方

`api.ts` 的职责很清楚：

```txt
listPedals(filters)
getPedal(id)
getCatalogFilters()
```

它还做了几件“耐用性”工作：

- 检查 `VITE_API_BASE_URL` 是否存在。
- 去掉 base URL 尾部多余斜杠。
- 用 `URLSearchParams` 拼 query string。
- 统一读取 `{ data: ... }` envelope。
- 后端返回 `{ error: { message } }` 时，前端抛出可读错误。
- 非 JSON 响应也有兜底错误。

对照 `coderx`：

- `coderx/src/global/request/index.ts` 是 axios 总封装。
- `coderx/src/service/*/*.request.ts` 是业务接口函数。
- ToneBox 暂时没有 axios，而是用原生 fetch，所以 `api.ts` 同时承担了“轻量 request 封装 + pedal 业务接口”的角色。

上述代码逻辑遵循了 `harden` skill 的错误场景处理思路：网络/API 错误不能只假设理想数据，要有可恢复、可理解的错误状态。

## 第五步：CatalogPage 不再自己手搓请求生命周期

现在 `CatalogPage` 里关键逻辑是：

```txt
const catalogFiltersQuery = useQuery(catalogFiltersQueryOptions())
const pedalsQuery = useQuery(pedalsListQueryOptions(filters))
```

然后页面只关心：

```txt
data
error
isPending
refetch
```

这比手写：

```txt
useEffect -> setLoading -> fetch -> setData -> setError -> cancelled flag
```

更适合继续扩展。因为缓存、去重、取消、重试这些服务端状态问题，本来就是 React Query 的主场。

对照 `coderx`：

- `coderx` 里 `useArticleList` 用 `useInfiniteQuery` 接管了列表数据状态。
- ToneBox 的 `CatalogPage` 用 `useQuery` 接管普通列表数据状态。

区别只是分页模式不同，本质都是“server state 交给 TanStack Query”。

上述代码逻辑遵循了 `tanstack-query` skill 的 Overview 内容：TanStack Query 用来管理服务端状态，包括请求、缓存、同步和更新。

## 第六步：PedalCard 做了 hover/focus 预取

`PedalCard` 里有：

```txt
queryClient.prefetchQuery(pedalDetailQueryOptions(pedal.id))
```

触发时机：

- 鼠标移到详情链接上。
- 键盘聚焦到详情链接上。
- 鼠标移到“查看详情”按钮上。
- 键盘聚焦到“查看详情”按钮上。

这是一种“用户快要去那里了，我先把数据拿好”的体验优化。

上述代码逻辑也贴近 `vercel-react-best-practices` skill 里 Bundle/Preload 类规则的方向：在用户意图出现时预取，提升感知速度。

## 第七步：PedalDetailPage 只关心详情 query 状态

详情页现在是：

```txt
useQuery(pedalDetailQueryOptions(id))
```

然后根据：

- `isPending`
- `isError`
- `data`

渲染加载态、错误态、正常详情。

特别注意：列表只展示可租库存，但详情按 id 获取 active pedal，不因为 `stockCount === 0` 消失。这个产品规则在前后端测试里都有保护。

另一个容易忽略的契约是 ID 类型：PostgreSQL `bigint` 由后端以字符串返回，前端从 URL、query key 到 `getPedal(id)` 都保持 `string`。不要用 `Number(id)`，否则超过 `Number.MAX_SAFE_INTEGER` 的 ID 会被静默改写。

## Review 清单：读代码时可以逐个打勾

- [ ] 我能说出 `main.tsx` 为什么要包 `QueryClientProvider`。
- [ ] 我能说出 `query-client.ts` 里 `retry` 和 `refetchOnWindowFocus` 的影响。
- [ ] 我能解释 `pedalKeys.list(filters)` 为什么要包含筛选参数。
- [ ] 我能解释为什么 `q` 要 `trim()` 后再进入 query key 和 API 参数。
- [ ] 我能看懂 `queryOptions` 怎样减少页面组件里的请求细节。
- [ ] 我能解释 `signal` 是怎么从 React Query 传到 fetch 的。
- [ ] 我能看懂 `api.ts` 如何把后端 `{ data }` envelope 转成组件可用数据。
- [ ] 我能说出 `CatalogPage` 里两个 query 分别拿什么数据。
- [ ] 我能解释为什么列表默认 `availableOnly=true`。
- [ ] 我能看懂 `PedalCard` 为什么 hover/focus 要 prefetch。
- [ ] 我能说出详情页为什么允许展示缺货 pedal。
- [ ] 我能解释为什么 pedal、type 和 tone tag 的 ID 在前端必须保持字符串。
- [ ] 我能从测试里找到 query key、AbortSignal、可租库存、缺货详情这几个约定。

## 这一章的关键依据

- 本地 skill：`/Users/yangdanping/.agents/skills/tanstack-query/SKILL.md`
- 官方文档：[TanStack Query Overview](https://tanstack.com/query/latest/docs/framework/react/overview)
- 官方文档：[Query Options](https://tanstack.com/query/latest/docs/framework/react/guides/query-options)
- 官方文档：[Query Keys](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys)
- 官方文档：[Query Cancellation](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation)
- 官方文档：[Testing](https://tanstack.com/query/latest/docs/framework/react/guides/testing)
