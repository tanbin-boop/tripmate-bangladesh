import { AlertTriangle, ArrowRight, BadgeCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { GuideProfileForm } from '../../components/guide/GuideProfileForm'
import { PortalLoading } from '../../components/RequireRole'
import { useToast } from '../../components/ui/toast'
import { useAuth } from '../../context/auth'
import { useMyGuideProfile } from '../../hooks/useMyGuideProfile'
import { usePageMeta } from '../../hooks/usePageMeta'
import {
  fetchGuideServiceAreas,
  verificationLabel,
  verificationTone,
} from '../../lib/guides'
import { hasRole } from '../../lib/roles'

export function GuideProfilePage() {
  usePageMeta({ title: 'Guide profile', noindex: true })

  const { user, roles } = useAuth()
  const { profile, loading, error, reload } = useMyGuideProfile(user?.id)
  const { notify } = useToast()
  const [serviceAreas, setServiceAreas] = useState<string[]>([])
  const [areasReady, setAreasReady] = useState(false)
  const isAdmin = hasRole(roles, 'admin')

  useEffect(() => {
    if (!profile) return

    let active = true

    fetchGuideServiceAreas(profile.id).then((result) => {
      if (!active) return
      setServiceAreas(result.data)
      setAreasReady(true)
    })

    return () => {
      active = false
    }
  }, [profile])

  if (loading || (profile && !areasReady)) {
    return <PortalLoading label="Loading your guide profile" />
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl rounded-[1.5rem] bg-clay/10 p-5 text-[13px] leading-relaxed text-clay">
        <AlertTriangle className="mb-2 h-5 w-5" aria-hidden="true" />
        {error}
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl rounded-[1.5rem] border border-line bg-surface p-6 shadow-card sm:p-8">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime-soft text-brand">
          <BadgeCheck className="h-5 w-5" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-[24px] leading-tight font-extrabold tracking-[-0.04em]">
          No guide profile yet.
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          {isAdmin
            ? 'This admin account has not created a guide profile. Approvals are handled in the admin portal.'
            : 'Create your guide profile to start the verification process.'}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          {isAdmin ? (
            <Link to="/admin/guides" className="btn btn-dark btn-sm">
              Review guide applications
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : (
            <Link to="/guide/apply" className="btn btn-dark btn-sm">
              Start guide application
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
          <Link to="/guide/verification" className="btn btn-light btn-sm">
            Verification
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow text-accent">Guide profile</span>
          <h1 className="mt-3 text-[clamp(1.8rem,3.5vw,2.7rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
            Your public <span className="serif-accent text-accent">story.</span>
          </h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
            Keep your details accurate. Changes to an approved profile do not require re-approval,
            but verification status stays protected.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex w-fit rounded-full px-3 py-1.5 text-2xs font-bold tracking-[0.12em] uppercase ${verificationTone(profile.verification_status)}`}
          >
            {verificationLabel(profile.verification_status)}
          </span>
          {profile.verification_status === 'approved' ? (
            <Link to={`/guides/${profile.id}`} className="btn btn-light btn-sm w-fit">
              View public profile
            </Link>
          ) : null}
        </div>
      </div>

      {profile.verification_notes ? (
        <div className="mt-5 rounded-2xl bg-clay/10 px-4 py-3.5 text-[12.5px] leading-relaxed text-clay">
          <span className="font-bold">Reviewer notes:</span> {profile.verification_notes}
        </div>
      ) : null}

      <div className="mt-6">
        <GuideProfileForm
          key={profile.id}
          userId={user?.id ?? profile.user_id}
          profile={profile}
          serviceAreas={serviceAreas}
          onSaved={async () => {
            notify('Guide profile saved.')
            reload()
          }}
        />
      </div>
    </div>
  )
}
