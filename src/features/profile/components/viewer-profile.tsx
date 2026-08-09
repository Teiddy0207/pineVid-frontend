'use client'

import React, { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Edit3, Film, UploadCloud, Loader2, Image as ImageIcon } from 'lucide-react'
import { Avatar } from '@/src/components/common/avatar'
import { SectionTitle } from '@/src/components/common/section-title'
import { VideoCard } from '@/src/components/common/video-card'
import { authApi, UserProfile } from '@/src/lib/api/auth'
import { videoApi, BackendVideoResponse } from '@/src/lib/api/video'
import { uploadImageToMinIO } from '@/src/lib/api/upload'
import { VideoItem } from '@/src/types'

export function ViewerProfile() {
  const router = useRouter()
  const avatarFileRef = useRef<HTMLInputElement>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [userVideos, setUserVideos] = useState<VideoItem[]>([])
  const [activeTab, setActiveTab] = useState<'history' | 'following' | 'saved'>('history')
  const [isEditing, setIsEditing] = useState(false)
  const [editUsername, setEditUsername] = useState('')
  const [editEmail, setEditEmail] = useState('')
  const [editAvatar, setEditAvatar] = useState('')
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    authApi
      .getProfile()
      .then((data) => setProfile(data))
      .catch((err) => console.error('Failed to load profile:', err))

    videoApi
      .getPublicVideos(1, 6)
      .then((res) => {
        if (res.data) {
          const mapped: VideoItem[] = res.data.map((v: BackendVideoResponse) => ({
            id: v.id,
            title: v.title,
            creator: 'Streamer Pro',
            avatar: 'SP',
            image: v.thumbnail_url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80',
            views: `${v.views || 0}`,
            time: v.created_at ? new Date(v.created_at).toLocaleDateString() : 'Just now',
            duration: v.duration || '12:45',
            category: v.category || 'Film',
          }))
          setUserVideos(mapped)
        }
      })
      .catch((err) => console.error('Failed to load profile videos:', err))
  }, [])

  const username = profile?.username || 'Streamer Pro'
  const email = profile?.email || 'streamer@pipevid.com'
  const initials = username.slice(0, 2).toUpperCase()

  const handleOpenEdit = () => {
    setEditUsername(profile?.username || 'Streamer Pro')
    setEditEmail(profile?.email || 'streamer@pipevid.com')
    setEditAvatar(profile?.avatar || '')
    setIsEditing(true)
  }

  const handleAvatarFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      setUploadingAvatar(true)
      try {
        const minioUrl = await uploadImageToMinIO(file)
        setEditAvatar(minioUrl)
      } catch (err) {
        console.error('Failed to upload avatar to MinIO:', err)
      } finally {
        setUploadingAvatar(false)
      }
    }
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const updated = await authApi.updateProfile({
        username: editUsername,
        email: editEmail,
        avatar: editAvatar,
      })
      if (updated) setProfile(updated)
      setIsEditing(false)
    } catch (err) {
      console.error('Failed to update profile:', err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="content-view">
      <div className="profile-hero">
        <Avatar text={initials} image={profile?.avatar} size="large" />
        <div className="profile-meta">
          <p className="eyebrow">Your profile</p>
          <h1>{username}</h1>
          <p>@{email.split('@')[0]} · {profile?.created_at ? `Joined ${new Date(profile.created_at).toLocaleDateString()}` : 'Joined August 2026'}</p>
        </div>
        <button className="outline-small profile-edit-btn" onClick={handleOpenEdit}>
          <Edit3 size={14} /> Edit profile
        </button>
      </div>

      {/* Edit Profile Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl relative">
            <h2 className="text-xl font-bold text-white mb-1">Chỉnh Sửa Hồ Sơ (Edit Profile)</h2>
            <p className="text-xs text-zinc-400 mb-6">Cập nhật thông tin cá nhân và tải ảnh đại diện lên MinIO S3.</p>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              {/* Avatar Preview & Upload */}
              <div className="flex items-center gap-4 p-3 bg-zinc-950 rounded-xl border border-white/10">
                <Avatar text={initials} image={editAvatar} size="large" />
                <div className="flex-1 min-w-0">
                  <span className="block text-xs font-semibold text-zinc-300 mb-1">Ảnh Đại Diện (Avatar)</span>
                  <input
                    type="file"
                    ref={avatarFileRef}
                    onChange={handleAvatarFileSelect}
                    accept="image/*"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => avatarFileRef.current?.click()}
                    disabled={uploadingAvatar}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-white font-medium transition-colors"
                  >
                    {uploadingAvatar ? (
                      <>
                        <Loader2 size={13} className="animate-spin" /> Đang tải lên MinIO...
                      </>
                    ) : (
                      <>
                        <UploadCloud size={13} /> Tải ảnh từ máy tính
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Tên hiển thị (Username)</label>
                <input
                  type="text"
                  className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-coral"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Địa chỉ Email</label>
                <input
                  type="email"
                  className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-coral"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="coral-button px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-coral to-rose-500 text-white"
                >
                  {saving ? 'Đang lưu...' : 'Lưu Thay Đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="profile-tabs">
        <button
          className={activeTab === 'history' ? 'active' : ''}
          onClick={() => setActiveTab('history')}
        >
          Watch history
        </button>
        <button
          className={activeTab === 'following' ? 'active' : ''}
          onClick={() => setActiveTab('following')}
        >
          Following
        </button>
        <button
          className={activeTab === 'saved' ? 'active' : ''}
          onClick={() => setActiveTab('saved')}
        >
          Saved videos
        </button>
      </div>

      <SectionTitle
        eyebrow={activeTab === 'history' ? 'Recently watched' : activeTab === 'following' ? 'Subscribed channels' : 'Bookmarked content'}
        title={activeTab === 'history' ? 'Pick up where you left off' : activeTab === 'following' ? 'Creators you follow' : 'Your saved playlist'}
      />
      
      {userVideos.length > 0 ? (
        <div className="video-grid">
          {userVideos.map((v) => (
            <VideoCard
              key={v.id}
              item={v}
              onClick={() => router.push(`/watch/${v.id}`)}
            />
          ))}
        </div>
      ) : (
        <div className="p-8 rounded-2xl bg-zinc-900/50 border border-white/10 text-center flex flex-col items-center justify-center my-4">
          <Film size={36} className="text-zinc-500 mb-3" />
          <h3 className="text-white font-semibold mb-1 text-sm">Chưa có hoạt động video nào</h3>
          <p className="text-xs text-zinc-400 max-w-sm mb-4">
            Hãy khám phá các video hấp dẫn trên PipeVid để lưu vào lịch sử xem của bạn.
          </p>
        </div>
      )}
    </div>
  )
}
