import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "ly.tarteel.libya",
  appName: "ترتيل ليبيا",
  webDir: "dist/public",
  // خلفية الـWebView زمردية كهوية التطبيق حتى لا يظهر إطار أبيض
  // بين شاشة البدء والرئيسية (1.0.127).
  backgroundColor: "#01493E",
};

export default config;
