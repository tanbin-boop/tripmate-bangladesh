import { PlaceholderPage } from './Placeholder'
import { useLanguage } from '../context/language'

export function About() {
  const { t } = useLanguage()
  return (
    <PlaceholderPage
      eyebrow={t('nav.aboutUs')}
      title={
        <>
          {t('ab.titleStart')} <span className="serif-accent text-accent">{t('ab.titleAccent')}</span>
        </>
      }
      description={t('ab.desc')}
      phase={t('faqPage.phase')}
      bullets={[t('ab.b1'), t('ab.b2'), t('ab.b3'), t('ab.b4')]}
    />
  )
}
