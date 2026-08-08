import { WatchView } from '@/src/features/video/components/watch-view'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WatchPage({ params }: PageProps) {
  const { id } = await params
  return <WatchView id={id} />
}
