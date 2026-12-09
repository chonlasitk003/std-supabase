import type { StudentRow } from '../types/database'

interface StudentIdCardProps {
  student: StudentRow
}

/**
 * Printable horizontal student ID card sized to standard ATM/CR80 dimensions (85.6mm x 53.98mm)
 * for Rayong Technical College in a blue-and-white theme.
 */
export function StudentIdCard({ student }: StudentIdCardProps) {
  return (
    <div
      className="relative flex flex-col overflow-hidden rounded-[3.2mm] border border-blue-200 bg-white shadow-sm select-none"
      style={{
        width: '85.6mm',
        height: '53.98mm',
        WebkitPrintColorAdjust: 'exact',
        printColorAdjust: 'exact',
      }}
    >
      {/* Subtle decorative blue-white background */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
        viewBox="0 0 430 271"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <circle cx="385" cy="215" r="95" fill="#DBEAFE" />
        <circle cx="385" cy="215" r="65" fill="#EFF6FF" />
        <path
          d="M0 228C110 205 220 252 430 218V271H0V228Z"
          fill="#EFF6FF"
        />
      </svg>

      {/* Blue Header Band */}
      <div
        className="relative z-10 flex items-center justify-between px-[3.5mm] py-[2.2mm] text-white"
        style={{
          background:
            'linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 65%, #2563eb 100%)',
        }}
      >
        <div className="flex min-w-0 items-center gap-[2.2mm]">
          <div className="flex h-[7.2mm] w-[7.2mm] shrink-0 items-center justify-center rounded-full border border-white/35 bg-white/15">
            <svg
              className="h-[4.2mm] w-[4.2mm] text-white"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c3 3 9 3 12 0v-5" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="truncate text-[10.5pt] leading-tight font-bold tracking-wide">
              วิทยาลัยเทคนิคระยอง
            </div>
            <div className="text-[6.2pt] leading-tight font-medium tracking-wider text-blue-100 uppercase">
              บัตรประจำตัวนักเรียน • STUDENT ID CARD
            </div>
          </div>
        </div>

        <span className="shrink-0 rounded-full bg-white/20 px-[2mm] py-[0.5mm] text-[6.5pt] font-semibold tracking-wider text-white">
          RTC
        </span>
      </div>

      {/* Card Body */}
      <div className="relative z-10 flex min-h-0 flex-1 items-center gap-[3.5mm] px-[3.5mm] py-[2.5mm]">
        {/* Student Photo */}
        <div className="aspect-[3/4] w-[19mm] shrink-0 overflow-hidden rounded-[2mm] border-[0.45mm] border-blue-600/35 bg-blue-50">
          {student.image ? (
            <img
              src={student.image}
              alt={student.sname ?? `Student ${student.sid}`}
              className="h-full w-full object-cover"
            />
          ) : (
            <svg
              className="h-full w-full"
              viewBox="0 0 120 160"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-label="ไม่มีรูปภาพนักเรียน"
            >
              <rect width="120" height="160" fill="#EFF6FF" />
              <circle cx="60" cy="54" r="24" fill="#93C5FD" />
              <path
                d="M20 148C20 116 37.9086 98 60 98C82.0914 98 100 116 100 148V160H20V148Z"
                fill="#2563EB"
              />
              <path d="M47 99L60 118L73 99" fill="#FFFFFF" />
              <circle cx="60" cy="54" r="21" fill="#BFDBFE" />
            </svg>
          )}
        </div>

        {/* Student Details */}
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-[1.8mm]">
          <div>
            <div className="text-[6pt] font-semibold tracking-wider text-blue-600 uppercase">
              รหัสนักเรียน / Student ID
            </div>
            <div className="font-mono text-[10.5pt] leading-tight font-bold tracking-wider text-blue-950">
              {student.sid}
            </div>
          </div>

          <div>
            <div className="text-[6pt] font-semibold tracking-wider text-blue-600 uppercase">
              ชื่อ-สกุล / Name
            </div>
            <div className="truncate text-[9.5pt] leading-tight font-bold text-slate-900">
              {student.sname || 'ไม่ระบุชื่อ'}
            </div>
          </div>

          <div>
            <div className="text-[6pt] font-semibold tracking-wider text-blue-600 uppercase">
              เบอร์โทรศัพท์ / Phone
            </div>
            <div className="font-mono text-[8pt] leading-tight font-semibold text-slate-700">
              {student.phone || '-'}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Blue Strip */}
      <div
        className="relative z-10 flex items-center justify-between px-[3.5mm] py-[1.2mm] text-[6pt] font-medium text-white"
        style={{
          background: 'linear-gradient(90deg, #1e3a8a 0%, #2563eb 100%)',
        }}
      >
        <span className="tracking-wide">RAYONG TECHNICAL COLLEGE</span>
        <span className="text-blue-100">บัตรนักเรียน</span>
      </div>
    </div>
  )
}
