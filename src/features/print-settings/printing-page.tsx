import { Link } from '@tanstack/react-router'
import { holdsRole, managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { ScreenHeader } from '@/shared/screen-header'
import { Button } from '@/shared/ui/button'
import { PrinterFields } from './printer-fields'
import {
  directPrintingStaff,
  labelStaff,
  printingStaff,
  receiptStaff,
  shiftingStaff,
} from './printing-roles'
import { ReceiptPrinterFields } from './receipt-printer-fields'
import { ThermalPrinterField } from './thermal-printer-field'

const texts = messages.printing

export function PrintingPage() {
  const { brand } = useCurrentStaff()
  return (
    <RoleOnly title={texts.title} roles={printingStaff}>
      <section className="flex flex-col gap-8 pb-6">
        <ScreenHeader
          title={texts.title}
          back={
            managesBrand(brand) ? (
              <BackLink to="/settings">{messages.settings.title}</BackLink>
            ) : undefined
          }
        />
        {holdsRole(brand, receiptStaff) ? (
          <ReceiptPrinterFields />
        ) : holdsRole(brand, labelStaff) ? (
          <ThermalPrinterField />
        ) : null}
        {holdsRole(brand, directPrintingStaff) ? <PrinterFields /> : null}
        {holdsRole(brand, shiftingStaff) ? (
          <section className="flex max-w-xl flex-col items-start gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="title text-2xl">{texts.shift}</h2>
              <p>{texts.shiftFor}</p>
            </div>
            <Button asChild variant="outline">
              <Link to="/print/shift">{texts.openShift}</Link>
            </Button>
          </section>
        ) : null}
      </section>
    </RoleOnly>
  )
}
