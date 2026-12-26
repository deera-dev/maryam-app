import { Link } from '@tanstack/react-router'
import type { Customer } from '@/shared/customers/customer-requests'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import {
  cardClasses,
  cardListClasses,
  RecordRow,
  rowClasses,
} from '@/shared/records/record-row'

const texts = messages.customer

export function ResellerDetails({ resellers }: Pick<Customer, 'resellers'>) {
  return (
    <div className="flex flex-col gap-3">
      <p>{texts.changeReseller}</p>
      <ul aria-label={messages.reseller.title} className={cardListClasses}>
        {resellers.map(({ id, name, region }) => (
          <li key={id} className={cardClasses}>
            <Link
              to="/resellers/$resellerId"
              params={{ resellerId: id }}
              className={rowClasses}
            >
              <RecordRow name={joinFacts([name, region])} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
