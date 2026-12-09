import { ArrowUpDown, Pencil, Phone, Printer, Trash2, User } from 'lucide-react'
import type { StudentRow } from '../types/database'

export type SortField = 'sid' | 'sname' | 'created_at'
export type SortDirection = 'asc' | 'desc'

interface StudentTableProps {
  students: StudentRow[]
  isLoading: boolean
  hasSearchQuery: boolean
  sortField: SortField
  sortDirection: SortDirection
  onSort: (field: SortField) => void
  onEdit: (student: StudentRow) => void
  onDelete: (student: StudentRow) => void
  onPrint: (student: StudentRow) => void
}

function formatDateTime(isoString: string): string {
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return isoString
  return new Intl.DateTimeFormat('th-TH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

/**
 * Displays the student records in a sortable, responsive table.
 */
export function StudentTable({
  students,
  isLoading,
  hasSearchQuery,
  sortField,
  sortDirection,
  onSort,
  onEdit,
  onDelete,
  onPrint,
}: StudentTableProps) {
  const renderSortBadge = (field: SortField) => {
    const active = sortField === field
    return (
      <ArrowUpDown
        className={`h-3.5 w-3.5 transition ${
          active ? 'text-emerald-600' : 'text-slate-400'
        } ${active && sortDirection === 'desc' ? 'rotate-180' : ''}`}
      />
    )
  }

  if (isLoading) {
    return (
      <div className="divide-y divide-slate-100">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4 px-6 py-4">
            <div className="h-10 w-10 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-5 w-28 animate-pulse rounded bg-slate-200" />
            <div className="h-5 flex-1 animate-pulse rounded bg-slate-200" />
            <div className="h-5 w-32 animate-pulse rounded bg-slate-200" />
            <div className="h-5 w-36 animate-pulse rounded bg-slate-200" />
            <div className="h-8 w-20 animate-pulse rounded bg-slate-200" />
          </div>
        ))}
      </div>
    )
  }

  if (students.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <User className="h-6 w-6" />
        </div>
        <h3 className="text-base font-medium text-slate-900">
          {hasSearchQuery ? 'ไม่พบข้อมูลที่ตรงกับการค้นหา' : 'ยังไม่มีข้อมูลนักเรียน'}
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          {hasSearchQuery
            ? 'ลองเปลี่ยนคำค้นหาหรือล้างช่องค้นหาเพื่อดูข้อมูลทั้งหมด'
            : 'เริ่มต้นได้โดยคลิกปุ่ม "เพิ่มนักเรียน" ด้านบน'}
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <tr>
            <th scope="col" className="px-6 py-3.5">
              รูปภาพ
            </th>
            <th scope="col" className="px-6 py-3.5">
              <button
                type="button"
                onClick={() => onSort('sid')}
                className="inline-flex items-center gap-1.5 hover:text-slate-900"
              >
                <span>SID</span>
                {renderSortBadge('sid')}
              </button>
            </th>
            <th scope="col" className="px-6 py-3.5">
              <button
                type="button"
                onClick={() => onSort('sname')}
                className="inline-flex items-center gap-1.5 hover:text-slate-900"
              >
                <span>ชื่อ-นามสกุล (sname)</span>
                {renderSortBadge('sname')}
              </button>
            </th>
            <th scope="col" className="px-6 py-3.5">
              เบอร์โทรศัพท์ (phone)
            </th>
            <th scope="col" className="px-6 py-3.5">
              <button
                type="button"
                onClick={() => onSort('created_at')}
                className="inline-flex items-center gap-1.5 hover:text-slate-900"
              >
                <span>วันที่สร้าง</span>
                {renderSortBadge('created_at')}
              </button>
            </th>
            <th scope="col" className="px-6 py-3.5 text-right">
              จัดการ
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {students.map((student) => (
            <tr
              key={student.sid}
              className="transition-colors hover:bg-slate-50/70"
            >
              <td className="whitespace-nowrap px-6 py-3">
                {student.image ? (
                  <img
                    src={student.image}
                    alt={student.sname ?? `Student ${student.sid}`}
                    className="h-10 w-10 rounded-lg border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-400">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </td>
              <td className="whitespace-nowrap px-6 py-4 font-mono text-xs font-semibold text-slate-700">
                {student.sid}
              </td>
              <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-900">
                {student.sname || (
                  <span className="italic text-slate-400">ไม่ระบุชื่อ</span>
                )}
              </td>
              <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                {student.phone ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    <span className="font-mono">{student.phone}</span>
                  </span>
                ) : (
                  <span className="text-slate-400">-</span>
                )}
              </td>
              <td className="whitespace-nowrap px-6 py-4 text-slate-500">
                {formatDateTime(student.created_at)}
              </td>
              <td className="whitespace-nowrap px-6 py-4 text-right">
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onEdit(student)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>แก้ไข</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(student)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>ลบ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onPrint(student)}
                    title="พิมพ์บัตรนักเรียน (ขนาดบัตร ATM)"
                    aria-label={`พิมพ์บัตรนักเรียน ${student.sname ?? student.sid}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>พิมพ์</span>
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
