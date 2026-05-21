import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { db } from "../db";

const categoriesRouter = new Hono();

// GET /api/categories - list all categories ordered by `order`
categoriesRouter.get("/", async (c) => {
  const categories = await db.category.findMany({
    orderBy: { order: "asc" },
  });
  const data = categories.map((cat) => ({
    ...cat,
    createdAt: cat.createdAt.toISOString(),
  }));
  return c.json({ data });
});

// POST /api/categories - create a category
categoriesRouter.post(
  "/",
  zValidator(
    "json",
    z.object({
      name: z.string().min(1),
      order: z.number().int().optional().default(0),
    })
  ),
  async (c) => {
    const { name, order } = c.req.valid("json");
    const category = await db.category.create({
      data: { name, order },
    });
    return c.json(
      {
        data: {
          ...category,
          createdAt: category.createdAt.toISOString(),
        },
      },
      201
    );
  }
);

// PUT /api/categories/:id - update a category
categoriesRouter.put(
  "/:id",
  zValidator(
    "json",
    z.object({
      name: z.string().min(1).optional(),
      order: z.number().int().optional(),
    })
  ),
  async (c) => {
    const id = c.req.param("id");
    const body = c.req.valid("json");

    const existing = await db.category.findUnique({ where: { id } });
    if (!existing) {
      return c.json({ error: { message: "Category not found", code: "NOT_FOUND" } }, 404);
    }

    const category = await db.category.update({
      where: { id },
      data: body,
    });
    return c.json({
      data: {
        ...category,
        createdAt: category.createdAt.toISOString(),
      },
    });
  }
);

// DELETE /api/categories/:id - delete a category
categoriesRouter.delete("/:id", async (c) => {
  const id = c.req.param("id");

  const existing = await db.category.findUnique({ where: { id } });
  if (!existing) {
    return c.json({ error: { message: "Category not found", code: "NOT_FOUND" } }, 404);
  }

  await db.category.delete({ where: { id } });
  return new Response(null, { status: 204 });
});

export { categoriesRouter };
