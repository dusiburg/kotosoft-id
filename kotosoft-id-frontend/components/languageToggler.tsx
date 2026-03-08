import { changeLanguage } from "@/actions/language"
import { LanguageTogglerDropdown } from "./languageTogglerDropdown"

export function LanguageToggler() {
  return (
    <LanguageTogglerDropdown changeLanguage={changeLanguage} />
  )
}