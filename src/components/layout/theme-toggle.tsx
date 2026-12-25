"use client";

import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

// Render both icons with CSS, so the server and client render the same initial DOM.
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return <Button variant="ghost" size="icon" type="button" aria-label="Toggle light or dark mode"
    onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
    <Moon className="size-5 dark:hidden" aria-hidden="true" />
    <Sun className="hidden size-5 dark:block" aria-hidden="true" />
  </Button>;
}
