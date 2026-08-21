import { handleProxy } from "../src/proxy.js";

export const config = {
  runtime: "edge"
};

export default function handler(request) {
  const url = new URL(request.url);
  const rewrittenPath = url.searchParams.get("__mojang_path");
  url.searchParams.delete("__mojang_path");

  // Vercel 会把 :path* 捕获值额外注入为内部查询参数。
  // 它只用于 rewrite 匹配，不能继续转发给 Mojang 上游。
  if (rewrittenPath) {
    url.searchParams.delete("path");
  }

  return handleProxy(
    request,
    typeof process === "undefined" ? {} : process.env,
    rewrittenPath
      ? {
          pathname: rewrittenPath.startsWith("/")
            ? rewrittenPath
            : `/${rewrittenPath}`,
          search: url.search
        }
      : {}
  );
}
