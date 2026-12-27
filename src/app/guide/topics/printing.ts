import type { Topic } from '../topic'

export const printingTopics = {
  printer: {
    title: 'Sambungkan printer',
    places: ['printing'],
    steps: [
      'Buka **Printer** lewat **Cari**.',
      'HP Android: nyalakan Bluetooth, tekan **Pilih printer**.',
      'Laptop: buka aplikasi QZ Tray, lalu pilih printernya.',
      'Pilih **Lebar kertas**, lalu tekan **Cetak contoh struk**.',
    ],
    questions: [
      [
        'Yang keluar huruf acak atau kertas kosong?',
        'Ganti **Cara cetak**: dari **Cara 1** ke **Cara 2**, atau sebaliknya.',
      ],
      ['Garisnya turun ke baris kedua?', 'Pilih **58 mm**.'],
      ['Bisa dari iPhone?', 'Cetak langsung tidak bisa. Pakai HP Android atau laptop.'],
      ['Cetakannya miring atau kepotong?', 'Tekan **Atur geseran** di komputer itu.'],
    ],
  },
  printShift: {
    title: 'Geser cetakan yang tidak pas',
    places: ['printShift'],
    steps: [
      'Buka **Printer**, tekan **Atur geseran**.',
      'Pilih kertasnya, lalu tekan **Cetak halaman uji**.',
      'Ukur garisnya. Harus 10 mm dari tepi kertas.',
      'Belum pas? Geser, lalu tekan **Simpan geseran**.',
    ],
    questions: [
      [
        'Berlaku di komputer lain?',
        'Ya, geserannya dipakai semua orang. Pilihan printernya yang per komputer.',
      ],
    ],
  },
} satisfies Record<string, Topic>
