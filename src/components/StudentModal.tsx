import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { ImagePlus, Loader2, Trash2, X } from 'lucide-react'
import { compressImageFile, formatBytesToKB } from '../lib/imageCompression'
import type { StudentRow } from '../types/database'

export interface StudentFormValues {
  sid: number
  sname: string
  phone: string | null
  newImageFile: File | null
  removeImage: boolean
}

interface StudentModalProps {
  mode: 'create' | 'edit'
  initialStudent: StudentRow | null
  isSaving: boolean
  onClose: () => void
  onSubmit: (values: StudentFormValues) => Promise<void>
}

const MIN_STUDENT_SID = 10_000_000_000
const MAX_STUDENT_SID = 99_999_999_999

/**
 * Modal form for creating a new student record or editing an existing one.
 * Mount conditionally so initial state is derived cleanly from props.
 */
export function StudentModal({
  mode,
  initialStudent,
  isSaving,
  onClose,
  onSubmit,
}: StudentModalProps) {
  const [sidInput, setSidInput] = useState(() =>
    mode === 'edit' && initialStudent ? String(initialStudent.sid) : '',
  )
  const [sname, setSname] = useState(() =>
    mode === 'edit' && initialStudent ? (initialStudent.sname ?? '') : '',
  )
  const [phone, setPhone] = useState(() =>
    mode === 'edit' && initialStudent ? (initialStudent.phone ?? '') : '',
  )
  const [newImageFile, setNewImageFile] = useState<File | null>(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null)
  const [imageSizeSummary, setImageSizeSummary] = useState<string | null>(() => {
    if (mode === 'edit' && initialStudent?.image) {
      return 'รูปภาพปัจจุบันจาก Supabase Storage'
    }
    return null
  })
  const [isCompressing, setIsCompressing] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl)
      }
    }
  }, [localPreviewUrl])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving && !isCompressing) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isSaving, isCompressing, onClose])

  const isLegacyShortSid =
    mode === 'edit' &&
    initialStudent !== null &&
    initialStudent.sid < MIN_STUDENT_SID

  const activePreviewUrl =
    localPreviewUrl ??
    (!removeImage && mode === 'edit' ? (initialStudent?.image ?? null) : null)

  const handleImageChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setValidationError(null)
    setIsCompressing(true)
    try {
      const result = await compressImageFile(file)
      const nextPreviewUrl = URL.createObjectURL(result.file)
      setNewImageFile(result.file)
      setRemoveImage(false)
      setLocalPreviewUrl(nextPreviewUrl)
      setImageSizeSummary(
        result.wasCompressed
          ? `ลดขนาดแล้ว: ${formatBytesToKB(result.originalBytes)} → ${formatBytesToKB(result.finalBytes)}`
          : `ขนาดไฟล์: ${formatBytesToKB(result.finalBytes)} (ไม่เกิน 800 KB)`,
      )
    } catch (error) {
      setValidationError(
        error instanceof Error ? error.message : 'ไม่สามารถประมวลผลรูปภาพได้',
      )
    } finally {
      setIsCompressing(false)
    }
  }

  const handleRemoveImage = () => {
    setNewImageFile(null)
    setRemoveImage(true)
    setLocalPreviewUrl(null)
    setImageSizeSummary(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isCompressing) return

    const trimmedSid = sidInput.trim()
    const trimmedName = sname.trim()
    const trimmedPhone = phone.trim()

    if (!/^\d{11}$/.test(trimmedSid)) {
      setValidationError(
        'กรุณากรอกรหัสนักศึกษา (sid) เป็นตัวเลข 11 หลัก (เช่น 69319010003)',
      )
      return
    }

    const numericSid = Number(trimmedSid)
    if (
      !Number.isSafeInteger(numericSid) ||
      numericSid < MIN_STUDENT_SID ||
      numericSid > MAX_STUDENT_SID
    ) {
      setValidationError(
        'รหัสนักศึกษาต้องเป็นตัวเลข 11 หลัก และไม่ขึ้นต้นด้วย 0 (เช่น 69319010003)',
      )
      return
    }

    if (!trimmedName) {
      setValidationError('กรุณากรอกชื่อนักเรียน')
      return
    }

    setValidationError(null)
    await onSubmit({
      sid: numericSid,
      sname: trimmedName,
      phone: trimmedPhone ? trimmedPhone : null,
      newImageFile,
      removeImage,
    })
  }

  const isBusy = isSaving || isCompressing

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-modal-title"
      onClick={() => {
        if (!isBusy) onClose()
      }}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2
              id="student-modal-title"
              className="text-lg font-semibold text-slate-900"
            >
              {mode === 'create' ? 'เพิ่มข้อมูลนักเรียน' : 'แก้ไขข้อมูลนักเรียน'}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {mode === 'create'
                ? 'กรอกข้อมูลเพื่อบันทึกลงตาราง public.student'
                : `กำลังแก้ไขข้อมูลรหัส ${initialStudent?.sid}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="student-sid"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              รหัสนักศึกษา 11 หลัก (sid) <span className="text-rose-500">*</span>
            </label>
            <input
              id="student-sid"
              type="text"
              inputMode="numeric"
              maxLength={11}
              value={sidInput}
              onChange={(event) =>
                setSidInput(event.target.value.replace(/\D/g, '').slice(0, 11))
              }
              placeholder="เช่น 69319010003"
              autoFocus={mode === 'create'}
              disabled={isSaving}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-50"
            />
            <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
              <span>กรอกตัวเลข 11 หลัก</span>
              <span className="font-mono">{sidInput.length}/11</span>
            </div>
            {isLegacyShortSid && (
              <p className="mt-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">
                รหัสเดิมมีไม่ครบ 11 หลัก หากต้องการบันทึกการแก้ไข กรุณาปรับรหัสเป็นตัวเลข 11 หลักด้วย
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="student-sname"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              ชื่อ-นามสกุล (sname) <span className="text-rose-500">*</span>
            </label>
            <input
              id="student-sname"
              type="text"
              value={sname}
              onChange={(event) => setSname(event.target.value)}
              placeholder="เช่น สมชาย ใจดี"
              autoFocus={mode === 'edit'}
              disabled={isSaving}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-50"
            />
          </div>

          <div>
            <label
              htmlFor="student-phone"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              เบอร์โทรศัพท์ (phone)
            </label>
            <input
              id="student-phone"
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="เช่น 0812345678"
              disabled={isSaving}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-50"
            />
          </div>

          <div>
            <label
              htmlFor="student-image"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              รูปภาพนักเรียน (Supabase Storage){' '}
              <span className="font-normal text-slate-400">
                (ย่ออัตโนมัติไม่เกิน 800 KB)
              </span>
            </label>
            <input
              ref={fileInputRef}
              id="student-image"
              type="file"
              accept="image/*"
              onChange={(event) => void handleImageChange(event)}
              disabled={isBusy}
              className="hidden"
            />

            {activePreviewUrl ? (
              <div className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <img
                  src={activePreviewUrl}
                  alt="ตัวอย่างรูปนักเรียน"
                  className="h-16 w-16 shrink-0 rounded-lg border border-slate-200 bg-white object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-slate-700">
                    {newImageFile
                      ? 'พร้อมอัปโหลดไป Supabase Storage'
                      : 'จัดเก็บใน Supabase Storage'}
                  </p>
                  {imageSizeSummary && (
                    <p className="mt-0.5 truncate text-xs text-emerald-700">
                      {imageSizeSummary}
                    </p>
                  )}
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isBusy}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
                    >
                      เปลี่ยนรูป
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      disabled={isBusy}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>ลบรูป</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isBusy}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-4 text-sm text-slate-600 transition hover:border-emerald-400 hover:bg-emerald-50/40 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isCompressing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                    <span>กำลังลดขนาดรูปภาพ...</span>
                  </>
                ) : (
                  <>
                    <ImagePlus className="h-4 w-4" />
                    <span>คลิกเพื่อเลือกรูปภาพ (JPG, PNG, WebP)</span>
                  </>
                )}
              </button>
            )}
          </div>

          {validationError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {validationError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isBusy}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving
                ? 'กำลังอัปโหลดและบันทึก...'
                : isCompressing
                  ? 'กำลังย่อรูป...'
                  : mode === 'create'
                    ? 'เพิ่มนักเรียน'
                    : 'บันทึกการแก้ไข'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
