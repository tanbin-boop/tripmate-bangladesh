import { supabase } from './supabase'

export type GuideVerificationStatus =
  | 'pending'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'suspended'

export type GuideDocumentType = 'national_id' | 'passport' | 'driving_license' | 'other'

export type GuideProfile = {
  id: string
  user_id: string
  display_name: string
  full_name: string
  phone: string | null
  bio: string | null
  base_location: string | null
  languages: string[]
  specialties: string[]
  years_experience: number
  qualifications: string | null
  profile_photo_url: string | null
  cover_photo_url: string | null
  verification_status: GuideVerificationStatus
  verification_notes: string | null
  verified_at: string | null
  verified_by: string | null
  is_active: boolean
  is_hidden: boolean
  profile_views: number
  created_at: string
  updated_at: string
}

export type GuideVerificationDocument = {
  id: string
  guide_id: string
  document_type: GuideDocumentType
  storage_path: string
  status: 'pending' | 'approved' | 'rejected'
  notes: string | null
  uploaded_at: string
  reviewed_at: string | null
  reviewed_by: string | null
}

export type GuideNotification = {
  id: string
  user_id: string
  type: 'booking_request' | 'booking_update' | 'verification' | 'system'
  title: string
  body: string | null
  link: string | null
  read_at: string | null
  created_at: string
}

export type GuideProfilePayload = {
  displayName: string
  fullName: string
  phone: string
  bio: string
  baseLocation: string
  languages: string[]
  specialties: string[]
  yearsExperience: number
  qualifications: string
  profilePhotoUrl: string
  coverPhotoUrl: string
  serviceAreas: string[]
}

export type GuideApplicationFilter = 'open' | 'approved' | 'rejected' | 'all'

export function verificationLabel(status: GuideVerificationStatus) {
  if (status === 'approved') return 'Approved'
  if (status === 'rejected') return 'Needs changes'
  if (status === 'under_review') return 'Under review'
  if (status === 'suspended') return 'Suspended'
  return 'Pending review'
}

export function verificationTone(status: GuideVerificationStatus) {
  if (status === 'approved') return 'bg-forest text-lime'
  if (status === 'rejected' || status === 'suspended') return 'bg-clay/10 text-clay'
  if (status === 'under_review') return 'bg-lime-soft text-forest'
  return 'bg-sand/60 text-ink'
}

export function documentTypeLabel(type: GuideDocumentType) {
  if (type === 'national_id') return 'National ID'
  if (type === 'passport') return 'Passport'
  if (type === 'driving_license') return 'Driving licence'
  return 'Other document'
}

export function parseList(value: string) {
  const seen = new Set<string>()

  for (const item of value.split(',')) {
    const trimmed = item.trim()
    if (trimmed) seen.add(trimmed)
  }

  return [...seen].slice(0, 12)
}

export function formatList(items: string[]) {
  return items.join(', ')
}

export async function fetchMyGuideProfile(userId: string) {
  const { data, error } = await supabase
    .from('guide_profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) {
    return { data: null, error: 'Could not load your guide profile.' }
  }

  return { data: data as GuideProfile | null, error: null }
}

export async function fetchGuideProfileById(guideId: string) {
  const { data, error } = await supabase
    .from('guide_profiles')
    .select('*')
    .eq('id', guideId)
    .maybeSingle()

  if (error) {
    return { data: null, error: 'Could not load this guide application.' }
  }

  return { data: data as GuideProfile | null, error: null }
}

export async function saveGuideProfile(payload: GuideProfilePayload) {
  const { data, error } = await supabase.rpc('save_guide_profile', {
    p_display_name: payload.displayName,
    p_full_name: payload.fullName,
    p_phone: payload.phone,
    p_bio: payload.bio,
    p_base_location: payload.baseLocation,
    p_languages: payload.languages,
    p_specialties: payload.specialties,
    p_years_experience: payload.yearsExperience,
    p_qualifications: payload.qualifications,
    p_profile_photo_url: payload.profilePhotoUrl,
    p_cover_photo_url: payload.coverPhotoUrl,
    p_service_areas: payload.serviceAreas,
  })

  if (error) {
    return { error: 'Could not save your guide profile. Please try again.' }
  }

  return { guideId: data as string, error: null }
}

export async function fetchGuideServiceAreas(guideId: string) {
  const { data, error } = await supabase
    .from('guide_service_areas')
    .select('destination_slug')
    .eq('guide_id', guideId)

  if (error) {
    return { data: [] as string[], error: 'Could not load your service areas.' }
  }

  return {
    data: (data as Array<{ destination_slug: string }>).map((row) => row.destination_slug),
    error: null,
  }
}

