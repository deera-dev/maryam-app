export function fakeReports(slipId: () => string | null) {
  return {
    'POST /rest/v1/rpc/list_payroll_days': () => [
      [
        { level: 'easy', weekday: 1, pieces: 6, wage: 10_000 },
        { level: 'medium', weekday: 4, pieces: 9, wage: 20_000 },
      ].map((day) => ({
        ...day,
        worker_id: 'sari',
        wage_payment_id: slipId(),
      })),
    ],
    'POST /rest/v1/rpc/list_payroll_extras': () => [
      Array.from({ length: 9 }, (_, index) => ({
        id: `extra-${index}`,
        wage_payment_id: 'slip',
        kind: index === 0 ? 'deduction' : 'addition',
        title: `Contoh ${index}`,
        amount: 1000,
      })),
    ],
    'POST /rest/v1/rpc/list_worker_books': () => [
      [
        {
          worker_id: 'sari',
          worker_code: '29',
          worker_name: 'Sari',
          account_provider: 'Bank Contoh',
          account_number: '000111222',
          account_holder: 'Sari',
          opening_balance: 20_000,
          weeks: Array.from({ length: 41 }, (_, index) => ({
            pays_on: new Date(Date.UTC(2026, 0, 3 + index * 7))
              .toISOString()
              .slice(0, 10),
            wage: 30_000,
            advance: 0,
            repayment: index === 0 ? 5000 : 0,
            balance: 15_000,
          })),
        },
      ],
    ],
  }
}
