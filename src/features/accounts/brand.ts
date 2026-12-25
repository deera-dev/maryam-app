import type { StaffBrand } from '@/shared/current-staff'

const appDomain = '.bynamed.com'
const testingSuffix = /-dev$/
const seededSubdomain = 'contoh-satu'

export function brandFromAddress(hostname: string): string | null {
  if (!hostname.endsWith(appDomain)) return null
  return hostname.slice(0, -appDomain.length).replace(testingSuffix, '')
}

export function brandToJoin(hostname: string) {
  return brandFromAddress(hostname) ?? seededSubdomain
}

export function brandToOpen(brands: StaffBrand[], hostname: string) {
  const address = brandFromAddress(hostname)
  if (address === null) return brands[0] ?? null
  return brands.find(({ subdomain }) => subdomain === address) ?? null
}
