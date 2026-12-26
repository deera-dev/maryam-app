import type { AppError } from '@/shared/types/errors'

const businessMessages: Record<string, string> = {
  INVALID_INPUT: 'Data yang diisi belum lengkap atau tidak sesuai.',
  INVALID_CREDENTIALS: 'Username atau password salah.',
  PASSWORD_UPDATE_FAILED: 'Password gagal disimpan. Coba lagi.',
  PROFILE_NOT_FOUND: 'Akun tidak ditemukan.',
  FORBIDDEN: 'Akun Anda tidak punya akses untuk tindakan ini.',
  DUPLICATE:
    'Data ini sudah ada. Beda huruf besar/kecil, spasi, atau tanda baca dianggap sama — pilih yang sudah ada.',
  FABRIC_CODE_TAKEN: 'Kode bahan sudah dipakai bahan lain. Ganti kode bahannya.',
  LABEL_REQUIRED: 'Ada isian yang masih kosong.',
  SERIES_REQUIRED: 'Pilih seri bahan.',
  SERIES_NOT_IN_FABRIC: 'Seri tidak sesuai dengan bahan.',
  WORK_ORDER_FABRIC_LOCKED:
    'Bahan dan seri tidak bisa diganti karena ukuran × warna sudah terpasang.',
  FABRIC_COMBINATION_SAME: 'Bahan kombinasi tidak boleh sama dengan bahan utama.',
  IN_USE:
    'Data ini sudah dipakai di transaksi, jadi tidak bisa dihapus. Nonaktifkan saja.',
  NOT_FOUND: 'Data tidak ditemukan. Muat ulang halaman.',
  TAILOR_CODE_TAKEN: 'Kode penjahit sudah dipakai penjahit lain.',
  TAILOR_NOT_ACTIVE: 'Penjahit tidak aktif.',
  TAILOR_NOT_FOUND: 'Penjahit tidak ditemukan.',
  IMMUTABLE_RECORD: 'Catatan ini dibuat otomatis oleh gajian dan tidak bisa diubah.',
  CASH_ADVANCE_ENTRY_NOT_FOUND: 'Catatan kasbon tidak ditemukan.',
  INVALID_AMOUNT: 'Jumlah tidak valid.',
  PAY_DATE_NOT_SATURDAY: 'Tanggal gajian harus hari Sabtu.',
  PAY_DATE_IN_FUTURE: 'Gajian minggu depan belum bisa diisi.',
  PAYROLL_NOT_LOCKED: 'Gajian minggu ini belum dikunci.',
  PAYROLL_HAS_PAID_LINES:
    'Sudah ada yang ditandai dibayar, gajian tidak bisa dibuka lagi.',
  JUST_RECORDED_BY_SOMEONE_ELSE:
    'Orang lain barusan menyimpan catatan yang sama. Cek dulu biar tidak dobel. Kalau memang ada dua, coba lagi 5 menit lagi.',
  PAYROLL_LINE_ALREADY_PAID: 'Sudah ditandai dibayar.',
  PAYROLL_LINE_NOT_FOUND: 'Baris gajian tidak ditemukan.',
  PAYROLL_ADDITION_NOT_FOUND: 'Tambahan gaji tidak ditemukan.',
  DEDUCTION_NOT_FOUND: 'Usulan potongan tidak ditemukan.',
  INVALID_DECISION: 'Pilih dipotong atau tidak dipotong.',
  TAILOR_REQUIRED: 'Pilih penjahit yang menyetor kartu ini.',
  RATE_ALREADY_ACTIVE:
    'Tarif yang sudah berlaku tidak bisa dihapus. Tambahkan tarif baru.',
  WORK_ORDER_NUMBER_TAKEN: 'Nomor WO sudah dipakai.',
  PRODUCT_CATEGORY_MISSING: 'Kategori S/M/L produk ini belum diisi di Master Data.',
  WORK_ORDER_ITEMS_REQUIRED: 'Pilih minimal satu ukuran dan satu warna.',
  WORK_ORDER_SIZES_REQUIRED: 'Pilih minimal satu ukuran.',
  CUT_BELOW_ASSIGNED:
    'Hasil potong tidak boleh lebih kecil dari jumlah yang sudah dibagi ke penjahit.',
  WORK_ORDER_HAS_CARDS:
    'WO ini sudah punya kartu jahit, jadi tidak bisa dihapus atau dibatalkan.',
  WORK_ORDER_ITEM_IN_USE: 'Ukuran/warna ini sudah punya kartu jahit.',
  WORK_ORDER_CLOSED: 'WO sudah selesai atau dibatalkan.',
  WORK_ORDER_NOT_FOUND: 'WO tidak ditemukan. Muat ulang halaman.',
  WORK_ORDER_PHOTO_INVALID: 'Foto belum terunggah dengan benar. Coba unggah lagi.',
  PHOTO_UNREADABLE:
    'File ini tidak bisa dibaca sebagai foto. Pilih foto JPG, PNG, atau WEBP.',
  PHOTO_UPLOAD_FAILED: 'Foto gagal diunggah. Periksa koneksi lalu coba lagi.',
  PHOTO_STORAGE_FAILED: 'Penyimpanan foto sedang bermasalah. Coba lagi sebentar.',
  NOT_CUT_YET:
    'Hasil potong ukuran/warna ini belum diisi. Isi hasil potong di halaman WO dulu.',
  QUANTITY_EXCEEDS_CUT:
    'Jumlah melebihi sisa hasil potong. Kalau memang ada susulan, betulkan dulu jumlah potongnya di Maryam.',
  CARDS_REQUIRED: 'Tambahkan minimal satu kartu.',
  WORK_ORDER_CANCELLED: 'WO ini sudah dibatalkan.',
  WAGE_RATE_MISSING: 'Tarif upah untuk kategori ini belum diisi di Master Data.',
  CARD_NOT_EDITABLE: 'Kartu ini sudah dibatalkan dan tidak bisa diubah.',
  CARD_CANNOT_BE_CANCELLED: 'Hanya kartu yang masih di penjahit yang bisa dibatalkan.',
  CARD_NOT_FOUND: 'Nomor kartu tidak ditemukan.',
  CARD_ALREADY_SUBMITTED: 'Kartu ini sudah disetor.',
  CARD_CANCELLED: 'Kartu ini sudah dibatalkan, jangan dipakai.',
  CARD_NOT_SUBMITTED: 'Kartu ini belum disetor.',
  INSPECTION_ALREADY_DONE: 'Kartu ini sudah selesai diperiksa.',
  INSPECTION_EXCEEDS_QUANTITY: 'Jumlah pemeriksaan melebihi sisa yang belum diperiksa.',
  INSPECTION_NOT_FOUND: 'Belum ada pemeriksaan untuk kartu ini.',
  DEDUCTION_ALREADY_APPLIED: 'Potongan ini sudah masuk gajian yang dikunci.',
  CARD_ALREADY_INSPECTED:
    'Kartu sudah diperiksa. Hapus dulu hasil pemeriksaannya (Scan → Periksa), lalu ubah atau batalkan.',
  PAYROLL_LOCKED:
    'Gajian minggu itu sudah dikunci. Buka kunci gajiannya dulu, lalu ubah.',
  PAYROLL_LINE_NOT_PAID: 'Baris gajian ini belum ditandai dibayar.',
  ENTRY_IN_LOCKED_PAYROLL:
    'Catatan ini bagian dari gajian yang sudah dikunci. Buka kunci gajian Sabtu itu dulu, lalu hapus.',
  SUBMITTED_BEFORE_TAKEN: 'Tanggal setor tidak boleh sebelum tanggal ambil.',
  REMAINING_NOTES_REQUIRED: 'Tulis sisa pekerjaan yang belum selesai.',
  CARD_NOT_INCOMPLETE: 'Kartu ini tidak ditandai belum selesai.',
  REMAINING_ALREADY_DELIVERED: 'Kartu ini sudah ditandai lengkap.',
  COLOR_NOT_IN_FABRIC: 'Warna tidak sesuai dengan bahan WO.',
  REASON_REQUIRED: 'Alasan wajib diisi.',
  WORK_ORDER_HAS_PAID_CARDS:
    'Ada kartu dari WO ini yang sudah masuk gajian yang dikunci, jadi WO tidak bisa dihapus.',
  NEW_NAME_NEEDS_ADMIN:
    'Nama baru cuma bisa ditambah admin (bahan boleh juga orang gudang bahan). Pilih yang sudah ada, atau minta admin menambahkannya.',
  NO_FABRIC_LEFT: 'Stok bahan untuk potongan ini tidak cukup.',
  TAKEN_OUT_OF_RANGE:
    'Tanggal ambil tidak boleh sebelum tanggal potong atau lewat hari ini.',
  SUBMITTED_OUT_OF_RANGE: 'Tanggal setor harus antara tanggal ambil dan hari ini.',
  INSPECTED_OUT_OF_RANGE: 'Tanggal periksa harus antara tanggal setor dan hari ini.',
  WORK_ORDER_ALREADY_CUT: 'WO ini sudah dipotong, jadi isinya tidak bisa diubah lagi.',
  WORK_ORDER_IN_STOCK: 'Barang dari WO ini sudah masuk stok, jadi WO tidak bisa dihapus.',
  CARD_IN_FINISHING:
    'Kartu ini sudah masuk finishing, jadi pemeriksaannya tidak bisa diubah.',
  RATE_IN_THE_PAST: 'Tarif baru berlaku mulai hari ini atau sesudahnya.',
  EVERY_RATE_REQUIRED:
    'Tarif S, M, dan L harus ada semua. Yang pertama kali diisi sekaligus di aplikasi Maryam, menu Upah.',
  DATE_IN_FUTURE: 'Tanggalnya tidak boleh lewat hari ini.',
  REPAYMENT_ABOVE_BALANCE: 'Cicilan tidak boleh lebih besar dari sisa kasbon.',
  CASH_ACCOUNT_REQUIRED: 'Pilih dulu uangnya dari kas atau rekening yang mana.',
  CASH_ACCOUNT_MISSING:
    'Belum ada kas atau rekening. Owner menambahkannya dulu di aplikasi Maryam, menu Pengaturan.',
  ADVANCE_ALREADY_REPAID:
    'Kasbon ini sudah dicicil, jadi tidak bisa dikecilkan atau dihapus.',
  PAYROLL_CHANGED: 'Angka gajiannya baru berubah. Muat ulang halaman, lalu cek lagi.',
  NOTHING_TO_PAY: 'Tidak ada yang perlu dibayar.',
  REJECT_REASON_REQUIRED: 'Pilih penyebab perbaikan atau rusaknya.',
  TOO_MANY_ATTEMPTS: 'Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi.',
  CONFIRMATION_REQUIRED: 'Ada data serupa yang perlu dikonfirmasi.',
  UNKNOWN_ACTION: 'Versi aplikasi tidak cocok dengan server. Muat ulang halaman.',
}

export function describeError(error: AppError): string {
  switch (error.kind) {
    case 'network':
      return 'Tidak bisa terhubung ke server. Periksa koneksi internet lalu coba lagi.'
    case 'unauthorized':
      return 'Sesi Anda berakhir. Silakan masuk lagi.'
    case 'business':
      return businessMessages[error.code] ?? 'Permintaan ditolak oleh server.'
    case 'not_found':
      return 'Data tidak ditemukan.'
    case 'validation':
      return 'Data dari server tidak sesuai. Coba muat ulang halaman.'
    case 'unknown':
      return 'Terjadi kesalahan. Coba lagi.'
  }
}
