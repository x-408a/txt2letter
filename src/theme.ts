import { useEffect, useState } from 'react';

/** 画面の色：OS に合わせる／ライト／ダーク */
export type Theme = 'auto' | 'light' | 'dark';

const STORAGE_KEY = 'txt2letter-theme';

function loadTheme(): Theme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // 保存できない環境では OS に合わせる
  }
  return 'auto';
}

/** 選んだ色を <html data-theme> に反映し、次に開いたときのために保存する */
export function useTheme(): [Theme, (theme: Theme) => void] {
  const [theme, setTheme] = useState<Theme>(loadTheme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'auto') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', theme);
    try {
      if (theme === 'auto') localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // 保存できなくても切り替えは効く
    }
  }, [theme]);

  return [theme, setTheme];
}
