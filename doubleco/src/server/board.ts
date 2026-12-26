import { categoryOf } from './levels'
import { listOrders } from './work-orders'

export async function showBoard() {
  const { orders } = await listOrders({
    status: 'active',
    sort: 'ordered_desc',
    pageSize: 200,
  })
  const board = orders.map((order) => {
    const cutSizes = order.sizes.filter((size) => (size.cut ?? 0) > 0)
    return {
      id: order.id,
      number: order.code,
      orderedOn: order.ordered_on,
      productCode: order.code,
      category: order.level && categoryOf(order.level),
      cutterName: order.cutter_name,
      cut: order.cut,
      assigned: order.assigned,
      remaining: order.cut - order.assigned,
      cardableItems: cutSizes.filter((size) => (size.cut ?? 0) > size.assigned).length,
      uncutItems: order.sizes.length - cutSizes.length,
    }
  })
  return {
    readyToSplit: board.filter((order) => order.remaining > 0),
    waitingForCut: board.filter((order) => order.cut === 0),
  }
}
