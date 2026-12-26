import { InstallApp } from '@/shared/install/install-app'
import { useInstallWay } from '@/shared/install/install-way'
import { messages } from '@/shared/messages'
import type { PhoneState } from '@/shared/push/push-phone'
import { readPushPlace } from '@/shared/push/push-place'
import { usePhoneState, usePhoneSwitch } from '@/shared/push/use-push-phone'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { TryPhone } from './try-phone'

const texts = messages.notification.phone
const linkClasses = 'font-bold text-primary underline underline-offset-4 min-h-11'

export function PhonePanel() {
  const { data: state } = usePhoneState()
  const phone = usePhoneSwitch()
  if (!state) return null

  return (
    <section aria-label={texts.title} className="panel flex flex-col gap-3 p-5">
      <h2 className="font-bold text-lg">{texts.title}</h2>
      <PhoneText state={state} />
      {state === 'off' ? (
        <Button
          className="self-start"
          pending={phone.isPending}
          onClick={() => phone.mutate(true)}
        >
          {texts.turnOn}
        </Button>
      ) : null}
      {state === 'on' ? (
        <TryPhone>
          <Button
            variant="link"
            size="inline"
            pending={phone.isPending}
            onClick={() => phone.mutate(false)}
          >
            {texts.turnOff}
          </Button>
        </TryPhone>
      ) : null}
      <FormError error={phone.error} />
    </section>
  )
}

function PhoneText({ state }: { state: PhoneState }) {
  const isOnIphone = useInstallWay() === 'iphone'
  if (state !== 'unsupported' || !isOnIphone) {
    return <p>{texts[state].replace('{place}', texts.places[readPushPlace()])}</p>
  }
  return (
    <>
      <p>{texts.install}</p>
      <InstallApp className={`self-start ${linkClasses}`}>
        {messages.install.title}
      </InstallApp>
    </>
  )
}
