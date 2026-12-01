export const THEMES = [
  { id: "black", label: "黑色" },
  { id: "blue", label: "蓝色" },
  { id: "orange", label: "橙色" },
];

export const THEME = "blue";

export function readTheme() {
  const saved = window.localStorage.getItem("shop-theme");
  return THEMES.some((item) => item.id === saved) ? saved : THEME;
}

export function applyTheme(id) {
  const next = THEMES.some((item) => item.id === id) ? id : THEME;
  document.documentElement.dataset.theme = next;
  window.localStorage.setItem("shop-theme", next);
  return next;
}

const SWATCHES = ["#e7f0ff", "#e7f6ee", "#fff3e0", "#fdecef", "#f3eefe", "#e6f7f8", "#f7f3e4", "#eef3e6"];

export function productSwatch(id) {
  let total = 0;
  for (const char of String(id || "")) total += char.charCodeAt(0);
  return SWATCHES[total % SWATCHES.length];
}
