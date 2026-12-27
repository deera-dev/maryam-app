import type { ReactNode } from 'react'
import { messages } from '@/shared/messages'
import { a4Portrait, PaperSheet } from '@/shared/print/paper'
import { PrintHeading } from '@/shared/print/print-heading'
import type { TopicId } from './sections'

export type BookPageProps = {
  title: string
  detail?: string
  page: number
  pages: number
  children: ReactNode
}

export function anchorOf(topic: TopicId) {
  return `guide-${topic}`
}

export function BookPage({ title, detail = '', page, pages, children }: BookPageProps) {
  const number = messages.guide.page
    .replace('{page}', String(page))
    .replace('{pages}', String(pages))
  return (
    <PaperSheet
      paper={a4Portrait}
      label={`${title}, ${number}`}
      className="gap-[2.5mm] p-[8mm] text-[3mm] leading-[1.3]"
    >
      <PrintHeading title={title} detail={detail} />
      {children}
      <footer className="text-center font-bold text-[4mm] leading-none">{number}</footer>
    </PaperSheet>
  )
}
