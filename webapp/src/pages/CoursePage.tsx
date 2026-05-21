import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Play, FileText, X, BookOpen, BookMarked, ExternalLink } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { api, resolveUploadUrl } from "@/lib/api";
import { Course, Lesson } from "@/lib/types";

// ── VideoThumbnail ────────────────────────────────────────

function VideoThumbnail({
  course,
  onPlay,
}: {
  course: Course;
  onPlay: () => void;
}) {
  if (course.thumbnailUrl) {
    const hasVideo = !!course.videoUrl;
    return (
      <div
        className={`relative w-full${hasVideo ? " cursor-pointer group" : ""}`}
        style={{ aspectRatio: "16/9" }}
        onClick={hasVideo ? onPlay : undefined}
      >
        <img
          src={resolveUploadUrl(course.thumbnailUrl) ?? ""}
          alt={course.name}
          className="w-full h-full object-cover"
        />
        {hasVideo && (
          <div className="absolute inset-0 bg-black/30 flex items-center justify-center group-hover:bg-black/40 transition-colors">
            <div className="flex items-center justify-center w-16 h-16 rounded-full bg-primary/90 text-primary-foreground shadow-lg">
              <Play size={28} fill="currentColor" />
            </div>
          </div>
        )}
      </div>
    );
  }

  if (course.videoUrl) {
    return (
      <div
        className="relative w-full cursor-pointer group"
        style={{ aspectRatio: "16/9" }}
        onClick={onPlay}
      >
        <div className="w-full h-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
          <div className="flex items-center justify-center w-16 h-16 rounded-full bg-primary/90 text-primary-foreground shadow-lg group-hover:scale-105 transition-transform">
            <Play size={28} fill="currentColor" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative w-full flex items-center justify-center bg-gradient-to-br from-muted to-secondary"
      style={{ aspectRatio: "16/9" }}
    >
      <div className="flex flex-col items-center gap-2 text-muted-foreground">
        <BookOpen size={40} />
        <span className="text-sm" style={{ fontFamily: "'Noto Sans TC', sans-serif" }}>
          暫無影片
        </span>
      </div>
    </div>
  );
}

function toYouTubeEmbed(url: string): string {
  const shortMatch = url.match(/youtu\.be\/([^?&]+)/);
  if (shortMatch) return `https://www.youtube.com/embed/${shortMatch[1]}`;
  const longMatch = url.match(/[?&]v=([^&]+)/);
  if (longMatch) return `https://www.youtube.com/embed/${longMatch[1]}`;
  return url;
}

function VideoDialog({
  videoUrl,
  onClose,
}: {
  videoUrl: string;
  onClose: () => void;
}) {
  const embedUrl = toYouTubeEmbed(videoUrl);
  return (
    <div
      className="fixed inset-0 z-50 bg-black flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl aspect-video"
        onClick={(e) => e.stopPropagation()}
      >
        <iframe
          src={`${embedUrl}?autoplay=1`}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
      <button
        className="absolute top-4 right-4 text-white bg-black/50 rounded-full w-9 h-9 flex items-center justify-center hover:bg-black/70 transition-colors"
        onClick={onClose}
      >
        <X size={20} />
      </button>
    </div>
  );
}

// ── PDF Dialog with 摘要/全文 toggle ─────────────────────

type PdfView = "abstract" | "full";

function PdfDialog({
  lesson,
  initialView,
  onClose,
}: {
  lesson: Lesson;
  initialView?: PdfView;
  onClose: () => void;
}) {
  const hasAbstract = !!lesson.abstractUrl;
  const hasFull = !!lesson.pdfUrl;
  const defaultView: PdfView = initialView ?? (hasAbstract ? "abstract" : "full");
  const [view, setView] = useState<PdfView>(defaultView);

  const showToggle = hasAbstract && hasFull;
  const activePdfUrl = view === "abstract" ? lesson.abstractUrl : lesson.pdfUrl;

  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-2 bg-primary px-3 py-3 text-primary-foreground flex-shrink-0">
        <button
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-primary-foreground/30 hover:bg-primary-foreground/10 transition-colors flex-shrink-0"
        >
          <X size={20} />
        </button>
        <span
          className="flex-1 text-sm font-semibold truncate min-w-0"
          style={{ fontFamily: "'Noto Sans TC', sans-serif" }}
        >
          {lesson.name}
        </span>
        {/* 摘要 / 全文 toggle */}
        {showToggle && (
          <div className="flex items-center gap-1 bg-primary-foreground/10 rounded-full p-0.5 flex-shrink-0">
            <button
              onClick={() => setView("abstract")}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                view === "abstract"
                  ? "bg-primary-foreground text-primary"
                  : "text-primary-foreground/70 hover:text-primary-foreground"
              }`}
              style={{ fontFamily: "'Noto Sans TC', sans-serif" }}
            >
              講義
            </button>
            <button
              onClick={() => setView("full")}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                view === "full"
                  ? "bg-primary-foreground text-primary"
                  : "text-primary-foreground/70 hover:text-primary-foreground"
              }`}
              style={{ fontFamily: "'Noto Sans TC', sans-serif" }}
            >
              全文
            </button>
          </div>
        )}
        {!showToggle && hasAbstract && (
          <span className="text-xs bg-primary-foreground/20 text-primary-foreground px-2 py-1 rounded-full flex-shrink-0" style={{ fontFamily: "'Noto Sans TC', sans-serif" }}>講義</span>
        )}
        {!showToggle && hasFull && !hasAbstract && (
          <span className="text-xs bg-primary-foreground/20 text-primary-foreground px-2 py-1 rounded-full flex-shrink-0" style={{ fontFamily: "'Noto Sans TC', sans-serif" }}>全文</span>
        )}
      </div>

      {/* PDF content */}
      <div className="flex-1 relative overflow-hidden">
        {activePdfUrl ? (
          <>
            <iframe
              src={resolveUploadUrl(activePdfUrl) ?? undefined}
              className="w-full h-full border-none"
              title="PDF"
              style={{ minHeight: "100%" }}
            />
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-muted-foreground">
            <FileText size={48} />
            <p style={{ fontFamily: "'Noto Sans TC', sans-serif" }}>PDF 尚未上傳</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Ebook embed dialog ────────────────────────────────────

function extractIframeSrc(embedCode: string): string | null {
  const match = embedCode.match(/src=["']([^"']+)["']/i);
  return match ? match[1] : null;
}

function EbookDialog({ lesson, onClose }: { lesson: Lesson; onClose: () => void }) {
  const src = extractIframeSrc(lesson.ebookEmbedCode ?? "");

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      <div className="flex items-center gap-2 bg-primary px-3 py-3 text-primary-foreground flex-shrink-0">
        <button
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-primary-foreground/30 hover:bg-primary-foreground/10 transition-colors flex-shrink-0"
        >
          <X size={20} />
        </button>
        <span className="flex-1 text-sm font-semibold truncate min-w-0" style={{ fontFamily: "'Noto Sans TC', sans-serif" }}>
          {lesson.name}
        </span>
        <span className="text-xs bg-primary-foreground/20 text-primary-foreground px-2 py-1 rounded-full flex-shrink-0" style={{ fontFamily: "'Noto Sans TC', sans-serif" }}>電子書</span>
      </div>
      <div className="flex-1 relative">
        {src ? (
          <iframe
            src={src}
            style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: "none" }}
            allowFullScreen
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-white text-sm" style={{ fontFamily: "'Noto Sans TC', sans-serif" }}>
            無法載入電子書
          </div>
        )}
      </div>
    </div>
  );
}

