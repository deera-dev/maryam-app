export const sampleBrands = [
  { subdomain: 'contoh-satu', name: 'Brand Contoh Satu' },
  { subdomain: 'contoh-dua', name: 'Brand Contoh Dua' },
]

const appDomain = '.bynamed.com'
const testingAddress = `maryam-dev${appDomain}`

export function brandFromAddress(hostname: string): string | null {
  if (hostname === testingAddress || !hostname.endsWith(appDomain)) return null
  return hostname.slice(0, -appDomain.length)
}
