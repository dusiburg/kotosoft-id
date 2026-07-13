import { ThemeToggler } from "./themeToggler";
import { LanguageToggler } from "./languageToggler";

export default function Header() {
  return (
    <header className="fixed top-0 left-0 right-0 flex flex-row items-center justify-between gap-6 px-3 py-2.5 bg-background z-50">
      <div />
      <div className="flex flex-row items-center gap-3">
        <LanguageToggler />
        <ThemeToggler />
      </div>
    </header>
  )
}