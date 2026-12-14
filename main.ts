// Boost X daily entry validator (round boost-x-daily-20261213-2000).
// Reads POSTS.json, checks it names 1 to 4 X post addresses from one
// account, all distinct, and writes a deterministic summary into the
// output directory. The house reads POSTS.json itself; this program
// only proves the list is well formed and runs clean twice.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";

const raw = readFileSync(join(botDir, "POSTS.json"), "utf8");
const data = JSON.parse(raw) as { posts?: unknown };
if (!Array.isArray(data.posts)) {
  throw new Error("POSTS.json must hold a posts array");
}
const posts = data.posts as unknown[];
if (posts.length < 1 || posts.length > 4) {
  throw new Error(`expected 1 to 4 posts, got ${posts.length}`);
}

const pattern = /^https:\/\/(x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;
const seen = new Set<string>();
let handle: string | null = null;
const entries = posts.map((post, index) => {
  if (typeof post !== "string") {
    throw new Error(`posts[${index}] is not a string`);
  }
  const match = pattern.exec(post.trim());
  if (!match) {
    throw new Error(`posts[${index}] is not an X post address: ${post}`);
  }
  const [, , account, id] = match;
  if (account.toLowerCase() === "makefunai") {
    throw new Error("posts must not be @makefunai's own");
  }
  if (handle === null) handle = account;
  if (account.toLowerCase() !== handle.toLowerCase()) {
    throw new Error("all posts must come from one X account");
  }
  if (seen.has(id)) {
    throw new Error(`duplicate post id ${id}`);
  }
  seen.add(id);
  return { url: `https://x.com/${account}/status/${id}`, account, id };
});

mkdirSync(outDir, { recursive: true });
writeFileSync(
  join(outDir, "posts.summary.json"),
  JSON.stringify({ account: handle, count: entries.length, posts: entries }, null, 2) + "\n",
);
console.log(`validated ${entries.length} post(s) from @${handle}`);
