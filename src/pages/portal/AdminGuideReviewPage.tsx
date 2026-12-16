import {
  AlertCircle,
  ArrowLeft,
  Check,
  ExternalLink,
  FileText,
  Loader2,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useToast } from '../../components/ui/toast'
import { useDestinations } from '../../hooks/useDestinations'
import { usePageMeta } from '../../hooks/usePageMeta'
import {
  createDocumentUrl,
  documentTypeLabel,
  fetchGuideDocuments,
  fetchGuideProfileById,
  fetchGuideServiceAreas,
  reviewGuideApplication,
  verificationLabel,
  verificationTone,
} from '../../lib/guides'
import type { GuideProfile, GuideVerificationDocument } from '../../lib/guides'

type ReviewDecision = 'approved' | 'rejected' | 'under_review'

export function AdminGuideReviewPage() {
  usePageMeta({ title: 'Guide review', noindex: true })

  const { guideId } = useParams<{ guideId: string }>()
  const { data: destinations } = useDestinations()
  const { notify } = useToast()

  const [application, setApplication] = useState<GuideProfile | null>(null)
  const [serviceAreas, setServiceAreas] = useState<string[]>([])
  const [documents, setDocuments] = useState<GuideVerificationDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [notes, setNotes] = useState('')
  const [reviewing, setReviewing] = useState<ReviewDecision | null>(null)
  const [actionError, setActionError] = useState('')

  const destinationNames = useMemo(
    () => new Map(destinations.map((destination) => [destination.id, destination.name])),
    [destinations],
  )

  useEffect(() => {
    if (!guideId) return

    let active = true

    Promise.all([
      fetchGuideProfileById(guideId),
      fetchGuideServiceAreas(guideId),
      fetchGuideDocuments(guideId),
    ]).then(([profileResult, areasResult, documentsResult]) => {
      if (!active) return

      if (profileResult.error || !profileResult.data) {
        setError(profileResult.error ?? 'This guide application could not be found.')
        setLoading(false)
        return
      }

      const loadedApplication = profileResult.data

      setApplication(loadedApplication)
      setServiceAreas(areasResult.data)
      setDocuments(documentsResult.data)
      setNotes(loadedApplication.verification_notes ?? '')
      setError('')
      setLoading(false)
    })

    return () => {
      active = false
    }
  }, [guideId, reloadKey])

  async function openDocument(path: string) {
    setActionError('')
    const result = await createDocumentUrl(path)

    if (result.error || !result.url) {
      setActionError(result.error ?? 'Could not open this document.')
      return
    }

    window.open(result.url, '_blank', 'noopener,noreferrer')
  }

  async function handleReview(decision: ReviewDecision) {
    if (!guideId || !application || reviewing) return

    if (decision === 'rejected' && notes.trim().length === 0) {
      setActionError('Add a note so the guide knows what to fix.')
      return
    }

    setActionError('')
    setReviewing(decision)

    try {
      const result = await reviewGuideApplication(guideId, decision, notes.trim())
      if (result.error) {
        setActionError(result.error)
        return
      }

      const now = new Date().toISOString()
      setApplication((current) =>
        current
          ? {
              ...current,
              verification_status: decision,
              verification_notes: notes.trim() || null,
              verified_at: decision === 'approved' ? now : current.verified_at,
            }
          : current,
      )

      const documentsResult = await fetchGuideDocuments(guideId)
      setDocuments(documentsResult.data)

      if (decision === 'approved') notify('Guide approved.')
      else if (decision === 'rejected') notify('Application rejected. Notes saved.')
      else notify('Application marked under review.')
    } finally {
      setReviewing(null)
    }
  }

  if (!guideId) {
    return (
      <div className="rounded-2xl bg-clay/10 p-5 text-[13px] text-clay">
        Missing guide application id.
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-accent" aria-hidden="true" />
      </div>
    )
  }

  if (error || !application) {
    return (
      <div className="mx-auto max-w-2xl rounded-[1.5rem] border border-line bg-surface p-6 shadow-card">
        <AlertCircle className="h-6 w-6 text-clay" aria-hidden="true" />
        <h1 className="mt-3 text-[22px] font-extrabold tracking-[-0.04em]">
          Could not open this application.
        </h1>
        <p className="mt-2 text-[13px] text-muted">{error}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="btn btn-dark btn-sm"
          >
            Try again
          </button>
          <Link to="/admin/guides" className="btn btn-light btn-sm">
            Back to queue
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl">
      <Link
        to="/admin/guides"
        className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to guide queue
      </Link>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-4">
          {application.profile_photo_url ? (
            <img
              src={application.profile_photo_url}
              alt=""
              className="h-16 w-16 rounded-lg object-cover"
            />
          ) : (
            <span className="grid h-16 w-16 place-items-center rounded-lg bg-lime-soft text-[22px] font-extrabold text-brand">
              {application.display_name.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div>
            <span className="eyebrow text-accent">Guide review</span>
            <h1 className="mt-1.5 text-[clamp(1.7rem,3.2vw,2.5rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
              {application.display_name}
            </h1>
            <p className="mt-1 text-[12px] text-muted">{application.full_name}</p>
          </div>
        </div>
        <span
          className={`inline-flex w-fit rounded-full px-3 py-1.5 text-2xs font-bold tracking-[0.12em] uppercase ${verificationTone(application.verification_status)}`}
        >
          {verificationLabel(application.verification_status)}
        </span>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.3fr_0.7fr] lg:items-start">
        <div className="space-y-4">
          {application.cover_photo_url ? (
            <img
              src={application.cover_photo_url}
              alt=""
              className="aspect-[16/7] w-full rounded-xl object-cover"
            />
          ) : null}

          <section className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6">
            <h2 className="text-[15px] font-extrabold tracking-[-0.03em]">Profile details</h2>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <Detail label="Full legal name" value={application.full_name} />
              <Detail label="Phone" value={application.phone || 'Not provided'} />
              <Detail label="Base location" value={application.base_location || 'Not provided'} />
              <Detail
                label="Experience"
                value={`${application.years_experience} ${
                  application.years_experience === 1 ? 'year' : 'years'
                }`}
              />
              <Detail label="Languages" value={application.languages.join(', ') || 'None listed'} />
              <Detail
                label="Specialties"
                value={application.specialties.join(', ') || 'None listed'}
              />
            </dl>

            {application.bio ? (
              <div className="mt-5">
                <p className="field-label">Bio</p>
                <p className="text-[12.5px] leading-relaxed whitespace-pre-line text-ink/80">
                  {application.bio}
                </p>
              </div>
            ) : null}

            {application.qualifications ? (
              <div className="mt-4">
                <p className="field-label">Qualifications</p>
                <p className="text-[12.5px] leading-relaxed whitespace-pre-line text-ink/80">
                  {application.qualifications}
                </p>
              </div>
            ) : null}
          </section>

          <section className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-accent" aria-hidden="true" />
              <h2 className="text-[15px] font-extrabold tracking-[-0.03em]">Service areas</h2>
            </div>
            {serviceAreas.length === 0 ? (
              <p className="mt-3 text-[12px] text-muted">No service areas selected.</p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {serviceAreas.map((slug) => (
                  <span
                    key={slug}
                    className="rounded-full bg-canvas px-3 py-1.5 text-[10.5px] font-bold text-ink"
                  >
                    {destinationNames.get(slug) ?? slug}
                  </span>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-accent" aria-hidden="true" />
              <h2 className="text-[15px] font-extrabold tracking-[-0.03em]">
                Identity documents
              </h2>
            </div>
            {documents.length === 0 ? (
              <p className="mt-3 text-[12px] text-muted">No documents uploaded yet.</p>
            ) : (
              <ul className="mt-3 grid gap-2.5">
                {documents.map((document) => (
                  <li
                    key={document.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-line/80 bg-canvas/40 p-3.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface text-accent">
                        <FileText className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-bold">
                          {documentTypeLabel(document.document_type)}
                        </p>
                        <p className="mt-0.5 text-[10.5px] text-muted">
                          {document.status} ·{' '}
                          {new Date(document.uploaded_at).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void openDocument(document.storage_path)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-[10.5px] font-bold text-accent transition hover:bg-lime-soft"
                    >
                      View
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card lg:sticky lg:top-24 sm:p-6">
          <h2 className="text-[15px] font-extrabold tracking-[-0.03em]">Decision</h2>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
            Approval adds the guide role and unlocks the public guide profile. Rejections require a
            note.
          </p>

          <div className="mt-4">
            <label htmlFor="review-notes" className="field-label">
              Reviewer notes
            </label>
            <div className="field-shell">
              <textarea
                id="review-notes"
                value={notes}
                onChange={(event) => {
                  setNotes(event.target.value)
                  if (actionError) setActionError('')
                }}
                rows={5}
                placeholder="Optional for approval, required for rejection."
                className="field-control resize-y"
              />
            </div>
          </div>

          {actionError ? (
            <p role="alert" className="mt-3 rounded-xl bg-clay/10 px-3.5 py-3 text-[12px] text-clay">
              {actionError}
            </p>
          ) : null}

          <div className="mt-4 grid gap-2">
            <button
              type="button"
              onClick={() => handleReview('under_review')}
              disabled={reviewing !== null}
              className="btn btn-light btn-sm w-full disabled:opacity-60"
            >
              {reviewing === 'under_review' ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Saving…
                </>
              ) : (
                'Mark under review'
              )}
            </button>
            <button
              type="button"
              onClick={() => handleReview('approved')}
              disabled={reviewing !== null}
              className="btn btn-dark btn-sm w-full disabled:opacity-60"
            >
              {reviewing === 'approved' ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Approving…
                </>
              ) : (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Approve guide
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleReview('rejected')}
              disabled={reviewing !== null}
              className="btn btn-light btn-sm w-full text-clay disabled:opacity-60"
            >
              {reviewing === 'rejected' ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Rejecting…
                </>
              ) : (
                <>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Reject with notes
                </>
              )}
            </button>
          </div>

          <div className="mt-4 border-t border-line pt-3.5 text-[10.5px] leading-relaxed text-muted">
            <p>
              Submitted{' '}
              {new Date(application.created_at).toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </p>
            {application.verified_at ? (
              <p className="mt-1">
                Last decision{' '}
                {new Date(application.verified_at).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-2xs font-bold tracking-[0.12em] text-muted uppercase">{label}</dt>
      <dd className="mt-1 text-[12.5px] leading-relaxed font-medium">{value}</dd>
    </div>
  )
}
