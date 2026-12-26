import { useRef } from 'react'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { useSamplePhotos } from './use-sample-photos'

const texts = messages.doubleco.photos
const count = (text: string, amount: number) =>
  text.replace('{amount}', formatNumber(amount))

export function SamplePhotos({ brandId }: { brandId: string }) {
  const folder = useRef<HTMLInputElement>(null)
  const photos = useSamplePhotos(brandId)
  const { missing, matched, unmatched, isChosen, added, add } = photos
  const isDone = add.isSuccess && matched.length === 0

  if (missing.length === 0 && !isDone) return null
  return (
    <section
      className="panel flex flex-col items-start gap-4 p-4"
      aria-label={texts.title}
    >
      <h2 className="title text-2xl">{texts.title}</h2>
      {isDone ? <p role="status">{count(texts.done, added)}</p> : null}
      {missing.length > 0 ? (
        <>
          <p>{count(texts.missing, missing.length)}</p>
          <input
            ref={folder}
            type="file"
            multiple
            webkitdirectory=""
            aria-label={texts.choose}
            className="hidden"
            onChange={({ target }) => {
              photos.choose(target.files)
              target.value = ''
            }}
          />
          <Button
            variant={matched.length > 0 ? 'outline' : undefined}
            disabled={add.isPending}
            onClick={() => folder.current?.click()}
          >
            {isChosen ? texts.chooseAgain : texts.choose}
          </Button>
        </>
      ) : null}
      {isChosen && missing.length > 0 && !add.isPending ? (
        <p>
          {count(matched.length > 0 ? texts.matched : texts.noneMatched, matched.length)}
          {matched.length > 0 && unmatched.length > 0
            ? ` ${count(texts.unmatched, unmatched.length)} ${unmatched.map(({ code }) => code).join(', ')}`
            : ''}
        </p>
      ) : null}
      <FormError error={add.error} />
      {matched.length > 0 ? (
        <Button pending={add.isPending} onClick={() => add.mutate(matched)}>
          {add.isPending
            ? count(texts.adding, added).replace('{total}', formatNumber(matched.length))
            : count(add.isError ? texts.addAgain : texts.add, matched.length)}
        </Button>
      ) : null}
    </section>
  )
}
