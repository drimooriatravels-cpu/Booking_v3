#!/usr/bin/env node
/**
 * Lighthouse audit for the whole site.
 *
 *   npm run build && npm run lh:audit            # one page per template (fast)
 *   npm run build && npm run lh:audit -- --all   # every URL in the sitemap
 *   npm run lh:audit -- --base=https://drimooria.com   # audit a live site, no local server
 *   npm run lh:audit -- --desktop                # desktop instead of mobile
 *
 * Writes HTML + JSON reports to .lighthouse/ and prints every failing audit.
 * Exits 1 if any category is below MIN_SCORE (default 100), so it can gate CI.
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";

const args = process.argv.slice(2);
const flag = (name) => args.find((a) => a === `--${name}` || a.startsWith(`--${name}=`));
const value = (name, def) => flag(name)?.split("=")[1] ?? def;

const ALL = !!flag("all");
const DESKTOP = !!flag("desktop");
const PORT = Number(value("port", 3123));
const EXTERNAL_BASE = value("base", null);
const BASE = (EXTERNAL_BASE ?? `http://localhost:${PORT}`).replace(/\/+$/, "");
const MIN_SCORE = Number(value("min", process.env.LH_MIN_SCORE ?? 100));
const OUT_DIR = path.resolve(".lighthouse");
// Pages not in the sitemap. /review is left out on purpose: it is blocked in robots.ts
// (private review-token links), so it can never score 100 on SEO.
const EXTRA_PATHS = [];

async function waitFor(url, ms = 60_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Server did not answer at ${url}`);
}

function startServer() {
  const child = spawn("npx", ["next", "start", "-p", String(PORT)], {
    shell: true,
    stdio: "ignore",
    env: { ...process.env, NODE_ENV: "production" },
  });
  return child;
}

function stopServer(child) {
  if (!child) return;
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  else child.kill("SIGTERM");
}

async function getUrls() {
  const xml = await (await fetch(`${BASE}/sitemap.xml`)).text();
  const paths = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  const all = [...new Set([...paths, ...EXTRA_PATHS])];
  if (ALL) return all.map((p) => BASE + p);

  // One URL per route template: /packages/[id] and /vehicles/[id] share code.
  const seen = new Set();
  const picked = [];
  for (const p of all) {
    const template = p.replace(/^\/(packages|vehicles)\/[^/]+$/, "/$1/[id]");
    if (seen.has(template)) continue;
    seen.add(template);
    picked.push(BASE + p);
  }
  return picked;
}

const CATS = ["performance", "accessibility", "best-practices", "seo"];

function failingAudits(lhr) {
  const out = [];
  for (const cat of CATS) {
    for (const ref of lhr.categories[cat].auditRefs) {
      const a = lhr.audits[ref.id];
      if (!a || a.score === null || a.score >= 1) continue;
      if (["notApplicable", "manual", "informative"].includes(a.scoreDisplayMode)) continue;
      const items = (a.details?.items ?? []).slice(0, 5).map((it) =>
        it.node?.snippet ?? it.node?.selector ?? it.url ?? it.source?.url ?? it.label ?? ""
      ).filter(Boolean);
      out.push({ cat, id: a.id, title: a.title, score: a.score, display: a.displayValue ?? "", weight: ref.weight, items });
    }
  }
  return out;
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const server = EXTERNAL_BASE ? null : startServer();
  let chrome;
  let failed = false;
  const summary = [];
  try {
    await waitFor(`${BASE}/robots.txt`);
    const urls = await getUrls();
    console.log(`Auditing ${urls.length} URL(s) on ${BASE} (${DESKTOP ? "desktop" : "mobile"})\n`);

    chrome = await chromeLauncher.launch({ chromeFlags: ["--headless=new", "--no-sandbox"] });
    for (const url of urls) {
      // Warm the route once so on-demand server rendering isn't counted against it.
      await fetch(url).catch(() => {});
      const config = DESKTOP
        ? (await import("lighthouse/core/config/desktop-config.js")).default
        : undefined;
      const result = await lighthouse(
        url,
        { port: chrome.port, output: ["html", "json"], logLevel: "error", onlyCategories: CATS },
        config
      );
      const lhr = result.lhr;
      const slug = (new URL(url).pathname.replace(/\W+/g, "_") || "_home").replace(/^_$/, "_home");
      await fs.writeFile(path.join(OUT_DIR, `${slug}.html`), result.report[0]);
      await fs.writeFile(path.join(OUT_DIR, `${slug}.json`), result.report[1]);

      const scores = Object.fromEntries(CATS.map((c) => [c, Math.round(lhr.categories[c].score * 100)]));
      summary.push({ url, ...scores });
      if (CATS.some((c) => scores[c] < MIN_SCORE)) failed = true;

      console.log(`\n=== ${url}`);
      console.log(CATS.map((c) => `${c}: ${scores[c]}`).join(" | "));
      const m = lhr.audits;
      console.log(
        `LCP ${m["largest-contentful-paint"]?.displayValue} · TBT ${m["total-blocking-time"]?.displayValue} · CLS ${m["cumulative-layout-shift"]?.displayValue} · FCP ${m["first-contentful-paint"]?.displayValue} · SI ${m["speed-index"]?.displayValue}`
      );
      for (const f of failingAudits(lhr)) {
        console.log(`  [${f.cat}] ${f.title}${f.display ? ` — ${f.display}` : ""} (score ${f.score})`);
        for (const i of f.items) console.log(`      · ${String(i).slice(0, 160)}`);
      }
    }
  } finally {
    if (chrome) await chrome.kill().catch(() => {});
    stopServer(server);
  }

  console.log("\nSummary");
  console.table(summary);
  console.log(`Reports: ${OUT_DIR}`);
  if (failed) {
    console.error(`\nSome categories are below ${MIN_SCORE}.`);
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
