import { messages } from '@/shared/messages'

export function transferLabel(amount: number) {
  return amount < 0 ? messages.payroll.brought : messages.payroll.transfer
}

export function splitTransfers(lines: { transfer_amount: number }[]) {
  const brought = lines.filter(({ transfer_amount: amount }) => amount < 0)
  const add = (amounts: { transfer_amount: number }[]) =>
    amounts.reduce((sum, { transfer_amount: amount }) => sum + amount, 0)
  return {
    paid: add(lines) - add(brought),
    brought: -add(brought),
    bringers: brought.length,
  }
}
