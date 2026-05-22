import { useState, useEffect, useRef, useCallback } from "react";
import supabase from "./lib/supabase";

// ─── Helpers ──────────────────────────────────────────────────────────────────
const uid = () => Math.random().toString(36).slice(2, 9);

async function loadAllData() {
  const [{ data: cats }, { data: courses }, { data: lessons }] = await Promise.all([
    supabase.from('categories').select('*').order('position'),
    supabase.from('courses').select('*').order('position'),
    supabase.from('lessons').select('*').order('position'),
  ]);
  return {
    categories: (cats || []).map(cat => ({
      ...cat,
      courses: (courses || [])
        .filter(c => c.category_id === cat.id)
        .map(course => ({
          ...course,
          lessons: (lessons || []).filter(l => l.course_id === course.id),
        })),
    })),
  };
}

function getPdfUrl(filePath) {
  if (!filePath) return null;
  return supabase.storage.from('handouts').getPublicUrl(filePath).data.publicUrl;
}

// ─── CSS ──────────────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700;900&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --brown-dark: #3d2b1f; --brown-mid: #6b4226; --brown-lite: #a0724a;
    --gold: #c9a84c; --gold-lite: #e8c97e;
    --cream: #f5f0e8; --cream-dark: #e8dfd0;
    --teal: #5a9e8f; --teal-lite: #7bbcaf;
    --text-dark: #2c1a0e; --text-mid: #5c3d2e; --text-lite: #8a6652;
    --shadow: 0 4px 24px rgba(61,43,31,0.12);
    --shadow-lg: 0 8px 40px rgba(61,43,31,0.18);
    --radius: 14px;
    --transition: all 0.25s cubic-bezier(0.4,0,0.2,1);
  }
  body { font-family:'Noto Sans TC',sans-serif; font-weight:500; background:var(--cream); color:var(--text-dark); min-height:100vh; }
  .app { display:flex; flex-direction:column; min-height:100vh; }

  .header { background:#642100; color:#fff; padding:0 24px; height:64px; display:flex; align-items:center; gap:14px; position:sticky; top:0; z-index:100; box-shadow:0 2px 16px rgba(0,0,0,0.18); }
  .header-logo { width:44px; height:44px; border-radius:50%; overflow:hidden; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
  .header-logo img { width:100%; height:100%; object-fit:contain; }
  .header-title { font-family:'Noto Sans TC',sans-serif; font-size:17px; font-weight:900; letter-spacing:0.08em; }
  .header-actions { margin-left:auto; }
  .btn-admin { background:rgba(255,255,255,0.12); border:1px solid rgba(255,255,255,0.25); color:#fff; padding:6px 16px; border-radius:20px; font-size:13px; cursor:pointer; transition:var(--transition); font-family:'Noto Sans TC',sans-serif; }
  .btn-admin:hover { background:rgba(255,255,255,0.22); }

  .main { display:flex; flex:1; }

  .sidebar { width:220px; min-width:220px; background:var(--cream-dark); border-right:1px solid rgba(107,66,38,0.15); padding:20px 0; display:flex; flex-direction:column; gap:4px; }
  .sidebar-section { position:relative; }
  .sidebar-btn { width:calc(100% - 24px); margin:0 12px 2px; padding:12px 18px; background:#fff; border:1.5px solid rgba(107,66,38,0.15); border-radius:var(--radius); font-family:'Noto Sans TC',sans-serif; font-size:14px; font-weight:500; color:var(--text-dark); cursor:pointer; display:flex; align-items:center; justify-content:space-between; transition:var(--transition); text-align:left; }
  .sidebar-btn:hover { background:var(--cream); border-color:var(--brown-lite); }
  .sidebar-btn.active { background:#642100; color:#fff; border-color:#642100; box-shadow:var(--shadow); }
  .sidebar-btn .arrow { font-size:11px; transition:var(--transition); }
  .sidebar-btn.active .arrow { transform:rotate(180deg); }
  .submenu { background:var(--cream-dark); margin:0 12px 4px; border-radius:var(--radius); border:1px solid rgba(107,66,38,0.1); overflow:hidden; animation:slideDown 0.2s ease; }
  @keyframes slideDown { from{opacity:0;transform:translateY(-6px)} to{opacity:1;transform:translateY(0)} }
  .submenu-item { padding:10px 16px; font-size:13px; color:var(--text-mid); cursor:pointer; border-bottom:1px solid rgba(107,66,38,0.07); transition:var(--transition); }
  .submenu-item:last-child { border-bottom:none; }
  .submenu-item:hover { background:var(--cream); color:var(--brown-dark); padding-left:22px; }
  .submenu-item.active { color:var(--teal); font-weight:600; }

  .content { flex:1; padding:32px; overflow-y:auto; }

  .welcome { display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; min-height:400px; text-align:center; gap:16px; }
  .welcome-emblem { width:140px; height:140px; animation:float 3s ease-in-out infinite; }
  .welcome-emblem img { width:100%; height:100%; object-fit:contain; }
  @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-10px)} }
  .welcome h2 { font-family:'Noto Sans TC',sans-serif; font-size:26px; font-weight:900; color:var(--brown-dark); letter-spacing:0.05em; }
  .welcome p { font-size:15px; color:var(--text-lite); max-width:360px; line-height:1.7; font-weight:500; }

  .course-topbar { display:flex; align-items:center; gap:12px; background:#642100; color:#fff; padding:14px 20px; border-radius:12px; margin-bottom:20px; }
  .course-topbar-home { width:40px; height:40px; cursor:pointer; background:none; border:none; color:#fff; display:flex; align-items:center; justify-content:center; flex-shrink:0; transition:var(--transition); padding:0; }
  .course-topbar-home:hover { opacity:0.8; transform:scale(1.08); }
  .course-topbar-title { font-family:'Noto Sans TC',sans-serif; font-size:16px; font-weight:700; letter-spacing:0.03em; }
  .course-thumbnail { width:100%; border-radius:16px; overflow:hidden; margin-bottom:24px; box-shadow:var(--shadow-lg); }
  .course-thumbnail img { width:100%; display:block; object-fit:cover; }
  .course-desc-box { font-size:14px; color:var(--text-mid); line-height:1.8; margin-bottom:24px; padding:4px 0 20px 16px; border-left:3px solid var(--gold); }
  .section-label { font-size:14px; letter-spacing:0.06em; color:#642100; font-weight:700; margin-bottom:12px; display:flex; align-items:center; gap:10px; }
  .section-label::after { content:''; flex:1; height:1px; background:var(--cream-dark); }
  .video-wrapper { background:#000; border-radius:16px; overflow:hidden; aspect-ratio:16/9; margin-bottom:28px; box-shadow:var(--shadow-lg); }
  .video-wrapper iframe { width:100%; height:100%; border:none; display:block; }
  .video-placeholder { width:100%; height:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:12px; background:linear-gradient(135deg,#1a1a2e,#16213e); color:rgba(255,255,255,0.5); font-size:14px; }
  .video-placeholder-icon { font-size:48px; }
  .video-poster { position:relative; width:100%; height:100%; cursor:pointer; overflow:hidden; }
  .video-poster img { width:100%; height:100%; object-fit:cover; display:block; }
  .video-play-overlay { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,0.22); transition:background 0.2s; }
  .video-poster:hover .video-play-overlay { background:rgba(0,0,0,0.38); }
  .video-play-circle { width:68px; height:68px; border-radius:50%; background:rgba(255,255,255,0.92); display:flex; align-items:center; justify-content:center; font-size:26px; color:var(--brown-dark); padding-left:5px; box-shadow:0 4px 24px rgba(0,0,0,0.35); transition:transform 0.2s; }
  .video-poster:hover .video-play-circle { transform:scale(1.1); }

  .lessons-list { display:flex; flex-direction:column; margin-bottom:32px; border-top:1px solid var(--cream-dark); }
  .lesson-row { display:flex; align-items:center; justify-content:space-between; background:transparent; padding:14px 6px; border-bottom:1px solid var(--cream-dark); transition:var(--transition); }
  .lesson-row:hover { background:rgba(107,66,38,0.04); }
  .lesson-num { font-size:17px; font-weight:700; color:#642100; }
  .btn-tag { padding:6px 18px; border-radius:20px; font-size:12px; font-weight:600; cursor:pointer; border:2px solid; transition:var(--transition); font-family:'Noto Sans TC',sans-serif; text-decoration:none; display:inline-flex; align-items:center; gap:5px; }
  .btn-ebook { border-color:var(--teal); color:var(--teal); background:rgba(90,158,143,0.08); }
  .btn-ebook:hover { background:var(--teal); color:#fff; }
  .btn-handout { border-color:var(--gold); color:var(--brown-mid); background:rgba(201,168,76,0.1); }
  .btn-handout:hover { background:var(--gold); color:#fff; }
  .btn-disabled { opacity:0.4; cursor:not-allowed !important; pointer-events:none; }

  @keyframes fadeIn { from{opacity:0} to{opacity:1} }
  @keyframes modalIn { from{transform:scale(0.95);opacity:0} to{transform:scale(1);opacity:1} }

  .viewer-fullscreen { position:fixed; inset:0; z-index:300; display:flex; flex-direction:column; animation:fadeIn 0.18s ease; }
  .viewer-header { background:#642100; color:#fff; padding:14px 20px; display:flex; align-items:center; justify-content:space-between; flex-shrink:0; gap:12px; }
  .viewer-title { font-family:'Noto Sans TC',sans-serif; font-size:15px; font-weight:700; flex:1; }
  .viewer-close { background:rgba(255,255,255,0.15); border:1.5px solid rgba(255,255,255,0.4); color:#fff; border-radius:20px; padding:6px 18px; cursor:pointer; font-size:13px; font-weight:600; font-family:'Noto Sans TC',sans-serif; transition:var(--transition); white-space:nowrap; }
  .viewer-close:hover { background:rgba(255,255,255,0.28); border-color:#fff; }
  .viewer-body { flex:1; overflow:hidden; background:#fff; }
  .viewer-body iframe { width:100%; height:100%; border:none; display:block; }
  .viewer-no-content { display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; gap:12px; color:var(--text-lite); background:var(--cream); }

  .admin-overlay { position:fixed; inset:0; background:rgba(0,0,0,0.55); z-index:200; display:flex; align-items:stretch; justify-content:flex-end; animation:fadeIn 0.2s ease; }
  .admin-panel { width:min(720px,100vw); background:#fff; display:flex; flex-direction:column; box-shadow:-8px 0 40px rgba(0,0,0,0.2); animation:slideIn 0.28s ease; }
  @keyframes slideIn { from{transform:translateX(40px);opacity:0} to{transform:translateX(0);opacity:1} }
  .admin-header { background:var(--brown-dark); color:#fff; padding:20px 28px; display:flex; align-items:center; justify-content:space-between; flex-shrink:0; }
  .admin-header h2 { font-family:'Noto Sans TC',sans-serif; font-size:18px; font-weight:900; }
  .admin-close { background:rgba(255,255,255,0.15); border:none; color:#fff; width:32px; height:32px; border-radius:50%; cursor:pointer; font-size:18px; display:flex; align-items:center; justify-content:center; transition:var(--transition); }
  .admin-close:hover { background:rgba(255,255,255,0.28); }
  .admin-body { flex:1; overflow-y:auto; padding:24px 28px; display:flex; flex-direction:column; gap:20px; }
  .admin-tabs { display:flex; gap:8px; border-bottom:2px solid var(--cream-dark); }
  .admin-tab { padding:10px 20px; font-size:13px; font-weight:600; cursor:pointer; border:none; background:none; color:var(--text-lite); border-bottom:2px solid transparent; margin-bottom:-2px; transition:var(--transition); font-family:'Noto Sans TC',sans-serif; }
  .admin-tab.active { color:var(--brown-dark); border-bottom-color:var(--brown-dark); }
  .form-group { display:flex; flex-direction:column; gap:6px; }
  .form-label { font-size:12px; font-weight:600; color:var(--text-mid); letter-spacing:0.05em; }
  .form-input, .form-select, .form-textarea { padding:10px 14px; border-radius:10px; border:1.5px solid var(--cream-dark); font-size:14px; background:var(--cream); color:var(--text-dark); transition:var(--transition); font-family:'Noto Sans TC',sans-serif; outline:none; width:100%; }
  .form-input:focus, .form-select:focus, .form-textarea:focus { border-color:var(--brown-lite); background:#fff; box-shadow:0 0 0 3px rgba(107,66,38,0.08); }
  .form-textarea { min-height:80px; resize:vertical; }
  .form-row { display:grid; grid-template-columns:1fr 1fr; gap:16px; }
  .btn-primary { background:var(--brown-dark); color:#fff; border:none; border-radius:10px; padding:11px 24px; font-size:14px; font-weight:600; cursor:pointer; transition:var(--transition); font-family:'Noto Sans TC',sans-serif; display:inline-flex; align-items:center; gap:6px; }
  .btn-primary:hover { background:var(--brown-mid); transform:translateY(-1px); box-shadow:var(--shadow); }
  .btn-danger { background:none; border:1.5px solid #e57373; color:#e57373; border-radius:8px; padding:6px 12px; font-size:12px; cursor:pointer; transition:var(--transition); font-family:'Noto Sans TC',sans-serif; }
  .btn-danger:hover { background:#e57373; color:#fff; }
  .btn-secondary { background:var(--cream-dark); border:1.5px solid rgba(107,66,38,0.2); color:var(--text-mid); border-radius:8px; padding:7px 14px; font-size:12px; cursor:pointer; transition:var(--transition); font-family:'Noto Sans TC',sans-serif; }
  .btn-secondary:hover { background:var(--cream); border-color:var(--brown-lite); }
  .admin-card { background:var(--cream); border-radius:14px; padding:18px 20px; border:1.5px solid var(--cream-dark); display:flex; flex-direction:column; gap:14px; }
  .admin-card-title { font-weight:700; font-size:14px; color:var(--text-dark); }
  .admin-card-sub { font-size:12px; color:var(--text-lite); margin-top:2px; }
  .divider { height:1px; background:var(--cream-dark); }
  .badge { display:inline-flex; align-items:center; gap:4px; padding:3px 10px; border-radius:12px; font-size:11px; font-weight:600; }
  .badge-ok { background:rgba(90,158,143,0.15); color:var(--teal); }
  .badge-empty { background:rgba(160,160,160,0.15); color:#999; }

  .upload-zone { border:2px dashed var(--cream-dark); border-radius:12px; padding:20px; display:flex; flex-direction:column; align-items:center; gap:8px; cursor:pointer; transition:var(--transition); background:#fff; text-align:center; }
  .upload-zone:hover { border-color:var(--brown-lite); background:var(--cream); }
  .upload-zone.has-file { border-color:var(--teal); background:rgba(90,158,143,0.05); }
  .upload-zone-icon { font-size:28px; }
  .upload-zone-text { font-size:13px; color:var(--text-mid); font-weight:500; }
  .upload-zone-hint { font-size:11px; color:var(--text-lite); }
  .upload-zone input[type=file] { display:none; }

  .lesson-admin-card { background:#fff; border-radius:12px; border:1.5px solid var(--cream-dark); overflow:hidden; }
  .lesson-admin-head { display:flex; align-items:center; justify-content:space-between; padding:12px 16px; border-bottom:1px solid var(--cream-dark); }
  .lesson-admin-body { padding:14px 16px; display:flex; flex-direction:column; gap:10px; }
  .lesson-type-badge { font-size:11px; padding:3px 10px; border-radius:12px; font-weight:600; }
  .lesson-type-ebook { background:rgba(90,158,143,0.12); color:var(--teal); }
  .lesson-type-handout { background:rgba(201,168,76,0.12); color:var(--brown-mid); }

  .course-fullscreen { position:fixed; inset:0; background:var(--cream); z-index:150; overflow-y:auto; animation:fadeIn 0.18s ease; }
  .course-fullscreen-inner { max-width:860px; margin:0 auto; padding:28px 32px 64px; }
  @media(max-width:640px){ .course-fullscreen-inner{ padding:16px 16px 48px; } }

  .toast { position:fixed; bottom:28px; left:50%; transform:translateX(-50%); background:var(--brown-dark); color:#fff; padding:12px 24px; border-radius:12px; font-size:14px; z-index:500; box-shadow:var(--shadow-lg); animation:toastIn 0.25s ease; white-space:nowrap; }
  @keyframes toastIn { from{opacity:0;transform:translateX(-50%) translateY(10px)} to{opacity:1;transform:translateX(-50%) translateY(0)} }

  .pw-box { background:#fff; border-radius:20px; width:100%; max-width:380px; padding:40px 32px; display:flex; flex-direction:column; gap:20px; box-shadow:0 20px 60px rgba(0,0,0,0.35); animation:modalIn 0.25s ease; }
  .pw-box h2 { font-family:'Noto Sans TC',sans-serif; font-weight:900; color:var(--brown-dark); font-size:20px; }

  @media(max-width:640px){
    .sidebar{width:150px;min-width:150px;}
    .content{padding:16px;}
    .hearts-row{flex-direction:column;}
    .form-row{grid-template-columns:1fr;}
    .admin-panel{width:100vw;}
    .header-title{font-size:14px;}
  }
`;

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ msg }) {
  return msg ? <div className="toast">{msg}</div> : null;
}

// ─── Loading ──────────────────────────────────────────────────────────────────
function Loading() {
  return (
    <div className="welcome">
      <div className="welcome-emblem" style={{ animation: 'none' }}>⏳</div>
      <h2>載入中…</h2>
      <p>正在從伺服器載入課程資料</p>
    </div>
  );
}

// ─── Ebook Viewer (全螢幕) ────────────────────────────────────────────────────
function EbookModal({ lesson, onClose }) {
  return (
    <div className="viewer-fullscreen">
      <div className="viewer-header">
        <span className="viewer-title">📖 {lesson.title}</span>
        <button className="viewer-close" onClick={onClose}>✕ 關閉電子書</button>
      </div>
      <div className="viewer-body">
        {lesson.embed_url
          ? <iframe src={lesson.embed_url} title={lesson.title} allowFullScreen />
          : (
            <div className="viewer-no-content">
              <span style={{ fontSize: 40 }}>📖</span>
              <span>尚未設定嵌入連結</span>
            </div>
          )}
      </div>
    </div>
  );
}

// ─── Handout Viewer (全螢幕 PDF) ──────────────────────────────────────────────
function HandoutModal({ lesson, pdfUrl, onClose }) {
  return (
    <div className="viewer-fullscreen">
      <div className="viewer-header">
        <span className="viewer-title">📄 {lesson.title}</span>
        <button className="viewer-close" onClick={onClose}>✕ 關閉講義</button>
      </div>
      <div className="viewer-body">
        <iframe src={pdfUrl} title={lesson.title} />
      </div>
    </div>
  );
}

// ─── Course Page ──────────────────────────────────────────────────────────────
function CoursePage({ course, categoryLabel, onBack }) {
  const [ebookLesson, setEbookLesson] = useState(null);
  const [pdfLesson, setPdfLesson] = useState(null);
  const [videoPlaying, setVideoPlaying] = useState(false);

  const hasVideo = !!course.video_url;
  const hasThumbnail = !!course.thumbnail_url;

  return (
    <div className="course-page">
      {/* 頂部簡潔導覽列 */}
      <div className="course-topbar">
        <button className="course-topbar-home" onClick={onBack} title="返回首頁">
          <svg width="38" height="38" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="50" cy="50" r="44" stroke="white" strokeWidth="5"/>
            <polyline points="19,54 50,24 81,54" stroke="white" strokeWidth="5.5" strokeLinejoin="round" strokeLinecap="round"/>
            <path d="M28 51 L28 78 L72 78 L72 51" stroke="white" strokeWidth="5.5" strokeLinejoin="round" strokeLinecap="round" fill="none"/>
            <path d="M43 78 L43 64 Q43 56 50 56 Q57 56 57 64 L57 78" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
          </svg>
        </button>
        <span className="course-topbar-title">{course.title}</span>
      </div>

      {/* 課程影片區塊：縮圖當封面，點擊後播放 */}
      {hasVideo && (
        <>
          <div className="video-wrapper">
            {hasThumbnail && !videoPlaying ? (
              <div className="video-poster" onClick={() => setVideoPlaying(true)}>
                <img src={course.thumbnail_url} alt={course.title} />
                <div className="video-play-overlay">
                  <div className="video-play-circle">▶</div>
                </div>
              </div>
            ) : (
              <iframe
                src={course.video_url + (videoPlaying ? (course.video_url.includes('?') ? '&autoplay=1' : '?autoplay=1') : '')}
                allowFullScreen
                allow="autoplay"
                title="course video"
              />
            )}
          </div>
        </>
      )}

      {/* 沒有影片但有縮圖時，單獨顯示縮圖橫幅 */}
      {!hasVideo && hasThumbnail && (
        <div className="course-thumbnail">
          <img src={course.thumbnail_url} alt={course.title} />
        </div>
      )}

      {/* 課程描述 */}
      {course.description && (
        <div className="course-desc-box">{course.description}</div>
      )}

      {/* 課程講義 */}
      {course.lessons.length > 0 && (
        <>
          <div className="lessons-list">
            {course.lessons.map(l => {
              const pdfUrl = getPdfUrl(l.file_path);
              return (
                <div className="lesson-row" key={l.id}>
                  <span className="lesson-num">{l.title}</span>
                  {l.type === "ebook"
                    ? (
                      <button
                        className={`btn-tag btn-ebook ${!l.embed_url ? "btn-disabled" : ""}`}
                        onClick={() => l.embed_url && setEbookLesson(l)}
                      >
                        📖 電子書
                      </button>
                    )
                    : (
                      pdfUrl
                        ? <button className="btn-tag btn-handout" onClick={() => setPdfLesson({ lesson: l, url: pdfUrl })}>📄 講義</button>
                        : <span className="btn-tag btn-handout btn-disabled">📄 講義</span>
                    )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {ebookLesson && <EbookModal lesson={ebookLesson} onClose={() => setEbookLesson(null)} />}
      {pdfLesson && <HandoutModal lesson={pdfLesson.lesson} pdfUrl={pdfLesson.url} onClose={() => setPdfLesson(null)} />}
    </div>
  );
}

// ─── Welcome Screen ───────────────────────────────────────────────────────────
function WelcomeScreen() {
  return (
    <div className="welcome">
      <div className="welcome-emblem">
        <img src="/logo-shield.png" alt="利河伯使徒中心" />
      </div>
      <p>請從左側選單選擇課程類別，開始您的靈命成長之旅。</p>
    </div>
  );
}

// ─── Image Upload Zone ────────────────────────────────────────────────────────
function ImageUploadZone({ courseId, currentUrl, onUploaded, showToast }) {
  const ref = useRef();
  const hasImage = !!currentUrl;

  async function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    showToast("⏳ 上傳中…");
    const ext = file.name.split('.').pop().toLowerCase() || 'jpg';
    const path = `thumbnails/${courseId}.${ext}`;
    const { error } = await supabase.storage.from('handouts').upload(path, file, { upsert: true, contentType: file.type });
    if (error) { showToast(`❌ 上傳失敗：${error.message}`); return; }
    const { data: urlData } = supabase.storage.from('handouts').getPublicUrl(path);
    const publicUrl = urlData.publicUrl + `?t=${Date.now()}`;
    await onUploaded(publicUrl);
    showToast("✅ 圖片已上傳並儲存");
  }

  return (
    <div>
      <div className={`upload-zone ${hasImage ? "has-file" : ""}`} onClick={() => ref.current.click()}>
        <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" ref={ref} onChange={handleFile} />
        <div className="upload-zone-icon">{hasImage ? "🖼️" : "📤"}</div>
        <div className="upload-zone-text">{hasImage ? "點擊可替換圖片" : "點擊上傳縮圖"}</div>
        <div className="upload-zone-hint">支援 JPG、PNG、WEBP 格式</div>
      </div>
      {currentUrl && (
        <img
          src={currentUrl}
          alt="縮圖預覽"
          style={{ width: '100%', borderRadius: 8, marginTop: 8, maxHeight: 160, objectFit: 'cover' }}
          onError={e => e.target.style.display = 'none'}
        />
      )}
    </div>
  );
}

// ─── Upload Zone ──────────────────────────────────────────────────────────────
function UploadZone({ lesson, courseId, onUploaded, showToast }) {
  const ref = useRef();
  const hasFile = !!lesson.file_path;

  async function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    showToast("⏳ 上傳中…");
    const path = `${courseId}/${lesson.id}.pdf`;
    const { error } = await supabase.storage.from('handouts').upload(path, file, { upsert: true });
    if (error) { showToast(`❌ 上傳失敗：${error.message}`); return; }
    await onUploaded(lesson.id, path, file.name);
  }

  return (
    <div className={`upload-zone ${hasFile ? "has-file" : ""}`} onClick={() => ref.current.click()}>
      <input type="file" accept=".pdf,application/pdf" ref={ref} onChange={handleFile} />
      <div className="upload-zone-icon">{hasFile ? "✅" : "📤"}</div>
      <div className="upload-zone-text">{hasFile ? lesson.file_name || "已上傳" : "點擊上傳 PDF 講義"}</div>
      <div className="upload-zone-hint">{hasFile ? "再次點擊可替換檔案" : "支援 .pdf 格式"}</div>
    </div>
  );
}

// ─── Admin Password Dialog ────────────────────────────────────────────────────
function AdminPasswordDialog({ onSuccess, onClose }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState(false);
  const ADMIN_PW = import.meta.env.VITE_ADMIN_PASSWORD || "rehoboth2024";

  function check() {
    if (pw === ADMIN_PW) { onSuccess(); }
    else { setErr(true); setPw(""); }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="pw-box">
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 48 }}>🔐</div>
          <h2 style={{ marginTop: 12, marginBottom: 4 }}>後台管理</h2>
          <p style={{ fontSize: 13, color: 'var(--text-lite)' }}>請輸入管理員密碼</p>
        </div>
        <div className="form-group">
          <input
            className="form-input"
            type="password"
            placeholder="密碼"
            value={pw}
            onChange={e => { setPw(e.target.value); setErr(false); }}
            onKeyDown={e => e.key === 'Enter' && check()}
            autoFocus
          />
          {err && <span style={{ fontSize: 12, color: '#e57373' }}>密碼錯誤，請重試</span>}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn-primary" style={{ flex: 1 }} onClick={check}>進入後台</button>
          <button className="btn-secondary" onClick={onClose}>取消</button>
        </div>
      </div>
    </div>
  );
}

// ─── Admin Panel ──────────────────────────────────────────────────────────────
function AdminPanel({ data, onClose, refresh, showToast }) {
  const [tab, setTab] = useState("courses");
  const [selCatId, setSelCatId] = useState(data.categories[0]?.id || "");
  const [selCourseId, setSelCourseId] = useState("");
  const [editVideo, setEditVideo] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editEmbedUrls, setEditEmbedUrls] = useState({});
  const [newLesson, setNewLesson] = useState({ title: "", type: "handout" });
  const [newCatLabel, setNewCatLabel] = useState("");
  const [newCourseTitle, setNewCourseTitle] = useState("");
  const [newCourseDesc, setNewCourseDesc] = useState("");

  const selCat = data.categories.find(c => c.id === selCatId);
  const selCourse = selCat?.courses.find(c => c.id === selCourseId);

  async function saveDesc() {
    const { error } = await supabase.from('courses').update({ description: editDesc }).eq('id', selCourseId);
    if (error) { showToast(`❌ ${error.message}`); return; }
    await refresh();
    showToast("✅ 課程簡介已儲存");
  }

  async function saveVideo() {
    const { error } = await supabase.from('courses').update({ video_url: editVideo }).eq('id', selCourseId);
    if (error) { showToast(`❌ ${error.message}`); return; }
    await refresh();
    showToast("✅ 影片連結已儲存");
  }

  async function saveEmbedUrl(lessonId) {
    const url = editEmbedUrls[lessonId] ?? "";
    const { error } = await supabase.from('lessons').update({ embed_url: url }).eq('id', lessonId);
    if (error) { showToast(`❌ ${error.message}`); return; }
    await refresh();
    showToast("✅ 電子書嵌入連結已儲存");
  }

  async function handlePdfUpload(lessonId, filePath, fileName) {
    const { error } = await supabase.from('lessons').update({ file_path: filePath, file_name: fileName }).eq('id', lessonId);
    if (error) { showToast(`❌ ${error.message}`); return; }
    await refresh();
    showToast(`✅ 已上傳：${fileName}`);
  }

  async function deleteLesson(lessonId) {
    if (!confirm("確定要刪除這個單元嗎？")) return;
    const { error } = await supabase.from('lessons').delete().eq('id', lessonId);
    if (error) { showToast(`❌ ${error.message}`); return; }
    await refresh();
    showToast("🗑️ 單元已刪除");
  }

  async function addLesson() {
    if (!newLesson.title.trim() || !selCourseId) return;
    const maxPos = (selCourse?.lessons || []).reduce((m, l) => Math.max(m, l.position || 0), 0);
    const lesson = {
      id: uid(), course_id: selCourseId, title: newLesson.title.trim(),
      type: newLesson.type, embed_url: '', file_path: '', file_name: '', position: maxPos + 1,
    };
    const { error } = await supabase.from('lessons').insert(lesson);
    if (error) { showToast(`❌ ${error.message}`); return; }
    await refresh();
    setNewLesson({ title: "", type: "handout" });
    showToast("✅ 單元已新增");
  }

  async function addCategory() {
    if (!newCatLabel.trim()) return;
    const maxPos = data.categories.reduce((m, c) => Math.max(m, c.position || 0), 0);
    const { error } = await supabase.from('categories').insert({ id: uid(), label: newCatLabel.trim(), position: maxPos + 1 });
    if (error) { showToast(`❌ ${error.message}`); return; }
    await refresh();
    setNewCatLabel("");
    showToast("✅ 類別已新增");
  }

  async function addCourse() {
    if (!newCourseTitle.trim()) return;
    const maxPos = (selCat?.courses || []).reduce((m, c) => Math.max(m, c.position || 0), 0);
    const { error } = await supabase.from('courses').insert({
      id: uid(), category_id: selCatId, title: newCourseTitle.trim(),
      description: newCourseDesc.trim(), video_url: '', position: maxPos + 1,
    });
    if (error) { showToast(`❌ ${error.message}`); return; }
    await refresh();
    setNewCourseTitle(""); setNewCourseDesc("");
    showToast("✅ 課程已新增");
  }

  async function deleteCourse(courseId) {
    if (!confirm("確定要刪除此課程及其所有單元嗎？")) return;
    const { error } = await supabase.from('courses').delete().eq('id', courseId);
    if (error) { showToast(`❌ ${error.message}`); return; }
    if (selCourseId === courseId) setSelCourseId("");
    await refresh();
    showToast("🗑️ 課程已刪除");
  }

  return (
    <div className="admin-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="admin-panel">
        <div className="admin-header">
          <div>
            <h2>⚙️ 後台管理系統</h2>
            <div style={{ fontSize: 12, opacity: 0.7, marginTop: 2 }}>利河伯使徒中心學習資源系統</div>
          </div>
          <button className="admin-close" onClick={onClose}>✕</button>
        </div>

        <div className="admin-body">
          <div className="admin-tabs">
            {[["courses", "📚 課程管理"], ["structure", "🗂️ 新增類別/課程"]].map(([k, l]) => (
              <button key={k} className={`admin-tab ${tab === k ? "active" : ""}`} onClick={() => setTab(k)}>{l}</button>
            ))}
          </div>

          {tab === "courses" && (
            <>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">課程類別</label>
                  <select className="form-select" value={selCatId} onChange={e => { setSelCatId(e.target.value); setSelCourseId(""); }}>
                    {data.categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">課程</label>
                  <select className="form-select" value={selCourseId} onChange={e => {
                    const id = e.target.value;
                    setSelCourseId(id);
                    const course = selCat?.courses.find(c => c.id === id);
                    setEditVideo(course?.video_url ?? "");
                    setEditDesc(course?.description ?? "");
                  }}>
                    <option value="">— 請選擇 —</option>
                    {(selCat?.courses ?? []).map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                  </select>
                </div>
              </div>

              {selCourse && (
                <>
                  <div className="divider" />

                  <div className="admin-card">
                    <div>
                      <div className="admin-card-title">🖼️ 課程橫幅圖片</div>
                      <div className="admin-card-sub">從裝置上傳圖片作為課程縮圖</div>
                    </div>
                    <ImageUploadZone
                      courseId={selCourseId}
                      currentUrl={selCourse.thumbnail_url}
                      onUploaded={async (url) => {
                        const { error } = await supabase.from('courses').update({ thumbnail_url: url }).eq('id', selCourseId);
                        if (error) { showToast(`❌ ${error.message}`); return; }
                        await refresh();
                      }}
                      showToast={showToast}
                    />
                  </div>

                  <div className="admin-card">
                    <div>
                      <div className="admin-card-title">📝 課程簡介</div>
                      <div className="admin-card-sub">顯示在課程頁面影片下方</div>
                    </div>
                    <div className="form-group">
                      <textarea
                        className="form-textarea"
                        placeholder="輸入課程簡介..."
                        value={editDesc}
                        onChange={e => setEditDesc(e.target.value)}
                        style={{ minHeight: 100 }}
                      />
                    </div>
                    <button className="btn-primary" onClick={saveDesc} style={{ alignSelf: "flex-start" }}>儲存簡介</button>
                  </div>

                  <div className="admin-card">
                    <div>
                      <div className="admin-card-title">🎬 課程介紹影片（YouTube）</div>
                      <div className="admin-card-sub">貼上 YouTube 嵌入連結（embed URL）</div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">YouTube Embed URL</label>
                      <input className="form-input" placeholder="https://www.youtube.com/embed/VIDEO_ID" value={editVideo} onChange={e => setEditVideo(e.target.value)} />
                      <span style={{ fontSize: 11, color: "var(--text-lite)" }}>
                        將 YouTube 網址中 watch?v= 改為 embed/，例如：https://www.youtube.com/embed/abc123
                      </span>
                    </div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <button className="btn-primary" onClick={saveVideo}>儲存影片連結</button>
                      {selCourse.video_url && <span className="badge badge-ok">✓ 已設定</span>}
                    </div>
                  </div>

                  <div className="admin-card">
                    <div>
                      <div className="admin-card-title">📋 課程單元管理</div>
                      <div className="admin-card-sub">電子書用嵌入連結；講義從裝置上傳 PDF</div>
                    </div>

                    {selCourse.lessons.map(l => (
                      <div className="lesson-admin-card" key={l.id}>
                        <div className="lesson-admin-head">
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ fontSize: 13, fontWeight: 600 }}>{l.title}</span>
                            <span className={`lesson-type-badge ${l.type === "ebook" ? "lesson-type-ebook" : "lesson-type-handout"}`}>
                              {l.type === "ebook" ? "📖 電子書" : "📄 講義"}
                            </span>
                          </div>
                          <button className="btn-danger" onClick={() => deleteLesson(l.id)}>刪除</button>
                        </div>
                        <div className="lesson-admin-body">
                          {l.type === "ebook" ? (
                            <>
                              <div className="form-group">
                                <label className="form-label">嵌入連結（Google Drive / Issuu 等）</label>
                                <input
                                  className="form-input"
                                  placeholder="https://drive.google.com/file/d/FILE_ID/preview"
                                  value={editEmbedUrls[l.id] ?? l.embed_url}
                                  onChange={e => setEditEmbedUrls(p => ({ ...p, [l.id]: e.target.value }))}
                                />
                                <span style={{ fontSize: 11, color: "var(--text-lite)" }}>
                                  Google Drive：分享 → 取得連結，將 /view 改為 /preview
                                </span>
                              </div>
                              <button className="btn-secondary" style={{ alignSelf: "flex-start" }} onClick={() => saveEmbedUrl(l.id)}>
                                儲存嵌入連結
                              </button>
                              {l.embed_url && <span className="badge badge-ok" style={{ alignSelf: "flex-start" }}>✓ 已設定</span>}
                            </>
                          ) : (
                            <UploadZone lesson={l} courseId={selCourseId} onUploaded={handlePdfUpload} showToast={showToast} />
                          )}
                        </div>
                      </div>
                    ))}

                    <div style={{ border: "1.5px dashed var(--cream-dark)", borderRadius: 12, padding: 16, display: "flex", flexDirection: "column", gap: 10, background: "#fff" }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-lite)" }}>＋ 新增單元</div>
                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label">單元標題</label>
                          <input className="form-input" placeholder="e.g. 1.心思意念的更新" value={newLesson.title} onChange={e => setNewLesson(p => ({ ...p, title: e.target.value }))} />
                        </div>
                        <div className="form-group">
                          <label className="form-label">類型</label>
                          <select className="form-select" value={newLesson.type} onChange={e => setNewLesson(p => ({ ...p, type: e.target.value }))}>
                            <option value="handout">📄 講義（上傳PDF）</option>
                            <option value="ebook">📖 電子書（嵌入連結）</option>
                          </select>
                        </div>
                      </div>
                      <button className="btn-primary" onClick={addLesson} style={{ alignSelf: "flex-start" }}>新增單元</button>
                    </div>
                  </div>

                  <button className="btn-danger" onClick={() => deleteCourse(selCourse.id)} style={{ alignSelf: "flex-start" }}>
                    🗑️ 刪除此課程
                  </button>
                </>
              )}
            </>
          )}

          {tab === "structure" && (
            <>
              <div className="admin-card">
                <div className="admin-card-title">🗂️ 新增課程類別</div>
                <div className="form-group">
                  <label className="form-label">類別名稱</label>
                  <input className="form-input" placeholder="e.g. 婚姻家庭" value={newCatLabel} onChange={e => setNewCatLabel(e.target.value)} />
                </div>
                <button className="btn-primary" onClick={addCategory} style={{ alignSelf: "flex-start" }}>新增類別</button>
              </div>

              <div className="admin-card">
                <div className="admin-card-title">📚 新增課程</div>
                <div className="form-group">
                  <label className="form-label">所屬類別</label>
                  <select className="form-select" value={selCatId} onChange={e => setSelCatId(e.target.value)}>
                    {data.categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">課程標題</label>
                  <input className="form-input" placeholder="e.g. 3.0 內在的轉化與得勝" value={newCourseTitle} onChange={e => setNewCourseTitle(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">課程描述</label>
                  <textarea className="form-textarea" placeholder="課程簡介..." value={newCourseDesc} onChange={e => setNewCourseDesc(e.target.value)} />
                </div>
                <button className="btn-primary" onClick={addCourse} style={{ alignSelf: "flex-start" }}>新增課程</button>
              </div>

              <div className="admin-card">
                <div className="admin-card-title">📋 現有課程總覽</div>
                {data.categories.map(cat => (
                  <div key={cat.id} style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "var(--brown-mid)", marginBottom: 6 }}>{cat.label}</div>
                    {cat.courses.length === 0
                      ? <div style={{ fontSize: 12, color: "var(--text-lite)", paddingLeft: 8 }}>（尚無課程）</div>
                      : cat.courses.map(c => (
                        <div key={c.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "7px 12px", background: "#fff", borderRadius: 9, marginBottom: 4, border: "1px solid var(--cream-dark)" }}>
                          <span style={{ fontSize: 13 }}>{c.title}</span>
                          <div style={{ display: "flex", gap: 4 }}>
                            <span className={`badge ${c.video_url ? "badge-ok" : "badge-empty"}`}>{c.video_url ? "有影片" : "無影片"}</span>
                            <span className={`badge ${c.lessons.length > 0 ? "badge-ok" : "badge-empty"}`}>{c.lessons.length} 單元</span>
                          </div>
                        </div>
                      ))
                    }
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [data, setData] = useState({ categories: [] });
  const [loading, setLoading] = useState(true);
  const [activeCatId, setActiveCatId] = useState(null);
  const [activeCourseId, setActiveCourseId] = useState(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [toast, setToast] = useState("");

  const refresh = useCallback(async () => {
    const d = await loadAllData();
    setData(d);
  }, []);

  useEffect(() => { refresh().finally(() => setLoading(false)); }, [refresh]);

  // /admin 網址自動開啟後台
  useEffect(() => {
    if (window.location.pathname === '/admin') setShowAdmin(true);
  }, []);

  function showToast(msg) { setToast(msg); setTimeout(() => setToast(""), 2800); }

  function toggleCat(id) {
    setActiveCatId(prev => prev === id ? null : id);
    setActiveCourseId(null);
  }

  const activeCat = data.categories.find(c => c.id === activeCatId);
  const activeCourse = activeCat?.courses.find(c => c.id === activeCourseId);

  return (
    <>
      <style>{css}</style>
      <div className="app">
        <header className="header">
          <div className="header-logo">
            <img src="/logo-wave.png" alt="logo" />
          </div>
          <span className="header-title">利河伯使徒中心學習資源系統</span>
          <div className="header-actions" />
        </header>

        <div className="main">
          <nav className="sidebar">
            {data.categories.map(cat => (
              <div className="sidebar-section" key={cat.id}>
                <button className={`sidebar-btn ${activeCatId === cat.id ? "active" : ""}`} onClick={() => toggleCat(cat.id)}>
                  {cat.label}
                  <span className="arrow">{activeCatId === cat.id ? "▲" : "▼"}</span>
                </button>
                {activeCatId === cat.id && (
                  <div className="submenu">
                    {cat.courses.length === 0
                      ? <div className="submenu-item" style={{ color: "var(--text-lite)", fontStyle: "italic" }}>尚無課程</div>
                      : cat.courses.map(c => (
                        <div key={c.id} className={`submenu-item ${activeCourseId === c.id ? "active" : ""}`} onClick={() => setActiveCourseId(c.id)}>
                          {c.title}
                        </div>
                      ))
                    }
                  </div>
                )}
              </div>
            ))}
          </nav>

          <main className="content">
            {loading ? <Loading /> : <WelcomeScreen />}
          </main>
        </div>

        {activeCourse && (
          <div className="course-fullscreen">
            <div className="course-fullscreen-inner">
              <CoursePage key={activeCourse.id} course={activeCourse} categoryLabel={activeCat?.label || ""} onBack={() => setActiveCourseId(null)} />
            </div>
          </div>
        )}

        {showAdmin && !adminUnlocked && (
          <AdminPasswordDialog
            onSuccess={() => setAdminUnlocked(true)}
            onClose={() => { setShowAdmin(false); window.history.pushState({}, '', '/'); }}
          />
        )}
        {showAdmin && adminUnlocked && (
          <AdminPanel
            data={data}
            onClose={() => { setShowAdmin(false); setAdminUnlocked(false); window.history.pushState({}, '', '/'); }}
            refresh={refresh}
            showToast={showToast}
          />
        )}
        <Toast msg={toast} />
      </div>
    </>
  );
}
