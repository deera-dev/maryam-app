import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { RetryMessage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { Button } from '@/shared/ui/button'
import { isCardCode, readCardPlace } from './card-number'
import { findCard } from './card-requests'
import { HandedInToday } from './handed-in-today'
import { CardsToInspect } from './inspections/cards-to-inspect'
import { NumberForm } from './number-form'
import { QrCamera } from './qr-camera'
import { signal } from './scan-signal'
import { ScannedCard } from './scanned-card'
import { sewingStaff } from './sewing-roles'

const texts = messages.scan
const outOfView = 4000

export function ScanPage() {
  return (
    <RoleOnly title={texts.title} roles={sewingStaff}>
      <section className="flex flex-col gap-6 pb-6">
        <ScreenHeader title={texts.title} />
        <div className="flex max-w-xl flex-col gap-6">
          <Scanner />
          <CardsToInspect />
          <HandedInToday />
        </div>
      </section>
    </RoleOnly>
  )
}

function Scanner() {
  const [place, setPlace] = useState<string | null>(null)
  const [isStrange, setStrange] = useState(false)
  const lastSeen = useRef({ text: '', at: 0 })

  function read(text: string) {
    const isSame = lastSeen.current.text === text
    const isStillThere = isSame && Date.now() - lastSeen.current.at < outOfView
    lastSeen.current = { text, at: Date.now() }
    if (isStillThere) return
    const found = isCardCode(text) ? readCardPlace(text) : null
    setStrange(!found)
    signal(found ? 'found' : 'blocked')
    if (found) setPlace(found)
  }

  function close() {
    lastSeen.current.at = Date.now()
    setPlace(null)
  }

  if (place) return <FoundCard key={place} place={place} onDone={close} />
  return (
    <>
      <QrCamera onRead={read} />
      {isStrange ? (
        <p role="alert" className="text-destructive">
          {texts.notCard}
        </p>
      ) : null}
      <NumberForm
        onOpen={(typed) => {
          setStrange(false)
          setPlace(typed)
        }}
      />
    </>
  )
}

function FoundCard({ place, onDone }: { place: string; onDone: () => void }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const card = useQuery({
    queryKey: ['sewing_cards', 'scanned', brand.id, place],
    queryFn: () => findCard(client, brand.id, place),
  })

  if (card.data) return <ScannedCard card={card.data} onDone={onDone} />
  if (card.data === undefined && !card.isError) return <Loading />
  return (
    <div className="flex flex-col items-start gap-4">
      {card.isError ? (
        <RetryMessage error={card.error} onRetry={() => card.refetch()} />
      ) : (
        <p role="alert">{texts.notFound.replace('{number}', place)}</p>
      )}
      <Button variant="outline" onClick={onDone}>
        {texts.another}
      </Button>
    </div>
  )
}
