export const ROUTES = Object.freeze([
  {
    upstream: "auth",
    pattern: /^\/(?:authenticate|refresh|validate|invalidate|signout)\/?$/,
    methods: ["POST"]
  },
  {
    upstream: "account",
    pattern: /^\/user(?:\/[^/?#]+)*\/?$/,
    methods: ["GET", "POST", "PUT", "DELETE"]
  },
  {
    upstream: "account",
    pattern: /^\/users\/profiles\/minecraft\/[^/]+\/?$/,
    methods: ["GET"]
  },
  {
    upstream: "account",
    pattern: /^\/profiles\/minecraft\/?$/,
    methods: ["POST"]
  },
  {
    upstream: "session",
    pattern: /^\/session\/minecraft\/join\/?$/,
    methods: ["POST"]
  },
  {
    upstream: "session",
    pattern: /^\/session\/minecraft\/hasJoined\/?$/,
    methods: ["GET"]
  },
  {
    upstream: "session",
    pattern: /^\/session\/minecraft\/profile\/[^/]+\/?$/,
    methods: ["GET"]
  },
  {
    upstream: "services",
    pattern: /^\/publickeys\/?$/,
    methods: ["GET"]
  },
  {
    upstream: "services",
    pattern: /^\/player\/attributes\/?$/,
    methods: ["GET", "POST"]
  },
  {
    upstream: "services",
    pattern: /^\/player\/(?:certificates|report)\/?$/,
    methods: ["POST"]
  },
  {
    upstream: "services",
    pattern: /^\/privacy\/blocklist\/?$/,
    methods: ["GET"]
  },
  {
    upstream: "services",
    pattern: /^\/friends\/?$/,
    methods: ["GET", "PUT"]
  },
  {
    upstream: "services",
    pattern: /^\/(?:presence|events)\/?$/,
    methods: ["POST"]
  },
  {
    upstream: "profiles",
    pattern: /^\/minecraft\/profile\/lookup\/name\/[^/]+\/?$/,
    methods: ["GET"]
  },
  {
    upstream: "profiles",
    pattern: /^\/minecraft\/profile\/lookup\/bulk\/byname\/?$/,
    methods: ["POST"]
  }
]);

export function matchRoute(pathname) {
  return ROUTES.find((route) => route.pattern.test(pathname));
}
