import { Suspense } from 'react'
import { HomeView } from '@/src/features/video/components/home-view'

export default function HomePage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-zinc-400">Đang tải trang chủ...</div>}>
      <HomeView />
    </Suspense>
  )
}
