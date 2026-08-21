import { matchRoute, ROUTES } from "./config/routes.js";
import { UPSTREAMS } from "./config/upstreams.js";

const HOP_BY_HOP_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade"
]);

function jsonResponse(body, status, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      ...extraHeaders
    }
  });
}

function filterHeaders(input) {
  const headers = new Headers(input);

  for (const name of HOP_BY_HOP_HEADERS) {
    headers.delete(name);
  }

  headers.delete("host");
  headers.delete("content-length");
  return headers;
}

function normalizeBaseUrl(value, name) {
  let url;

  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} 不是有效的 URL`);
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error(`${name} 仅支持 http 或 https`);
  }

  url.pathname = url.pathname.replace(/\/$/, "");
  url.search = "";
  url.hash = "";
  return url.toString().replace(/\/$/, "");
}

function getUpstreams(env = {}) {
  return Object.fromEntries(
    Object.entries(UPSTREAMS).map(([name, upstream]) => {
      const envValue = env?.[upstream.envKey];
      return [
        name,
        normalizeBaseUrl(
          envValue || upstream.defaultBaseUrl,
          upstream.envKey
        )
      ];
    })
  );
}

export async function handleProxy(request, env = {}, urlOverride = {}) {
  const incomingUrl = new URL(request.url);
  const pathname = urlOverride.pathname || incomingUrl.pathname;
  const search = urlOverride.search ?? incomingUrl.search;
  const route = matchRoute(pathname);

  if (!route) {
    return jsonResponse({ error: "Not Found" }, 404);
  }

  if (!route.methods.includes(request.method)) {
    return jsonResponse(
      { error: "Method Not Allowed" },
      405,
      { allow: route.methods.join(", ") }
    );
  }

  let upstreams;
  try {
    upstreams = getUpstreams(env);
  } catch (error) {
    return jsonResponse(
      { error: "Invalid upstream configuration", message: error.message },
      500
    );
  }

  const targetUrl = new URL(
    `${upstreams[route.upstream]}${pathname}${search}`
  );

  const init = {
    method: request.method,
    headers: filterHeaders(request.headers),
    redirect: "manual"
  };

  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = await request.arrayBuffer();
  }

  try {
    const upstreamResponse = await fetch(targetUrl, init);
    return new Response(upstreamResponse.body, {
      status: upstreamResponse.status,
      statusText: upstreamResponse.statusText,
      headers: filterHeaders(upstreamResponse.headers)
    });
  } catch {
    return jsonResponse({ error: "Bad Gateway" }, 502);
  }
}

export { ROUTES };
