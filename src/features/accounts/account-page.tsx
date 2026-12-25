import { Navigate } from '@tanstack/react-router'
import { Check, ChevronRight } from 'lucide-react'
import { useId } from 'react'
import { themeChoices, useDisplayChoice } from '@/shared/display/display-choice'
import { messages } from '@/shared/messages'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { Sheet } from '@/shared/ui/sheet'
import { useSession } from './session'

const rowClasses =
  'flex min-h-14 w-full items-center justify-between gap-4 border-b py-2 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50'

export function AccountPage() {
  const { session, signOut } = useSession()
  const { theme, largeText, change } = useDisplayChoice()
  const largeTextId = useId()

  if (session === null) return <Navigate to="/sign-in" replace />

  return (
    <ScreenMessage title={messages.account.title}>
      <div className="w-full max-w-sm border-t">
        <Sheet
          name="theme"
          title={messages.display.theme}
          trigger={
            <button type="button" className={rowClasses}>
              <span className="font-semibold">{messages.display.theme}</span>
              <span className="flex items-center gap-2 text-muted-foreground">
                {messages.display.themes[theme]}
                <ChevronRight aria-hidden className="size-5" />
              </span>
            </button>
          }
        >
          {(close) => (
            <div>
              {themeChoices.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  aria-pressed={choice === theme}
                  className={rowClasses}
                  onClick={() => {
                    change({ theme: choice })
                    close()
                  }}
                >
                  <span className="font-semibold">{messages.display.themes[choice]}</span>
                  {choice === theme ? (
                    <Check aria-hidden className="size-6 text-primary" />
                  ) : null}
                </button>
              ))}
            </div>
          )}
        </Sheet>
        <label htmlFor={largeTextId} className={rowClasses}>
          <span className="font-semibold">{messages.display.largeText}</span>
          <input
            id={largeTextId}
            type="checkbox"
            checked={largeText}
            onChange={(event) => change({ largeText: event.target.checked })}
            className="size-6 accent-primary"
          />
        </label>
      </div>
      <Button variant="outline" onClick={() => signOut()}>
        {messages.account.signOut}
      </Button>
    </ScreenMessage>
  )
}
