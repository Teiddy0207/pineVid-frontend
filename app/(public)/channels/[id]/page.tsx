import { ChannelDetailView } from '@/src/features/channel/components/channel-detail-view'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function ChannelDetailPage({ params }: PageProps) {
  const { id } = await params
  return <ChannelDetailView channelId={id} />
}
