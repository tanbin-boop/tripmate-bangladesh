import { PlaceholderPage } from './Placeholder'

export function Contact() {
  return (
    <PlaceholderPage
      eyebrow="Contact"
      title={
        <>
          Say <span className="serif-accent text-accent">hello.</span>
        </>
      }
      description="A contact form with validation and a clear delivery status. Until a backend email service is configured, the form will not send messages."
      phase="Phase 3 · Company pages"
      bullets={[
        'Name, email, and message fields',
        'Client and server validation',
        'Honest delivery status messaging',
        'No message sent until email service is configured',
      ]}
    />
  )
}
