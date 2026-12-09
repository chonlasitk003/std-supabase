import { supabase } from './supabase'

export const STUDENT_IMAGES_BUCKET = 'student-images'

function getFileExtension(file: File): string {
  switch (file.type) {
    case 'image/png':
      return 'png'
    case 'image/webp':
      return 'webp'
    case 'image/gif':
      return 'gif'
    default:
      return 'jpg'
  }
}

/**
 * Extracts the storage object path from a Supabase public Storage URL for student-images.
 */
export function extractStoragePathFromUrl(
  imageUrl: string | null,
): string | null {
  if (!imageUrl || imageUrl.startsWith('data:')) return null
  const marker = `/storage/v1/object/public/${STUDENT_IMAGES_BUCKET}/`
  const markerIndex = imageUrl.indexOf(marker)
  if (markerIndex === -1) return null

  const rawPath = imageUrl.slice(markerIndex + marker.length).split('?')[0]
  if (!rawPath) return null
  try {
    return decodeURIComponent(rawPath)
  } catch {
    return rawPath
  }
}

/**
 * Uploads a compressed student image file to Supabase Storage and returns its public URL.
 */
export async function uploadStudentImage(
  sid: number,
  file: File,
): Promise<string> {
  const ext = getFileExtension(file)
  const filePath = `students/${sid}-${Date.now()}.${ext}`

  const { error } = await supabase.storage
    .from(STUDENT_IMAGES_BUCKET)
    .upload(filePath, file, {
      contentType: file.type,
      cacheControl: '3600',
      upsert: false,
    })

  if (error) {
    throw new Error(`อัปโหลดรูปภาพไม่สำเร็จ: ${error.message}`)
  }

  const { data } = supabase.storage
    .from(STUDENT_IMAGES_BUCKET)
    .getPublicUrl(filePath)

  return data.publicUrl
}

/**
 * Removes an existing student image from Supabase Storage if the URL belongs to our bucket.
 */
export async function removeStudentImageByUrl(
  imageUrl: string | null,
): Promise<void> {
  const path = extractStoragePathFromUrl(imageUrl)
  if (!path) return

  const { error } = await supabase.storage
    .from(STUDENT_IMAGES_BUCKET)
    .remove([path])

  if (error) {
    console.warn('Failed to remove old student image from storage:', error.message)
  }
}
