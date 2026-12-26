export const byCode = (a: { code: string }, b: { code: string }) =>
  a.code.localeCompare(b.code, 'id', { numeric: true })

export const looseName = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '')
