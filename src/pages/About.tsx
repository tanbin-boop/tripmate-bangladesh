import { PlaceholderPage } from './Placeholder'

export function About() {
  return (
    <PlaceholderPage
      eyebrow="About us"
      title={
        <>
          Built for travellers <span className="serif-accent text-accent">here.</span>
        </>
      }
      description="The story behind TripMate, the problem it solves for travellers in Bangladesh, and where the product is heading. The homepage footer currently carries the short version."
      phase="Phase 3 · Company pages"
      bullets={[
        'Product story and mission',
        'How planning and budgeting work',
        'Data sources and honesty policy',
        'Team and contact information',
      ]}
    />
  )
}
