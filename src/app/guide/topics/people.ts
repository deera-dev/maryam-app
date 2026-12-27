import type { Topic } from '../topic'

export const peopleTopics = {
  approveStaff: {
    title: 'Setujui staf yang baru daftar',
    places: ['staff'],
    roles: 'owner',
    steps: [
      'Tekan **staf baru minta akses** di **Menunggu**.',
      'Tekan orangnya, pilih **Peran**. Boleh lebih dari satu.',
      'Kasir dan distribusi: pilih juga lokasinya di **Toko**.',
      'Tekan **Setujui**.',
    ],
    questions: [
      ['Tidak kenal orangnya?', 'Tekan **Tolak**.'],
      [
        'Peran apa untuk siapa?',
        'Pilih sesuai tugasnya. Panduan tiap peran bisa kamu lihat di **Panduan**.',
      ],
    ],
  },
  createStaff: {
    title: 'Buatkan akun untuk staf',
    places: ['newStaff'],
    steps: [
      'Buka **Staf**, tekan **Buat akun**.',
      'Isi **Nama pengguna** dan **Kata sandi sementara**.',
      'Pilih **Peran**. Lalu tekan **Buat akun**.',
      'Beri tahu orangnya nama pengguna dan kata sandi itu.',
    ],
    questions: [
      [
        'Aku jadi tahu kata sandinya?',
        'Cuma yang sementara. Orangnya wajib menggantinya waktu pertama masuk.',
      ],
      ['Harus dibuatkan?', 'Tidak. Staf bisa daftar sendiri, lalu kamu setujui.'],
    ],
  },
  staffAccess: {
    title: 'Ganti peran atau tutup akun staf',
    places: ['staff'],
    roles: [],
    steps: [
      'Buka **Staf**, tekan orangnya.',
      'Ganti **Peran** atau **Toko**, lalu tekan **Simpan**.',
      'Sudah berhenti? Tekan **Tutup akun**.',
    ],
    questions: [
      [
        'Siapa yang bisa memberi peran admin dan keuangan?',
        'Cuma owner. Izin khusus dan membuka lagi akun yang ditutup juga cuma owner.',
      ],
      [
        'Apa itu izin khusus?',
        'Tambahan di luar peran, misal **Lihat gaji** atau **Batalkan transaksi**.',
      ],
      ['Akun ditutup, catatannya hilang?', 'Tidak. Semua catatannya tetap ada.'],
    ],
  },
  passwordRequests: {
    title: 'Bantu staf yang lupa kata sandi',
    places: ['passwordRequests'],
    steps: [
      'Tekan **orang lupa kata sandi** di **Menunggu**.',
      'Telepon orangnya, tanya 4 angka di layarnya.',
      'Isi angkanya, lalu tekan **Setujui**.',
      'Orangnya membuat kata sandi baru di HP-nya sendiri.',
    ],
    questions: [
      ['Orangnya tidak merasa minta?', 'Tekan **Tolak**.'],
      ['Kodenya tidak cocok?', 'Mungkin dia minta dua kali. Tanya angka yang terakhir.'],
      ['Owner yang lupa?', 'Permintaannya masuk ke developer.'],
    ],
  },
  history: {
    title: 'Lihat siapa mengubah apa',
    places: ['history'],
    steps: [
      'Buka **Pengaturan**, lalu **Riwayat**.',
      'Saring orangnya, bagiannya, atau tanggalnya.',
      'Tekan barisnya untuk melihat isi sebelum dan sesudahnya.',
    ],
    questions: [
      ['Bisa dihapus orang?', 'Tidak. Riwayat tidak bisa diubah siapa pun.'],
      [
        'Mau lihat riwayat satu data saja?',
        'Buka datanya, lalu tekan **Riwayat** di atasnya.',
      ],
    ],
  },
  problemReports: {
    title: 'Urus laporan masalah',
    places: ['problemReports', 'newProblemReport'],
    steps: [
      'Buka **Laporan masalah**.',
      'Tekan laporannya, lalu **Mulai kerjakan**.',
      'Sudah beres? Tekan **Tandai selesai**. Pelapornya dapat kabar.',
    ],
    questions: [
      [
        'Lapornya lewat WhatsApp?',
        'Tekan **Catat laporan**, pilih **WhatsApp** dan nama pelapornya.',
      ],
      ['Ternyata belum beres?', 'Tekan **Buka lagi**.'],
    ],
  },
} satisfies Record<string, Topic>
