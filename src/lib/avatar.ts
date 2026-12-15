import { supabase } from './supabase'

const MAX_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const BUCKET = 'guide-photos'

export function validateAvatarFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return 'Choose a JPG, PNG, or WebP image.'
  }
  if (file.size > MAX_BYTES) {
    return 'Images must be 5 MB or smaller.'
  }
  return null
}

export function avatarStoragePath(url: string | null | undefined): string | null {
  if (!url) return null
  const marker = `/${BUCKET}/`
  const index = url.indexOf(marker)
  if (index === -1) return null
  return url.slice(index + marker.length) || null
}

export async function uploadAvatar(userId: string, file: File) {
  const error = validateAvatarFile(file)
  if (error) return { url: null, error }

  const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const path = `${userId}/avatar-${Date.now()}.${extension}`
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { cacheControl: '3600', upsert: false })

  if (uploadError) {
    return { url: null, error: 'Could not upload this image. Try again.' }
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
  return { url: data.publicUrl, error: null }
}

export async function removeAvatar(_userId: string, url: string | null | undefined) {
  const path = avatarStoragePath(url)
  if (!path) return
  await supabase.storage.from(BUCKET).remove([path])
}
