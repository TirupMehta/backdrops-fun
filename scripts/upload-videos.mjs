// Uploads every registered background to the private R2 bucket set by
// R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and R2_BUCKET:
//   content/videos/<slug>.mp4   -> <slug>.mp4            the 1080p download
// The gallery clips in public/previews ship with the site instead.
// Files R2 already holds unchanged are skipped, and it exits with an error if
// anything is missing or does not match afterwards.
// usage: node --env-file=.env.local scripts/upload-videos.mjs [--check]
import { HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET } = process.env;
if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET) {
  console.error("Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and R2_BUCKET first.");
  process.exit(1);
}
const checkOnly = process.argv.includes("--check");
const client = new S3Client({
  region: "auto",
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
});

const slugs = [...readFileSync("src/lib/registry.ts", "utf8").matchAll(/slug:\s*"([^"]+)"/g)].map((m) => m[1]);
const queue = slugs.map((s) => ({ file: `content/videos/${s}.mp4`, key: `${s}.mp4` }));
const total = queue.length;
let matched = 0, sent = 0;

/** A plain upload's ETag is the file's MD5. */
const etag = async (key) => (await client.send(new HeadObjectCommand({ Bucket: R2_BUCKET, Key: key })).catch((e) => {
  if (e.$metadata?.httpStatusCode === 404) return null;
  throw e;
}))?.ETag?.replaceAll('"', "");

await Promise.all(Array.from({ length: 6 }, async () => {
  for (let job; (job = queue.shift()); ) {
    if (!existsSync(job.file)) { console.log("MISSING locally", job.file); continue; }
    const body = readFileSync(job.file), md5 = createHash("md5").update(body).digest("hex");
    let remote = await etag(job.key);
    if (remote !== md5 && !checkOnly) {
      await client.send(new PutObjectCommand({ Bucket: R2_BUCKET, Key: job.key, Body: body, ContentType: "video/mp4" }));
      sent++;
      remote = await etag(job.key);
    }
    if (remote === md5) matched++;
    else console.log("NOT ON R2", job.key);
  }
}));
console.log(`${slugs.length} backgrounds: ${matched}/${total} files on R2 match, ${sent} uploaded now`);
if (matched !== total) process.exit(1);
