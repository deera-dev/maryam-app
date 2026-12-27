const minimum = {
  size_id: 'midi',
  size_name: 'Midi',
  minimum_quantity: null as number | null,
  quantity: 8,
  is_low: false,
}

export const minimumAnswers = {
  'POST /rest/v1/rpc/get_product_minimums': () => [
    [
      { ...minimum, minimum_quantity: 10, is_low: true },
      { ...minimum, size_id: 'jumbo', size_name: 'Jumbo', quantity: 0 },
    ],
  ],
  'POST /rest/v1/rpc/save_product_minimums': () => [null, 204],
}
