'use client'

import React, { useEffect, useState, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { getAuthToken } from '@/src/lib/api/client'
import {
  Edit3,
  Film,
  UploadCloud,
  Loader2,
  Image as ImageIcon,
  ZoomIn,
  ZoomOut,
  Check,
  Scissors,
  Gamepad2,
  Music,
  FlaskConical,
  Plane,
  Clapperboard,
  Coffee,
  Rows3,
} from 'lucide-react'
import Cropper from 'react-easy-crop'
import { Avatar } from '@/src/components/common/avatar'
import { SectionTitle } from '@/src/components/common/section-title'
import { VideoCard } from '@/src/components/common/video-card'
import { authApi, UserProfile } from '@/src/lib/api/auth'
import { videoApi, BackendVideoResponse } from '@/src/lib/api/video'
import { followApi, ChannelSummary } from '@/src/lib/api/follow'
import { uploadImageToMinIO } from '@/src/lib/api/upload'
import { getCroppedImg, Area } from '@/src/lib/utils/crop-image'
import { useToast } from '@/src/components/common/toast-provider'
import { VideoItem } from '@/src/types'
import { formatViews, formatRelativeTime } from '@/src/lib/utils/format'

const PREFERENCE_CATEGORIES = [
  { name: 'Gaming', icon: Gamepad2 },
  { name: 'Music', icon: Music },
  { name: 'Science', icon: FlaskConical },
  { name: 'Travel', icon: Plane },
  { name: 'Film', icon: Clapperboard },
  { name: 'Lifestyle', icon: Coffee },
]

function toVideoItem(v: BackendVideoResponse): VideoItem {
  return {
    id: v.id,
    position_seconds: v.position_seconds,
    duration_seconds: v.duration_seconds,
    hls_url: v.hls_url,
    completed: v.completed,
    title: v.title,
    creator: v.creator?.name || 'Nhà sáng tạo',
    avatar: v.creator?.name ? v.creator.name.slice(0, 2).toUpperCase() : 'NS',
    avatarUrl: v.creator?.avatar || '',
    image: v.thumbnail_url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80',
    views: formatViews(v.views),
    time: formatRelativeTime(v.created_at),
    duration: v.duration || '',
    category: v.category || 'Film',
  }
}

export function ViewerProfile() {
  const router = useRouter()
  const toast = useToast()
  const avatarFileRef = useRef<HTMLInputElement>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [historyVideos, setHistoryVideos] = useState<VideoItem[]>([])
  const [savedVideos, setSavedVideos] = useState<VideoItem[]>([])
  const [followingChannels, setFollowingChannels] = useState<ChannelSummary[]>([])
  type LibraryTab = 'history' | 'saved' | 'following'
  const [libraryLoading, setLibraryLoading] = useState<Record<LibraryTab, boolean>>({ history: true, saved: true, following: true })
  const [libraryErrors, setLibraryErrors] = useState<Record<LibraryTab, boolean>>({ history: false, saved: false, following: false })
  const [activeTab, setActiveTab] = useState<'history' | 'following' | 'saved' | 'preferences'>('history')
  const [preferredCategories, setPreferredCategories] = useState<string[]>([])
  const [prefsLoaded, setPrefsLoaded] = useState(false)
  const [savingPrefs, setSavingPrefs] = useState(false)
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

  const loadLibrary = useCallback((tab: LibraryTab) => {
    if (!getAuthToken()) {
      router.push('/login?next=/profile')
      return
    }
    setLibraryLoading((prev) => ({ ...prev, [tab]: true }))
    setLibraryErrors((prev) => ({ ...prev, [tab]: false }))
    const request = tab === 'history'
      ? videoApi.getWatchHistory(1, 12).then((res) => setHistoryVideos(res.data.map(toVideoItem)))
      : tab === 'saved'
      ? videoApi.getSavedVideos(1, 12).then((res) => setSavedVideos(res.data.map(toVideoItem)))
      : followApi.listFollowing(1, 50).then((res) => setFollowingChannels(res.data))
    request.catch((err) => {
      console.error('Failed to load library:', err)
      setLibraryErrors((prev) => ({ ...prev, [tab]: true }))
    }).finally(() => setLibraryLoading((prev) => ({ ...prev, [tab]: false })))
  }, [router])

  useEffect(() => {
    if (!getAuthToken()) {
      router.push('/login?next=/profile')
      return
    }
    authApi.getProfile().then(setProfile).catch((err) => console.error('Failed to load profile:', err))
    loadLibrary('history')
    loadLibrary('saved')
    loadLibrary('following')
  }, [loadLibrary, router])

  const libraryTab: LibraryTab | null = activeTab === 'preferences' ? null : activeTab
  const libraryErrorText = activeTab === 'history' ? 'Không thể tải lịch sử xem. Vui lòng thử lại.' : activeTab === 'saved' ? 'Không thể tải video đã lưu. Vui lòng thử lại.' : 'Không thể tải kênh đang theo dõi. Vui lòng thử lại.'

  const username = profile?.username || 'Streamer Pro'
  const email = profile?.email || 'streamer@pipevid.com'
  const initials = username.slice(0, 2).toUpperCase()

  const handleOpenEdit = () => {
    setEditUsername(profile?.username || 'Streamer Pro')
    setEditEmail(profile?.email || 'streamer@pipevid.com')
    setEditAvatar(profile?.avatar || '')
    setIsEditing(true)
  }

  const loadPreferences = () => {
    authApi
      .getPreferences()
      .then((res) => setPreferredCategories(res?.categories || []))
      .catch((err) => console.error('Failed to load category preferences:', err))
      .finally(() => setPrefsLoaded(true))
  }

  const togglePreferenceCategory = (name: string) => {
    setPreferredCategories((prev) =>
      prev.includes(name) ? prev.filter((c) => c !== name) : [...prev, name]
    )
  }

  const handleSavePreferences = async () => {
    setSavingPrefs(true)
    try {
      await authApi.setPreferences(preferredCategories)
      toast.success('Đã lưu sở thích của bạn. Trang chủ sẽ gợi ý nội dung phù hợp hơn.')
    } catch (err) {
      console.error('Failed to save category preferences:', err)
      toast.error('Không thể lưu sở thích. Vui lòng thử lại.')
    } finally {
      setSavingPrefs(false)
    }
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
      toast.error('Không thể tải ảnh đại diện lên. Vui lòng thử lại.')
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
      toast.success('Đã cập nhật hồ sơ')
    } catch (err) {
      console.error('Failed to update profile:', err)
      toast.error('Không thể lưu hồ sơ. Vui lòng thử lại.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="content-view">
      <div className="profile-hero">
        <Avatar text={initials} image={profile?.avatar} size="large" />
        <div className="profile-meta">
          <h1>{username}</h1>
          <p>@{email.split('@')[0]} · {profile?.created_at ? `Đã tham gia ${new Date(profile.created_at).toLocaleDateString()}` : 'Đã tham gia tháng 8 năm 2026'}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            className="outline-small profile-edit-btn"
            onClick={() => profile && router.push(`/channels/${profile.id}`)}
            disabled={!profile}
          >
            <Rows3 size={14} /> Xem trang cá nhân
          </button>
          <button className="outline-small profile-edit-btn" onClick={handleOpenEdit}>
            <Edit3 size={14} /> Chỉnh sửa hồ sơ
          </button>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl relative">
            <h2 className="text-xl font-bold text-white mb-1">Chỉnh sửa hồ sơ</h2>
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
                      className="coral-button px-4 py-1.5 rounded-xl text-xs font-bold bg-coral text-white flex items-center gap-1.5"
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
                  <span className="block text-xs font-semibold text-zinc-300 mb-1">Ảnh Đại Diện</span>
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
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Tên hiển thị</label>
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
                  className="coral-button px-5 py-2 rounded-xl text-xs font-bold bg-coral text-white"
                >
                  {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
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
          Lịch sử xem
        </button>
        <button
          className={activeTab === 'following' ? 'active' : ''}
          onClick={() => setActiveTab('following')}
        >
          Đang theo dõi
        </button>
        <button
          className={activeTab === 'saved' ? 'active' : ''}
          onClick={() => setActiveTab('saved')}
        >
          Video đã lưu
        </button>
        <button
          className={activeTab === 'preferences' ? 'active' : ''}
          onClick={() => {
            setActiveTab('preferences')
            if (!prefsLoaded) loadPreferences()
          }}
        >
          Sở thích
        </button>
      </div>

      <SectionTitle
        title={
          activeTab === 'history'
            ? 'Tiếp tục từ nơi bạn đã dừng lại'
            : activeTab === 'following'
            ? 'Nhà sáng tạo bạn theo dõi'
            : activeTab === 'preferences'
            ? 'Thể loại bạn quan tâm'
            : 'Danh sách đã lưu của bạn'
        }
      />

      {activeTab === 'preferences' ? (
        !prefsLoaded ? (
          <div className="p-8 text-center text-zinc-400 flex items-center justify-center gap-2">
            <Loader2 size={18} className="animate-spin" /> Đang tải sở thích...
          </div>
        ) : (
          <div>
            <p className="text-xs text-zinc-400 mb-4 max-w-lg">
              Chọn thể loại bạn quan tâm để trang chủ gợi ý video phù hợp hơn. Bạn có thể cập nhật lại bất cứ lúc nào.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5 max-w-2xl">
              {PREFERENCE_CATEGORIES.map(({ name, icon: Icon }) => {
                const isSelected = preferredCategories.includes(name)
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => togglePreferenceCategory(name)}
                    className={`text-left p-4 rounded-2xl border transition-all ${
                      isSelected
                        ? 'border-coral bg-coral/10'
                        : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700'
                    }`}
                  >
                    <Icon size={20} className={isSelected ? 'text-coral' : 'text-zinc-400'} />
                    <div className={`mt-2 font-semibold text-sm ${isSelected ? 'text-white' : 'text-zinc-200'}`}>
                      {name}
                    </div>
                  </button>
                )
              })}
            </div>
            <button
              onClick={handleSavePreferences}
              disabled={savingPrefs}
              className="coral-button px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 disabled:opacity-60"
            >
              {savingPrefs && <Loader2 size={14} className="animate-spin" />}
              {savingPrefs ? 'Đang lưu...' : 'Lưu sở thích'}
            </button>
          </div>
        )
      ) : libraryTab && libraryLoading[libraryTab] ? (
        <div className="p-8 text-center text-zinc-400">Đang tải danh sách...</div>
      ) : libraryTab && libraryErrors[libraryTab] ? (
        <div role="alert" className="p-8 text-center text-zinc-300">
          <p>{libraryErrorText}</p>
          <button className="glass-button mt-3" onClick={() => loadLibrary(libraryTab)}>Thử lại</button>
        </div>
      ) : activeTab === 'following' ? (
        followingChannels.length > 0 ? (
          <div className="video-grid">
            {followingChannels.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => router.push(`/channels/${c.id}`)}
                className="cursor-pointer rounded-2xl bg-zinc-900/50 border border-white/10 hover:border-coral/40 transition-all p-5 flex flex-col items-center gap-3 text-center"
              >
                <Avatar text={c.username.slice(0, 2).toUpperCase()} image={c.avatar} size="large" />
                <span className="text-sm font-semibold text-white">{c.username}</span>
              </button>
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
      ) : activeTab === 'saved' ? (
        savedVideos.length > 0 ? (
          <div className="video-grid">
            {savedVideos.map((v) => (
              <VideoCard key={v.id} item={v} onClick={() => router.push(`/watch/${v.id}`)} />
            ))}
          </div>
        ) : (
          <div className="p-8 rounded-2xl bg-zinc-900/50 border border-white/10 text-center flex flex-col items-center justify-center my-4">
            <Film size={36} className="text-zinc-500 mb-3" />
            <h3 className="text-white font-semibold mb-1 text-sm">Bạn chưa lưu video nào</h3>
            <p className="text-xs text-zinc-400 max-w-sm mb-4">
              Bấm nút "Save" trên trang xem video để lưu video vào đây, xem lại bất cứ lúc nào.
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
