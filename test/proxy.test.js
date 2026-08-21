import test from "node:test";
import assert from "node:assert/strict";
import { handleProxy } from "../src/proxy.js";

test("将 session 请求转发到默认官方上游并保留查询参数", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  globalThis.fetch = async (url, init) => {
    assert.equal(
      url.toString(),
      "https://sessionserver.mojang.com/session/minecraft/hasJoined?username=Steve&serverId=abc"
    );
    assert.equal(init.method, "GET");
    return new Response("upstream", {
      status: 200,
      headers: { "content-type": "text/plain" }
    });
  };

  const response = await handleProxy(
    new Request(
      "https://proxy.example/session/minecraft/hasJoined?username=Steve&serverId=abc"
    )
  );

  assert.equal(response.status, 200);
  assert.equal(await response.text(), "upstream");
});

test("可通过环境变量覆盖上游", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  globalThis.fetch = async (url) => {
    assert.equal(
      url.toString(),
      "https://session.example.test/base/session/minecraft/join"
    );
    return new Response(null, { status: 204 });
  };

  const response = await handleProxy(
    new Request("https://proxy.example/session/minecraft/join", {
      method: "POST",
      body: "{}",
      headers: { "content-type": "application/json" }
    }),
    { MOJANG_SESSION_BASE_URL: "https://session.example.test/base/" }
  );

  assert.equal(response.status, 204);
});

test("五类 Minecraft Host 参数对应的路径都转发到正确官方上游", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const cases = [
    ["POST", "/authenticate", "https://authserver.mojang.com/authenticate"],
    ["POST", "/profiles/minecraft", "https://api.mojang.com/profiles/minecraft"],
    ["GET", "/session/minecraft/profile/uuid?unsigned=false", "https://sessionserver.mojang.com/session/minecraft/profile/uuid?unsigned=false"],
    ["GET", "/publickeys", "https://api.minecraftservices.com/publickeys"],
    ["GET", "/minecraft/profile/lookup/name/Steve", "https://api.mojang.com/minecraft/profile/lookup/name/Steve"]
  ];

  for (const [method, path, expected] of cases) {
    globalThis.fetch = async (url) => {
      assert.equal(url.toString(), expected);
      return new Response("ok");
    };

    const response = await handleProxy(new Request(`https://proxy.example${path}`, {
      method,
      body: method === "POST" ? "{}" : undefined,
      headers: method === "POST" ? { "content-type": "application/json" } : undefined
    }));

    assert.equal(response.status, 200);
  }
});

test("五类上游都可通过环境变量独立覆盖", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const cases = [
    ["POST", "/validate", "MOJANG_AUTH_BASE_URL", "https://auth.example/base/validate"],
    ["POST", "/profiles/minecraft", "MOJANG_ACCOUNT_BASE_URL", "https://account.example/base/profiles/minecraft"],
    ["POST", "/session/minecraft/join", "MOJANG_SESSION_BASE_URL", "https://session.example/base/session/minecraft/join"],
    ["GET", "/publickeys", "MINECRAFT_SERVICES_BASE_URL", "https://services.example/base/publickeys"],
    ["POST", "/minecraft/profile/lookup/bulk/byname", "MOJANG_PROFILES_BASE_URL", "https://profiles.example/base/minecraft/profile/lookup/bulk/byname"]
  ];

  for (const [method, path, envKey, expected] of cases) {
    globalThis.fetch = async (url) => {
      assert.equal(url.toString(), expected);
      return new Response(null, { status: 204 });
    };

    const response = await handleProxy(
      new Request(`https://proxy.example${path}`, {
        method,
        body: method === "POST" ? "{}" : undefined
      }),
      { [envKey]: `https://${envKey.split("_")[1].toLowerCase()}.example/base/` }
    );

    assert.equal(response.status, 204);
  }
});

test("透传 POST 请求体和授权头", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  globalThis.fetch = async (url, init) => {
    assert.equal(
      url.toString(),
      "https://api.minecraftservices.com/player/certificates"
    );
    assert.equal(init.headers.get("authorization"), "Bearer token");
    assert.equal(new TextDecoder().decode(init.body), '{"hello":"world"}');
    return new Response('{"ok":true}', {
      status: 201,
      headers: { "content-type": "application/json" }
    });
  };

  const response = await handleProxy(
    new Request("https://proxy.example/player/certificates", {
      method: "POST",
      body: '{"hello":"world"}',
      headers: {
        authorization: "Bearer token",
        "content-type": "application/json"
      }
    })
  );

  assert.equal(response.status, 201);
  assert.equal(await response.text(), '{"ok":true}');
});

test("拒绝未列入白名单的路径", async () => {
  const response = await handleProxy(
    new Request("https://proxy.example/anything")
  );

  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: "Not Found" });
});

test("拒绝不支持的请求方法并返回 Allow", async () => {
  const response = await handleProxy(
    new Request("https://proxy.example/publickeys", { method: "POST" })
  );

  assert.equal(response.status, 405);
  assert.equal(response.headers.get("allow"), "GET");
});

test("上游网络错误转换为 502", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  globalThis.fetch = async () => {
    throw new Error("network error");
  };

  const response = await handleProxy(
    new Request("https://proxy.example/privacy/blocklist")
  );

  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { error: "Bad Gateway" });
});

test("支持 Vercel rewrite 提供的路径覆盖且不泄露内部查询参数", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  globalThis.fetch = async (url) => {
    assert.equal(
      url.toString(),
      "https://api.mojang.com/minecraft/profile/lookup/name/Steve?unsigned=false"
    );
    return new Response("{}", { status: 200 });
  };

  const response = await handleProxy(
    new Request(
      "https://proxy.example/api/proxy?__mojang_path=/minecraft/profile/lookup/name/Steve&unsigned=false"
    ),
    {},
    {
      pathname: "/minecraft/profile/lookup/name/Steve",
      search: "?unsigned=false"
    }
  );

  assert.equal(response.status, 200);
});
