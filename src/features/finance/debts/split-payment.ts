type OpenDebt = { id: string; remaining: number }

export function splitPayment(debts: OpenDebt[], amount: number) {
  let left = amount
  const items = debts.flatMap(({ id, remaining }) => {
    const paid = Math.min(remaining, left)
    left -= paid
    return paid > 0 ? { payable_id: id, amount: paid } : []
  })
  return { items, left }
}

type DatedDebt = OpenDebt & { due_date: string }

export function likelyDebts<Row extends DatedDebt>(debts: Row[], dueUntil: string) {
  const due = debts.filter(({ due_date }) => due_date <= dueUntil)
  return due.length > 0 ? due : debts.slice(0, 1)
}
