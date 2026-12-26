export const priced = (lowest_price: number | null, highest_price = lowest_price) => ({
  lowest_price,
  highest_price,
  is_unpriced: false,
})
