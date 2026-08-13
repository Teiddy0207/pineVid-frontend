import { Suspense } from 'react'
import { VideosView } from '@/src/features/studio/components/videos-view'

export default function VideosPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-zinc-400">Loading videos...</div>}>
      <VideosView />
    </Suspense>
  )
}
