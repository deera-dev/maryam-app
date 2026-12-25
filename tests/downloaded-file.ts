import { vi } from 'vitest'

export function watchDownloads() {
  const files: { name: string; content: Blob }[] = []
  const latest: { content?: Blob } = {}
  vi.stubGlobal(
    'URL',
    Object.assign(URL, {
      createObjectURL: (content: Blob) => {
        latest.content = content
        return 'blob:download'
      },
      revokeObjectURL: () => undefined,
    }),
  )
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    if (this.download && latest.content) {
      files.push({ name: this.download, content: latest.content })
    }
  })
  return {
    files,
    async lines() {
      const text = await files.at(-1)?.content.text()
      return (text ?? '').replace('\uFEFF', '').split('\r\n')
    },
  }
}
