import { keepOnDevice, readFromDevice } from '@/lib/device-storage'
import { directPrinter } from './printer-choice'

export type RollPaper = 'label' | 'receipt'

const storageKey = 'maryam-loaded-paper'

const isShared = () => directPrinter('label') === directPrinter('receipt')

export const keepLoadedPaper = (paper: RollPaper) => {
  if (isShared()) keepOnDevice(storageKey, paper)
}

export function needsOtherPaper(paper: RollPaper) {
  const loaded = readFromDevice(storageKey)
  return isShared() && loaded !== null && loaded !== paper
}
