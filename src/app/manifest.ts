import type { MetadataRoute } from 'next'
 
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ZJ Card - 奇蹟卡',
    short_name: 'ZJ Card',
    description: '免費的實體禮物卡雲端卡包，支援 7-11 禮物卡，全家即將開放',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: '#F9FAFB',
    theme_color: '#34DA4F',
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  }
}
