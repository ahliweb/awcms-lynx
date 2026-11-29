🇮🇩 Bahasa Indonesia · 🇬🇧 [English (sumber)](0007-desktop-session-store-stays-an-owner-only-file-until-lynxtron-has-a-keystore.md)

# ADR-0007 — Penyimpanan sesi desktop tetap berupa file khusus pemilik sampai Lynxtron punya keystore

- **Status:** Diusulkan (keputusan dicatat bersama pull request yang menutup issue #13 dan #14; menjadi Diterima saat pull request itu di-merge oleh maintainer)
- **Tanggal:** 29 November 2026
- **Pengambil keputusan:** maintainer ahliweb (review pull request)
- **Terkait:** ADR-0003 D4, ADR-0004 D1; `apps/desktop/README.md`; issue #13, #14

## Konteks

`secureStorage` host desktop adalah file JSON di direktori data aplikasi per pengguna. Lynxtron 0.0.30 (versi yang dipin) tidak menyediakan `safeStorage`, keyring, keychain, DPAPI, maupun API enkripsi/kredensial apa pun: typing `apis/` tidak memuatnya dan paketnya tidak punya modul runtime semacam itu. Jadi file tidak dapat dienkripsi dengan kunci dari keystore OS tanpa sesuatu yang baru. Bearer yang disimpan adalah token staf (120 menit) atau token pelanggan `cs_` (30 hari, bergulir). Ada dua kelemahan: file yang rusak di-rename menjadi `.corrupt` dan disimpan, sehingga token dapat bertahan setelah sign-out; dan file dapat dibaca oleh proses mana pun milik pengguna yang sama, oleh cadangan, dan oleh image disk.

## Keputusan

**D1.** Host desktop mempertahankan file aplikasi khusus pemilik dan tetap melaporkan `secureStorage: 'app-file'` (ADR-0003 D4). File **tidak dienkripsi saat disimpan**; tabel ancaman, halaman status, dan layar pengaturan menyatakannya. `os-keyring` tetap dicadangkan untuk host yang benar-benar memakai keystore.

**D2.** File yang tidak dapat di-parse dihapus, tidak disimpan: host mencatat satu baris log (tanpa isi) lalu mulai kosong, sehingga pengguna masuk lagi. Salinan `.corrupt` dari versi lama dihapus pada pemuatan berikutnya. Bila penghapusan gagal, file dikosongkan.

**D3.** Tidak ada dependensi baru dan tidak ada helper native yang ditambahkan sekarang. Enkripsi saat disimpan ditunda sampai Lynxtron menyediakan API keystore, atau produk turunan yang membutuhkannya menambahkan modul native keystore OS lewat mekanisme AutoLink Lynxtron dan melaporkan `os-keyring` (lihat `apps/desktop/README.md`).

**D4.** Sesi tanpa persistensi sebagai default profil pelanggan desktop **tidak** diadopsi di template ini. Hal itu mengubah perilaku kontrak (setiap restart mengeluarkan pengguna) dan merupakan keputusan produk; produk turunan boleh memilihnya.

## Opsi yang dibandingkan

| Opsi | Kelebihan | Kekurangan |
| --- | --- | --- |
| A. Modul native keystore (AutoLink): Keychain, Credential Manager | Perlindungan nyata terhadap pembaca file pengguna yang sama, cadangan, dan image | Dependensi native baru per OS, kompleksitas build/signing, tidak dapat diverifikasi di CI Linux yang dipakai di sini, perawatan jangka panjang |
| B. Enkripsi di JavaScript dengan kunci di samping file atau di dalam bundle | Tanpa dependensi | Sandiwara keamanan: kunci berada di tempat yang sama dengan file, tidak menghalangi apa pun dan mengundang label "aman" yang keliru |
| **C. File khusus pemilik plus pengerasan (dipilih)** | Tanpa dependensi baru; label jujur; menutup kebocoran `.corrupt`; dapat diuji di OS mana pun | Proses pengguna yang sama, cadangan, dan image disk masih dapat membaca bearer sampai kedaluwarsa atau dicabut |
| D. Sesi desktop tanpa persistensi | Tidak ada token di disk | Masuk setiap peluncuran; perubahan perilaku profil pelanggan; keputusan produk |

Keamanan: C menyatakan terbuka risiko sisa A/B (MITRE T1552.001). Performa dan skalabilitas: tidak terpengaruh. Maintainability: C perubahan kecil Node murni dengan uji unit. Aksesibilitas, SEO, UI/UX: tidak berubah (D menambah proses masuk tiap peluncuran). Kompatibilitas: kontrak host dan vektor ujinya tidak berubah. Kompleksitas operasional: terendah untuk C. Jangka panjang: keputusan ditinjau ulang saat Lynxtron yang dipin memiliki API keystore.

## Konsekuensi

- Batas sisa tetap tercatat di `docs/status.md`; issue #13 butir 2 tetap terbuka sampai keystore tersedia.
- Perilaku sign-out dan file rusak pada host dipatok oleh `apps/desktop/src/main/__tests__/secret-store.test.ts`.
