import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { MessageCircleQuestion, Plus } from 'lucide-react'
import { useState } from 'react'
import { faqs } from '../data/faqs'
import { useLanguage } from '../context/language'
import { Reveal } from './ui/Reveal'
import { SectionHeading } from './ui/SectionHeading'
import { useToast } from './ui/toast'

export function FAQ() {
  const { t } = useLanguage()
  const [openIndex, setOpenIndex] = useState<number | null>(0)
  const reduceMotion = useReducedMotion()
  const { notify } = useToast()

  return (
    <section id="faq" className="section-y bg-canvas">
      <div className="container-x grid gap-10 lg:grid-cols-[0.78fr_1.22fr] lg:gap-16">
        <Reveal blur className="h-full">
          <div className="lg:sticky lg:top-28">
            <SectionHeading
              eyebrow={t('home.faqEyebrow')}
              title={t('home.faqTitle')}
              description="No live bookings yet, no hidden fine print. Here is exactly where the product stands today."
            />

            <div className="mt-8 rounded-2xl border border-line bg-surface p-5 shadow-card transition duration-500 hover:-translate-y-1 hover:shadow-lift">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-lime-soft text-brand">
                <MessageCircleQuestion className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-4 text-[14px] font-extrabold tracking-[-0.02em]">
                Still curious?
              </p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
                This is a frontend preview, so support is not live yet. The contact form is
                being built alongside accounts.
              </p>
              <button
                type="button"
                onClick={() =>
                  notify('Support is not live in this preview yet. No message was sent.')
                }
                className="mt-4 inline-flex items-center gap-1.5 text-[11.5px] font-bold text-accent transition hover:text-brand"
              >
                Ask us anything
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.08}>
          <div className="overflow-hidden rounded-2xl border border-line bg-surface">
            {faqs.map((faq, index) => {
              const isOpen = openIndex === index
              const panelId = `faq-panel-${index}`
              const buttonId = `faq-button-${index}`

              return (
                <div key={faq.question} className="border-b border-line last:border-b-0">
                  <h3>
                    <button
                      type="button"
                      id={buttonId}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenIndex(isOpen ? null : index)}
                      className="flex w-full items-start justify-between gap-5 px-5 py-5 text-left transition hover:bg-canvas/60 sm:px-6"
                    >
                      <span className="text-[13.5px] leading-snug font-bold tracking-[-0.01em] sm:text-[14px]">
                        {faq.question}
                      </span>
                      <span
                        className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full transition duration-300 ${
                          isOpen ? 'rotate-45 bg-forest text-lime' : 'bg-canvas text-accent'
                        }`}
                        aria-hidden="true"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  </h3>
                  <AnimatePresence initial={false}>
                    {isOpen ? (
                      <motion.div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{
                          duration: reduceMotion ? 0 : 0.3,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 pb-5 text-[12.5px] leading-[1.75] text-muted sm:px-6 sm:pr-16">
                          {faq.answer}
                        </p>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
