import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import { HOME_PAGE, homeResponse } from "../src/web/home-page.js";

const HOST_KEYS = ["auth", "account", "session", "services", "profiles"];

test("首页是简洁的 Mojang API Proxy 文档与接口测试页", async () => {
  const response = homeResponse();
  const html = await response.text();

  assert.equal(response.headers.get("content-type"), "text/html; charset=utf-8");
  assert.match(html, /<title>Mojang API Proxy<\/title>/);
  assert.match(html, /Mojang 与 Minecraft Services API 的统一代理入口/);
  assert.match(html, /id="configuration"/);
  assert.match(html, /id="request-form"/);
  assert.match(html, /id="endpoints"/);
  assert.match(html, /await fetch\(requestPath,init\)/);
  assert.doesNotMatch(html, /ARCADE|PLAYGROUND|ALL-ACCESS|PRESS SEND|SELECT LEVEL|PLAYER 1|Sega 街机风格/);
  assert.equal(html, HOME_PAGE);
});

test("首页从 window.location.origin 动态生成全部五个 Host 参数", async () => {
  const html = await homeResponse().text();

  assert.match(html, /const origin=window\.location\.origin/);
  assert.doesNotMatch(html, /mojang\.yatori\.cc|mojang-proxy-rose\.vercel\.app/);

  for (const key of HOST_KEYS) {
    assert.match(html, new RegExp(`minecraft\\.api\\.${key}\\.host`));
  }
});

test("Worker 的根路径和 index.html 都返回首页", async () => {
  for (const pathname of ["/", "/index.html"]) {
    const response = await worker.fetch(
      new Request(`https://custom.proxy.example${pathname}`),
      {}
    );
    assert.equal(response.status, 200);
    assert.match(await response.text(), /Mojang API Proxy/);
  }
});
