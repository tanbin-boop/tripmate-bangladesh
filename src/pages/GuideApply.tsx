import { ArrowRight, BadgeCheck, Loader2, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { GuideProfileForm } from '../components/guide/GuideProfileForm'
import { PortalLoading } from '../components/RequireRole'
import { useToast } from '../components/ui/toast'
import { useAuth } from '../context/auth'
import { useMyGuideProfile } from '../hooks/useMyGuideProfile'
import { usePageMeta } from '../hooks/usePageMeta'
import { hasPortalAccess } from '../lib/roles'
import { joinGuideRole, verificationLabel, verificationTone } from '../lib/guides'

export function GuideApply() {
  usePageMeta({ title: 'Become a guide', noindex: true })

  const { user, profile, roles, loading, refreshProfile } = useAuth()
  const { profile: guideProfile, loading: guideLoading, error: guideError } = useMyGuideProfile(
    user?.id,
  )
  const { notify } = useToast()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [finishing, setFinishing] = useState(false)

  if (loading || guideLoading) {
    return <PortalLoading label="Loading your guide application" />
  }

  if (!user) return null

  const canEnterPortal = hasPortalAccess(roles, 'guide')

  async function finishSetup() {
    if (!user) return
    setFinishing(true)
    setError('')

    const result = await joinGuideRole(user.id)
    if (result.error) {
      setError(result.error)
      setFinishing(false)
      return
    }

    await refreshProfile()
    notify('Guide portal unlocked.')
    navigate('/guide', { replace: true })
  }

  if (guideProfile) {
    return (
      <section className="bg-canvas pt-32 pb-20 md:pt-36 md:pb-28">
        <div className="container-x">
          <div className="mx-auto max-w-2xl rounded-[2rem] border border-line bg-surface p-6 shadow-card sm:p-8">
            <span className="eyebrow text-accent">Guide application</span>
            <h1 className="mt-3 text-[clamp(1.9rem,4vw,2.8rem)] leading-[1.04] font-extrabold tracking-[-0.045em]">
              Your application is already started.
            </h1>
            <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
              You already have a guide profile for this account. Continue in the guide portal to
              manage your details and verification.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl bg-canvas/60 p-4">
              <span
                className={`inline-flex rounded-full px-3 py-1.5 text-2xs font-bold tracking-[0.12em] uppercase ${verificationTone(guideProfile.verification_status)}`}
              >
                {verificationLabel(guideProfile.verification_status)}
              </span>
              <span className="text-[13px] font-bold">{guideProfile.display_name}</span>
            </div>

            {error ? (
              <p role="alert" className="mt-4 rounded-xl bg-clay/10 px-3.5 py-3 text-[12px] text-clay">
                {error}
              </p>
            ) : null}

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {canEnterPortal ? (
                <Link to="/guide" className="btn btn-dark w-full">
                  Open guide portal
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={finishSetup}
                  disabled={finishing}
                  className="btn btn-dark w-full disabled:opacity-70"
                >
                  {finishing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Unlocking…
                    </>
                  ) : (
                    'Finish setup'
                  )}
                </button>
              )}
              {canEnterPortal ? (
                <Link to="/guide/verification" className="btn btn-light w-full">
                  Verification status
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="bg-canvas pt-32 pb-20 md:pt-36 md:pb-28">
      <div className="container-x">
        <div className="mx-auto max-w-4xl">
          <span className="eyebrow inline-flex items-center gap-2.5 text-accent">
            <span
              className="h-1.5 w-1.5 rounded-full bg-lime ring-2 ring-lime/25"
              aria-hidden="true"
            />
            Guide application
          </span>
          <h1 className="mt-4 text-[clamp(2rem,4.5vw,3.4rem)] leading-[1.02] font-extrabold tracking-[-0.045em]">
            Turn your local knowledge into <span className="serif-accent text-accent">a craft.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-muted">
            Create your guide profile, choose the places you know best, and submit identity
            documents for manual review. Approval is required before travellers can find you.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              { icon: BadgeCheck, label: 'Build your profile', copy: 'Photos, languages, specialties.' },
              { icon: ShieldCheck, label: 'Verify identity', copy: 'Private document upload.' },
              { icon: ArrowRight, label: 'Manual review', copy: 'A real person checks every application.' },
            ].map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.label}
                  className="rounded-2xl border border-line bg-surface p-4 shadow-card"
                >
                  <span className="grid h-8 w-8 place-items-center rounded-xl bg-lime-soft text-brand">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <p className="mt-3 text-[12px] font-bold">{item.label}</p>
                  <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{item.copy}</p>
                </div>
              )
            })}
          </div>

          {guideError ? (
            <p
              role="alert"
              className="mt-6 rounded-xl bg-clay/10 px-3.5 py-3 text-[12.5px] text-clay"
            >
              {guideError}
            </p>
          ) : null}

          <div className="mt-8">
            <GuideProfileForm
              userId={user.id}
              profile={null}
              serviceAreas={[]}
              defaultFullName={profile?.full_name ?? ''}
              submitLabel="Create guide profile"
              onSaved={async () => {
                const roleResult = await joinGuideRole(user.id)
                if (roleResult.error) {
                  setError(roleResult.error)
                  return
                }

                await refreshProfile()
                notify('Guide profile created. Add an identity document next.')
                navigate('/guide/verification', { replace: true })
              }}
            />
          </div>

          {error ? (
            <p
              role="alert"
              className="mt-4 rounded-xl bg-clay/10 px-3.5 py-3 text-[12.5px] text-clay"
            >
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  )
}
