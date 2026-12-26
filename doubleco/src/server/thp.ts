import { listCards } from './cards'
import { getOrder, showOrder } from './orders'

export async function showThp(id: string) {
  const [order, list] = await Promise.all([
    getOrder(id),
    listCards({ order_id: id, status: 'all', page_size: 500 }),
  ])
  const cards = list.cards.toSorted((a, b) => a.number.localeCompare(b.number))
  const shown = showOrder(order)
  return {
    workOrder: shown,
    sizes: order.sizes
      .map((size) => ({
        name: size.name,
        rows: cards
          .filter((card) => card.size_id === size.id)
          .map((card) => {
            const notes = [
              card.is_incomplete && card.incomplete_note
                ? `Kurang: ${card.incomplete_note}`
                : null,
              ...card.inspection_notes,
            ].filter(Boolean)
            return {
              cardNumber: card.number,
              tailorName: card.sewing_workshop_id
                ? `CMT ${card.maker_name}`
                : card.maker_name,
              tailorCode: card.maker_code,
              quantity: card.quantity,
              takenOn: card.taken_on,
              submittedOn: card.handed_in_on,
              receivedQuantity: card.handed_in_on === null ? null : card.quantity,
              okQuantity: card.passed,
              defectiveQuantity: card.rejected,
              notes: notes.join('; ') || null,
            }
          }),
      }))
      .filter((size) => size.rows.length > 0),
  }
}
