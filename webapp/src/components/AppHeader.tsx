import { Home } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface AppHeaderProps {
  title?: string;
  showHome?: boolean;
}

export function AppHeader({ title = "利河伯使徒中心學習資源系統", showHome = false }: AppHeaderProps) {
  const navigate = useNavigate();
  return (
    <header className="sticky top-0 z-50 flex items-center gap-3 bg-primary px-4 py-3 text-primary-foreground shadow-md">
      {showHome ? (
        <button
          onClick={() => navigate("/")}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-primary-foreground/30 text-primary-foreground transition hover:bg-primary-foreground/10"
        >
          <Home size={20} />
        </button>
      ) : (
        <div className="flex h-[47px] w-[47px] items-center justify-center">
          <img src="/logo-left.png" alt="logo" className="h-[47px] w-[47px] object-contain" />
        </div>
      )}
      <h1
        className="flex-1 font-bold leading-tight tracking-wide"
        style={{ fontFamily: "'Noto Sans TC', sans-serif", fontSize: '1.05rem' }}
      >
        {title}
      </h1>
    </header>
  );
}
