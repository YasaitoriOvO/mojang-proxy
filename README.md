# Mojang API Proxy

一个可同时部署到 Cloudflare Workers 和 Vercel 的 Mojang / Minecraft API 白名单转发服务。首页提供 JVM 参数、支持的接口列表以及在线请求测试。

## 项目结构

```text
.
├── api/                       # Vercel Edge Function 入口
│   ├── home.js
│   └── proxy.js
├── src/
│   ├── config/                # 固定上游与路由白名单
│   │   ├── routes.js
│   │   └── upstreams.js
│   ├── web/                   # 独立首页
│   │   └── home-page.js
│   ├── proxy.js               # 平台无关的代理核心
│   └── worker.js              # Cloudflare Worker 入口
├── test/                      # Node/Bun 自动化测试
├── vercel.json
└── wrangler.toml
```

## JVM Host 参数

首页会根据浏览器当前的 `window.location.origin` 自动生成以下参数：

```text
-Dminecraft.api.auth.host=https://你的域名
-Dminecraft.api.account.host=https://你的域名
-Dminecraft.api.session.host=https://你的域名
-Dminecraft.api.services.host=https://你的域名
-Dminecraft.api.profiles.host=https://你的域名
```

这五项用于兼容不同 Minecraft/authlib 版本；并非每个版本都会同时读取全部五项。它们不覆盖 Microsoft/Xbox 登录、材质 CDN 等 authlib 之外的网络请求。

## 支持的接口

| 分类 | 默认官方上游 | 方法和路径 |
| --- | --- | --- |
| Auth | `https://authserver.mojang.com` | `POST /authenticate`, `/refresh`, `/validate`, `/invalidate`, `/signout` |
| Account | `https://api.mojang.com` | `POST /profiles/minecraft`; `GET /users/profiles/minecraft/{name}`; `/user/*` 白名单 |
| Session | `https://sessionserver.mojang.com` | `POST /session/minecraft/join`; `GET /session/minecraft/hasJoined`; `GET /session/minecraft/profile/{uuid}` |
| Services | `https://api.minecraftservices.com` | `/publickeys`, `/player/*`, `/privacy/blocklist`, `/friends`, `/presence`, `/events` |
| Profiles | `https://api.mojang.com` | `GET /minecraft/profile/lookup/name/{name}`; `POST /minecraft/profile/lookup/bulk/byname` |

请求方法、查询参数、请求体、状态码和响应体会原样转发。业务请求头会保留，只移除逐跳请求头、`Host` 和 `Content-Length`。上游重定向不会自动跟随。

## 上游配置

默认值集中在 `src/config/upstreams.js`。也可通过部署环境变量覆盖：

| 环境变量 | 对应上游 |
| --- | --- |
| `MOJANG_AUTH_BASE_URL` | Auth |
| `MOJANG_ACCOUNT_BASE_URL` | Account |
| `MOJANG_SESSION_BASE_URL` | Session |
| `MINECRAFT_SERVICES_BASE_URL` | Services |
| `MOJANG_PROFILES_BASE_URL` | Profiles |

地址可包含路径前缀，例如 `https://mojang.yatori.cc/mojang`，代理会在后面追加 API 路径。

## 开发与部署

```bash
bun install
bun test
```

Cloudflare Workers：

```bash
bun run dev:cloudflare
bun run deploy:cloudflare
```

Vercel：

```bash
bun run dev:vercel
bun run deploy:vercel
```

在 Vercel 或 Cloudflare 中按需配置上述环境变量。公开域名必须使用受信任的 HTTPS 证书，JVM 参数建议填写纯 origin，不附加路径或结尾斜杠。

## 安全边界

- 只代理 `src/config/routes.js` 中明确列出的路径和方法，避免成为开放代理。
- 未知路径返回 `404`，错误方法返回 `405` 和 `Allow`。
- 上游不可访问时返回 `502`，非法上游配置返回 `500`。
- 不记录或持久化 Access Token、证书、举报内容及请求体。
- Mojang API 变更后需同步更新白名单并补充测试。
