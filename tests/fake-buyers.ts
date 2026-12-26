export const known = {
  id: 'ani',
  name: 'Bu Ani',
  phone: '0812 0000 1111',
  phone_ending: '111',
  address: 'Jalan Contoh 7',
  regions: [] as string[],
}

export const buyerAnswers = (contacts: boolean) => ({
  'POST /rest/v1/rpc/find_customers': ({ typed }: { typed: string }) => [
    /^(bu a|ani|0812)/i.test(typed)
      ? [{ ...known, ...(contacts ? {} : { phone: null, address: null }) }]
      : [],
  ],
})
