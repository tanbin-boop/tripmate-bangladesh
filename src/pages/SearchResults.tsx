import { PlaceholderPage } from './Placeholder'
import { useLanguage } from '../context/language'

export function SearchResults() {
  const { t } = useLanguage()
  return (
    <PlaceholderPage
      eyebrow={t('sr.eyebrow')}
      title={
        <>
          {t('sr.titleStart')} <span className="serif-accent text-accent">{t('sr.titleAccent')}</span>
        </>
      }
      description={t('sr.desc')}
      phase={t('sr.phase')}
      bullets={[t('sr.b1'), t('sr.b2'), t('sr.b3'), t('sr.b4')]}
    />
  )
}
