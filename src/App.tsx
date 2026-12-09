import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  CheckCircle2,
  Database,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react'
import { AuthPage } from './components/AuthPage'
import { DeleteConfirmModal } from './components/DeleteConfirmModal'
import { StudentIdCard } from './components/StudentIdCard'
import { StudentModal, type StudentFormValues } from './components/StudentModal'
import {
  StudentTable,
  type SortDirection,
  type SortField,
} from './components/StudentTable'
import {
  removeStudentImageByUrl,
  uploadStudentImage,
} from './lib/studentStorage'
import { supabase } from './lib/supabase'
import type { StudentRow } from './types/database'

interface ToastState {
  type: 'success' | 'error'
  message: string
}

async function queryStudents(
  sortField: SortField,
  sortDirection: SortDirection,
) {
  return supabase
    .from('student')
    .select('sid, sname, phone, image, created_at')
    .order(sortField, { ascending: sortDirection === 'asc' })
}

function formatSaveError(
  error: { code?: string; message: string },
  sid: number,
): string {
  if (error.code === '23505') {
    return `รหัสนักศึกษา ${sid} มีอยู่ในระบบแล้ว`
  }
  if (error.code === '23514') {
    return 'รหัสนักศึกษาต้องเป็นตัวเลข 11 หลัก (10000000000 - 99999999999)'
  }
  return error.message
}

