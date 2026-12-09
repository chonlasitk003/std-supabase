export const MAX_IMAGE_BYTES = 800 * 1024 // 800 KB

export interface CompressedImageFileResult {
  file: File
  originalBytes: number
  finalBytes: number
  wasCompressed: boolean
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('ไฟล์รูปภาพไม่ถูกต้องหรือไม่รองรับ'))
    img.src = src
  })
}

function renderScaledJpegBlob(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number,
): Promise<Blob> {
  const scale = Math.min(1, maxDimension / Math.max(img.width, img.height))
  const width = Math.max(1, Math.round(img.width * scale))
  const height = Math.max(1, Math.round(img.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('เบราว์เซอร์ไม่รองรับ Canvas สำหรับย่อขนาดรูปภาพ')
  }

  // Fill white background so transparent PNGs convert cleanly to JPEG.
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(img, 0, 0, width, height)

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob)
        } else {
          reject(new Error('ไม่สามารถแปลงรูปภาพได้'))
        }
      },
      'image/jpeg',
      quality,
    )
  })
}

/**
 * Formats byte count into a human-readable KB string.
 */
export function formatBytesToKB(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`
}

/**
 * Compresses an image File so its size is guaranteed to be <= maxBytes (default 800 KB)
 * before uploading to Supabase Storage.
 */
export async function compressImageFile(
  file: File,
  maxBytes: number = MAX_IMAGE_BYTES,
): Promise<CompressedImageFileResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('กรุณาเลือกไฟล์รูปภาพเท่านั้น (เช่น JPG, PNG, WebP)')
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  if (file.size <= maxBytes && allowedTypes.includes(file.type)) {
    return {
      file,
      originalBytes: file.size,
      finalBytes: file.size,
      wasCompressed: false,
    }
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await loadImageElement(objectUrl)
    const dimensionSteps = [1600, 1280, 960, 720, 540, 400, 300]
    const qualitySteps = [0.88, 0.78, 0.68, 0.58, 0.45, 0.35]
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'student'

    for (const maxDim of dimensionSteps) {
      for (const quality of qualitySteps) {
        const blob = await renderScaledJpegBlob(img, maxDim, quality)
        if (blob.size <= maxBytes) {
          const compressedFile = new File([blob], `${baseName}.jpg`, {
            type: 'image/jpeg',
            lastModified: Date.now(),
          })
          return {
            file: compressedFile,
            originalBytes: file.size,
            finalBytes: compressedFile.size,
            wasCompressed: true,
          }
        }
      }
    }

    throw new Error('ไม่สามารถลดขนาดรูปภาพให้ต่ำกว่า 800 KB ได้ กรุณาเลือกรูปอื่น')
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
