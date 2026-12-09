import { useEffect } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import type { StudentRow } from '../types/database'

interface DeleteConfirmModalProps {
  student: StudentRow | null
  isDeleting: boolean
  onCancel: () => void
  onConfirm: () => Promise<void>
}

/**
 * Confirmation dialog before permanently deleting a student row.
 */
export function DeleteConfirmModal({
  student,
  isDeleting,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  useEffect(() => {
    if (!student) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isDeleting) {
        onCancel()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [student, isDeleting, onCancel])

  if (!student) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      onClick={() => {
        if (!isDeleting) onCancel()
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <h2
                id="delete-modal-title"
                className="text-lg font-semibold text-slate-900"
              >
                ยืนยันการลบข้อมูล
              </h2>
              <button
                type="button"
                onClick={onCancel}
                disabled={isDeleting}
                className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
                aria-label="ปิดหน้าต่าง"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              คุณต้องการลบข้อมูลนักเรียน{' '}
              <span className="font-semibold text-slate-900">
                {student.sname || '(ไม่ระบุชื่อ)'}
              </span>{' '}
              (รหัส <span className="font-mono font-medium">{student.sid}</span>) ใช่หรือไม่?
              การดำเนินการนี้ไม่สามารถย้อนกลับได้
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={() => void onConfirm()}
            disabled={isDeleting}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isDeleting ? 'กำลังลบ...' : 'ลบข้อมูล'}
          </button>
        </div>
      </div>
    </div>
  )
}
