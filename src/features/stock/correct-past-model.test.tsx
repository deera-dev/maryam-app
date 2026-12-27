import { screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openStock } from '../../../tests/fake-stock'

it('corrects an old code that was typed wrong', async () => {
  const { server, user } = openStock('/stock/past-models/old', 'admin')
  server.state.answers['GET /rest/v1/product_models'] = () => [
    [
      {
        code: 'W-124-WLF',
        cutter_id: 'wawan',
        sequence_number: 124,
        main_fabric_id: 'wolfis',
        cut_on: '2026-09-01',
        note: null,
      },
    ],
  ]
  server.state.answers['POST /rest/v1/rpc/correct_past_model'] = () => [null, 204]
  const number = await screen.findByLabelText('Nomor')
  expect(number).toHaveValue('124')
  expect(screen.getByRole('link', { name: 'W-124-WLF' })).toBeVisible()
  await user.clear(number)
  await user.type(number, '142')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('correct_past_model')).toMatchObject({
      product_model_id: 'old',
      cutter_id: 'wawan',
      sequence_number: 142,
      cut_on: '2026-09-01',
    }),
  )
  await waitFor(() => expect(user.history.location.href).toBe('/products/old?tab=cut'))
})
