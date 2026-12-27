type Choice = { id: string; name: string; archived_at: string | null }

const choice = (id: string, name: string, archived_at: string | null = null): Choice => ({
  id,
  name,
  archived_at,
})

export const choiceAnswers = {
  'GET /rest/v1/suppliers': (): [unknown] => [
    [choice('cotton', 'Toko Kain'), choice('old', 'Toko Lama', 'x')],
  ],
  'GET /rest/v1/fabric_types': (): [unknown] => [[choice('plain', 'Polos')]],
  'GET /rest/v1/addition_kinds': (): [unknown] => [
    [choice('bonus', 'Bonus'), choice('overtime', 'Lembur')],
  ],
  'GET /rest/v1/deduction_kinds': (): [unknown] => [
    [choice('fine', 'Denda'), choice('damage', 'Ganti barang rusak')],
  ],
  'GET /rest/v1/supply_types': (): [unknown] => [[choice('thread', 'Benang')]],
  'GET /rest/v1/colors': (): [unknown] => [
    [choice('black', 'Hitam'), choice('white', 'Putih')],
  ],
  'GET /rest/v1/cutters': (): [unknown] => [[choice('wawan', 'Wawan')]],
  'GET /rest/v1/cash_accounts': (): [unknown] => [[choice('bank', 'Rekening contoh')]],
}
