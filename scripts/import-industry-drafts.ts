import { Types } from "mongoose";
import { env } from "@/config/env";
import { connectDB } from "@/lib/db";
import { Industry } from "@/models/industry.model";
import { Media } from "@/models/media.model";
import { User } from "@/models/user.model";
import { buildIndustryDraft, planIndustryDraftImport } from "@/constants/industry-directory-catalog";

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const valueAfter = (flag: string) => {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
};

async function main() {
if (args.includes("--help")) {
  console.log("Dry run (default): npm run industries:import -- --dry-run\nApply drafts only: npm run industries:import -- --apply --confirm-db <database-name> --author-id <active-admin-id>");
  process.exit(0);
}

if (apply && (!valueAfter("--confirm-db") || !valueAfter("--confirm-host") || !valueAfter("--author-id"))) {
  throw new Error("Apply requires --confirm-db <exact database name>, --confirm-host <exact MongoDB host>, and --author-id <active admin user id>. No records were changed.");
}

await connectDB();
const databaseName = env.MONGODB_DB || "";
const databaseHost = new URL(env.MONGODB_URI).host;
if (!databaseName) throw new Error("Could not determine the connected database name. No records were changed.");
console.log(`Connected database: ${databaseName}`);
console.log(`MongoDB host: ${databaseHost}`);
console.log(apply ? "Mode: APPLY missing records as drafts" : "Mode: DRY RUN (read-only; no records will be changed)");

if (apply && (valueAfter("--confirm-db") !== databaseName || valueAfter("--confirm-host") !== databaseHost)) {
  throw new Error("The confirmed database name and MongoDB host must exactly match the connected target. No records were changed.");
}

const existing = await Industry.find({}).select("title slug isDeleted").lean();
const plan = planIndustryDraftImport(existing.map((item) => ({ title: item.title, slug: item.slug, isDeleted: item.isDeleted })));
for (const item of plan) console.log(`${item.action.padEnd(12)} ${item.entry.title} (${item.entry.slug}) — ${item.reason}`);
const conflicts = plan.filter((item) => item.action === "conflict");
if (conflicts.length) throw new Error(`${conflicts.length} slug conflict(s) found. Resolve these in CMS before applying; no records were changed.`);
const create = plan.filter((item) => item.action === "create-draft");
console.log(`Summary: ${create.length} draft(s) to create; ${plan.length - create.length} existing record(s) to leave unchanged.`);

if (!apply) process.exit(0);

const authorId = valueAfter("--author-id")!;
if (!Types.ObjectId.isValid(authorId)) throw new Error("--author-id must be a valid CMS user id. No records were changed.");
const author = await User.findById(authorId).select("_id isDeleted status").lean();
if (!author || author.isDeleted === true || author.status !== "active") throw new Error("The author must be an existing active CMS admin. No records were changed.");

const media = await Media.find({ url: { $in: create.map((item) => item.entry.imageUrl) }, type: "image", isDeleted: false }).select("_id url").lean();
const mediaByUrl = new Map(media.map((item) => [item.url, item._id]));
let created = 0;
for (const item of create) {
  try {
    await Industry.create({
      ...buildIndustryDraft(item.entry, item.sortOrder),
      featuredImage: mediaByUrl.get(item.entry.imageUrl) ?? null,
      author: new Types.ObjectId(authorId),
      createdBy: new Types.ObjectId(authorId),
      updatedBy: new Types.ObjectId(authorId),
      isDeleted: false,
      deletedAt: null,
    });
    created += 1;
    console.log(`created draft ${item.entry.slug}`);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      console.warn(`skipped ${item.entry.slug}: another record claimed its unique slug during import; rerun dry-run to inspect.`);
      continue;
    }
    throw error;
  }
}
console.log(`Import complete: ${created} draft(s) created. Review content and image alt text in the CMS before publishing.`);
await (await import("mongoose")).default.disconnect();
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Industry import failed.");
  process.exitCode = 1;
});
