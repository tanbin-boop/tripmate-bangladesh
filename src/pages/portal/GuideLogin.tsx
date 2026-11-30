import { RoleLoginPage } from '../../components/auth/RoleLoginPage'

export function GuideLogin() {
  return (
    <RoleLoginPage
      role="guide"
      metaTitle="Guide login"
      eyebrow="Guide portal"
      title={
        <>
          Share your Bangladesh, <span className="serif-accent text-lime">professionally.</span>
        </>
      }
      description="Sign in to manage your guide profile, services, availability, and booking requests."
      benefits={[
        'Apply once and get manually reviewed',
        'Show your services to travellers',
        'Keep every booking request in one place',
      ]}
      defaultPath="/guide"
      footnote="Guide applications and identity review are coming next."
    />
  )
}
