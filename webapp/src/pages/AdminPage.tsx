import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus, Pencil, Trash2, ChevronUp, ChevronDown, Loader2,
  ImageIcon, FileText, ChevronRight, ChevronDown as ExpandIcon,
  X, Youtube,
} from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { api } from "@/lib/api";
import { Category, Course, Lesson } from "@/lib/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const F = "'Noto Sans TC', sans-serif";

// ── File picker ─────────────────────────────────────────

function FilePicker({
  accept, label, hint, file, onChange, icon, progress, existingUrl,
}: {
  accept: string; label: string; hint?: string;
  file: File | null; onChange: (f: File | null) => void;
  icon: React.ReactNode; progress?: number | null;
  existingUrl?: string | null;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const existingName = existingUrl ? (existingUrl.split("/").pop() ?? existingUrl) : null;
  const hasExisting = !file && !!existingName;
  return (
    <div className="flex flex-col gap-1">
      <Label style={{ fontFamily: F }}>{label}</Label>
      {hasExisting && (
        <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2">
          <FileText size={14} className="text-primary flex-shrink-0" />
          <span className="flex-1 text-sm truncate text-primary font-medium" style={{ fontFamily: F }}>{existingName}</span>
          <span className="text-xs text-muted-foreground flex-shrink-0 border border-border rounded px-1.5 py-0.5" style={{ fontFamily: F }}>已上傳</span>
        </div>
      )}
      <label className="flex items-center gap-3 cursor-pointer rounded-lg border border-dashed border-border bg-muted/20 hover:bg-muted/50 px-4 py-2.5 min-h-[44px] transition-colors">
        <input ref={ref} type="file" accept={accept} className="sr-only"
          onChange={(e) => onChange(e.target.files?.[0] ?? null)} />
        <span className="text-muted-foreground flex-shrink-0">{icon}</span>
        <span className="flex-1 text-sm truncate text-muted-foreground" style={{ fontFamily: F }}>
          {file ? file.name : (hasExisting ? "點此選擇新檔案取代" : "點此選擇檔案")}
        </span>
        {file && (
          <button type="button" className="text-muted-foreground hover:text-destructive flex-shrink-0"
            onClick={(e) => { e.preventDefault(); onChange(null); if (ref.current) ref.current.value = ""; }}>
            <X size={14} />
          </button>
        )}
      </label>
      {progress !== null && progress !== undefined && progress > 0 && (
        <div className="flex flex-col gap-0.5">
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <div className="bg-primary h-1.5 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>
          <p className="text-xs text-muted-foreground text-right" style={{ fontFamily: F }}>上傳中 {progress}%</p>
        </div>
      )}
    </div>
  );
}

// ── Upload helper ────────────────────────────────────────

async function uploadWithProgress(
  file: File, type: "video" | "image" | "pdf",
  setProgress: (n: number) => void,
): Promise<string> {
  setProgress(10);
  const result = await api.uploadFile(file, type);
  setProgress(100);
  return result.url;
}

// ── Delete confirm ───────────────────────────────────────

function DeleteConfirm({
  open, description, onConfirm, onCancel,
}: { open: boolean; description: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <AlertDialog open={open} onOpenChange={(o) => { if (!o) onCancel(); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle style={{ fontFamily: F }}>確認刪除</AlertDialogTitle>
          <AlertDialogDescription style={{ fontFamily: F }}>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onCancel}>取消</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
            刪除
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ════════════════════════════════════════════════════════
// Categories Tab
// ════════════════════════════════════════════════════════

function CategoriesTab() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: categories, isLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: () => api.get<Category[]>("/api/categories"),
  });
  const sorted = (categories ?? []).slice().sort((a, b) => a.order - b.order);

  const createMut = useMutation({
    mutationFn: (n: string) => api.post<Category>("/api/categories", { name: n, order: (sorted.length + 1) * 10 }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["categories"] }); toast({ title: "類別已新增" }); setOpen(false); },
    onError: () => toast({ title: "新增失敗", variant: "destructive" }),
  });
  const updateMut = useMutation({
    mutationFn: ({ id, n }: { id: string; n: string }) => api.put<Category>(`/api/categories/${id}`, { name: n }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["categories"] }); toast({ title: "類別已更新" }); setOpen(false); },
    onError: () => toast({ title: "更新失敗", variant: "destructive" }),
  });
  const deleteMut = useMutation({
    mutationFn: (id: string) => api.delete(`/api/categories/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["categories"] }); toast({ title: "類別已刪除" }); setDeleteId(null); },
    onError: () => toast({ title: "刪除失敗", variant: "destructive" }),
  });
  const reorderMut = useMutation({
    mutationFn: ({ id, order }: { id: string; order: number }) => api.put<Category>(`/api/categories/${id}`, { order }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["categories"] }),
  });

  const submit = () => {
    if (!name.trim()) return;
    if (editing) updateMut.mutate({ id: editing.id, n: name.trim() });
    else createMut.mutate(name.trim());
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-primary" style={{ fontFamily: F }}>課程類別管理</h2>
        <Button size="sm" onClick={() => { setEditing(null); setName(""); setOpen(true); }} className="gap-1">
          <Plus size={16} />新增類別
        </Button>
      </div>

      {isLoading ? (
        [1,2,3].map(i => <div key={i} className="h-14 rounded-xl bg-muted animate-pulse" />)
      ) : sorted.length === 0 ? (
        <p className="text-center text-muted-foreground py-8 text-sm" style={{ fontFamily: F }}>暫無類別，請點擊新增</p>
      ) : (
        <div className="flex flex-col gap-2">
          {sorted.map((cat, idx) => (
            <div key={cat.id} className="flex items-center gap-2 bg-card rounded-xl border border-border px-3 py-3">
              <div className="flex flex-col gap-0.5">
                <button disabled={idx === 0} onClick={() => { reorderMut.mutate({ id: cat.id, order: sorted[idx-1].order }); reorderMut.mutate({ id: sorted[idx-1].id, order: cat.order }); }} className="text-muted-foreground/50 hover:text-primary disabled:opacity-20"><ChevronUp size={14} /></button>
                <button disabled={idx === sorted.length-1} onClick={() => { reorderMut.mutate({ id: cat.id, order: sorted[idx+1].order }); reorderMut.mutate({ id: sorted[idx+1].id, order: cat.order }); }} className="text-muted-foreground/50 hover:text-primary disabled:opacity-20"><ChevronDown size={14} /></button>
              </div>
              <span className="flex-1 text-sm font-semibold text-primary" style={{ fontFamily: F }}>{cat.name}</span>
              <div className="flex gap-1">
                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => { setEditing(cat); setName(cat.name); setOpen(true); }}><Pencil size={14} /></Button>
                <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeleteId(cat.id)}><Trash2 size={14} /></Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle style={{ fontFamily: F }}>{editing ? "編輯類別" : "新增類別"}</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-3 py-2">
            <Label style={{ fontFamily: F }}>類別名稱</Label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="輸入類別名稱" onKeyDown={e => e.key === "Enter" && submit()} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>取消</Button>
            <Button onClick={submit} disabled={createMut.isPending || updateMut.isPending}>
              {(createMut.isPending || updateMut.isPending) && <Loader2 size={14} className="animate-spin mr-1" />}確定
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DeleteConfirm open={!!deleteId} description="刪除後無法復原，確定要刪除此類別嗎？" onConfirm={() => deleteId && deleteMut.mutate(deleteId)} onCancel={() => setDeleteId(null)} />
    </div>
  );
}

// ════════════════════════════════════════════════════════
// Lesson editor (inline inside course row)
// ════════════════════════════════════════════════════════

function LessonRow({ lesson, courseId, idx, total, onMoveUp, onMoveDown }: { lesson: Lesson; courseId: string; idx: number; total: number; onMoveUp: () => void; onMoveDown: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [formName, setFormName] = useState("");
  const [formEmbed, setFormEmbed] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [abstractFile, setAbstractFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [abstractProgress, setAbstractProgress] = useState<number | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const updateMut = useMutation({
    mutationFn: (data: Partial<Lesson>) => api.put<Lesson>(`/api/lessons/${lesson.id}`, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["lessons", courseId] }); toast({ title: "課堂已更新" }); setOpen(false); },
    onError: () => toast({ title: "更新失敗", variant: "destructive" }),
  });
  const deleteMut = useMutation({
    mutationFn: () => api.delete(`/api/lessons/${lesson.id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["lessons", courseId] }); toast({ title: "課堂已刪除" }); },
    onError: () => toast({ title: "刪除失敗", variant: "destructive" }),
  });
  const reorderMut = useMutation({
    mutationFn: ({ id, order }: { id: string; order: number }) => api.put<Lesson>(`/api/lessons/${id}`, { order }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["lessons", courseId] }),
  });

  const handleEdit = () => { setFormName(lesson.name); setFormEmbed(lesson.ebookEmbedCode ?? ""); setPdfFile(null); setAbstractFile(null); setProgress(null); setAbstractProgress(null); setOpen(true); };

  const handleSubmit = async () => {
    if (!formName.trim()) return;
    setUploading(true);
    setProgress(null);
    setAbstractProgress(null);
    try {
      let pdfUrl = lesson.pdfUrl ?? null;
      let abstractUrl = lesson.abstractUrl ?? null;
      if (pdfFile) pdfUrl = await uploadWithProgress(pdfFile, "pdf", setProgress);
      if (abstractFile) abstractUrl = await uploadWithProgress(abstractFile, "pdf", setAbstractProgress);
      updateMut.mutate({ name: formName.trim(), pdfUrl, abstractUrl, ebookEmbedCode: formEmbed.trim() || null });
    } catch {
      toast({ title: "上傳失敗", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <div className="flex items-center gap-2 bg-background rounded-lg border border-border/60 px-3 py-2">
        <div className="flex flex-col gap-0">
          <button disabled={idx === 0} onClick={onMoveUp} className="text-muted-foreground/40 hover:text-primary disabled:opacity-20"><ChevronUp size={12} /></button>
          <button disabled={idx === total-1} onClick={onMoveDown} className="text-muted-foreground/40 hover:text-primary disabled:opacity-20"><ChevronDown size={12} /></button>
        </div>
        <span className="text-xs text-muted-foreground w-6 text-right flex-shrink-0" style={{ fontFamily: F }}>{idx+1}</span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-primary truncate" style={{ fontFamily: F }}>{lesson.name}</p>
          <p className="text-xs text-muted-foreground" style={{ fontFamily: F }}>
            {(lesson.pdfUrl || lesson.abstractUrl) ? `✓ 已上傳${lesson.pdfUrl && lesson.abstractUrl ? " (全文+講義)" : lesson.pdfUrl ? " 全文" : " 講義"}` : "尚未上傳 PDF"}
          </p>
        </div>
        <div className="flex gap-1">
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleEdit}><Pencil size={12} /></Button>
          <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => setDeleteOpen(true)}><Trash2 size={12} /></Button>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle style={{ fontFamily: F }}>編輯課堂</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-4 py-2">
            <div className="flex flex-col gap-1">
              <Label style={{ fontFamily: F }}>課堂名稱</Label>
              <Input value={formName} onChange={e => setFormName(e.target.value)} placeholder="輸入課堂名稱" />
            </div>
            <FilePicker accept=".pdf,application/pdf" label="全文 PDF" hint={lesson.pdfUrl ? "（已有 PDF，上傳新檔案可取代）" : undefined}
              file={pdfFile} onChange={setPdfFile} icon={<FileText size={18} />} progress={uploading ? progress : null}
              existingUrl={lesson.pdfUrl} />
            <FilePicker accept=".pdf,application/pdf" label="講義 PDF（選填）" hint={lesson.abstractUrl ? "（已有講義，上傳新檔案可取代）" : undefined}
              file={abstractFile} onChange={setAbstractFile} icon={<FileText size={18} />} progress={uploading ? abstractProgress : null}
              existingUrl={lesson.abstractUrl} />
            <div className="flex flex-col gap-1">
              <Label style={{ fontFamily: F }}>電子書嵌入代碼（選填）<span className="text-xs text-muted-foreground ml-2">貼上 iframe 嵌入碼</span></Label>
              <Textarea value={formEmbed} onChange={e => setFormEmbed(e.target.value)} placeholder='<iframe src="..." ...></iframe>' rows={4} style={{ fontFamily: "monospace", fontSize: 12 }} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={uploading}>取消</Button>
            <Button onClick={handleSubmit} disabled={uploading || updateMut.isPending}>
              {(uploading || updateMut.isPending) && <Loader2 size={14} className="animate-spin mr-1" />}
              {uploading ? "上傳中..." : "儲存"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DeleteConfirm open={deleteOpen} description={`確定要刪除課堂「${lesson.name}」嗎？`} onConfirm={() => deleteMut.mutate()} onCancel={() => setDeleteOpen(false)} />
    </>
  );
}

// ════════════════════════════════════════════════════════
// Course row (expandable with inline lesson management)
// ════════════════════════════════════════════════════════

function CourseRow({
  course, categoryId, idx, total,
  onMoveUp, onMoveDown,
}: {
  course: Course; categoryId: string; idx: number; total: number;
  onMoveUp: () => void; onMoveDown: () => void;
}) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [expanded, setExpanded] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [addLessonOpen, setAddLessonOpen] = useState(false);

  // course edit form
  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formVideoUrl, setFormVideoUrl] = useState("");
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [thumbProg, setThumbProg] = useState<number | null>(null);

  // add lesson form
  const [lessonName, setLessonName] = useState("");
  const [lessonEmbed, setLessonEmbed] = useState("");
  const [lessonPdf, setLessonPdf] = useState<File | null>(null);
  const [lessonAbstract, setLessonAbstract] = useState<File | null>(null);
  const [lessonUploading, setLessonUploading] = useState(false);
  const [lessonProg, setLessonProg] = useState<number | null>(null);
  const [lessonAbstractProg, setLessonAbstractProg] = useState<number | null>(null);

  const { data: lessons } = useQuery({
    queryKey: ["lessons", course.id],
    queryFn: () => api.get<Lesson[]>(`/api/courses/${course.id}/lessons`),
    enabled: expanded,
  });
  const sortedLessons = (lessons ?? []).slice().sort((a, b) => a.order - b.order);

  const updateMut = useMutation({
    mutationFn: (data: Partial<Course>) => api.put<Course>(`/api/courses/${course.id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-courses", categoryId] });
      toast({ title: "課程已更新" }); setEditOpen(false);
    },
    onError: () => toast({ title: "更新失敗", variant: "destructive" }),
  });
  const deleteMut = useMutation({
    mutationFn: () => api.delete(`/api/courses/${course.id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-courses", categoryId] }); toast({ title: "課程已刪除" }); },
    onError: () => toast({ title: "刪除失敗", variant: "destructive" }),
  });
  const addLessonMut = useMutation({
    mutationFn: (data: { courseId: string; name: string; order: number; pdfUrl: string | null; abstractUrl: string | null; ebookEmbedCode?: string | null }) =>
      api.post<Lesson>("/api/lessons", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lessons", course.id] });
      toast({ title: "課堂已新增" }); setAddLessonOpen(false);
    },
    onError: () => toast({ title: "新增失敗", variant: "destructive" }),
  });
  const lessonReorderMut = useMutation({
    mutationFn: ({ id, order }: { id: string; order: number }) => api.put<Lesson>(`/api/lessons/${id}`, { order }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["lessons", course.id] }),
  });

  const openEdit = () => {
    setFormName(course.name); setFormDesc(course.description ?? "");
    setFormVideoUrl(course.videoUrl ?? ""); setThumbFile(null);
    setThumbProg(null);
    setEditOpen(true);
  };

  const submitEdit = async () => {
    if (!formName.trim()) return;
    setUploading(true);
    try {
      const videoUrl = formVideoUrl.trim() || null;
      let thumbnailUrl = course.thumbnailUrl ?? null;
      if (thumbFile) thumbnailUrl = await uploadWithProgress(thumbFile, "image", setThumbProg);
      updateMut.mutate({ name: formName.trim(), description: formDesc.trim() || null, videoUrl, thumbnailUrl });
    } catch {
      toast({ title: "上傳失敗", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const submitLesson = async () => {
    if (!lessonName.trim()) return;
    setLessonUploading(true);
    setLessonProg(null);
    setLessonAbstractProg(null);
    try {
      let pdfUrl: string | null = null;
      let abstractUrl: string | null = null;
      if (lessonPdf) pdfUrl = await uploadWithProgress(lessonPdf, "pdf", setLessonProg);
      if (lessonAbstract) abstractUrl = await uploadWithProgress(lessonAbstract, "pdf", setLessonAbstractProg);
      addLessonMut.mutate({
        courseId: course.id, name: lessonName.trim(),
        order: (sortedLessons.length + 1) * 10, pdfUrl, abstractUrl,
        ebookEmbedCode: lessonEmbed.trim() || null,
      });
    } catch {
      toast({ title: "上傳失敗", variant: "destructive" });
    } finally {
      setLessonUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-0 rounded-xl border border-border bg-card overflow-hidden">
      {/* Course header row */}
      <div className="flex items-center gap-2 px-3 py-3">
        <div className="flex flex-col gap-0">
          <button disabled={idx === 0} onClick={onMoveUp} className="text-muted-foreground/50 hover:text-primary disabled:opacity-20"><ChevronUp size={14} /></button>
          <button disabled={idx === total-1} onClick={onMoveDown} className="text-muted-foreground/50 hover:text-primary disabled:opacity-20"><ChevronDown size={14} /></button>
        </div>

        {/* Expand toggle */}
        <button className="flex-1 flex items-center gap-2 text-left min-w-0" onClick={() => setExpanded(v => !v)}>
          {expanded ? <ExpandIcon size={16} className="text-primary flex-shrink-0" /> : <ChevronRight size={16} className="text-muted-foreground flex-shrink-0" />}
          <div className="min-w-0">
            <p className="text-sm font-semibold text-primary truncate" style={{ fontFamily: F }}>{course.name}</p>
            <p className="text-xs text-muted-foreground" style={{ fontFamily: F }}>
              {course.videoUrl ? "✓ 影片" : "無影片"}{" · "}
              {sortedLessons.length > 0 ? `${sortedLessons.length} 個課堂` : (expanded ? "暫無課堂" : "點擊展開")}
            </p>
          </div>
        </button>

        <div className="flex gap-1 flex-shrink-0">
          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={openEdit}><Pencil size={14} /></Button>
          <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeleteOpen(true)}><Trash2 size={14} /></Button>
        </div>
      </div>

      {/* Expanded lessons section */}
      {expanded && (
        <div className="border-t border-border/60 bg-muted/30 px-3 pt-3 pb-3 flex flex-col gap-2">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide" style={{ fontFamily: F }}>課堂內容</span>
            <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => { setLessonName(""); setLessonEmbed(""); setLessonPdf(null); setLessonAbstract(null); setLessonProg(null); setLessonAbstractProg(null); setAddLessonOpen(true); }}>
              <Plus size={12} />新增課堂
            </Button>
          </div>

          {sortedLessons.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-3" style={{ fontFamily: F }}>暫無課堂，點擊「新增課堂」</p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {sortedLessons.map((lesson, i) => (
                <LessonRow
                  key={lesson.id} lesson={lesson} courseId={course.id} idx={i} total={sortedLessons.length}
                  onMoveUp={() => { lessonReorderMut.mutate({ id: lesson.id, order: sortedLessons[i-1].order }); lessonReorderMut.mutate({ id: sortedLessons[i-1].id, order: lesson.order }); }}
                  onMoveDown={() => { lessonReorderMut.mutate({ id: lesson.id, order: sortedLessons[i+1].order }); lessonReorderMut.mutate({ id: sortedLessons[i+1].id, order: lesson.order }); }}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Edit course dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle style={{ fontFamily: F }}>編輯課程</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-4 py-2">
            <div className="flex flex-col gap-1">
              <Label style={{ fontFamily: F }}>課程名稱</Label>
              <Input value={formName} onChange={e => setFormName(e.target.value)} placeholder="輸入課程名稱" />
            </div>
            <div className="flex flex-col gap-1">
              <Label style={{ fontFamily: F }}>課程描述（選填）</Label>
              <Textarea value={formDesc} onChange={e => setFormDesc(e.target.value)} placeholder="輸入課程描述" rows={3} style={{ fontFamily: F }} />
            </div>
            <div className="flex flex-col gap-1">
              <Label style={{ fontFamily: F }}>YouTube 影片網址<span className="text-xs text-muted-foreground ml-2">（選填）</span></Label>
              <div className="flex items-center gap-2">
                <Youtube size={18} className="text-muted-foreground shrink-0" />
                <Input value={formVideoUrl} onChange={e => setFormVideoUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." />
              </div>
            </div>
            <FilePicker accept="image/jpeg,image/png,image/*"
              label="縮圖（選填）" hint={course.thumbnailUrl ? "（已有縮圖，上傳新檔案可取代）" : undefined}
              file={thumbFile} onChange={setThumbFile} icon={<ImageIcon size={18} />}
              progress={uploading && thumbFile ? thumbProg : null} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)} disabled={uploading}>取消</Button>
            <Button onClick={submitEdit} disabled={uploading || updateMut.isPending}>
              {(uploading || updateMut.isPending) && <Loader2 size={14} className="animate-spin mr-1" />}
              {uploading ? "上傳中..." : "儲存"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add lesson dialog */}
      <Dialog open={addLessonOpen} onOpenChange={setAddLessonOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle style={{ fontFamily: F }}>新增課堂</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-4 py-2">
            <div className="flex flex-col gap-1">
              <Label style={{ fontFamily: F }}>課堂名稱</Label>
              <Input value={lessonName} onChange={e => setLessonName(e.target.value)} placeholder="輸入課堂名稱" />
            </div>
            <FilePicker accept=".pdf,application/pdf" label="全文 PDF（選填）"
              file={lessonPdf} onChange={setLessonPdf} icon={<FileText size={18} />}
              progress={lessonUploading ? lessonProg : null} />
            <FilePicker accept=".pdf,application/pdf" label="講義 PDF（選填）"
              file={lessonAbstract} onChange={setLessonAbstract} icon={<FileText size={18} />}
              progress={lessonUploading ? lessonAbstractProg : null} />
            <div className="flex flex-col gap-1">
              <Label style={{ fontFamily: F }}>電子書嵌入代碼（選填）<span className="text-xs text-muted-foreground ml-2">貼上 iframe 嵌入碼</span></Label>
              <Textarea value={lessonEmbed} onChange={e => setLessonEmbed(e.target.value)} placeholder='<iframe src="..." ...></iframe>' rows={4} style={{ fontFamily: "monospace", fontSize: 12 }} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddLessonOpen(false)} disabled={lessonUploading}>取消</Button>
            <Button onClick={submitLesson} disabled={lessonUploading || addLessonMut.isPending}>
              {(lessonUploading || addLessonMut.isPending) && <Loader2 size={14} className="animate-spin mr-1" />}
              {lessonUploading ? "上傳中..." : "新增"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DeleteConfirm open={deleteOpen} description={`刪除後無法復原，確定要刪除課程「${course.name}」嗎？`} onConfirm={() => deleteMut.mutate()} onCancel={() => setDeleteOpen(false)} />
    </div>
  );
}

// ════════════════════════════════════════════════════════
// Courses Tab  (with inline lesson management)
// ════════════════════════════════════════════════════════

function CoursesTab() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [selectedCatId, setSelectedCatId] = useState<string>("");
  const [addOpen, setAddOpen] = useState(false);
  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formVideoUrl, setFormVideoUrl] = useState("");
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [thumbProg, setThumbProg] = useState<number | null>(null);

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: () => api.get<Category[]>("/api/categories"),
  });
  const sortedCats = (categories ?? []).slice().sort((a, b) => a.order - b.order);

  const { data: courses, isLoading } = useQuery({
    queryKey: ["admin-courses", selectedCatId],
    queryFn: () => api.get<Course[]>(`/api/categories/${selectedCatId}/courses`),
    enabled: !!selectedCatId,
  });
  const sortedCourses = (courses ?? []).slice().sort((a, b) => a.order - b.order);

  const createMut = useMutation({
    mutationFn: (data: Partial<Course> & { categoryId: string }) => api.post<Course>("/api/courses", data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-courses", selectedCatId] }); toast({ title: "課程已新增" }); setAddOpen(false); },
    onError: () => toast({ title: "新增失敗", variant: "destructive" }),
  });

  const reorderMut = useMutation({
    mutationFn: ({ id, order }: { id: string; order: number }) => api.put<Course>(`/api/courses/${id}`, { order }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-courses", selectedCatId] }),
  });

  const submitAdd = async () => {
    if (!formName.trim()) return;
    setUploading(true);
    try {
      const videoUrl = formVideoUrl.trim() || null;
      let thumbnailUrl: string | null = null;
      if (thumbFile) thumbnailUrl = await uploadWithProgress(thumbFile, "image", setThumbProg);
      createMut.mutate({
        categoryId: selectedCatId, name: formName.trim(),
        description: formDesc.trim() || null, videoUrl, thumbnailUrl,
        order: (sortedCourses.length + 1) * 10,
      });
    } catch {
      toast({ title: "上傳失敗", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-base font-bold text-primary" style={{ fontFamily: F }}>課程與課堂管理</h2>

      {/* Category pills */}
      <div className="flex flex-wrap gap-2">
        {sortedCats.map(cat => (
          <button
            key={cat.id}
            onClick={() => setSelectedCatId(cat.id)}
            className={cn(
              "px-3 py-1.5 rounded-full text-sm font-medium border transition-colors",
              selectedCatId === cat.id
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-primary border-border hover:border-primary"
            )}
            style={{ fontFamily: F }}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {selectedCatId && (
        <>
          <div className="flex justify-end">
            <Button size="sm" onClick={() => { setFormName(""); setFormDesc(""); setFormVideoUrl(""); setThumbFile(null); setThumbProg(null); setAddOpen(true); }} className="gap-1">
              <Plus size={16} />新增課程
            </Button>
          </div>

          {isLoading ? (
            [1,2].map(i => <div key={i} className="h-16 bg-muted rounded-xl animate-pulse" />)
          ) : sortedCourses.length === 0 ? (
            <p className="text-center text-muted-foreground py-8 text-sm" style={{ fontFamily: F }}>此類別暫無課程，點擊「新增課程」開始建立</p>
          ) : (
            <div className="flex flex-col gap-2">
              {sortedCourses.map((course, idx) => (
                <CourseRow
                  key={course.id} course={course} categoryId={selectedCatId}
                  idx={idx} total={sortedCourses.length}
                  onMoveUp={() => { reorderMut.mutate({ id: course.id, order: sortedCourses[idx-1].order }); reorderMut.mutate({ id: sortedCourses[idx-1].id, order: course.order }); }}
                  onMoveDown={() => { reorderMut.mutate({ id: course.id, order: sortedCourses[idx+1].order }); reorderMut.mutate({ id: sortedCourses[idx+1].id, order: course.order }); }}
                />
              ))}
            </div>
          )}
        </>
      )}

      {!selectedCatId && (
        <p className="text-center text-muted-foreground py-8 text-sm" style={{ fontFamily: F }}>請先選擇上方的類別</p>
      )}

      {/* Add course dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle style={{ fontFamily: F }}>新增課程</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-4 py-2">
            <div className="flex flex-col gap-1">
              <Label style={{ fontFamily: F }}>課程名稱</Label>
              <Input value={formName} onChange={e => setFormName(e.target.value)} placeholder="輸入課程名稱" />
            </div>
            <div className="flex flex-col gap-1">
              <Label style={{ fontFamily: F }}>課程描述（選填）</Label>
              <Textarea value={formDesc} onChange={e => setFormDesc(e.target.value)} placeholder="輸入課程描述" rows={3} style={{ fontFamily: F }} />
            </div>
            <div className="flex flex-col gap-1">
              <Label style={{ fontFamily: F }}>YouTube 影片網址<span className="text-xs text-muted-foreground ml-2">（選填）</span></Label>
              <div className="flex items-center gap-2">
                <Youtube size={18} className="text-muted-foreground shrink-0" />
                <Input value={formVideoUrl} onChange={e => setFormVideoUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." />
              </div>
            </div>
            <FilePicker accept="image/jpeg,image/png,image/*"
              label="縮圖（選填）" file={thumbFile} onChange={setThumbFile}
              icon={<ImageIcon size={18} />} progress={uploading && thumbFile ? thumbProg : null} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)} disabled={uploading}>取消</Button>
            <Button onClick={submitAdd} disabled={uploading || createMut.isPending}>
              {(uploading || createMut.isPending) && <Loader2 size={14} className="animate-spin mr-1" />}
              {uploading ? "上傳中..." : "新增"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ════════════════════════════════════════════════════════
// Main AdminPage
// ════════════════════════════════════════════════════════

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader title="後台管理系統" showHome={true} />
      <div className="flex-1 px-4 py-5">
        <Tabs defaultValue="courses">
          <TabsList className="w-full mb-5">
            <TabsTrigger value="courses" className="flex-1 text-xs" style={{ fontFamily: F }}>
              課程與內容
            </TabsTrigger>
            <TabsTrigger value="categories" className="flex-1 text-xs" style={{ fontFamily: F }}>
              類別管理
            </TabsTrigger>
          </TabsList>
          <TabsContent value="courses">
            <CoursesTab />
          </TabsContent>
          <TabsContent value="categories">
            <CategoriesTab />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
