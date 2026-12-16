import { PlaceholderPage } from './Placeholder'
import { useLanguage } from '../context/language'

export function Contact() {
  const { t } = useLanguage()
  return (
    <PlaceholderPage
      eyebrow={t('footer.contact')}
      title={
        <>
          {t('ct.titleStart')} <span className="serif-accent text-accent">{t('ct.titleAccent')}</span>
        </>
      }
      description={t('ct.desc')}
      phase={t('faqPage.phase')}
      bullets={[t('ct.b1'), t('ct.b2'), t('ct.b3'), t('ct.b4')]}
    />
  )
}
