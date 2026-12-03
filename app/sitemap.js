import { SITE_URL } from '@/lib/site'

const STATIC_PAGES = [
  { path: '', priority: 1, changeFrequency: 'weekly' },
  { path: '/get-prices', priority: 0.9, changeFrequency: 'monthly' },
  { path: '/reviews', priority: 0.6, changeFrequency: 'weekly' },
  { path: '/about', priority: 0.5, changeFrequency: 'yearly' },
  { path: '/contact', priority: 0.5, changeFrequency: 'yearly' },
  { path: '/login', priority: 0.3, changeFrequency: 'yearly' },
  { path: '/register', priority: 0.3, changeFrequency: 'yearly' },
]

export const revalidate = 86400

export default async function sitemap() {
  const now = new Date()

  return STATIC_PAGES.map((p) => ({
    url: `${SITE_URL}${p.path}`,
    lastModified: now,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }))
}