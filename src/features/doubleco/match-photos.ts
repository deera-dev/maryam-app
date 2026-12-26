export type MissingPhoto = { work_order_id: string; code: string; file_name: string }
export type MatchedPhoto = { order: MissingPhoto; file: File }

const madeUpName = /[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/

function nameOf(fileName: string) {
  const name = fileName.toLowerCase()
  return madeUpName.exec(name)?.[0] ?? name
}

export function matchPhotos(missing: MissingPhoto[], files: File[]) {
  const byName = new Map(files.map((file) => [nameOf(file.name), file]))
  const matched: MatchedPhoto[] = []
  const unmatched: MissingPhoto[] = []
  for (const order of missing) {
    const file = byName.get(nameOf(order.file_name))
    if (file) matched.push({ order, file })
    else unmatched.push(order)
  }
  return { matched, unmatched }
}
