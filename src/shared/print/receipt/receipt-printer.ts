import { useSyncExternalStore } from 'react'
import { keepOnDevice, readFromDevice } from '@/lib/device-storage'
import type { AppClient } from '@/lib/supabase'
import { readErrorCode } from '@/shared/error-messages'
import { messages } from '@/shared/messages'
import { hasBluetooth } from '../bluetooth'
import { createBluetoothPrinter } from '../bluetooth-printer'
import { directPrinter } from '../printer-choice'
import { sendCommands } from '../qz'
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

export const canPrintReceipts = () =>
  directPrinter('receipt') !== undefined || hasBluetooth()

export const printsReceiptsAlone = () =>
  directPrinter('receipt') !== undefined || receiptPrinter.isReady()

export async function sendReceipt(
  client: AppClient,
  write: (columns: number) => ReceiptLine[],
  options?: { mayAsk: boolean },
) {
  const width = readReceiptWidth()
  const lines = write(receiptColumns[width])
  const commands = receiptJob(lines, width, drawReceiptLogo())
  const printer = directPrinter('receipt')
  if (!printer) return receiptPrinter.send(commands, options)
  try {
    await sendCommands(client, printer, { commands, name: messages.receipt.title })
  } catch (error) {
    if (readErrorCode(error) !== 'qz_away' || !receiptPrinter.isReady()) throw error
    await receiptPrinter.send(commands, { mayAsk: false })
  }
}
