"use client";

import { useEffect } from "react";
import { useThreatForgeStore } from "@/store/useThreatForgeStore";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useThreatForgeStore((state) => state.theme);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  return <>{children}</>;
}
