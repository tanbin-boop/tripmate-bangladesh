import { Bookmark, BookmarkCheck, Heart } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../../context/auth'
import { useAuthModal } from '../../context/auth-modal'
import { useSavedDestinations } from '../../context/saved-destinations'
import { useToast } from '../ui/toast'
import { useLanguage } from '../../context/language'

type SaveDestinationButtonProps = {
  destinationId: string
  destinationName: string
  appearance?: 'icon' | 'light' | 'dark'
  className?: string
}

export function SaveDestinationButton({
  destinationId,
  destinationName,
  appearance = 'light',
  className = '',
}: SaveDestinationButtonProps) {
  const { t } = useLanguage()
  const { user } = useAuth()
  const { openAuth } = useAuthModal()
  const { isSaved, toggleSaved, loading } = useSavedDestinations()
  const { notify } = useToast()
  const [pending, setPending] = useState(false)

  const saved = isSaved(destinationId)
  const disabled = pending || loading

  async function handleClick() {
    if (!user) {
      openAuth('signup')
      return
    }

    if (!destinationId) {
      notify(t('sv.unavailable'))
      return
    }

    if (disabled) return

    setPending(true)
    const result = await toggleSaved(destinationId)
    setPending(false)

    if (result.error) {
      notify(result.error)
      return
    }

    notify(
      result.saved
        ? t('sv.savedTpl').replace('{name}', destinationName)
        : t('sv.removedTpl').replace('{name}', destinationName),
    )
  }

  if (appearance === 'icon') {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled}
        aria-pressed={saved}
        aria-label={saved ? t('sv.removeAriaTpl').replace('{name}', destinationName) : t('sv.saveAriaTpl').replace('{name}', destinationName)}
        title={saved ? t('sv.saved') : t('sv.saveDestination')}
        className={`grid h-10 w-10 place-items-center rounded-full shadow-sm ring-1 backdrop-blur-sm transition duration-200 disabled:cursor-wait disabled:opacity-70 ${
          saved
            ? 'bg-forest text-lime ring-forest/20'
            : 'bg-surface/92 text-ink ring-line/70 hover:bg-surface hover:text-accent'
        } ${className}`}
      >
        <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
      </button>
    )
  }

  const Icon = saved ? BookmarkCheck : Bookmark
  const tone =
    appearance === 'dark'
      ? 'btn-ghost-light'
      : 'bg-surface text-ink ring-1 ring-line hover:bg-canvas hover:ring-forest/20'

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      aria-pressed={saved}
      className={`btn btn-sm ${tone} disabled:cursor-wait disabled:opacity-70 ${className}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {pending ? t('trip.saving') : saved ? t('sv.saved') : t('sv.saveDestination')}
    </button>
  )
}
