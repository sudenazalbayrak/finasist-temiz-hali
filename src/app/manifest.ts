import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'FinAsist',
    short_name: 'FinAsist',
    description: 'Türkçe kişisel finans asistanı',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#173d33',
    lang: 'tr',
  };
}
