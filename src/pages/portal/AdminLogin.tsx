import { RoleLoginPage } from '../../components/auth/RoleLoginPage'

export function AdminLogin() {
  return (
    <RoleLoginPage
      role="admin"
      metaTitle="Administrator login"
      eyebrow="Administrator access"
      title={
        <>
          Keep TripMate <span className="serif-accent text-lime">trusted.</span>
        </>
      }
      description="Restricted access for TripMate staff. Review guides, travellers, bookings, and reports."
      benefits={[
        'Review guide verification requests',
        'Manage accounts and marketplace content',
        'Every admin action is audited',
      ]}
      defaultPath="/admin"
      footnote="Authorised staff only. All actions are logged."
    />
  )
}
