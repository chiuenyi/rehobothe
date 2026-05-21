if (process.env.VIBECODE_PROJECT_ID) {
  await import("@vibecodeapp/proxy"); // DO NOT REMOVE OTHERWISE VIBECODE PROXY WILL NOT WORK
}
import { Hono } from "hono";
import { cors } from "hono/cors";
import "./env";
import { join } from "node:path";
import { sampleRouter } from "./routes/sample";
import { categoriesRouter } from "./routes/categories";
import { coursesRouter } from "./routes/courses";
import { lessonsRouter } from "./routes/lessons";
import { uploadRouter } from "./routes/upload";
import { logger } from "hono/logger";
import { db } from "./db";

const app = new Hono();

// CORS middleware - validates origin against allowlist
const allowedPatterns = [
  /^http:\/\/localhost(:\d+)?$/,
  /^http:\/\/127\.0\.0\.1(:\d+)?$/,
  /^https:\/\/[a-z0-9-]+\.dev\.vibecode\.run$/,
  /^https:\/\/[a-z0-9-]+\.vibecode\.run$/,
  /^https:\/\/[a-z0-9-]+\.vibecodeapp\.com$/,
  /^https:\/\/[a-z0-9-]+\.vibecode\.dev$/,
  /^https:\/\/vibecode\.dev$/,
  /^https:\/\/[a-z0-9-]+\.up\.railway\.app$/,
  /^https:\/\/[a-z0-9-]+\.railway\.app$/,
];
const corsExtraOrigins = process.env.CORS_ORIGIN?.split(",").map((o) => o.trim()) ?? [];

app.use(
  "*",
  cors({
    origin: (origin) => {
      if (!origin) return null;
      if (corsExtraOrigins.includes(origin)) return origin;
      return allowedPatterns.some((re) => re.test(origin)) ? origin : null;
    },
    credentials: true,
  })
);

// Logging
app.use("*", logger());

const UPLOADS_DIR = process.env.UPLOADS_DIR || join(process.cwd(), "uploads");

// Serve uploaded files with Bun native streaming (supports Range requests for video)
app.get("/uploads/:filename", async (c) => {
  const filename = c.req.param("filename");
  if (filename.includes("..") || filename.includes("/")) {
    return c.json({ error: "Invalid path" }, 400);
  }
  const filePath = join(UPLOADS_DIR, filename);
  const file = Bun.file(filePath);
  if (!(await file.exists())) {
    return c.json({ error: "Not found" }, 404);
  }
  const fileSize = file.size;
  const contentType = file.type || "application/octet-stream";
  const rangeHeader = c.req.header("range");

  if (rangeHeader) {
    const match = rangeHeader.match(/bytes=(\d+)-(\d*)/);
    if (match) {
      const start = parseInt(match[1], 10);
      const end = match[2] ? parseInt(match[2], 10) : Math.min(start + 1024 * 1024 - 1, fileSize - 1);
      const chunk = file.slice(start, end + 1);
      return new Response(chunk, {
        status: 206,
        headers: {
          "Content-Type": contentType,
          "Content-Range": `bytes ${start}-${end}/${fileSize}`,
          "Content-Length": String(end - start + 1),
          "Accept-Ranges": "bytes",
        },
      });
    }
  }

  return new Response(file, {
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(fileSize),
      "Accept-Ranges": "bytes",
    },
  });
});

// Health check endpoint
app.get("/health", (c) => c.json({ status: "ok" }));

// GET /api/categories/:id/courses - list courses in a category (with lessons)
app.get("/api/categories/:id/courses", async (c) => {
  const categoryId = c.req.param("id");

  const courses = await db.course.findMany({
    where: { categoryId },
    orderBy: { order: "asc" },
    include: {
      lessons: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          name: true,
          order: true,
          pdfUrl: true,
        },
      },
    },
  });

  const data = courses.map((course) => ({
    ...course,
    createdAt: course.createdAt.toISOString(),
  }));

  return c.json({ data });
});

// GET /api/courses/:id/lessons - list lessons for a course
app.get("/api/courses/:id/lessons", async (c) => {
  const courseId = c.req.param("id");

  const lessons = await db.lesson.findMany({
    where: { courseId },
    orderBy: { order: "asc" },
  });

  const data = lessons.map((lesson) => ({
    ...lesson,
    createdAt: lesson.createdAt.toISOString(),
  }));

  return c.json({ data });
});

// Routes
app.route("/api/sample", sampleRouter);
app.route("/api/categories", categoriesRouter);
app.route("/api/courses", coursesRouter);
app.route("/api/lessons", lessonsRouter);
app.route("/api/upload", uploadRouter);

// Serve frontend static files in production
const publicDir = join(process.cwd(), "public");
app.get("*", async (c) => {
  const reqPath = c.req.path;
  const filePath = join(publicDir, reqPath);
  const file = Bun.file(filePath);
  if (await file.exists()) {
    return new Response(file);
  }
  const indexFile = Bun.file(join(publicDir, "index.html"));
  if (await indexFile.exists()) {
    return new Response(indexFile, { headers: { "Content-Type": "text/html" } });
  }
  return c.notFound();
});

const port = Number(process.env.PORT) || 3000;

export default {
  port,
  fetch: app.fetch,
};
