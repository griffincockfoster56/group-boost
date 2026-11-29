// Builds the installable web app (PWA) into dist/: Expo web export, then the
// head tags iOS needs for Add to Home Screen and web push, plus SPA rewrites.
//   EXPO_PUBLIC_API_URL=https://api.example.com node scripts/build-web.mjs
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

if (!process.env.EXPO_PUBLIC_API_URL) throw new Error("Set EXPO_PUBLIC_API_URL");
execSync("npx expo export --platform web --output-dir dist --clear", { stdio: "inherit" });

const head = [
  '<link rel="manifest" href="/manifest.json" />',
  '<link rel="apple-touch-icon" href="/apple-touch-icon.png" />',
  '<meta name="theme-color" content="#eff1f2" />',
  '<meta name="apple-mobile-web-app-capable" content="yes" />',
  '<meta name="mobile-web-app-capable" content="yes" />',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default" />',
  '<meta name="apple-mobile-web-app-title" content="Group Boost" />',
  '<meta name="description" content="Get notified the minute your group posts on X." />',
].join("\n    ");
const file = "dist/index.html";
let html = readFileSync(file, "utf8");
html = html
  .replace('content="width=device-width, initial-scale=1, shrink-to-fit=no"', 'content="width=device-width, initial-scale=1, viewport-fit=cover"')
  .replace("</head>", `    ${head}\n  </head>`)
  .replace("<html lang=\"en\">", '<html lang="en" style="background:#eff1f2">');
writeFileSync(file, html);

writeFileSync(
  "dist/vercel.json",
  JSON.stringify(
    {
      cleanUrls: false,
      rewrites: [{ source: "/((?!_expo/|assets/|sw.js|manifest.json|.*\\.(?:png|ico|js|css|ttf|json)$).*)", destination: "/index.html" }],
      headers: [{ source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }, { key: "Service-Worker-Allowed", value: "/" }] }],
    },
    null,
    2,
  ),
);
console.log("Built dist/ for", process.env.EXPO_PUBLIC_API_URL);
