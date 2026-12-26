import { useMutation } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { InstallApp } from '@/shared/install/install-app'
import { useInstallWay } from '@/shared/install/install-way'
import { messages } from '@/shared/messages'
import { type PhoneState, tryPhone } from '@/shared/push/push-phone'
import { usePhoneState, usePhoneSwitch } from '@/shared/push/use-push-phone'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'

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
        <div className="flex flex-wrap items-center gap-x-6">
          <TryPhone />
          <Button
            variant="link"
            size="inline"
            pending={phone.isPending}
            onClick={() => phone.mutate(false)}
          >
            {texts.turnOff}
          </Button>
        </div>
      ) : null}
      <FormError error={phone.error} />
    </section>
  )
}

function PhoneText({ state }: { state: PhoneState }) {
  const isOnIphone = useInstallWay() === 'iphone'
  if (state !== 'unsupported' || !isOnIphone) return <p>{texts[state]}</p>
  return (
    <>
      <p>{texts.install}</p>
      <InstallApp className={`self-start ${linkClasses}`}>
        {messages.install.title}
      </InstallApp>
    </>
  )
}

function TryPhone() {
  const client = useClient()
  const trying = useMutation({ mutationFn: () => tryPhone(client) })
  if (trying.isSuccess) {
    return (
      <p role="status" className="w-full text-muted-foreground">
        {texts.tried}
      </p>
    )
  }
  return (
    <>
      <Button
        variant="link"
        size="inline"
        pending={trying.isPending}
        onClick={() => trying.mutate()}
      >
        {texts.try}
      </Button>
      <FormError error={trying.error} />
    </>
  )
}
