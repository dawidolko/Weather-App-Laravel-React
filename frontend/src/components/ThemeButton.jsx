/* Light or dark. The choice is kept only while it differs from the system, so the page goes on following the system. */
import { LuMoon, LuSun } from "react-icons/lu";

const change = () => {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const system = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  const now = meta.content === "light dark" ? system : meta.content;
  const next = now === "dark" ? "light" : "dark";
  meta.content = next === system ? "light dark" : next;
  try {
    if (next === system) localStorage.removeItem("color-scheme");
    else localStorage.setItem("color-scheme", next);
  } catch {
    /* The choice then lasts until the next page load. */
  }
};

export default function ThemeButton() {
  return (
    <button type="button" className="tool" onClick={change} aria-label="Change between light and dark">
      <LuMoon className="on-light" aria-hidden="true" />
      <LuSun className="on-dark" aria-hidden="true" />
    </button>
  );
}
