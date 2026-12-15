import { describe, expect, it } from 'vitest'
import { avatarStoragePath, validateAvatarFile } from './avatar'

function fakeFile(type: string, size: number) {
  return { type, size } as File
}

describe('validateAvatarFile', () => {
  it('accepts JPG, PNG, and WebP under 5 MB', () => {
    expect(validateAvatarFile(fakeFile('image/jpeg', 1024))).toBeNull()
    expect(validateAvatarFile(fakeFile('image/png', 1024))).toBeNull()
    expect(validateAvatarFile(fakeFile('image/webp', 5 * 1024 * 1024))).toBeNull()
  })

  it('rejects a file just over 5 MB', () => {
    expect(validateAvatarFile(fakeFile('image/jpeg', 5 * 1024 * 1024 + 1))).not.toBeNull()
  })

  it('rejects non-JPG/PNG/WebP images such as gif and svg', () => {
    expect(validateAvatarFile(fakeFile('image/gif', 1024))).not.toBeNull()
    expect(validateAvatarFile(fakeFile('image/svg+xml', 1024))).not.toBeNull()
  })

  it('rejects a non-image file', () => {
    expect(validateAvatarFile(fakeFile('application/pdf', 1024))).not.toBeNull()
  })
})

describe('avatarStoragePath', () => {
  const base = 'https://demo.supabase.co/storage/v1/object/public/guide-photos/'

  it('extracts the object path for our bucket and owner', () => {
    expect(avatarStoragePath(`${base}abc/avatar-1.jpg`, 'abc')).toBe('abc/avatar-1.jpg')
  })

  it('returns null for an empty or foreign URL', () => {
    expect(avatarStoragePath(null, 'abc')).toBeNull()
    expect(avatarStoragePath('', 'abc')).toBeNull()
    expect(avatarStoragePath('https://example.com/face.jpg', 'abc')).toBeNull()
  })

  it("returns null for another user's file in our bucket", () => {
    expect(avatarStoragePath(`${base}other/avatar-1.jpg`, 'abc')).toBeNull()
  })

  it('returns null when a foreign URL merely contains the bucket marker', () => {
    expect(
      avatarStoragePath('https://cdn.example.com/guide-photos/abc/avatar-1.jpg', 'abc'),
    ).toBeNull()
  })
})
