import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useSearch } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatNumber } from '@/shared/format'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { listCardsToPrint, type PrintChoice, recordPrints } from './card-requests'
import { CardSheet } from './card-sheet'
import { qrImage } from './qr'
import { sewingStaff } from './sewing-roles'

const texts = messages.printCards

export function PrintCardsPage() {
  return (
    <RoleOnly title={texts.title} roles={sewingStaff}>
      <PrintCards />
    </RoleOnly>
  )
}

function PrintCards() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const choice: PrintChoice = useSearch({ strict: false })
  const { model = '', card = '' } = choice
  const cards = useQuery({
    queryKey: ['printed-cards', choice],
    queryFn: async () => {
      const found = await listCardsToPrint(client, choice)
      return Promise.all(
        found.map(async (one) => ({ ...one, qr: await qrImage(one.number) })),
      )
    },
    refetchOnWindowFocus: false,
  })
  const record = useMutation({
    mutationFn: (ids: string[]) => recordPrints(client, ids),
    onSettled: () => refreshRecords(queryClient),
  })
  const back = card ? (
    <BackLink to="/sewing-cards/$cardId" params={{ cardId: card }}>
      {messages.sewingCard.title}
    </BackLink>
  ) : (
    <BackLink to="/sewing/$modelId" params={{ modelId: model }}>
      {messages.sewingCard.title}
    </BackLink>
  )

  if (cards.data === undefined) {
    return cards.isError ? (
      <RetryPage error={cards.error} onRetry={() => cards.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (cards.data.length === 0) {
    return (
      <ScreenMessage title={texts.title} body={texts.nothing} back={back}>
        {choice.new && model ? (
          <Button asChild variant="outline">
            <Link to="/print/sewing-cards" search={{ model }}>
              {texts.all}
            </Link>
          </Button>
        ) : null}
      </ScreenMessage>
    )
  }
  return (
    <>
      <style>{'@page { size: 60mm 100mm; margin: 0; }'}</style>
      <div className="print:hidden">
        <ScreenMessage title={texts.title} body={texts.paper} back={back}>
          <Button
            onClick={() => {
              record.mutate(cards.data.map(({ id }) => id))
              window.print()
            }}
          >
            {texts.print.replace('{amount}', formatNumber(cards.data.length))}
          </Button>
          {choice.new ? (
            <Button asChild variant="outline">
              <Link to="/sewing">{texts.nextModel}</Link>
            </Button>
          ) : null}
        </ScreenMessage>
      </div>
      <div className="flex flex-wrap gap-6 pb-10 print:block print:pb-0">
        {cards.data.map(({ qr, ...one }) => (
          <CardSheet key={one.id} card={one} brandName={brand.name} qr={qr} />
        ))}
      </div>
    </>
  )
}
