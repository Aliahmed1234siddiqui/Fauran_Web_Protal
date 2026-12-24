import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../store/theme.js";

/** Light / dark switch. variant "bar" sits on the green top bar, "plain" on normal surfaces. */
export default function ThemeToggle({ variant = "plain" }) {
  const theme = useTheme((s) => s.theme);
  const toggle = useTheme((s) => s.toggle);
  const style = variant === "topbar" ? "h-6 w-6 !rounded-full bg-white/15 text-white hover:bg-white/25" : variant === "bar" ? "bg-white/15 text-white hover:bg-white/25" : "border border-line bg-card text-ink-2 hover:bg-surface3 shadow-card";
  return (
    <button type="button" onClick={toggle} className={`grid place-items-center rounded-xl transition ${variant === "topbar" ? "" : "h-10 w-10"} ${style}`} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>
      {theme === "dark" ? <Sun size={variant === "topbar" ? 13 : 18} /> : <Moon size={variant === "topbar" ? 13 : 18} />}
    </button>
  );
}
