'use client'

import React, { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Edit3, Film, UploadCloud, Loader2, Image as ImageIcon, ZoomIn, ZoomOut, Check, Scissors } from 'lucide-react'
import Cropper from 'react-easy-crop'
import { Avatar } from '@/src/components/common/avatar'
import { SectionTitle } from '@/src/components/common/section-title'
import { VideoCard } from '@/src/components/common/video-card'
import { authApi, UserProfile } from '@/src/lib/api/auth'
import { videoApi, BackendVideoResponse } from '@/src/lib/api/video'
import { followApi, ChannelSummary } from '@/src/lib/api/follow'
import { uploadImageToMinIO } from '@/src/lib/api/upload'
import { getCroppedImg, Area } from '@/src/lib/utils/crop-image'
import { VideoItem } from '@/src/types'

export function ViewerProfile() {
  const router = useRouter()
  const avatarFileRef = useRef<HTMLInputElement>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [historyVideos, setHistoryVideos] = useState<VideoItem[]>([])
  const [followingChannels, setFollowingChannels] = useState<ChannelSummary[]>([])
  const [activeTab, setActiveTab] = useState<'history' | 'following' | 'saved'>('history')
  const [isEditing, setIsEditing] = useState(false)
  const [editUsername, setEditUsername] = useState('')
  const [editEmail, setEditEmail] = useState('')
  const [editAvatar, setEditAvatar] = useState('')
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [saving, setSaving] = useState(false)

  // Cropper states
  const [imageToCrop, setImageToCrop] = useState<string | null>(null)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null)
  const [cropping, setCropping] = useState(false)

  useEffect(() => {
    authApi
      .getProfile()
      .then((data) => setProfile(data))
      .catch((err) => console.error('Failed to load profile:', err))

    videoApi
      .getWatchHistory(1, 12)
      .then((res) => {
        if (res.data) {
          const mapped: VideoItem[] = res.data.map((v: BackendVideoResponse) => ({
            id: v.id,
            title: v.title,
            creator: v.creator?.name || 'Creator',
            avatar: v.creator?.name ? v.creator.name.slice(0, 2).toUpperCase() : 'CR',
            avatarUrl: v.creator?.avatar || '',
            image: v.thumbnail_url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80',
            views: `${v.views || 0}`,
            time: v.created_at ? new Date(v.created_at).toLocaleDateString() : 'Just now',
            duration: v.duration || '12:45',
            category: v.category || 'Film',
          }))
          setHistoryVideos(mapped)
        }
      })
      .catch((err) => console.error('Failed to load watch history:', err))

    followApi
      .listFollowing(1, 50)
      .then((res) => {
        if (res.data) setFollowingChannels(res.data)
      })
      .catch((err) => console.error('Failed to load followed channels:', err))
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

  const handleAvatarFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      const url = URL.createObjectURL(file)
      setImageToCrop(url)
      setZoom(1)
      setCrop({ x: 0, y: 0 })
    }
  }

  const handleApplyCrop = async () => {
    if (!imageToCrop || !croppedAreaPixels) return
    setUploadingAvatar(true)
    setCropping(true)
    try {
      const croppedFile = await getCroppedImg(imageToCrop, croppedAreaPixels)
      const minioUrl = await uploadImageToMinIO(croppedFile)
      setEditAvatar(minioUrl)
      setImageToCrop(null)
    } catch (err) {
      console.error('Failed to crop and upload avatar:', err)
    } finally {
      setUploadingAvatar(false)
      setCropping(false)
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

            {/* Interactive Image Cropper Modal */}
            {imageToCrop && (
              <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-md p-4">
                <div className="bg-zinc-900 border border-white/10 rounded-2xl p-5 w-full max-w-md shadow-2xl space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Scissors size={16} className="text-coral" /> Căn Chỉnh & Cắt Ảnh Đại Diện
                    </h3>
                    <span className="text-[11px] text-zinc-400">Kéo di chuyển để vừa khung</span>
                  </div>

                  <div className="relative w-full h-64 bg-zinc-950 rounded-xl overflow-hidden border border-white/10 shadow-inner">
                    <Cropper
                      image={imageToCrop}
                      crop={crop}
                      zoom={zoom}
                      aspect={1}
                      cropShape="round"
                      showGrid={false}
                      onCropChange={setCrop}
                      onCropComplete={(_, croppedPixels) => setCroppedAreaPixels(croppedPixels)}
                      onZoomChange={setZoom}
                    />
                  </div>

                  {/* Zoom Slider Controls */}
                  <div className="flex items-center gap-3 bg-zinc-950 p-2.5 rounded-xl border border-white/10">
                    <ZoomOut size={15} className="text-zinc-400 shrink-0" />
                    <input
                      type="range"
                      min={1}
                      max={3}
                      step={0.05}
                      value={zoom}
                      onChange={(e) => setZoom(Number(e.target.value))}
                      className="w-full accent-coral h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
                    />
                    <ZoomIn size={15} className="text-zinc-400 shrink-0" />
                    <span className="text-xs font-mono text-zinc-400 w-8 text-right">{zoom.toFixed(1)}x</span>
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setImageToCrop(null)}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyCrop}
                      disabled={uploadingAvatar || cropping}
                      className="coral-button px-4 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-coral to-rose-500 text-white flex items-center gap-1.5 shadow-lg shadow-rose-500/20"
                    >
                      {uploadingAvatar ? (
                        <>
                          <Loader2 size={13} className="animate-spin" /> Đang cắt & tải lên MinIO...
                        </>
                      ) : (
                        <>
                          <Check size={13} /> Áp Dụng & Tải Lên MinIO
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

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
      
      {activeTab === 'following' ? (
        followingChannels.length > 0 ? (
          <div className="video-grid">
            {followingChannels.map((c) => (
              <div
                key={c.id}
                onClick={() => router.push(`/channels/${c.id}`)}
                className="cursor-pointer rounded-2xl bg-zinc-900/50 border border-white/10 hover:border-coral/40 transition-all p-5 flex flex-col items-center gap-3 text-center"
              >
                <Avatar text={c.username.slice(0, 2).toUpperCase()} image={c.avatar} size="large" />
                <span className="text-sm font-semibold text-white">{c.username}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 rounded-2xl bg-zinc-900/50 border border-white/10 text-center flex flex-col items-center justify-center my-4">
            <Film size={36} className="text-zinc-500 mb-3" />
            <h3 className="text-white font-semibold mb-1 text-sm">Bạn chưa follow kênh nào</h3>
            <p className="text-xs text-zinc-400 max-w-sm mb-4">
              Bấm nút "Subscribe Channel" trên trang video hoặc trang kênh để theo dõi các nhà sáng tạo bạn thích.
            </p>
          </div>
        )
      ) : historyVideos.length > 0 ? (
        <div className="video-grid">
          {historyVideos.map((v) => (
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
