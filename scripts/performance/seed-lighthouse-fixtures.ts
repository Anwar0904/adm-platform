import { MongoClient, ObjectId, type Document } from "mongodb";

const expectedDatabase = "adm-lighthouse-fixtures";
const uri = process.env.MONGODB_URI ?? "";
const databaseName = process.env.MONGODB_DB ?? "";
if (process.env.ADM_LIGHTHOUSE_FIXTURES !== "1" || databaseName !== expectedDatabase) {
  throw new Error(`Refusing fixture seed outside the explicitly isolated ${expectedDatabase} database.`);
}

const parsedUri = new URL(uri);
if (parsedUri.protocol !== "mongodb:" || !["127.0.0.1", "localhost", "mongodb"].includes(parsedUri.hostname)) {
  throw new Error("Lighthouse fixtures may only be seeded into the local isolated MongoDB service.");
}

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5_000 });
const now = new Date();
const fixedId = (prefix: string, index: number) => new ObjectId(`${prefix}${index.toString(16).padStart(23, "0")}`);
const authorId = fixedId("a", 1);
const categoryId = fixedId("b", 1);
const imageIds = [fixedId("c", 1), fixedId("d", 1)];
const serviceRows: Document[] = [
  ["technology", "ADM Lighthouse fixture service: Technology", "A synthetic service fixture for measuring the public directory and representative image rendering."],
  ["marketing", "ADM Lighthouse fixture service: Marketing", "A synthetic service fixture for measuring the public directory and representative image rendering."],
  ["ai", "ADM Lighthouse fixture service: AI", "A synthetic service fixture for measuring the public directory and representative image rendering."],
  ["data", "ADM Lighthouse fixture service: Data", "A synthetic service fixture for measuring the public directory and representative image rendering."],
].map(([capability, title, description], index) => ({
  _id: fixedId("1", index + 1),
  title,
  slug: `adm-lighthouse-fixture-service-${capability}`,
  capability,
  shortDescription: description,
  content: `<h2>${title}</h2><p>${description} This isolated document exists only in the disposable CI database used for browser measurements.</p>`,
  status: "published",
  isDeleted: false,
  featured: true,
  sortOrder: index + 1,
  featuredImage: imageIds[index % imageIds.length],
  seo: { metaTitle: title, metaDescription: description, canonicalUrl: "", robots: "index,follow", keywords: [] },
  createdAt: now,
  updatedAt: now,
}));

const industryRows: Document[] = [
  ["technology", "ADM Lighthouse fixture industry: Technology"],
  ["education", "ADM Lighthouse fixture industry: Education"],
  ["finance", "ADM Lighthouse fixture industry: Finance"],
].map(([slug, title], index) => ({
  _id: fixedId("2", index + 1),
  title,
  slug: `adm-lighthouse-fixture-industry-${slug}`,
  shortDescription: "A synthetic industry directory fixture for measuring representative CMS content and card imagery.",
  content: `<h2>${title}</h2><p>Isolated synthetic content for production-mode Lighthouse measurements. It makes no claim about ADM customers or outcomes.</p>`,
  status: "published",
  isDeleted: false,
  featured: true,
  sortOrder: index + 1,
  technologies: ["Web platform", "Data"],
  services: [serviceRows[index]._id],
  featuredImage: imageIds[index % imageIds.length],
  seo: { metaTitle: title, metaDescription: "Synthetic Lighthouse fixture content.", canonicalUrl: "", robots: "index,follow", keywords: [] },
  author: authorId,
  createdAt: now,
  updatedAt: now,
}));

const blogRows: Document[] = [1, 2, 3, 4, 5, 6].map((index) => {
  const title = `ADM Lighthouse fixture insight ${index}: Measuring a responsive digital experience`;
  const description = "A synthetic editorial fixture used only to measure public archive rendering in the isolated CI database.";
  return {
    _id: fixedId("3", index),
    title,
    slug: `adm-lighthouse-fixture-insight-${index}`,
    excerpt: description,
    content: `<h2>${title}</h2><p>${description} This page contains representative article structure for measurement and does not describe a customer project or promise a business outcome.</p>`,
    category: categoryId,
    tags: [],
    author: authorId,
    featuredImage: imageIds[index % imageIds.length],
    status: "published",
    isDeleted: false,
    featured: index === 1,
    views: 0,
    readingTime: 2,
    publishedAt: new Date(now.getTime() - index * 86_400_000),
    seo: { metaTitle: title, metaDescription: description, canonicalUrl: "", robots: "index,follow", keywords: [] },
    createdAt: new Date(now.getTime() - index * 86_400_000),
    updatedAt: now,
  };
});

async function seedFixtures() {
  try {
    await client.connect();
    const db = client.db(expectedDatabase);
    const mediaRows = imageIds.map((id, index) => ({
      _id: id,
      name: `Lighthouse fixture image ${index + 1}`,
      originalName: index === 0 ? "laptop.jpeg" : "building.jpeg",
      url: index === 0 ? "/home/laptop.jpeg" : "/home/building.jpeg",
      type: "image",
      mimeType: "image/jpeg",
      size: 100_000,
      width: 1600,
      height: 900,
      alt: `Synthetic performance fixture image ${index + 1}`,
      folder: "lighthouse-fixture",
      isDeleted: false,
      createdAt: now,
      updatedAt: now,
    }));
    const upsert = async (collection: string, rows: Document[]) => {
      for (const row of rows) {
        await db.collection(collection).updateOne({ _id: row._id }, { $set: row }, { upsert: true });
      }
    };

    await upsert("media", mediaRows);
    await upsert("users", [{ _id: authorId, firstName: "Lighthouse", lastName: "Fixture", email: "lighthouse-fixture@example.invalid", avatar: null }]);
    await upsert("categories", [{ _id: categoryId, name: "Lighthouse Fixture", slug: "lighthouse-fixture", description: "Synthetic category used only in isolated performance tests.", status: "published", isDeleted: false }]);
    await upsert("services", serviceRows);
    await upsert("industries", industryRows);
    await upsert("blogs", blogRows);

    const counts = await Promise.all(["services", "industries", "blogs"].map((collection) => db.collection(collection).countDocuments({ status: "published", isDeleted: false, slug: /^adm-lighthouse-fixture-/ })));
    if (counts.some((count) => count === 0)) throw new Error("Lighthouse fixture verification found an empty published CMS collection.");
    process.stdout.write(`Seeded isolated fixtures: services=${counts[0]}, industries=${counts[1]}, insights=${counts[2]}, media=${mediaRows.length}.\n`);
  } finally {
    await client.close();
  }
}

seedFixtures().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
