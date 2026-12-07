"use client";

import { useEffect, useRef, useState } from "react";

const THEME_STORAGE_KEY = "market-pulse:theme";

function getSystemTheme() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function readSavedTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "dark" || saved === "light" ? saved : null;
  } catch {
    return null;
  }
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState(null);
  const hasManualChoice = useRef(false);

  useEffect(() => {
    const savedTheme = readSavedTheme();
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const initialTheme = savedTheme ?? getSystemTheme();
    hasManualChoice.current = Boolean(savedTheme);
    setTheme(initialTheme);
    applyTheme(initialTheme);

    function followSystem(event) {
      if (hasManualChoice.current || readSavedTheme()) return;
      const nextTheme = event.matches ? "dark" : "light";
      setTheme(nextTheme);
      applyTheme(nextTheme);
    }

    mediaQuery.addEventListener("change", followSystem);
    return () => mediaQuery.removeEventListener("change", followSystem);
  }, []);

  function toggleTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    hasManualChoice.current = true;
    setTheme(nextTheme);
    applyTheme(nextTheme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Keep the selected theme for this session when storage is unavailable.
    }
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label={
        theme === null
          ? "화면 모드 불러오는 중"
          : theme === "dark"
            ? "라이트 모드로 전환"
            : "다크 모드로 전환"
      }
      aria-pressed={theme === "dark"}
      title={theme === "dark" ? "라이트 모드" : "다크 모드"}
    >
      <span aria-hidden="true">
        {theme === null ? "◐" : theme === "dark" ? "☀" : "☾"}
      </span>
      <span>{theme === null ? "모드" : theme === "dark" ? "라이트" : "다크"}</span>
    </button>
  );
}
