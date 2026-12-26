import { keepOnDevice, readFromDevice } from '@/lib/device-storage'
import type { AppClient } from '@/lib/supabase'
import { readErrorCode } from '@/shared/error-messages'
import { messages } from '@/shared/messages'
import { keepLoadedPaper } from '../loaded-paper'
import { directPrinter } from '../printer-choice'
import { sendCommands } from '../qz'
import {
  canReachThermalPrinter,
  type SendOptions,
  thermalPrinter,
} from '../thermal-printer'
import { drawReceipt } from './draw-receipt'
import { receiptJob } from './receipt-job'
import {
  type ReceiptLine,
  type ReceiptWidth,
  receiptColumns,
  receiptWidths,
} from './receipt-lines'
import { drawReceiptLogo } from './receipt-logo'
import { receiptPictureJob } from './receipt-picture-job'

const widthKey = 'maryam-receipt-width'
const languageKey = 'maryam-receipt-language'

export const receiptLanguages = ['escpos', 'tspl'] as const
export type ReceiptLanguage = (typeof receiptLanguages)[number]

export function readReceiptWidth(): ReceiptWidth {
  const kept = readFromDevice(widthKey)
  return receiptWidths.find((width) => width === kept) ?? '80'
}

export function keepReceiptWidth(width: ReceiptWidth) {
  keepOnDevice(widthKey, width)
}

export function readReceiptLanguage(): ReceiptLanguage {
  const kept = readFromDevice(languageKey)
  return receiptLanguages.find((language) => language === kept) ?? 'escpos'
}

export function keepReceiptLanguage(language: ReceiptLanguage) {
  keepOnDevice(languageKey, language)
}

export const canPrintReceipts = () =>
  directPrinter('receipt') !== undefined || canReachThermalPrinter()

export const printsReceiptsAlone = () =>
  directPrinter('receipt') !== undefined ||
  (canReachThermalPrinter() && thermalPrinter.wasChosen())

function writeCommands(write: (columns: number) => ReceiptLine[]) {
  const width = readReceiptWidth()
  const lines = write(receiptColumns[width])
  return readReceiptLanguage() === 'tspl'
    ? receiptPictureJob(drawReceipt(lines, width), width)
    : receiptJob(lines, width, drawReceiptLogo())
}

async function sendCommandsToPrinter(
  client: AppClient,
  commands: Uint8Array,
  options: SendOptions,
) {
  const printer = directPrinter('receipt')
  if (!printer) return thermalPrinter.send(commands, options)
  try {
    await sendCommands(client, printer, { commands, name: messages.receipt.title })
  } catch (error) {
    if (readErrorCode(error) !== 'qz_away' || !thermalPrinter.isReady()) throw error
    await thermalPrinter.send(commands, { ...options, mayAsk: false })
  }
}

export async function sendReceipt(
  client: AppClient,
  write: (columns: number) => ReceiptLine[],
  { mayAsk = true } = {},
) {
  const staysOpen = readReceiptLanguage() === 'tspl'
  await sendCommandsToPrinter(client, writeCommands(write), { mayAsk, staysOpen })
  keepLoadedPaper('receipt')
}
