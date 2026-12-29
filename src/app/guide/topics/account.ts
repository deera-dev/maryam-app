import type { Topic } from '../topic'

export const accountTopics = {
  signIn: {
    title: 'Masuk dan daftar akun',
    places: [],
    roles: 'everyone',
    steps: [
      'Belum punya akun? Di halaman **Masuk**, tekan **Daftar**.',
      'Isi nama pengguna dan kata sandi, lalu tekan **Daftar**.',
      'Tunggu owner menyetujui. Setelah itu tekan **Cek lagi**.',
      'Besok-besok cukup isi nama pengguna dan kata sandi, lalu tekan **Masuk**.',
    ],
    questions: [
      ['Perlu email?', 'Tidak. Cukup nama pengguna dan kata sandi.'],
      [
        'Kenapa kata sandiku ditolak?',
        'Karena mudah ditebak. Pakai gabungan beberapa kata, bukan nama, kata umum, atau angka urut.',
      ],
      [
        'Akunku dibuatkan owner, lalu diminta ganti kata sandi?',
        'Benar. Kata sandi dari owner cuma untuk masuk pertama kali. Buat yang baru, jangan beri tahu siapa pun.',
      ],
      [
        'Kenapa aku keluar sendiri?',
        'Aplikasi keluar sendiri kalau lama tidak dipakai. Masuk lagi saja, isian yang belum disimpan ada di **Draf**.',
      ],
      ['Muncul "Belum punya peran"?', 'Minta owner atau admin memilih peranmu.'],
    ],
  },
  forgotPassword: {
    title: 'Lupa kata sandi',
    places: [],
    roles: 'everyone',
    steps: [
      'Di halaman **Masuk**, tekan **Lupa kata sandi?**',
      'Isi nama penggunamu, lalu tekan **Minta kata sandi baru**.',
      'Sebutkan 4 angka yang muncul ke owner.',
      'Setelah disetujui, buat kata sandi baru di HP yang sama, lalu tekan **Simpan**.',
    ],
    questions: [
      [
        'Berapa lama kodenya berlaku?',
        'Permintaannya 1 hari. Setelah disetujui, buat kata sandinya paling lama 1 jam.',
      ],
      [
        'Boleh lanjut di HP lain?',
        'Tidak. Harus di HP yang dipakai meminta. Kalau terlanjur, minta lagi.',
      ],
      [
        'Owner tahu kata sandiku?',
        'Tidak. Owner cuma menyetujui. Kata sandinya kamu buat sendiri.',
      ],
    ],
  },
  install: {
    title: 'Pasang aplikasi di HP',
    places: ['install'],
    steps: [
      'Buka **Akun**, tekan **Pasang di HP**.',
      'Android: tekan tombol pasang waktu ditanya.',
      'iPhone: ikuti langkah di layar. Bukanya harus lewat Safari.',
      'Buka ikon Maryam di layar utama, lalu masuk.',
    ],
    questions: [
      ['Tombolnya tidak ada?', 'Berarti aplikasinya sudah terpasang di HP itu.'],
      ['Bisa dipakai tanpa internet?', 'Tidak. Tetap butuh internet.'],
      [
        'Perlu diperbarui sendiri?',
        'Tidak. Versi baru terpasang sendiri waktu aplikasinya dibuka.',
      ],
    ],
  },
  notifications: {
    title: 'Nyalakan notifikasi di HP',
    places: ['notifications'],
    steps: [
      'Tekan lonceng di kanan atas.',
      'Tekan **Nyalakan notifikasi**, lalu izinkan waktu HP bertanya.',
      'Tekan **Coba kirim**. Notifikasinya harus muncul di layar.',
    ],
    questions: [
      [
        'Tidak muncul?',
        'Cek izin notifikasi Chrome di pengaturan HP. Matikan juga mode Jangan Ganggu.',
      ],
      [
        'Di iPhone tidak bisa dinyalakan?',
        'Pasang dulu aplikasinya di layar utama, lalu nyalakan dari sana.',
      ],
      ['Ganti HP?', 'Nyalakan lagi di HP yang baru.'],
    ],
  },
  account: {
    title: 'Atur akun dan tampilan',
    places: ['profile', 'ownPassword', 'theme', 'largeText', 'signOut'],
    steps: [
      'Buka **Akun**.',
      'Ganti nama atau nomor HP di **Profil**.',
      'Ganti kata sandi di **Ganti kata sandi**.',
      'Pilih terang atau gelap di **Tampilan**.',
      'Tulisan terlalu kecil? Nyalakan **Teks besar**.',
    ],
    questions: [
      [
        'HP dipakai bergantian?',
        'Tekan **Keluar** setelah selesai, supaya catatannya tidak atas namamu.',
      ],
      ['Bisa ganti nama pengguna?', 'Tidak. Yang bisa diganti nama lengkapnya.'],
      [
        'Mau lihat petunjuk awal lagi?',
        'Tekan **Tampilkan petunjuk lagi**, lalu buka **Beranda**.',
      ],
    ],
  },
} satisfies Record<string, Topic>
