import { messages } from '@/shared/messages'
import { hasBluetooth } from '@/shared/print/bluetooth'
import { hasSerial } from '@/shared/print/serial'
import { canReachThermalPrinter, thermalPrinter } from '@/shared/print/thermal-printer'
import { useChoosing, useRecalledPrinter } from '@/shared/print/use-thermal-printer'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'

const texts = messages.thermalPrinter

export function ThermalPrinterField() {
  return (
    <section
      className="flex w-full max-w-xl flex-col items-start gap-3"
      aria-label={texts.title}
    >
      <h3 className="font-semibold">{texts.title}</h3>
      {canReachThermalPrinter() ? <PrinterChoice /> : <p>{messages.error.noBluetooth}</p>}
    </section>
  )
}

function PrinterChoice() {
  const { isReady } = useRecalledPrinter()
  const first = useChoosing(
    hasSerial() ? thermalPrinter.choosePaired : thermalPrinter.chooseNearby,
  )
  const nearby = useChoosing(thermalPrinter.chooseNearby)
  const isKept = thermalPrinter.isRemembered()
  const status = isKept ? texts.remembered : texts.forgetful
  const mayLookNearby = first.isUnlisted && hasSerial() && hasBluetooth()
  return (
    <>
      <p>{texts.about}</p>
      <p role="status">{isReady ? status : texts.none}</p>
      <div className="flex flex-wrap gap-2">
        <Button
          variant={isReady ? 'outline' : 'default'}
          pending={first.isPending}
          onClick={() => first.mutate()}
        >
          {isReady ? texts.change : texts.choose}
        </Button>
        {isReady ? (
          <Button variant="outline" onClick={() => void thermalPrinter.forget()}>
            {texts.forget}
          </Button>
        ) : null}
      </div>
      {mayLookNearby ? (
        <>
          <p>{texts.notListed}</p>
          <Button
            variant="outline"
            pending={nearby.isPending}
            onClick={() => nearby.mutate()}
          >
            {texts.nearby}
          </Button>
        </>
      ) : null}
      <FormError error={first.error ?? nearby.error} />
    </>
  )
}
