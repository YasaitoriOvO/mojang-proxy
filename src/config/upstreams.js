export const UPSTREAMS = Object.freeze({
  auth: {
    envKey: "MOJANG_AUTH_BASE_URL",
    defaultBaseUrl: "https://authserver.mojang.com"
  },
  account: {
    envKey: "MOJANG_ACCOUNT_BASE_URL",
    defaultBaseUrl: "https://api.mojang.com"
  },
  session: {
    envKey: "MOJANG_SESSION_BASE_URL",
    defaultBaseUrl: "https://sessionserver.mojang.com"
  },
  services: {
    envKey: "MINECRAFT_SERVICES_BASE_URL",
    defaultBaseUrl: "https://api.minecraftservices.com"
  },
  profiles: {
    envKey: "MOJANG_PROFILES_BASE_URL",
    defaultBaseUrl: "https://api.mojang.com"
  }
});
