#!/usr/bin/env node
/**
 * Post-build: swap script-src 'unsafe-inline' for SHA-256 hashes of the exact
 * inline scripts in dist/index.html, so injected scripts can't run.
 */
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const file = new URL("../dist/index.html", import.meta.url);
const html = await readFile(file, "utf8");

const hashes = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(
  ([, body]) => `'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`,
);
if (!hashes.length) throw new Error("No inline scripts found in dist/index.html");

const weak = "script-src 'self' 'unsafe-inline'";
if (!html.includes(weak)) throw new Error("script-src not found (already hardened?)");

await writeFile(file, html.replace(weak, () => `script-src 'self' ${hashes.join(" ")}`));
console.log(`CSP hardened with ${hashes.length} script hashes.`);
