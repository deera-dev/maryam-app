import { type FileColumn, type FileRows, fileRows } from '@/shared/list/list-file'
import { messages } from '@/shared/messages'
import type { ProductRow } from './product-requests'

const texts = messages.product

function named(rows: { id: string; name: string }[]) {
  return [...new Map(rows.map(({ id, name }) => [id, name]))]
}

export function productFileRows(products: ProductRow[]): FileRows {
  const sizes = named(
    products.flatMap((product) => product.sizes.filter(({ price }) => price !== null)),
  )
  const places = named(products.flatMap((product) => product.places))
  return fileRows(
    [
      [messages.cutting.code, ({ code }) => code],
      [messages.productModel.period, ({ period_label }) => period_label],
      [messages.fabric.name, ({ main_fabric_name }) => main_fabric_name],
      [messages.cutting.date, ({ cut_on }) => cut_on],
      [messages.sewing.cut, ({ pieces }) => pieces],
      [
        messages.settings.statusLabel,
        ({ status }) => messages.productModel.statuses[status],
      ],
      ...sizes.map(
        ([id, name]): FileColumn<ProductRow> => [
          texts.priceOf.replace('{size}', name),
          (product) => product.sizes.find((size) => size.id === id)?.price ?? null,
        ],
      ),
      [texts.stockLeft, ({ quantity }) => quantity],
      ...places.map(
        ([id, name]): FileColumn<ProductRow> => [
          texts.stockAt.replace('{place}', name),
          (product) => product.places.find((place) => place.id === id)?.quantity ?? null,
        ],
      ),
    ],
    products,
  )
}
