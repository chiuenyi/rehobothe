import { Hono } from "hono";
import { join, extname } from "node:path";
import { mkdir, writeFile } from "node:fs/promises";

const uploadRouter = new Hono();

const UPLOADS_DIR = process.env.UPLOADS_DIR || join(process.cwd(), "uploads");

const ALLOWED_TYPES = {
  video: [".mp4", ".mov", ".webm"],
  image: [".jpg", ".jpeg", ".png", ".gif", ".webp"],
  pdf: [".pdf"],
};

const MAX_SIZES: Record<string, number> = {
  video: 500 * 1024 * 1024, // 500MB
  image: 10 * 1024 * 1024,  // 10MB
  pdf: 10 * 1024 * 1024,    // 10MB
};

// POST /api/upload - upload a file
uploadRouter.post("/", async (c) => {
  try {
    await mkdir(UPLOADS_DIR, { recursive: true });

    const body = await c.req.parseBody();
    const file = body["file"];
    const type = body["type"] as string;

    if (!file || typeof file === "string") {
      return c.json({ error: { message: "No file provided", code: "BAD_REQUEST" } }, 400);
    }

    if (!type || !["video", "image", "pdf"].includes(type)) {
      return c.json(
        { error: { message: "Invalid type. Must be video, image, or pdf", code: "BAD_REQUEST" } },
        400
      );
    }

    const originalName = (file as File).name ?? (file instanceof Blob ? "" : "");
    const ext = originalName ? extname(originalName).toLowerCase() : "";

    if (!ext) {
      // Fall back to content-type-based extension
      const mime = file.type || "";
      const mimeToExt: Record<string, string> = {
        "application/pdf": ".pdf",
        "image/jpeg": ".jpg",
        "image/jpg": ".jpg",
        "image/png": ".png",
        "image/gif": ".gif",
        "image/webp": ".webp",
        "video/mp4": ".mp4",
        "video/quicktime": ".mov",
        "video/webm": ".webm",
      };
      const fallbackExt = mimeToExt[mime] ?? "";
      if (!fallbackExt) {
        return c.json({ error: { message: "Cannot determine file type", code: "BAD_REQUEST" } }, 400);
      }
      const uniqueFilename = `${Date.now()}${fallbackExt}`;
      const filePath = join(UPLOADS_DIR, uniqueFilename);
      const arrayBuffer = await file.arrayBuffer();
      await writeFile(filePath, Buffer.from(arrayBuffer));
      const url = `/uploads/${uniqueFilename}`;
      return c.json({ data: { url } }, 201);
    }
    const allowedExts = ALLOWED_TYPES[type as keyof typeof ALLOWED_TYPES];

    if (!allowedExts.includes(ext)) {
      return c.json(
        {
          error: {
            message: `Invalid file extension for type ${type}. Allowed: ${allowedExts.join(", ")}`,
            code: "BAD_REQUEST",
          },
        },
        400
      );
    }

    const maxSize = MAX_SIZES[type];
    if (file.size > maxSize) {
      const maxMB = maxSize / (1024 * 1024);
      return c.json(
        {
          error: {
            message: `File too large. Maximum size for ${type} is ${maxMB}MB`,
            code: "BAD_REQUEST",
          },
        },
        400
      );
    }

    const uniqueFilename = `${Date.now()}${ext}`;
    const filePath = join(UPLOADS_DIR, uniqueFilename);

    const arrayBuffer = await file.arrayBuffer();
    await writeFile(filePath, Buffer.from(arrayBuffer));

    const url = `/uploads/${uniqueFilename}`;
    return c.json({ data: { url } }, 201);
  } catch (error) {
    console.error("Upload error:", error);
    return c.json({ error: { message: "Upload failed", code: "INTERNAL_ERROR" } }, 500);
  }
});

export { uploadRouter };
