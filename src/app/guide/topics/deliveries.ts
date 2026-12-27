import type { Topic } from '../topic'

export const deliveryTopics = {
  receiveFinished: {
    title: 'Terima barang jadi dari finishing',
    places: ['finishingBatches'],
    roles: ['distribution', 'cashier'],
    steps: [
      'Tekan **serahan ke gudang belum diterima** di **Menunggu**.',
      'Hitung barangnya.',
      'Cocok semua? Tekan **Semua sesuai**.',
      'Ada yang beda? Tekan kodenya, ganti angkanya, pilih alasannya, lalu tekan **Terima**.',
    ],
    questions: [
      [
        'Jumlahnya kurang?',
        'Tulis yang benar-benar datang. Selisihnya tercatat dan bisa dicek.',
      ],
      [
        'Mau langsung dikirim ke toko?',
        'Bisa. Setelah diterima, tekan **Kirim barang**. Isinya sudah terisi.',
      ],
      ['Stoknya kapan bertambah?', 'Begitu diterima.'],
    ],
  },
  shipGoods: {
    title: 'Kirim barang ke toko',
    places: ['shipGoods', 'deliveries'],
    roles: ['distribution', 'cashier'],
    steps: [
      'Tekan **Kirim barang**.',
      'Pilih **Dari** dan **Ke**.',
      'Tekan **Tambah kode model**. Bisa pilih banyak kode sekaligus.',
      'Isi jumlahnya, atau tekan **Isi semua kode dengan yang ada**.',
      'Tekan **Simpan**, lalu **Cetak surat jalan**.',
    ],
    questions: [
      [
        'Muncul "Ada yang melebihi stok"?',
        'Kurangi jumlahnya, atau cek barang yang belum diterima dari finishing.',
      ],
      [
        'Terlanjur salah kirim?',
        'Buka surat jalannya, tekan **Batalkan kiriman**. Bisa selama belum diterima.',
      ],
      ['Kirim surat jalan lewat WhatsApp?', 'Tekan **Cetak**, lalu simpan jadi PDF.'],
    ],
  },
  receiveDelivery: {
    title: 'Terima kiriman di toko',
    places: ['deliveries'],
    roles: ['cashier', 'distribution'],
    steps: [
      'Tekan **kiriman belum diterima** di **Menunggu**.',
      'Hitung barangnya, cocokkan dengan layar.',
      'Cocok semua? Tekan **Semua sesuai**.',
      'Ada yang beda? Tekan kodenya, isi yang datang, pilih alasannya, lalu tekan **Terima**.',
    ],
    questions: [
      [
        'Barang belum muncul di kasir?',
        'Kirimannya belum diterima. Terima dulu, baru bisa dijual.',
      ],
      [
        'Salah isi waktu menerima?',
        'Buka surat jalannya, tekan **Batalkan penerimaan**, lalu terima lagi. Bisa selama barangnya masih ada.',
      ],
      [
        'Jumlahnya beda, siapa yang membereskan?',
        'Admin atau owner. Kamu cukup isi yang benar-benar datang.',
      ],
      [
        'Kirimannya tidak kelihatan?',
        'Kasir cuma bisa menerima untuk tokonya sendiri. Minta admin cek **Toko** di akunmu.',
      ],
    ],
  },
  deliveryDifferences: {
    title: 'Bereskan selisih kiriman',
    places: ['deliveries'],
    roles: [],
    steps: [
      'Tekan **surat jalan ada selisihnya** di **Menunggu**.',
      'Tanya pengirim dan penerimanya.',
      'Kurang: pilih **Memang tidak ada**, atau yang masih di pengirim.',
      'Lebih: pilih diambil dari stok pengirim, atau **Biarkan jadi tambahan**.',
      'Tekan **Simpan**.',
    ],
    questions: [
      [
        'Kalau dibiarkan?',
        'Tetap tampil di **Menunggu**, dan stok satu lokasi bisa salah.',
      ],
      [
        'Barangnya ternyata ketemu?',
        'Pilih yang masih di pengirim. Stoknya kembali ke sana.',
      ],
    ],
  },
} satisfies Record<string, Topic>
