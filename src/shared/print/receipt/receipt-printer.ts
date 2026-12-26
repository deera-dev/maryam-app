import { useSyncExternalStore } from 'react'
import { keepOnDevice, readFromDevice } from '@/lib/device-storage'
import { createBluetoothPrinter } from '../bluetooth-printer'
import { receiptJob } from './receipt-job'
import {
  type ReceiptLine,
  type ReceiptWidth,
  receiptColumns,
  receiptWidths,
} from './receipt-lines'
import { drawReceiptLogo } from './receipt-logo'

const widthKey = 'maryam-receipt-width'

export const receiptPrinter = createBluetoothPrinter({
  storageKey: 'maryam-receipt-printer',
  unknownCode: 'not_a_receipt_printer',
  awayCode: 'receipt_printer_away',
})

export function readReceiptWidth(): ReceiptWidth {
  const kept = readFromDevice(widthKey)
  return receiptWidths.find((width) => width === kept) ?? '58'
}

export function keepReceiptWidth(width: ReceiptWidth) {
  keepOnDevice(widthKey, width)
}

export function useReceiptPrinterReady() {
  return useSyncExternalStore(receiptPrinter.subscribe, receiptPrinter.isReady)
}

export function sendReceipt(
  write: (columns: number) => ReceiptLine[],
  options?: { mayAsk: boolean },
) {
  const width = readReceiptWidth()
  const lines = write(receiptColumns[width])
  return receiptPrinter.send(receiptJob(lines, width, drawReceiptLogo()), options)
}
