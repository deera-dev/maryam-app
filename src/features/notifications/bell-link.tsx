import { Link } from '@tanstack/react-router'
import { Icon } from '@/shared/icons/icon'
import { messages } from '@/shared/messages'
import { usePhoneState } from '@/shared/push/use-push-phone'
import { usePhoneMessages, useUnreadCount } from './use-notifications'

const texts = messages.notification
const mostShown = 99

export function BellLink() {
  const { data: unread = 0 } = useUnreadCount()
  usePhoneState()
  usePhoneMessages()

  return (
    <Link
      to="/notifications"
      aria-label={
        unread > 0 ? texts.unread.replace('{amount}', String(unread)) : texts.title
      }
      className="press relative flex size-12 items-center justify-center rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-on-satin/70"
    >
      <Icon name="bell" className="size-7 text-satin-icon" />
      {unread > 0 ? (
        <span
          aria-hidden
          className="absolute top-0.5 left-6 flex h-5.5 min-w-5.5 items-center justify-center rounded-full bg-main px-1.5 font-bold text-on-main text-sm leading-none"
        >
          {unread > mostShown ? `${mostShown}+` : unread}
        </span>
      ) : null}
    </Link>
  )
}