// ── CoursePage ────────────────────────────────────────────

export default function CoursePage() {
  const { courseId } = useParams<{ courseId: string }>();
  const [showVideo, setShowVideo] = useState(false);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [ebookLesson, setEbookLesson] = useState<Lesson | null>(null);
  const [pdfView, setPdfView] = useState<PdfView>("abstract");

  const openLesson = (lesson: Lesson, view?: PdfView) => {
    setPdfView(view ?? (lesson.abstractUrl ? "abstract" : "full"));
    setSelectedLesson(lesson);
  };

  const { data: course, isLoading } = useQuery({
    queryKey: ["course", courseId],
    queryFn: () => api.get<Course>(`/api/courses/${courseId}`),
    enabled: !!courseId,
  });

  const headerTitle = course ? course.name : "課程詳情";

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <AppHeader title="課程詳情" showHome={true} />
        <div className="flex-1 p-4 flex flex-col gap-4">
          <div className="w-full bg-muted animate-pulse rounded-lg" style={{ aspectRatio: "16/9" }} />
          <div className="flex flex-col gap-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-10 bg-muted animate-pulse rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <AppHeader title="課程不存在" showHome={true} />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground" style={{ fontFamily: "'Noto Sans TC', sans-serif" }}>
            找不到此課程
          </p>
        </div>
      </div>
    );
  }

  const lessons = course.lessons ?? [];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader title={headerTitle} showHome={true} />

      {/* Video Thumbnail */}
      <VideoThumbnail course={course} onPlay={() => setShowVideo(true)} />

      {/* Course Description */}
      {course.description && (
        <div className="px-4 pt-4 pb-2">
          <p
            className="text-sm text-muted-foreground leading-relaxed"
            style={{ fontFamily: "'Noto Sans TC', sans-serif" }}
          >
            {course.description}
          </p>
        </div>
      )}

      {/* Lessons List */}
      <div className="flex-1 px-4 pt-4 pb-8">

        {lessons.length > 0 ? (
          <ol className="flex flex-col gap-0">
            {lessons
              .slice()
              .sort((a, b) => a.order - b.order)
              .map((lesson) => (
                <li key={lesson.id} className="border-b border-border/50 py-3 flex items-center gap-2">
                  <span
                    className="flex-1 text-base font-semibold text-primary leading-tight min-w-0"
                    style={{ fontFamily: "'Noto Sans TC', sans-serif" }}
                  >
                    {lesson.name}
                  </span>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {lesson.abstractUrl && (
                      <button
                        onClick={() => openLesson(lesson, "abstract")}
                        className="text-xs px-3 py-1.5 rounded-full border border-accent text-accent font-semibold hover:bg-accent hover:text-accent-foreground transition-colors"
                        style={{ fontFamily: "'Noto Sans TC', sans-serif" }}
                      >
                        講義
                      </button>
                    )}
                    {lesson.pdfUrl && (
                      <button
                        onClick={() => openLesson(lesson, "full")}
                        className="text-xs px-3 py-1.5 rounded-full border border-primary/60 text-primary font-semibold hover:bg-primary hover:text-primary-foreground transition-colors"
                        style={{ fontFamily: "'Noto Sans TC', sans-serif" }}
                      >
                        全文
                      </button>
                    )}
                    {lesson.ebookEmbedCode && (
                      <button
                        onClick={() => setEbookLesson(lesson)}
                        className="text-xs px-3 py-1.5 rounded-full border border-emerald-500/60 text-emerald-600 font-semibold hover:bg-emerald-500 hover:text-white transition-colors flex items-center gap-1"
                        style={{ fontFamily: "'Noto Sans TC', sans-serif" }}
                      >
                        <BookMarked size={12} />電子書
                      </button>
                    )}
                  </div>
                </li>
              ))}
          </ol>
        ) : (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <FileText size={36} className="text-muted-foreground/40" />
            <p
              className="text-muted-foreground text-sm"
              style={{ fontFamily: "'Noto Sans TC', sans-serif" }}
            >
              暫無課堂內容
            </p>
          </div>
        )}
      </div>

      {/* Fullscreen Video Player */}
      {showVideo && course.videoUrl && (
        <VideoDialog videoUrl={course.videoUrl} onClose={() => setShowVideo(false)} />
      )}

      {/* PDF Viewer Dialog */}
      {selectedLesson !== null && (
        <PdfDialog lesson={selectedLesson} initialView={pdfView} onClose={() => setSelectedLesson(null)} />
      )}

      {/* Ebook Embed Dialog */}
      {ebookLesson !== null && (
        <EbookDialog lesson={ebookLesson} onClose={() => setEbookLesson(null)} />
      )}
    </div>
  );
}
