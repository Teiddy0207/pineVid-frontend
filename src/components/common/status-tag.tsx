import React from 'react'
import { CheckCircle2, Loader2, AlertCircle, Clock } from 'lucide-react'

export function StatusTag({ status }: { status: string }) {
  const normalized = (status || '').toLowerCase()

  if (normalized === 'complete' || normalized === 'published') {
    return (
      <span className="status-badge badge-complete">
        <CheckCircle2 size={13} className="badge-icon" />
        <span>Đã đăng</span>
      </span>
    )
  }

  if (normalized === 'processing' || normalized === 'transcoding') {
    return (
      <span className="status-badge badge-processing">
        <Loader2 size={13} className="badge-icon animate-spin" />
        <span>Đang chuyển mã</span>
        <span className="badge-pulse-dot" />
      </span>
    )
  }

  if (normalized === 'failed') {
    return (
      <span
        className="status-badge badge-failed"
        title="Video xử lý thất bại sau 3 lần thử lại. Vui lòng tải lên lại file khác hoặc liên hệ quản trị viên nếu vấn đề tiếp diễn."
      >
        <AlertCircle size={13} className="badge-icon" />
        <span>Thất bại</span>
      </span>
    )
  }

  return (
    <span className="status-badge badge-pending">
      <Clock size={13} className="badge-icon" />
      <span>Đang chờ</span>
    </span>
  )
}
