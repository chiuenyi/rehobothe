import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { db } from "../db";

const coursesRouter = new Hono();

// GET /api/courses/:id - get a single course with lessons
coursesRouter.get("/:id", async (c) => {
  const id = c.req.param("id");

  const course = await db.course.findUnique({
    where: { id },
    include: {
      lessons: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          name: true,
          order: true,
          pdfUrl: true,
          abstractUrl: true,
          ebookEmbedCode: true,
        },
      },
    },
  });

  if (!course) {
    return c.json({ error: { message: "Course not found", code: "NOT_FOUND" } }, 404);
  }

  return c.json({
    data: {
      ...course,
      createdAt: course.createdAt.toISOString(),
    },
  });
});

// POST /api/courses - create a course
coursesRouter.post(
  "/",
  zValidator(
    "json",
    z.object({
      categoryId: z.string().min(1),
      name: z.string().min(1),
      order: z.number().int().optional().default(0),
      videoUrl: z.string().optional().nullable(),
      thumbnailUrl: z.string().optional().nullable(),
      description: z.string().optional().nullable(),
    })
  ),
  async (c) => {
    const { categoryId, name, order, videoUrl, thumbnailUrl, description } = c.req.valid("json");

    const category = await db.category.findUnique({ where: { id: categoryId } });
    if (!category) {
      return c.json({ error: { message: "Category not found", code: "NOT_FOUND" } }, 404);
    }

    const course = await db.course.create({
      data: {
        categoryId,
        name,
        order,
        videoUrl: videoUrl ?? null,
        thumbnailUrl: thumbnailUrl ?? null,
        description: description ?? null,
      },
      include: {
        lessons: {
          orderBy: { order: "asc" },
          select: {
            id: true,
            name: true,
            order: true,
            pdfUrl: true,
            abstractUrl: true,
          },
        },
      },
    });

    return c.json(
      {
        data: {
          ...course,
          createdAt: course.createdAt.toISOString(),
        },
      },
      201
    );
  }
);

// PUT /api/courses/:id - update a course
coursesRouter.put(
  "/:id",
  zValidator(
    "json",
    z.object({
      categoryId: z.string().min(1).optional(),
      name: z.string().min(1).optional(),
      order: z.number().int().optional(),
      videoUrl: z.string().optional().nullable(),
      thumbnailUrl: z.string().optional().nullable(),
      description: z.string().optional().nullable(),
    })
  ),
  async (c) => {
    const id = c.req.param("id");
    const body = c.req.valid("json");

    const existing = await db.course.findUnique({ where: { id } });
    if (!existing) {
      return c.json({ error: { message: "Course not found", code: "NOT_FOUND" } }, 404);
    }

    const course = await db.course.update({
      where: { id },
      data: body,
      include: {
        lessons: {
          orderBy: { order: "asc" },
          select: {
            id: true,
            name: true,
            order: true,
            pdfUrl: true,
            abstractUrl: true,
          },
        },
      },
    });

    return c.json({
      data: {
        ...course,
        createdAt: course.createdAt.toISOString(),
      },
    });
  }
);

// DELETE /api/courses/:id - delete a course
coursesRouter.delete("/:id", async (c) => {
  const id = c.req.param("id");

  const existing = await db.course.findUnique({ where: { id } });
  if (!existing) {
    return c.json({ error: { message: "Course not found", code: "NOT_FOUND" } }, 404);
  }

  await db.course.delete({ where: { id } });
  return new Response(null, { status: 204 });
});

export { coursesRouter };
