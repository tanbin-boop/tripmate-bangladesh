import { AlertCircle, ArrowRight, ExternalLink, FileUp, Loader2, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { PortalLoading } from '../../components/RequireRole'
import { useToast } from '../../components/ui/toast'
import { useAuth } from '../../context/auth'
import { useMyGuideProfile } from '../../hooks/useMyGuideProfile'
import { usePageMeta } from '../../hooks/usePageMeta'
import {
  createDocumentUrl,
  documentTypeLabel,
  fetchGuideDocuments,
  resubmitGuideForReview,
  uploadGuideDocument,
  verificationLabel,
  verificationTone,
} from '../../lib/guides'
import type { GuideDocumentType, GuideVerificationDocument } from '../../lib/guides'
import { hasRole } from '../../lib/roles'

const statusCopy = {
  pending: 'Your application is in the queue. Upload at least one identity document if you have not already.',
  under_review: 'An administrator is reviewing your profile and documents.',
  approved: 'You are approved. Your profile is eligible to appear in the marketplace.',
  rejected: 'Your application needs changes. Read the reviewer notes, update your documents, then resubmit.',
  suspended: 'This guide account is suspended. Contact TripMate support for help.',
}

export function GuideVerificationPage() {
  usePageMeta({ title: 'Guide verification', noindex: true })

  const { user, roles } = useAuth()
  const { profile, loading, error, reload } = useMyGuideProfile(user?.id)
  const { notify } = useToast()
  const isAdmin = hasRole(roles, 'admin')

  const [documents, setDocuments] = useState<GuideVerificationDocument[]>([])
  const [documentsLoading, setDocumentsLoading] = useState(true)
  const [documentsError, setDocumentsError] = useState('')
  const [documentType, setDocumentType] = useState<GuideDocumentType>('national_id')
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [resubmitting, setResubmitting] = useState(false)
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!profile) return

    let active = true

    fetchGuideDocuments(profile.id).then((result) => {
      if (!active) return
      setDocuments(result.data)
      setDocumentsError(result.error ?? '')
      setDocumentsLoading(false)
    })

    return () => {
      active = false
    }
  }, [profile])

  if (loading) {
    return <PortalLoading label="Loading verification" />
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl rounded-[1.5rem] bg-clay/10 p-5 text-[13px] leading-relaxed text-clay">
        <AlertCircle className="mb-2 h-5 w-5" aria-hidden="true" />
        {error}
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl rounded-[1.5rem] border border-line bg-surface p-6 shadow-card sm:p-8">
        <h1 className="text-[24px] leading-tight font-extrabold tracking-[-0.04em]">
          Verification needs a guide profile.
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          {isAdmin
            ? 'This admin account has no guide profile. Use the admin portal to review other applications.'
            : 'Create your guide profile before uploading identity documents.'}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          {isAdmin ? (
            <Link to="/admin/guides" className="btn btn-dark btn-sm">
              Review applications
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : (
            <Link to="/guide/apply" className="btn btn-dark btn-sm">
              Start application
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
          <Link to="/guide" className="btn btn-light btn-sm">
            Back to dashboard
          </Link>
        </div>
      </div>
    )
  }

  async function refreshDocuments(guideId: string) {
    const result = await fetchGuideDocuments(guideId)
    setDocuments(result.data)
    setDocumentsError(result.error ?? '')
  }

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile || uploading) return

    if (!file) {
      setActionError('Choose a document first.')
      return
    }

    setActionError('')
    setNotice('')
    setUploading(true)

    try {
      const result = await uploadGuideDocument(user?.id ?? profile.user_id, profile.id, file, documentType)

      if (result.error) {
        setActionError(result.error)
        return
      }

      setFile(null)
      setNotice('Document uploaded. It is private and only visible to you and admins.')
      notify('Verification document uploaded.')
      await refreshDocuments(profile.id)
    } finally {
      setUploading(false)
    }
  }

  async function handleResubmit() {
    if (!profile || resubmitting) return

    setActionError('')
    setNotice('')
    setResubmitting(true)

    try {
      const result = await resubmitGuideForReview(profile.id)
      if (result.error) {
        setActionError(result.error)
        return
      }

      notify('Application resubmitted for review.')
      setNotice('Your application is back in the review queue.')
      reload()
    } finally {
      setResubmitting(false)
    }
  }

  async function openDocument(path: string) {
    setActionError('')
    const result = await createDocumentUrl(path)

    if (result.error || !result.url) {
      setActionError(result.error ?? 'Could not open this document.')
      return
    }

    window.open(result.url, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow text-accent">Verification</span>
          <h1 className="mt-3 text-[clamp(1.8rem,3.5vw,2.7rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
            Proof, kept <span className="serif-accent text-accent">private.</span>
          </h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
            Upload a government ID for manual review. Documents are stored privately and are never
            shown on your public profile.
          </p>
        </div>
        <span
          className={`inline-flex w-fit rounded-full px-3 py-1.5 text-2xs font-bold tracking-[0.12em] uppercase ${verificationTone(profile.verification_status)}`}
        >
          {verificationLabel(profile.verification_status)}
        </span>
      </div>

      <div className="mt-6 rounded-[1.5rem] bg-forest p-5 text-cream shadow-soft sm:p-6">
        <span className="eyebrow text-lime">Current status</span>
        <p className="mt-3 text-[13.5px] leading-relaxed text-cream/75">
          {statusCopy[profile.verification_status]}
        </p>
        {profile.verification_notes ? (
          <p className="mt-3 rounded-xl bg-white/10 px-3.5 py-3 text-[12px] leading-relaxed text-cream/80">
            <span className="font-bold text-cream">Reviewer notes:</span>{' '}
            {profile.verification_notes}
          </p>
        ) : null}
        {profile.verification_status === 'rejected' ? (
          <button
            type="button"
            onClick={handleResubmit}
            disabled={resubmitting}
            className="btn btn-lime btn-sm mt-4 disabled:opacity-70"
          >
            {resubmitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Resubmitting…
              </>
            ) : (
              'Resubmit for review'
            )}
          </button>
        ) : null}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <form
          onSubmit={handleUpload}
          className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6"
        >
          <div className="flex items-center gap-2">
            <FileUp className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2 className="text-[15px] font-extrabold tracking-[-0.03em]">Upload a document</h2>
          </div>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
            JPG, PNG, WebP, or PDF up to 5 MB. One clear document is enough to start.
          </p>

          <div className="mt-4">
            <label htmlFor="doc-type" className="field-label">
              Document type
            </label>
            <div className="field-shell">
              <select
                id="doc-type"
                value={documentType}
                onChange={(event) => setDocumentType(event.target.value as GuideDocumentType)}
                className="field-control"
              >
                <option value="national_id">National ID</option>
                <option value="passport">Passport</option>
                <option value="driving_license">Driving licence</option>
                <option value="other">Other document</option>
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="doc-file" className="field-label">
              File
            </label>
            <input
              id="doc-file"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null)
                event.currentTarget.value = ''
              }}
              className="block w-full rounded-xl border border-line bg-canvas/50 px-3 py-2.5 text-[12px] file:mr-3 file:rounded-full file:border-0 file:bg-surface file:px-3 file:py-1.5 file:text-[11px] file:font-bold file:text-ink"
            />
            {file ? <p className="mt-1 truncate text-[10.5px] text-muted">{file.name}</p> : null}
          </div>

          {actionError ? (
            <p role="alert" className="mt-4 rounded-xl bg-clay/10 px-3.5 py-3 text-[12px] text-clay">
              {actionError}
            </p>
          ) : null}
          {notice ? (
            <p role="status" className="mt-4 rounded-xl bg-lime-soft px-3.5 py-3 text-[12px] text-brand">
              {notice}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={uploading}
            className="btn btn-dark btn-sm mt-4 w-full disabled:opacity-70"
          >
            {uploading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Uploading…
              </>
            ) : (
              'Upload document'
            )}
          </button>
        </form>

        <div className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-card sm:p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2 className="text-[15px] font-extrabold tracking-[-0.03em]">Uploaded documents</h2>
          </div>

          {documentsLoading ? (
            <p className="mt-4 text-[12px] text-muted">Loading documents…</p>
          ) : documentsError ? (
            <p className="mt-4 text-[12px] text-clay">{documentsError}</p>
          ) : documents.length === 0 ? (
            <p className="mt-4 text-[12px] leading-relaxed text-muted">
              No documents uploaded yet.
            </p>
          ) : (
            <ul className="mt-4 grid gap-2.5">
              {documents.map((document) => (
                <li
                  key={document.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-line/80 bg-canvas/40 p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-bold">
                      {documentTypeLabel(document.document_type)}
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-muted">
                      Uploaded{' '}
                      {new Date(document.uploaded_at).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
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
        </div>
      </div>
    </div>
  )
}
