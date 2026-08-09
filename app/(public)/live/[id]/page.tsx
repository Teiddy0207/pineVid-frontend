import { LiveRoomView } from '@/src/features/livestream/components/live-room-view'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function LiveRoomPage({ params }: PageProps) {
  const { id } = await params
  return <LiveRoomView id={id} />
}
