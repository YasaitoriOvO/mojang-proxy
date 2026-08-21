import test from "node:test";
import assert from "node:assert/strict";
import handler from "../api/proxy.js";

test("Vercel rewrite 不会把内部 __mojang_path 和 path 参数转发到上游", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  globalThis.fetch = async (url) => {
    assert.equal(
      url.toString(),
      "https://sessionserver.mojang.com/session/minecraft/hasJoined?username=Steve&serverId=abc"
    );
    return new Response("ok");
  };

  const response = await handler(
    new Request(
      "https://proxy.example/api/proxy?__mojang_path=%2Fsession%2Fminecraft%2FhasJoined&path=minecraft%2FhasJoined&username=Steve&serverId=abc"
    )
  );

  assert.equal(response.status, 200);
  assert.equal(await response.text(), "ok");
});