export function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authChecking, setAuthChecking] = useState(true)
  const [isSigningOut, setIsSigningOut] = useState(false)

  const [students, setStudents] = useState<StudentRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortField, setSortField] = useState<SortField>('sid')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')

  const [modalOpen, setModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create')
  const [selectedStudent, setSelectedStudent] = useState<StudentRow | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const [studentToDelete, setStudentToDelete] = useState<StudentRow | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [studentToPrint, setStudentToPrint] = useState<StudentRow | null>(null)
  const printAreaRef = useRef<HTMLDivElement | null>(null)

  const [toast, setToast] = useState<ToastState | null>(null)

  const showToast = useCallback((type: ToastState['type'], message: string) => {
    setToast({ type, message })
  }, [])

  useEffect(() => {
    let mounted = true

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return
      setSession(nextSession)
      setAuthChecking(false)
      if (nextSession) {
        setIsLoading(true)
      } else {
        setStudents([])
        setErrorMessage(null)
        setModalOpen(false)
        setSelectedStudent(null)
        setStudentToDelete(null)
        setStudentToPrint(null)
      }
    })

    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setSession(data.session)
      setAuthChecking(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (!studentToPrint) return

    let cancelled = false
    const handleAfterPrint = () => {
      setStudentToPrint(null)
    }
    window.addEventListener('afterprint', handleAfterPrint)

    const triggerPrintWhenImagesReady = async () => {
      const images = Array.from(
        printAreaRef.current?.querySelectorAll('img') ?? [],
      )
      await Promise.all(
        images.map((img) => {
          if (img.complete) return Promise.resolve()
          return new Promise<void>((resolve) => {
            img.addEventListener('load', () => resolve(), { once: true })
            img.addEventListener('error', () => resolve(), { once: true })
          })
        }),
      )
      if (!cancelled) {
        window.setTimeout(() => {
          if (!cancelled) window.print()
        }, 50)
      }
    }

    void triggerPrintWhenImagesReady()

    return () => {
      cancelled = true
      window.removeEventListener('afterprint', handleAfterPrint)
    }
  }, [studentToPrint])

  const reloadStudents = useCallback(
    async (
      field: SortField = sortField,
      direction: SortDirection = sortDirection,
    ) => {
      if (!session) return
      setIsLoading(true)
      setErrorMessage(null)

      const { data, error } = await queryStudents(field, direction)
      if (error) {
        setErrorMessage(error.message)
        setIsLoading(false)
        return
      }

      setStudents(data ?? [])
      setIsLoading(false)
    },
    [session, sortField, sortDirection],
  )

  useEffect(() => {
    if (!session) return
    let active = true
    void queryStudents(sortField, sortDirection).then(({ data, error }) => {
      if (!active) return
      if (error) {
        setErrorMessage(error.message)
      } else {
        setErrorMessage(null)
        setStudents(data ?? [])
      }
      setIsLoading(false)
    })
    return () => {
      active = false
    }
  }, [session, sortField, sortDirection])

  const filteredStudents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return students
    return students.filter((student) => {
      const sidMatch = String(student.sid).includes(query)
      const nameMatch = (student.sname ?? '').toLowerCase().includes(query)
      const phoneMatch = (student.phone ?? '').toLowerCase().includes(query)
      return sidMatch || nameMatch || phoneMatch
    })
  }, [students, searchQuery])

  const handleSort = (field: SortField) => {
    const nextDirection: SortDirection =
      sortField === field && sortDirection === 'asc' ? 'desc' : 'asc'
    setIsLoading(true)
    setSortField(field)
    setSortDirection(nextDirection)
  }

  const openCreateModal = () => {
    setModalMode('create')
    setSelectedStudent(null)
    setModalOpen(true)
  }

  const openEditModal = (student: StudentRow) => {
    setModalMode('edit')
    setSelectedStudent(student)
    setModalOpen(true)
  }

  const handleSignOut = async () => {
    setIsSigningOut(true)
    const { error } = await supabase.auth.signOut()
    setIsSigningOut(false)
    if (error) {
      showToast('error', `ออกจากระบบไม่สำเร็จ: ${error.message}`)
    }
  }

  const handleSaveStudent = async (values: StudentFormValues) => {
    if (!session) {
      showToast('error', 'กรุณาเข้าสู่ระบบก่อนดำเนินการ')
      return
    }

    setIsSaving(true)
    let uploadedImageUrl: string | null = null

    try {
      if (values.newImageFile) {
        uploadedImageUrl = await uploadStudentImage(
          values.sid,
          values.newImageFile,
        )
      }

      if (modalMode === 'create') {
        const { error } = await supabase.from('student').insert({
          sid: values.sid,
          sname: values.sname,
          phone: values.phone,
          image: uploadedImageUrl,
        })

        if (error) {
          if (uploadedImageUrl) {
            await removeStudentImageByUrl(uploadedImageUrl)
          }
          showToast(
            'error',
            `เพิ่มข้อมูลไม่สำเร็จ: ${formatSaveError(error, values.sid)}`,
          )
          return
        }

        setModalOpen(false)
        showToast(
          'success',
          `เพิ่มนักเรียน "${values.sname}" (${values.sid}) เรียบร้อยแล้ว`,
        )
        await reloadStudents()
        return
      }

      if (!selectedStudent) return

      const previousImageUrl = selectedStudent.image
      const nextImageUrl = uploadedImageUrl
        ? uploadedImageUrl
        : values.removeImage
          ? null
          : previousImageUrl

      const { error } = await supabase
        .from('student')
        .update({
          sid: values.sid,
          sname: values.sname,
          phone: values.phone,
          image: nextImageUrl,
        })
        .eq('sid', selectedStudent.sid)

      if (error) {
        if (uploadedImageUrl) {
          await removeStudentImageByUrl(uploadedImageUrl)
        }
        showToast(
          'error',
          `แก้ไขข้อมูลไม่สำเร็จ: ${formatSaveError(error, values.sid)}`,
        )
        return
      }

      if (
        previousImageUrl &&
        (uploadedImageUrl !== null || values.removeImage)
      ) {
        await removeStudentImageByUrl(previousImageUrl)
      }

      setModalOpen(false)
      showToast('success', `อัปเดตข้อมูลรหัส ${values.sid} เรียบร้อยแล้ว`)
      await reloadStudents()
    } catch (error) {
      showToast(
        'error',
        error instanceof Error
          ? error.message
          : 'เกิดข้อผิดพลาดในการบันทึกข้อมูล',
      )
    } finally {
      setIsSaving(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!session || !studentToDelete) return
    setIsDeleting(true)

    const { error } = await supabase
      .from('student')
      .delete()
      .eq('sid', studentToDelete.sid)

    setIsDeleting(false)
    if (error) {
      showToast('error', `ลบข้อมูลไม่สำเร็จ: ${error.message}`)
      return
    }

    await removeStudentImageByUrl(studentToDelete.image)
    const deletedName = studentToDelete.sname || `${studentToDelete.sid}`
    setStudentToDelete(null)
    showToast('success', `ลบข้อมูลนักเรียน "${deletedName}" เรียบร้อยแล้ว`)
    await reloadStudents()
  }

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-2.5 text-sm text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
          <span>กำลังตรวจสอบสถานะการเข้าสู่ระบบ...</span>
        </div>
      </div>
    )
  }

  if (!session) {
    return <AuthPage />
  }

  return (
    <>
      <div className="min-h-screen bg-slate-50 print:hidden">
        {/* Header */}
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
                <Database className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  ระบบจัดการข้อมูลนักเรียน
                </h1>
                <p className="text-sm text-slate-500">
                  Supabase CRUD สำหรับตาราง{' '}
                  <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-700">
                    public.student
                  </code>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span className="max-w-[180px] truncate font-medium">
                  {session.user.email}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void reloadStudents()}
                disabled={isLoading}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
                />
                <span>รีเฟรช</span>
              </button>
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" />
                <span>เพิ่มนักเรียน</span>
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                disabled={isSigningOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
              >
                <LogOut className="h-4 w-4" />
                <span>{isSigningOut ? 'กำลังออก...' : 'ออกจากระบบ'}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main content */}
        <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
          {/* Stats + Search bar */}
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-2xs">
              <Users className="h-4 w-4 text-emerald-600" />
              <span className="text-sm text-slate-600">จำนวนนักเรียนทั้งหมด:</span>
              <span className="text-sm font-semibold text-slate-900">
                {students.length} คน
              </span>
              {searchQuery.trim() && (
                <span className="text-xs text-slate-400">
                  (แสดง {filteredStudents.length} รายการ)
                </span>
              )}
            </div>

            <div className="relative w-full sm:w-80">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="ค้นหาจาก SID, ชื่อ หรือเบอร์โทร..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 shadow-2xs outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          {/* Error banner */}
          {errorMessage && (
            <div className="mb-6 flex items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <div className="flex items-start gap-2.5">
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                <div>
                  <p className="font-semibold">ไม่สามารถโหลดข้อมูลจาก Supabase ได้</p>
                  <p className="mt-0.5 text-rose-700">{errorMessage}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void reloadStudents()}
                className="shrink-0 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
              >
                ลองใหม่
              </button>
            </div>
          )}

          {/* Data table card */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <StudentTable
              students={filteredStudents}
              isLoading={isLoading}
              hasSearchQuery={searchQuery.trim().length > 0}
              sortField={sortField}
              sortDirection={sortDirection}
              onSort={handleSort}
              onEdit={openEditModal}
              onDelete={(student) => setStudentToDelete(student)}
              onPrint={(student) => setStudentToPrint(student)}
            />
          </div>
        </main>

        {/* Modals */}
        {modalOpen && (
          <StudentModal
            key={
              modalMode === 'edit' && selectedStudent
                ? `edit-${selectedStudent.sid}`
                : 'create'
            }
            mode={modalMode}
            initialStudent={selectedStudent}
            isSaving={isSaving}
            onClose={() => setModalOpen(false)}
            onSubmit={handleSaveStudent}
          />
        )}

        <DeleteConfirmModal
          student={studentToDelete}
          isDeleting={isDeleting}
          onCancel={() => setStudentToDelete(null)}
          onConfirm={handleConfirmDelete}
        />

        {/* Toast notification */}
        {toast && (
          <div
            role="status"
            className={`fixed right-5 bottom-5 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
              toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span>{toast.message}</span>
          </div>
        )}
      </div>

      {/* Print-only student ID card (ATM size: 85.6mm x 53.98mm) */}
      {studentToPrint && (
        <div
          ref={printAreaRef}
          className="hidden print:flex print:items-start print:justify-start"
        >
          <StudentIdCard student={studentToPrint} />
        </div>
      )}
    </>
  )
}

export default App
