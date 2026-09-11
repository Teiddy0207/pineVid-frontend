'use client'

import React, { useEffect, useState } from 'react'
import { Radio, Users, Ban, CheckCircle2, Loader2, ChevronLeft, ChevronRight } from 'lucide-react'
import { SectionTitle } from '@/src/components/common/section-title'
import { adminApi, SystemDashboard, WorkerStatus, AdminUser } from '@/src/lib/api/admin'

// Fixed category order (matches home-view.tsx's category tiles) so bar
// colors/positions stay stable across renders regardless of API order.
const CATEGORY_ORDER = ['Gaming', 'Music', 'Science', 'Travel', 'Film', 'Lifestyle']
const USERS_PAGE_SIZE = 10

export function AdminDashboardView() {
  const [dashboard, setDashboard] = useState<SystemDashboard | null>(null)
  const [workers, setWorkers] = useState<WorkerStatus[]>([])
  const [users, setUsers] = useState<AdminUser[]>([])
  const [usersPage, setUsersPage] = useState(1)
  const [usersTotalPages, setUsersTotalPages] = useState(1)
  const [usersTotalItems, setUsersTotalItems] = useState(0)
  const [loadingOverview, setLoadingOverview] = useState(true)
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [banBusyId, setBanBusyId] = useState<string | null>(null)

  // Role/auth check already happened in AdminShell (the route's layout) —
  // reaching this component means the caller is a confirmed admin.
  useEffect(() => {
    setLoadingOverview(true)
    Promise.all([adminApi.getDashboard(), adminApi.getWorkers()])
      .then(([dashRes, workersRes]) => {
        if (dashRes?.data) setDashboard(dashRes.data)
        if (workersRes?.data) setWorkers(workersRes.data)
      })
      .catch((err) => console.error('[AdminDashboard] Failed to load overview:', err))
      .finally(() => setLoadingOverview(false))
  }, [])

  useEffect(() => {
    setLoadingUsers(true)
    adminApi
      .listUsers(usersPage, USERS_PAGE_SIZE)
      .then((res) => {
        if (res?.data) setUsers(res.data)
        if (res?.pagination) {
          setUsersTotalPages(Math.max(1, res.pagination.total_pages))
          setUsersTotalItems(res.pagination.total_items)
        }
      })
      .catch((err) => console.error('[AdminDashboard] Failed to load users:', err))
      .finally(() => setLoadingUsers(false))
  }, [usersPage])

  const toggleBan = async (u: AdminUser) => {
    setBanBusyId(u.id)
    try {
      if (u.is_banned) {
        await adminApi.unbanUser(u.id)
      } else {
        await adminApi.banUser(u.id)
      }
      setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, is_banned: !x.is_banned } : x)))
    } catch (err) {
      console.error('[AdminDashboard] Ban/unban failed:', err)
    } finally {
      setBanBusyId(null)
    }
  }

  const categoryMap = new Map((dashboard?.category_breakdown || []).map((c) => [c.category, c.video_count]))
  const maxCategoryCount = Math.max(1, ...CATEGORY_ORDER.map((c) => categoryMap.get(c) || 0))

  return (
    <div>
      <div className="page-intro">
        <div>
          <p className="eyebrow">Tổng quan</p>
          <h1>Hệ thống PipeVid</h1>
          <p>Kênh, nội dung và hạ tầng transcode toàn hệ thống.</p>
        </div>
      </div>

      <div className="stat-grid">
        <div>
          <small>Tổng video</small>
          <strong>{loadingOverview ? '--' : dashboard?.total_videos}</strong>
          <span>Toàn hệ thống</span>
        </div>
        <div>
          <small>Livestream đang live</small>
          <strong>{loadingOverview ? '--' : dashboard?.active_livestreams}</strong>
          <span>Thời gian thực</span>
        </div>
        <div>
          <small>Worker đang hoạt động</small>
          <strong>{loadingOverview ? '--' : dashboard?.active_workers}</strong>
          <span>Luồng xử lý transcode</span>
        </div>
        <div>
          <small>Người xem trực tiếp</small>
          <strong>{loadingOverview ? '--' : dashboard?.total_viewers}</strong>
          <span>Trên các stream đang live</span>
        </div>
        <div>
          <small>Tổng số kênh</small>
          <strong>{loadingOverview ? '--' : dashboard?.total_channels}</strong>
          <span>Đã từng đăng video/live</span>
        </div>
        <div>
          <small>Kênh đang hoạt động</small>
          <strong>{loadingOverview ? '--' : dashboard?.active_channels}</strong>
          <span>Đang livestream</span>
        </div>
        <div>
          <small>Kênh bị khoá</small>
          <strong>{loadingOverview ? '--' : dashboard?.banned_channels}</strong>
          <span>Tài khoản is_banned</span>
        </div>
      </div>

      <div className="dashboard-grid">
        <section className="studio-panel">
          <SectionTitle eyebrow="Nội dung" title="Phân bổ theo thể loại" />
          <div className="flex flex-col gap-3 mt-2">
            {CATEGORY_ORDER.map((cat) => {
              const count = categoryMap.get(cat) || 0
              const pct = Math.max(4, Math.round((count / maxCategoryCount) * 100))
              return (
                <div key={cat} className="flex items-center gap-3">
                  <span className="w-20 shrink-0 text-xs text-zinc-300 font-medium">{cat}</span>
                  <div className="flex-1 h-2.5 rounded-full bg-zinc-800/80 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-violet-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-10 shrink-0 text-right text-xs text-zinc-400 tabular-nums">
                    {count}
                  </span>
                </div>
              )
            })}
          </div>
        </section>

        <section className="studio-panel quick-actions">
          <SectionTitle eyebrow="Hạ tầng" title="Worker transcode" />
          {workers.length > 0 ? (
            <div className="flex flex-col gap-2 mt-2">
              {workers.map((w) => (
                <div
                  key={w.worker_id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-950/40 border border-zinc-800/50"
                >
                  <div className="flex items-center gap-2 text-xs text-zinc-200">
                    <Radio size={13} className="text-emerald-400" />
                    {w.worker_id}
                  </div>
                  <span className="text-[10px] text-zinc-400">
                    CPU {w.cpu_usage.toFixed(0)}% · RAM {w.ram_usage.toFixed(0)}%
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-6 text-center text-xs text-zinc-500">
              Không có worker nào đang hoạt động.
            </div>
          )}
        </section>
      </div>

      <section className="studio-panel jobs-panel">
        <SectionTitle
          eyebrow="Tài khoản"
          title={`Người dùng${usersTotalItems ? ` (${usersTotalItems})` : ''}`}
        />
        {loadingUsers ? (
          <div className="py-10 text-center text-xs text-zinc-400 flex items-center justify-center gap-2">
            <Loader2 size={16} className="animate-spin" /> Đang tải...
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-zinc-500 border-b border-zinc-800">
                    <th className="py-2 pr-4 font-medium">
                      <Users size={12} className="inline mr-1" /> Tên đăng nhập
                    </th>
                    <th className="py-2 pr-4 font-medium">Email</th>
                    <th className="py-2 pr-4 font-medium">Vai trò</th>
                    <th className="py-2 pr-4 font-medium">Trạng thái</th>
                    <th className="py-2 pr-2 font-medium text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-b border-zinc-900 hover:bg-zinc-900/40">
                      <td className="py-2.5 pr-4 text-zinc-200 font-medium">{u.username}</td>
                      <td className="py-2.5 pr-4 text-zinc-400">{u.email}</td>
                      <td className="py-2.5 pr-4">
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                            u.role === 'admin'
                              ? 'bg-violet-500/20 text-violet-300 border border-violet-500/30'
                              : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4">
                        {u.is_banned ? (
                          <span className="text-rose-400 font-semibold">Bị khoá</span>
                        ) : (
                          <span className="text-emerald-400 font-semibold">Bình thường</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-2 text-right">
                        <button
                          onClick={() => toggleBan(u)}
                          disabled={banBusyId === u.id || u.role === 'admin'}
                          title={u.role === 'admin' ? 'Không thể khoá tài khoản admin' : undefined}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                            u.is_banned
                              ? 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                              : 'bg-rose-500/15 text-rose-300 hover:bg-rose-500/25'
                          }`}
                        >
                          {banBusyId === u.id ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : u.is_banned ? (
                            <CheckCircle2 size={12} />
                          ) : (
                            <Ban size={12} />
                          )}
                          {u.is_banned ? 'Mở khoá' : 'Khoá'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between mt-4 pt-3 border-t border-zinc-800">
              <span className="text-[11px] text-zinc-500">
                Trang {usersPage} / {usersTotalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setUsersPage((p) => Math.max(1, p - 1))}
                  disabled={usersPage <= 1}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-zinc-900 border border-zinc-800 text-zinc-300 hover:border-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft size={13} /> Trước
                </button>
                <button
                  onClick={() => setUsersPage((p) => Math.min(usersTotalPages, p + 1))}
                  disabled={usersPage >= usersTotalPages}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-zinc-900 border border-zinc-800 text-zinc-300 hover:border-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Sau <ChevronRight size={13} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
