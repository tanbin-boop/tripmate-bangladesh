import { PlaceholderPage } from './Placeholder'
import { useLanguage } from '../context/language'

export function FaqPage() {
  const { t } = useLanguage()
  return (
    <PlaceholderPage
      eyebrow={t('faqPage.eyebrow')}
      title={
        <>
          {t('faqPage.titleStart')} <span className="serif-accent text-accent">{t('faqPage.titleAccent')}</span>
        </>
      }
      description={t('faqPage.desc')}
      phase={t('faqPage.phase')}
      bullets={[
        t('faqPage.b1'),
        t('faqPage.b2'),
        t('faqPage.b3'),
        t('faqPage.b4'),
      ]}
    />
  )
}
