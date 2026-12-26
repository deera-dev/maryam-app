import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { useId } from 'react'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { themeChoices, useDisplayChoice } from '@/shared/display/display-choice'
import { InstallApp } from '@/shared/install/install-app'
import { messages } from '@/shared/messages'
import { ReportProblem } from '@/shared/report-problem/report-problem'
import { ScreenMessage } from '@/shared/screen-message'
import { ChangePassword } from './change-password'
import { ChoiceRow, rowClasses } from './choice-row'
import { SignOutButton } from './sign-out-button'

export function AccountPage() {
  const { username, brand } = useCurrentStaff()
  const { theme, largeText, change } = useDisplayChoice()
  const largeTextId = useId()

  return (
    <ScreenMessage title={messages.account.title} body={username}>
      <div className="panel w-full max-w-md overflow-hidden px-4 *:last:border-b-0">
        <Link to="/notifications" className={rowClasses}>
          <span className="font-semibold">{messages.notification.title}</span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        </Link>
        <Link to="/account/profile" className={rowClasses}>
          <span className="font-semibold">{messages.profile.title}</span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        </Link>
        <Link to="/account/drafts" className={rowClasses}>
          <span className="font-semibold">{messages.drafts.title}</span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        </Link>
        <ChangePassword />
        <ChoiceRow
          name="theme"
          title={messages.display.theme}
          chosen={theme}
          choices={themeChoices.map((value) => ({
            value,
            label: messages.display.themes[value],
          }))}
          onChoose={(value) => change({ theme: value })}
        />
        <label htmlFor={largeTextId} className={rowClasses}>
          <span className="font-semibold">{messages.display.largeText}</span>
          <input
            id={largeTextId}
            type="checkbox"
            checked={largeText}
            onChange={(event) => change({ largeText: event.target.checked })}
            className="toggle outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50"
          />
        </label>
        <InstallApp className={rowClasses}>
          <span className="font-semibold">{messages.install.title}</span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        </InstallApp>
        {managesBrand(brand) ? null : (
          <Link to="/problem-reports" className={rowClasses}>
            <span className="font-semibold">{messages.problemReport.mine}</span>
            <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
          </Link>
        )}
        <ReportProblem
          trigger={
            <button type="button" className={rowClasses}>
              <span className="font-semibold">{messages.reportProblem.title}</span>
              <ChevronRight
                aria-hidden
                className="size-5 shrink-0 text-muted-foreground"
              />
            </button>
          }
        />
      </div>
      <SignOutButton />
    </ScreenMessage>
  )
}
