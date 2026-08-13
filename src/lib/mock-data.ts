import { VideoItem, ChannelItem } from '@/src/types'

export const images = {
  space: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=1200&q=80',
  gaming: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=800&q=80',
  studio: 'https://images.unsplash.com/photo-1598550476439-6847785fcea6?auto=format&fit=crop&w=800&q=80',
  concert: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=800&q=80',
  city: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=800&q=80',
  ocean: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
  camera: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80',
  desk: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=800&q=80',
}

export const liveStreams: VideoItem[] = [
  { id: '1', title: 'Exploring the edge of the universe', creator: 'Luna Chen', avatar: 'LC', image: images.space, views: '24.8K', time: 'Live now', duration: '02:14:08', category: 'Science', live: true, viewers: '24.8K', hls_url: 'http://localhost:8082/live/sk_live_8h2k_92md_71px.m3u8' },
  { id: '2', title: 'Ranked grind · road to Radiant', creator: 'Kaito', avatar: 'K', image: images.gaming, views: '8.2K', time: 'Live now', duration: '01:48:20', category: 'Gaming', live: true, viewers: '8.2K' },
  { id: '3', title: 'Late night studio session', creator: 'Mara Vale', avatar: 'MV', image: images.studio, views: '3.4K', time: 'Live now', duration: '00:52:44', category: 'Music', live: true, viewers: '3.4K' },
]

export const videos: VideoItem[] = [
  { id: '4', title: 'The quiet art of making a great film', creator: 'Frame by Frame', avatar: 'FF', image: images.camera, views: '182K', time: '2 hours ago', duration: '18:42', category: 'Film' },
  { id: '5', title: 'A city built for the future', creator: 'Atlas Studio', avatar: 'AS', image: images.city, views: '96K', time: '5 hours ago', duration: '12:08', category: 'Travel' },
  { id: '6', title: 'Building a calmer creative practice', creator: 'Mara Vale', avatar: 'MV', image: images.desk, views: '64K', time: 'Yesterday', duration: '26:15', category: 'Lifestyle' },
  { id: '7', title: 'Blue hours: a film from the coast', creator: 'Luna Chen', avatar: 'LC', image: images.ocean, views: '41K', time: 'Yesterday', duration: '08:31', category: 'Travel' },
]

export const channels: ChannelItem[] = [
  { id: 'mock-1', name: 'Luna Chen', handle: '@lunachen', avatar: 'LC', followers: '128K', live: true, category: 'Science', color: 'violet' },
  { id: 'mock-2', name: 'Kaito', handle: '@kaito.gg', avatar: 'K', followers: '84K', live: true, category: 'Gaming', color: 'blue' },
  { id: 'mock-3', name: 'Mara Vale', handle: '@maravale', avatar: 'MV', followers: '62K', live: true, category: 'Music', color: 'coral' },
  { id: 'mock-4', name: 'Frame by Frame', handle: '@framebyframe', avatar: 'FF', followers: '46K', live: false, category: 'Film', color: 'amber' },
  { id: 'mock-5', name: 'Atlas Studio', handle: '@atlasstudio', avatar: 'AS', followers: '39K', live: false, category: 'Travel', color: 'green' },
]
