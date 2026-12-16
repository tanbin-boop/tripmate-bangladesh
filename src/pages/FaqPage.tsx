import { PlaceholderPage } from './Placeholder'

export function FaqPage() {
  return (
    <PlaceholderPage
      eyebrow="FAQ"
      title={
        <>
          Got questions? <span className="serif-accent text-accent">Good.</span>
        </>
      }
      description="A dedicated FAQ page that expands on the homepage accordion — how planning works, what data is verified, and what is still sample information."
      phase="Phase 3 · Company pages"
      bullets={[
        'Full question set beyond the homepage',
        'Data accuracy and sourcing policy',
        'Accounts, saving, and privacy',
        'Accessible accordion behaviour',
      ]}
    />
  )
}
