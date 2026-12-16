import { useLanguage } from '../context/language'
import type { Lang } from '../context/language'

const options: { value: Lang; label: string }[] = [
  { value: 'en', label: 'EN' },
  { value: 'bn', label: 'বাংলা' },
]

export function LanguageToggle() {
  const { lang, setLang } = useLanguage()

  return (
    <div
      role="group"
      aria-label="Language"
      className="inline-flex items-center rounded-full border border-line bg-surface/70 p-0.5"
    >
      {options.map((option) => {
        const active = lang === option.value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => setLang(option.value)}
            className={
              active
                ? 'rounded-full bg-forest px-2.5 py-1 text-[11px] font-bold text-lime'
                : 'rounded-full px-2.5 py-1 text-[11px] font-bold text-muted transition hover:text-ink'
            }
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