export async function joinGuideRole(userId: string) {
  const { error } = await supabase.from('user_roles').insert({ user_id: userId, role: 'guide' })

  if (error && error.code !== '23505') {
    return { error: 'Could not enable guide access for this account.' }
  }

  return { error: null }
}

export async function uploadGuidePhoto(
  userId: string,
  file: File,
  kind: 'profile' | 'cover',
) {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
  if (!allowedTypes.includes(file.type)) {
    return {
      url: null,
      error:
        file.type === 'image/heic' || file.type === 'image/heif'
          ? 'HEIC photos aren’t supported yet — please convert to JPG first.'
          : 'Choose a JPG, PNG, or WebP image.',
    }
  }
  if (file.size > 5 * 1024 * 1024) {
    return { url: null, error: 'Images must be 5 MB or smaller.' }
  }

  const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const path = `${userId}/${kind}-${Date.now()}.${extension}`
  const { error } = await supabase.storage
    .from('guide-photos')
    .upload(path, file, { cacheControl: '3600', upsert: false })

  if (error) {
    const unsupported = /mime|content-type|invalid/i.test(error.message ?? '')
    return {
      url: null,
      error: unsupported
        ? 'This image type isn’t supported. Use JPG, PNG, or WebP.'
        : 'Could not upload this image. Try again.',
    }
  }

  const { data } = supabase.storage.from('guide-photos').getPublicUrl(path)
  return { url: data.publicUrl, error: null }
}

export async function uploadGuideDocument(
  userId: string,
  guideId: string,
  file: File,
  documentType: GuideDocumentType,
) {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']

  if (!allowedTypes.includes(file.type)) {
    return { data: null, error: 'Choose a JPG, PNG, WebP, or PDF file.' }
  }
  if (file.size > 5 * 1024 * 1024) {
    return { data: null, error: 'Documents must be 5 MB or smaller.' }
  }

  const extension = file.name.split('.').pop()?.toLowerCase() || 'pdf'
  const path = `${userId}/${guideId}/${documentType}-${Date.now()}.${extension}`
  const { error: uploadError } = await supabase.storage
    .from('guide-documents')
    .upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type })

  if (uploadError) {
    return { data: null, error: 'Could not upload this document. Try again.' }
  }

  const { data, error } = await supabase
    .from('guide_verification_documents')
    .insert({ guide_id: guideId, document_type: documentType, storage_path: path })
    .select('*')
    .single()

  if (error || !data) {
    await supabase.storage.from('guide-documents').remove([path])
    return { data: null, error: 'Could not save this document. Try again.' }
  }

  return { data: data as GuideVerificationDocument, error: null }
}

export async function fetchGuideDocuments(guideId: string) {
  const { data, error } = await supabase
    .from('guide_verification_documents')
    .select('*')
    .eq('guide_id', guideId)
    .order('uploaded_at', { ascending: false })

  if (error) {
    return { data: [] as GuideVerificationDocument[], error: 'Could not load documents.' }
  }

  return { data: data as GuideVerificationDocument[], error: null }
}

export async function createDocumentUrl(path: string) {
  const { data, error } = await supabase.storage.from('guide-documents').createSignedUrl(path, 600)

  if (error || !data?.signedUrl) {
    return { url: null, error: 'Could not open this document.' }
  }

  return { url: data.signedUrl, error: null }
}

export async function resubmitGuideForReview(guideId: string) {
  const { error } = await supabase
    .from('guide_profiles')
    .update({ verification_status: 'pending' })
    .eq('id', guideId)

  if (error) {
    return { error: 'Could not resubmit your application. Please try again.' }
  }

  return { error: null }
}

export async function fetchGuideNotifications(userId: string, limit = 5) {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    return { data: [] as GuideNotification[], error: 'Could not load notifications.' }
  }

  return { data: data as GuideNotification[], error: null }
}

export async function markNotificationRead(id: string) {
  await supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id)
}

export async function fetchGuideApplications(filter: GuideApplicationFilter) {
  let query = supabase.from('guide_profiles').select('*').order('created_at', { ascending: false })

  if (filter === 'open') {
    query = query.in('verification_status', ['pending', 'under_review'])
  } else if (filter !== 'all') {
    query = query.eq('verification_status', filter)
  }

  const { data, error } = await query

  if (error) {
    return { data: [] as GuideProfile[], error: 'Could not load guide applications.' }
  }

  return { data: data as GuideProfile[], error: null }
}

export async function reviewGuideApplication(
  guideId: string,
  decision: 'approved' | 'rejected' | 'under_review',
  notes: string,
) {
  const { error } = await supabase.rpc('admin_review_guide', {
    target_guide: guideId,
    decision,
    p_notes: notes,
  })

  if (error) {
    return { error: 'Could not save this review. Please try again.' }
  }

  return { error: null }
}
