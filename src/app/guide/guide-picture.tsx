import { messages } from '@/shared/messages'

const pictures = import.meta.glob<string>('./pictures/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})

export function pictureOf(topic: string) {
  return pictures[`./pictures/${topic}.webp`]
}

type GuidePictureProps = { topic: string; title: string; className?: string }

export function GuidePicture({ topic, title, className }: GuidePictureProps) {
  const source = pictureOf(topic)
  if (!source) return null
  return (
    <img
      src={source}
      width={780}
      height={1688}
      alt={messages.guide.picture.replace('{title}', title)}
      className={className}
    />
  )
}
