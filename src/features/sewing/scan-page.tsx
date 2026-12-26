import { Link, useSearch } from '@tanstack/react-router'
import { useRef } from 'react'
import { useCurrentStaff } from '@/shared/current-staff'
import { OtherDrafts } from '@/shared/drafts/other-drafts'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { ScreenHeader } from '@/shared/screen-header'
import { type CodeReader, HandInsForm } from './hand-ins/hand-ins-form'
import { HandedInToday } from './handed-in-today'
import { QrCamera } from './qr-camera'
import { sewingStaff } from './sewing-roles'
import { useScannedCodes } from './use-scanned-codes'

const texts = messages.scan

export function ScanPage() {
  return (
    <RoleOnly title={texts.title} roles={sewingStaff}>
      <Scan />
    </RoleOnly>
  )
}

function Scan() {
  const { brand } = useCurrentStaff()
  const { draft }: { draft?: string } = useSearch({ strict: false })
  const reader = useRef<CodeReader>(null)
  const read = useScannedCodes(reader)

  return (
    <section className="flex flex-col gap-6 pb-6">
      <ScreenHeader title={texts.title} />
      <div className="flex max-w-xl flex-col gap-6">
        <QrCamera onRead={read} />
        <HandInsForm draftId={draft} reader={reader} />
        <OtherDrafts brandId={brand.id} formName="sewing_hand_in">
          {(id, text) => (
            <Link to="/sewing/scan" search={{ draft: id }} className={rowClasses}>
              <RecordRow name={text} />
            </Link>
          )}
        </OtherDrafts>
        <HandedInToday />
      </div>
    </section>
  )
}
