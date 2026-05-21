export interface Category {
  id: string;
  name: string;
  order: number;
  createdAt: string;
}

export interface Lesson {
  id: string;
  courseId: string;
  name: string;
  order: number;
  pdfUrl: string | null;
  abstractUrl: string | null;
  ebookEmbedCode?: string | null;
  createdAt: string;
}

export interface Course {
  id: string;
  categoryId: string;
  name: string;
  order: number;
  videoUrl: string | null;
  thumbnailUrl: string | null;
  description: string | null;
  createdAt: string;
  lessons?: Lesson[];
}
