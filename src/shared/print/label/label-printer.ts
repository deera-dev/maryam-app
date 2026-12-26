import { createBluetoothPrinter } from '../bluetooth-printer'

export const labelPrinter = createBluetoothPrinter({
  storageKey: 'maryam-label-printer',
  unknownCode: 'not_a_label_printer',
  awayCode: 'label_printer_away',
  idleTime: 60_000,
})
