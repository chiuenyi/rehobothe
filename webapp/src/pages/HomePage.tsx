import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/components/AppHeader";
import { api } from "@/lib/api";
import { Category, Course } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function HomePage() {
  const navigate = useNavigate();
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  const { data: categories, isLoading: categoriesLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: () => api.get<Category[]>("/api/categories"),
  });

  const { data: courses, isLoading: coursesLoading } = useQuery({
    queryKey: ["courses", selectedCategoryId],
    queryFn: () => api.get<Course[]>(`/api/categories/${selectedCategoryId}/courses`),
    enabled: !!selectedCategoryId,
  });

  const handleCategoryClick = (categoryId: string) => {
    setSelectedCategoryId(selectedCategoryId === categoryId ? null : categoryId);
  };

  const sortedCategories = categories ? categories.slice().sort((a, b) => a.order - b.order) : [];
  const selectedIndex = selectedCategoryId ? sortedCategories.findIndex((c) => c.id === selectedCategoryId) : 0;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader />

      {/* Logo Area */}
      <div className="flex flex-col items-center py-4 px-4">
        <img src="/logo-top.png" alt="利河伯使徒中心" className="w-[172px] max-w-full object-contain" style={{ marginTop: '-0.5cm' }} />
      </div>

      {/* Main Content: Categories + Courses */}
      <div className="flex-1 px-3 pb-6">
        {categoriesLoading ? (
          <div className="flex flex-col gap-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : categories && categories.length > 0 ? (
          <div className="flex gap-0 items-start">
            {/* Left column: category buttons */}
            <div className="flex flex-col gap-2 flex-shrink-0" style={{ width: "33.333%" }}>
              {categories
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((category) => {
                  const isSelected = selectedCategoryId === category.id;
                  return (
                    <button
                      key={category.id}
                      onClick={() => handleCategoryClick(category.id)}
                      className={cn(
                        "relative w-full rounded-xl border-2 px-3 py-3 text-left text-base font-semibold transition-all duration-200",
                        "min-h-[48px] flex items-center",
                        isSelected
                          ? "bg-primary border-primary text-primary-foreground shadow-md"
                          : "bg-card border-primary/60 text-primary hover:bg-primary/5 hover:border-primary"
                      )}
                      style={{ fontFamily: "'Noto Sans TC', sans-serif" }}
                    >
                      <span className="leading-snug">{category.name}</span>
                      {isSelected && (
                        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-primary-foreground/60 text-sm">
                          ▶
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>

            {/* Right column: course list with tree lines */}
            {selectedCategoryId && (
              <div className="flex-1 ml-0 pl-2 min-w-0" style={{ paddingTop: selectedIndex * 56 }}>
                {coursesLoading ? (
                  <div className="flex flex-col gap-2 pt-1">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-10 rounded-lg bg-muted animate-pulse" />
                    ))}
                  </div>
                ) : courses && courses.length > 0 ? (
                  <div className="flex flex-col gap-1">
                    {courses
                      .slice()
                      .sort((a, b) => a.order - b.order)
                      .map((course) => (
                        <button
                          key={course.id}
                          onClick={() => navigate(`/course/${course.id}`)}
                          className="w-full py-2 px-2 text-left group"
                        >
                          <span
                            className="text-base font-semibold text-primary group-hover:text-accent leading-tight transition-colors line-clamp-2"
                            style={{ fontFamily: "'Noto Sans TC', sans-serif" }}
                          >
                            {course.name}
                          </span>
                        </button>
                      ))}
                  </div>
                ) : (
                  <div className="pl-4 pt-3 text-base text-muted-foreground" style={{ fontFamily: "'Noto Sans TC', sans-serif" }}>
                    暫無課程
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <p className="text-muted-foreground text-base" style={{ fontFamily: "'Noto Sans TC', sans-serif" }}>
              暫無課程類別
            </p>
          </div>
        )}
      </div>

    </div>
  );
}
