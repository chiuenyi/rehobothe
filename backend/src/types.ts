import { z } from "zod";

export const CategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  order: z.number(),
  createdAt: z.string(),
});

export const CourseSchema = z.object({
  id: z.string(),
  categoryId: z.string(),
  name: z.string(),
  order: z.number(),
  videoUrl: z.string().nullable(),
  thumbnailUrl: z.string().nullable(),
  description: z.string().nullable(),
  createdAt: z.string(),
  lessons: z.array(z.object({
    id: z.string(),
    name: z.string(),
    order: z.number(),
    pdfUrl: z.string().nullable(),
    ebookEmbedCode: z.string().nullable().optional(),
  })).optional(),
});

export const LessonSchema = z.object({
  id: z.string(),
  courseId: z.string(),
  name: z.string(),
  order: z.number(),
  pdfUrl: z.string().nullable(),
  abstractUrl: z.string().nullable().optional(),
  ebookEmbedCode: z.string().nullable().optional(),
  createdAt: z.string(),
});

export type Category = z.infer<typeof CategorySchema>;
export type Course = z.infer<typeof CourseSchema>;
export type Lesson = z.infer<typeof LessonSchema>;
