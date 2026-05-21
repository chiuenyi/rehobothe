import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { db } from "../db";

const lessonsRouter = new Hono();

// GET /api/lessons/by-course/:courseId - list lessons for a course
lessonsRouter.get("/by-course/:courseId", async (c) => {
  const courseId = c.req.param("courseId");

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

// POST /api/lessons - create a lesson
lessonsRouter.post(
  "/",
  zValidator(
    "json",
    z.object({
      courseId: z.string().min(1),
      name: z.string().min(1),
      order: z.number().int().optional().default(0),
      pdfUrl: z.string().optional().nullable(),
      abstractUrl: z.string().optional().nullable(),
      ebookEmbedCode: z.string().optional().nullable(),
    })
  ),
  async (c) => {
    const { courseId, name, order, pdfUrl, abstractUrl, ebookEmbedCode } = c.req.valid("json");

    const course = await db.course.findUnique({ where: { id: courseId } });
    if (!course) {
      return c.json({ error: { message: "Course not found", code: "NOT_FOUND" } }, 404);
    }

    const lesson = await db.lesson.create({
      data: {
        courseId,
        name,
        order,
        pdfUrl: pdfUrl ?? null,
        abstractUrl: abstractUrl ?? null,
        ebookEmbedCode: ebookEmbedCode ?? null,
      },
    });

    return c.json(
      {
        data: {
          ...lesson,
          createdAt: lesson.createdAt.toISOString(),
        },
      },
      201
    );
  }
);

// PUT /api/lessons/:id - update a lesson
lessonsRouter.put(
  "/:id",
  zValidator(
    "json",
    z.object({
      courseId: z.string().min(1).optional(),
      name: z.string().min(1).optional(),
      order: z.number().int().optional(),
      pdfUrl: z.string().optional().nullable(),
      abstractUrl: z.string().optional().nullable(),
      ebookEmbedCode: z.string().optional().nullable(),
    })
  ),
  async (c) => {
    const id = c.req.param("id");
    const body = c.req.valid("json");

    const existing = await db.lesson.findUnique({ where: { id } });
    if (!existing) {
      return c.json({ error: { message: "Lesson not found", code: "NOT_FOUND" } }, 404);
    }

    const lesson = await db.lesson.update({
      where: { id },
      data: body,
    });

    return c.json({
      data: {
        ...lesson,
        createdAt: lesson.createdAt.toISOString(),
      },
    });
  }
);

// DELETE /api/lessons/:id - delete a lesson
lessonsRouter.delete("/:id", async (c) => {
  const id = c.req.param("id");

  const existing = await db.lesson.findUnique({ where: { id } });
  if (!existing) {
    return c.json({ error: { message: "Lesson not found", code: "NOT_FOUND" } }, 404);
  }

  await db.lesson.delete({ where: { id } });
  return new Response(null, { status: 204 });
});

export { lessonsRouter };
