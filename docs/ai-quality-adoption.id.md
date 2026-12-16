🇬🇧 [English (sumber)](ai-quality-adoption.md) · 🇮🇩 Bahasa Indonesia

# Kualitas keluaran AI dan adopsi konsep eksternal

## Metadata

- Version: v1.0.0
- Last updated: 2026-12-16
- Changeset: Menambah panduan kualitas berbasis bukti per tugas

## Cakupan dan status

Template aplikasi klien keluarga AWCMS (LynxJS/ReactLynx): host iOS, Android, HarmonyOS, Web, dan desktop; hanya klien, tanpa backend, basis data, atau rahasia. Hanya usulan dokumentasi; tidak ada kode, dependensi, skrip, atau perilaku runtime upstream yang diimpor. Ikuti AGENTS.md dan ADR di `docs/adr`. Ini profil keberlakuan lokal, bukan registri skill dan bukan pemberian izin.

## Pemeriksaan yang berlaku

Tinjau reflow native dan mobile, ukuran target sentuh, fokus bila didukung, semantik aksesibilitas, status memuat, offline, dan galat, serta navigasi nyata. Perlakukan target deep link sebagai masukan tak tepercaya: terima hanya rute yang terdaftar di aplikasi dan tolak lainnya; verifikasi lewat uji, bukan riset sebelumnya. Pertahankan stack ReactLynx.

- Sebelum bekerja: identifikasi tugas, bukti, desain atau arsitektur yang ada, dan otorisasi. Untuk UI tanpa arah yang disetujui, beri label draf; jangan memaksakan aturan visual generik atau memperkenalkan stack alternatif.
- Untuk UI dan teks yang berlaku: verifikasi perilaku sebenarnya, konten yang jujur, hierarki visual yang bermakna, keyboard dan aksesibilitas, tata letak responsif, serta status izin, galat, dan memuat. Untuk komentar kode pertahankan alasan, invarian, pemberitahuan hukum, dan batasan keselamatan; jangan mengubah kode yang dieksekusi dalam tinjauan khusus komentar.
- Untuk pekerjaan API dan cloud yang berlaku: verifikasi kontrak, validasi masukan, otorisasi, isolasi data, retry dan timeout, penanganan rahasia, dan uji negatif dengan alat yang disetujui. Tidak ada runtime atau penyedia baru tanpa persetujuan.
- Untuk analisis rujukan, pakai pola abstrak dan aset orisinal; jangan menyalin ekspresi yang dilindungi. Tidak ada data eksternal, komputasi berbayar, atau installer vendor tanpa persetujuan.

## Gerbang bukti

Laporkan PASS / FAIL / NOT RUN / N/A per pemeriksaan yang berlaku beserta persyaratan, perintah atau artefak, lingkungan, tingkat keparahan, dan perbaikan. N/A butuh alasan. FAIL atau NOT RUN wajib menghalangi kesiapan. Jalankan lint, build, dan uji bawaan repo serta uji visual, aksesibilitas, keamanan, atau kontrak yang relevan; jangan melemahkan pemeriksaan yang ada. Tinjauan independen dan CI wajib mendahului merge; tanpa persetujuan otomatis atau deployment produksi. Perubahan dokumen ini belum menjalankan uji produk. Implementasi lanjutan tetap tunduk pada alur pengembangan di AGENTS.md butir 11 (gerbang 9 sebelum membangun, gerbang 15 sebelum rilis) dan check wajib repo; catatan ini tidak membuat keputusan gerbang.

## Rujukan publik dan lisensi

Adopsi hanya konsep: tidak ada yang diimpor. Tidak ada kode, skill, berkas, atau teks dari sumber ini yang disalin; repositori tanpa berkas lisensi dianggap hak cipta dilindungi dan tidak dipakai ulang.

- [Anti-Slop](https://github.com/miqdadbadjuber/anti-slop): MIT (Miqdad Badjuber, 2026); tujuh skill ditinjau hanya sebagai konsep.
- [3D Engineering Video](https://github.com/davidalfasunarna/3d-engineering-video-claude-skills): GPL-3.0; ditinjau hanya sebagai konsep.
- [`davidalfasunarna/social-media`](https://github.com/davidalfasunarna/social-media) (MIT) hanya dikutip sebagai rujukan konsep; [`davidalfasunarna/http-deep-linking`](https://github.com/davidalfasunarna/http-deep-linking) kosong (0 byte) dan tidak memberi bukti implementasi.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) dan [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) sebagai rujukan kriteria. ISO/IEC 25010 (mutu produk perangkat lunak) disebut hanya sebagai rujukan kosakata mutu, bukan klaim sertifikasi. Sebelum impor vendor apa pun: pin revisi, audit dependensi dan lisensi, pertahankan pemberitahuan, dan catat asal-usulnya.

## Changelog

### 2026-12-16 - v1.0.0

- Menambah panduan kualitas berbasis bukti per tugas.
