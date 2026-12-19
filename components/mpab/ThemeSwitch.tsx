"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { useHydrated } from "@/components/ui/useHydrated";

// Tombol terang/gelap untuk halaman pendaftaran (ThemeToggle milik navbar berteks putih, jadi
// tidak terbaca di latar terang).
export function ThemeSwitch() {
  const mounted = useHydrated();
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = mounted && resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
      className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white/80 text-slate-600 shadow-sm backdrop-blur transition hover:bg-white active:scale-95 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
    >
      {mounted ? isDark ? <Sun size={17} className="text-amber-400" /> : <Moon size={17} /> : <span className="h-[17px] w-[17px]" />}
    </button>
  );
}
