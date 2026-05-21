# 利河伯使徒中心學習資源系統

A mobile-first learning resource system for Liheebo Apostles Center.

## Features

### Public Site (Mobile-First)
- **Homepage** (`/`): Gold emblem header, left-column category buttons with brown styling. Click a category to expand its course list on the right with tree-line connectors.
- **Course Detail** (`/course/:courseId`): Full-width video thumbnail with fullscreen player, numbered lesson list. Click a lesson to view its PDF content.

### Admin System (`/admin`)
- **Categories Tab**: Add, edit, delete, and reorder course categories
- **Courses Tab**: Manage courses per category — upload video thumbnails and video files
- **Lessons Tab**: Manage lessons per course — upload PDF content files

## Design
- Warm brown/cream color palette (Noto Serif TC / Noto Sans TC fonts)
- Mobile-optimized layout (375–430px target)

## Tech Stack
- **Frontend**: React + Vite + TailwindCSS + shadcn/ui (port 8000)
- **Backend**: Hono + Bun + Prisma + SQLite (port 3000)

## Database Schema
- `Category`: id, name, order
- `Course`: id, categoryId, name, order, videoUrl, thumbnailUrl, description
- `Lesson`: id, courseId, name, order, pdfUrl

## API Routes
- `GET /api/categories` — list all categories
- `GET /api/categories/:id/courses` — courses with lessons
- `GET /api/courses/:id` — single course with lessons
- `POST /api/upload` — file upload (video/image/pdf) → returns `{ url }`
- `GET /uploads/:filename` — serve uploaded files
- Full CRUD for categories, courses, lessons

## Seed Data
6 categories: 利河伯DNA, 心對心, 頌泉醫治, 門徒訓練, 信仰生活, 小組長專區

心對心 courses include 3.0 內在的轉化與得勝 with 5 lessons.
