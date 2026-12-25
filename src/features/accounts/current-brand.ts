import { useState } from 'react'
import { keepOnDevice, readFromDevice } from '@/lib/device-storage'
import type { StaffBrand } from '@/shared/current-staff'
import { brandFromAddress } from './brand'

const chosenKey = 'maryam-chosen-brand'

export function useCurrentBrand(brands: StaffBrand[]) {
  const [chosen, setChosen] = useState(() => readFromDevice(chosenKey))
  const address = brandFromAddress(window.location.hostname)

  if (address) {
    return {
      brand: brands.find(({ subdomain }) => subdomain === address) ?? null,
      chooseBrand: null,
    }
  }

  function chooseBrand(brandId: string) {
    keepOnDevice(chosenKey, brandId)
    setChosen(brandId)
  }

  return {
    brand: brands.find(({ id }) => id === chosen) ?? brands[0] ?? null,
    chooseBrand: brands.length > 1 ? chooseBrand : null,
  }
}
