import { handleProxy } from "./proxy.js";
import { homeResponse } from "./web/home-page.js";

export default {
  fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (request.method === "GET" && (pathname === "/" || pathname === "/index.html")) {
      return homeResponse();
    }
    return handleProxy(request, env);
  }
};
