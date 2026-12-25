const fieldPattern = /("(?:[^"]|"")*"|[^",\r\n]*)(,|\r?\n|$)/gy

export function readCsv(text: string): Record<string, string>[] {
  const rows: string[][] = []
  let row: string[] = []
  fieldPattern.lastIndex = 0
  while (fieldPattern.lastIndex < text.length) {
    const found = fieldPattern.exec(text)
    if (!found) throw new Error('This is not a CSV file')
    const [, field = '', end] = found
    row.push(field.startsWith('"') ? field.slice(1, -1).replaceAll('""', '"') : field)
    if (end !== ',') {
      rows.push(row)
      row = []
    }
  }
  if (row.length > 0) rows.push(row)
  const [names = [], ...records] = rows
  return records.map((fields) =>
    Object.fromEntries(names.map((name, place) => [name, fields[place] ?? ''])),
  )
}
