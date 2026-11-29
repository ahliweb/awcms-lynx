🇮🇩 Bahasa Indonesia · 🇬🇧 [English (sumber)](research-sensor-permission-matrix-2026-11-29.md)

# Matriks izin sensor dan pencegahan pengumpulan terselubung — klien Lynx

## Metadata
- Versi: v0.1.0
- Diperbarui: 2026-11-29
- Changeset: versi pertama. Matriks izin per target dari bukti repositori, spesifikasi default-deny yang diusulkan, permukaan clipboard, berkas, dan pratinjau notifikasi, cek sintetis yang dipetakan ke OWASP MASVS dan MASTG, dan daftar celah.
- Status: usulan riset; bukan ADR diterima, implementasi, atau persetujuan gerbang (bukan keputusan Gate 9 atau Gate 15). Setiap aturan, ID cek (S-nn), dan ID celah (G-nn) di bawah berstatus **usulan**.
- Pelacakan: [#29](https://github.com/ahliweb/awcms-lynx/issues/29). Keputusan pemilik 2026-11-29: riset diterima sebagai usulan dan #29 ditutup saat dokumen ini di-merge. Implementasi apa pun adalah **issue baru** yang dibuka setelah review dan Gate 9.
- Snapshot bukti: `main` pada `ef54d57`. Setiap "ditemukan" atau "tidak ditemukan" di bawah adalah pembacaan pohon itu, bukan uji di perangkat, browser, atau build toko aplikasi.

## Lingkup, metode, dan batas

Dalam lingkup: izin apa yang dideklarasikan atau dapat dijangkau tiap target klien Lynx yang didukung, apakah default-deny terbukti, dan bagaimana memeriksa bahwa tidak ada pengumpulan tanpa fitur yang terlihat, diprakarsai pengguna, dan dapat dicabut. Target: iOS, Android, HarmonyOS, Web, serta macOS dan Windows lewat Lynxtron.

Di luar lingkup dan tidak dikerjakan: implementasi, perubahan produksi, data pribadi nyata, pemantauan terselubung, penyadapan lalu lintas apa pun, dependensi baru, persetujuan kebijakan atau ADR. Tidak ada yang dipasang atau dijalankan di perangkat; tidak ada uji header di browser; tidak ada listing toko, penandatanganan, atau formulir privasi yang diperiksa.

Metode: membaca manifest, sumber host, contoh deploy, dan sumber desktop di `hosts/`, `apps/web/`, dan `apps/desktop/`; mencari API sensor, clipboard, berkas, dan notifikasi di sumber TypeScript, Kotlin, Swift, dan ArkTS; membandingkan dengan kontrak host ([ADR-0003](adr/0003-one-host-bridge-contract-for-every-lynx-host.id.md)) dan [status](status.id.md). Tingkat bukti: **ditemukan** (teks ada di pohon), **tidak ditemukan** (dicari, tidak ada), **belum terverifikasi** (perlu perangkat, build, atau sumber di luar pohon).

## Bukti izin per target

| Target | Bukti deklarasi (sumber) | Bukti default-deny | Celah atau tak diketahui | Status |
|---|---|---|---|---|
| Android | `hosts/android/app/src/main/AndroidManifest.xml` mendeklarasikan satu izin, `android.permission.INTERNET`; tanpa izin kamera, mikrofon, lokasi, penyimpanan, kontak, atau notifikasi. `allowBackup="false"`, `usesCleartextTraffic="false"`; aturan backup dan transfer perangkat mengecualikan `awcms_lynx_secure.xml` | Ditemukan: manifest minimal dan daftar periksa rilis `hosts/README.md` menyebut hanya `INTERNET` (ditambah `POST_NOTIFICATIONS` saat push rilis) | Tidak ada pemeriksaan otomatis yang menjaganya minimal; tanpa `FLAG_SECURE` atau perlindungan recents (tidak ditemukan); konfigurasi keamanan jaringan khusus debug yang diwajibkan README tidak ada di pohon (hanya set sumber `main` dan `test`); perilaku di perangkat belum dijalankan | Ditemukan, perangkat belum terverifikasi |
| iOS | Tidak ada `Info.plist`, `PrivacyInfo.xcprivacy`, atau berkas entitlements di `hosts/ios/` (hanya sumber referensi). README menjelaskan `NSAllowsLocalNetworking` dan `NSLocalNetworkUsageDescription` khusus debug, dan butir daftar periksa untuk `PrivacyInfo.xcprivacy` | Tidak ditemukan: tidak ada kunci deskripsi penggunaan untuk dibaca; ATS penuh di Release adalah butir daftar periksa | Plist produk sendiri yang menentukan setiap deskripsi sensor; belum ada yang dikompilasi | Belum terverifikasi |
| HarmonyOS | Tidak ada `module.json5` di `hosts/harmony/`. README menyebut `ohos.permission.INTERNET` dari contoh resmi | Tidak ditemukan | Izin yang dideklarasikan modul nyata tidak diketahui; push didokumentasikan tidak didukung; host paling sedikit terverifikasi | Belum terverifikasi |
| Web | `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()` di `apps/web/deploy/Caddyfile.example` (satu blok header), `apps/web/deploy/nginx.conf.example` (dua blok `location`), dan header `preview` di `apps/web/rsbuild.config.ts` | Ditemukan untuk empat fitur. Fitur lain yang dikendalikan kebijakan (misalnya display capture, baca dan tulis clipboard, sensor gerak, USB, Bluetooth) tidak disebut; bawaannya bergantung browser dan tidak diverifikasi. Server `dev` tidak mengirim header itu. Tidak ada uji yang menegaskan header | Header adalah contoh deploy; deployment nyata milik produk turunan. Tidak ditemukan atribut `allow=` di `apps/web/src` | Ditemukan, belum diuji di browser |
| macOS dan Windows (Lynxtron) | `apps/desktop/src/main/main.ts` membuat `LynxWindow` hanya dengan ukuran dan judul: tanpa handler izin, tanpa opsi sandbox, dan tanpa padanan `webPreferences`. `electron-builder.yml` memuat entitlements, hardened runtime, dan penandatanganan sebagai TODO yang dikomentari; `identity: null` | Tidak ditemukan | Model izin dan sandbox Lynxtron 0.0.30 tidak didokumentasikan di repositori ini dan tidak diverifikasi; jalan berjendela hasil paket belum pernah dilakukan (status.md) | Belum terverifikasi |

Permukaan lain selain izin yang teramati, tidak dinilai mendalam: activity peluncur Android diekspor dengan skema kustom `BROWSABLE` `awcmslynx` (permukaan tautan yang dibahas `hosts/README.md`, bukan sensor); gambar jarak jauh diambil oleh `<image src>` di layar katalog pada setiap target (jalur egress, dilacak untuk CSP web di #16).

## Bukti aplikasi dan kontrak host

- **Tidak ada kode sensor.** Pencarian `getUserMedia`, `geolocation`, `clipboard`, `Notification`, dan `navigator.` di `packages/`, `apps/`, `hosts/`, dan `tools/` tidak menemukan pemakaian di kode aplikasi atau host (satu-satunya hasil adalah string Permissions-Policy dan komentar Keychain yang tidak terkait). [status](status.id.md) mencantumkan kamera, lokasi, barcode, deep link, pengambilan push token, dan cache offline sebagai bukan bagian v1.
- **Kontrak host adalah titik sempit.** v1 punya lima method: `secureStorage.get|set|delete`, `app.info`, dan `link.open` (hanya http dan https). Tidak ada method yang menjangkau sensor, clipboard, berkas, atau notifikasi, dan menambahkannya adalah kenaikan kontrak (ADR-0003 D5, aturan 4 AGENTS.md).
- **Yang tidak dilindungi kontrak.** `hosts/README.md` menyatakan bahwa bundle yang disusupi dapat memanggil `secureStorage.get` untuk kunci apa pun yang berbentuk benar, dan bahwa screenshot, perekaman layar, dan layanan aksesibilitas berada di luar perlindungan secure store. Default-deny sensor berlaku hari ini karena kapabilitasnya tidak ada, bukan karena kebijakan memeriksa tiap panggilan.
- **Input.** `TextField` meneruskan `type` (`email`, `tel`, `digit`, `password`, `text`) dan tidak mengatur atribut untuk caching keyboard atau autofill; apakah `<input>` Lynx menyediakan atribut seperti itu tidak diverifikasi.
- **Aturan kejujuran.** Layar pengaturan menyebut penyimpanan sesi yang sebenarnya; layar tidak mengklaim penyimpanan berbasis hardware pada `memory`, `app-file`, atau penyimpanan browser.

## Spesifikasi default-deny (usulan)

Berlaku untuk fitur mendatang yang menginginkan sensor, clipboard, berkas, atau notifikasi. Ini usulan untuk ditinjau, bukan aturan yang berlaku.

1. **Jangan deklarasikan yang tak terpakai.** Manifest, plist, deskriptor modul, atau header hanya memuat yang dibutuhkan fitur yang dirilis dan disetujui. Dasar hari ini: Android hanya `INTERNET`. Menghapus deklarasi lebih diutamakan daripada membenarkannya.
2. **Kebutuhan lebih dulu.** Fitur yang membutuhkan sensor punya catatan tertulis sebelum kode: tujuan, data persisnya, retensi (bawaan: tidak ada), siapa yang melihat, konsumen backend, dan tinjauan privasi menurut UU 27/2022. Tanpa catatan, tanpa kapabilitas.
3. **Hanya foreground dan diprakarsai pengguna.** Pengambilan dimulai dari ketukan eksplisit pada layar yang sedang tampil, per sesi pengambilan, tidak pernah saat peluncuran, dari push, deep link, timer, atau event latar belakang. Pengambilan berhenti saat aplikasi ke latar belakang, layar terkunci, pengguna meninggalkan layar, atau sesi berakhir.
4. **UX yang jelas.** Penjelasan teks polos tentang alasan, apa yang diambil, dan ke mana perginya, ditampilkan sebelum dialog sistem; indikator dalam aplikasi yang terlihat selama pengambilan (indikator sistem operasi tidak diandalkan sendirian); kontrol berhenti yang terlihat; setiap state dalam kedua bahasa dan terbaca teknologi bantu (lihat [panduan UI](ui-guidelines.id.md)).
5. **Penolakan adalah state yang berfungsi.** Izin ditolak, dibatasi, atau dicabut membuat sisa aplikasi tetap dapat dipakai penuh, menunjukkan apa yang tidak tersedia dan cara pengguna mengubahnya, dan tidak pernah mengulang dialog sistem. Pintasan ke pengaturan akan menjadi kapabilitas baru (`link.open` hanya http dan https) dan tidak diasumsikan.
6. **Pencabutan dihormati saat dipakai.** State izin dibaca pada setiap pemakaian, tidak di-cache; pencabutan di sistem atau browser menghentikan pengambilan pada frame atau sampel berikutnya, dan logout menghapus hasil pengambilan di memori. Data hasil pengambilan tidak dipersistenkan kecuali catatan yang disetujui menyatakannya.
7. **Tanpa pengumpulan terselubung.** Tanpa listener tersembunyi, tanpa sampling latar belakang, tanpa pengamatan clipboard, ketikan, atau layar, tanpa analitik atau pengenal pelacak, tanpa pengiriman yang tidak dapat dilihat pengguna dalam deskripsi fitur. Templat tidak menyertakan SDK analitik ([keamanan](security.id.md)); itu tetap berlaku.
8. **Satu titik sempit.** Sensor masuk hanya lewat method host bernomor versi dengan validasi di kedua sisi dan vektor uji; bundle tidak pernah berbicara langsung ke API platform.
9. **Web.** `Permissions-Policy` menyebut setiap sensor yang tidak dipakai produk dengan allowlist kosong, dan produk yang mengadopsi sensor hanya melonggarkan fitur itu, untuk origin-nya sendiri.

## Permukaan data: clipboard, berkas, dan pratinjau notifikasi

| Permukaan | Bukti hari ini | Spesifikasi (usulan) | MASVS dan MASTG |
|---|---|---|---|
| Clipboard | Tidak ditemukan: tidak ada kode yang membaca atau menulisnya; header web tidak menyebut fitur clipboard. Pengguna dapat menempel ke `TextField` lewat sistem, di luar kode aplikasi | Tidak pernah membaca clipboard secara terprogram; tidak pernah menulis token, OTP, atau nilai sesi ke sana; aksi "salin" mendatang diprakarsai pengguna, hanya menulis teks tak sensitif, dan menyatakan bahwa sudah menyalin | MASVS-PRIVACY-1; tidak ditemukan uji MASTG khusus clipboard di indeks yang dibuka, sehingga tidak ada yang dikutip |
| Berkas dan lampiran | Tidak ditemukan: tanpa picker, tanpa izin berkas, tanpa izin penyimpanan di Android. Desktop menyimpan `secure-storage.json` dan dapat menyimpan salinan `.corrupt` (#13) | Lampiran mendatang memakai picker sistem, bukan akses penyimpanan luas; perlu kenaikan kontrak dan catatan kebutuhan; [carikbot-conversation-reference](carikbot-conversation-reference.id.md) sudah mencantumkan lampiran hanya sebagai kapabilitas masa depan yang disetujui | MASVS-PRIVACY-1, MASVS-STORAGE-1, MASTG-TEST-0009 (backup) |
| Pratinjau notifikasi | Tidak ditemukan: tidak ada method push di v1; `POST_NOTIFICATIONS` Android didokumentasikan sebagai masa depan; iOS lewat FCM menurut `hosts/README.md`; Harmony tidak didukung | Payload tidak memuat data pribadi, secret, atau detail persetujuan di luar satu baris generik; teks layar kunci generik; detail dimuat setelah dibuka, di bawah sesi saat itu. Terkait prompt persetujuan #27 | MASTG-TEST-0005, MASTG-BEST-0027 |
| Screenshot dan recents | Tidak ditemukan: tanpa `FLAG_SECURE` atau perlindungan recents; `hosts/README.md` menyatakan screenshot dan perekaman tidak tercakup | Layar yang menampilkan persetujuan atau data pribadi diperlakukan sensitif dalam tinjauan produk; produk turunan memutuskan apakah melindunginya | MASTG-TEST-0010, MASTG-BEST-0014, MASTG-BEST-0015 |
| Cache keyboard | Belum terverifikasi: `TextField` tidak mengatur atribut terkait | Field sensitif (kata sandi, OTP) sebaiknya menolak caching bila Lynx dan platform mengizinkan; verifikasi di perangkat | MASTG-TEST-0006, MASTG-BEST-0026 |

## Cek sintetis yang dipetakan ke MASVS dan MASTG

Semua cek memakai data rekaan dan mock atau `fetch` palsu; tidak ada yang membutuhkan orang sungguhan, backend nyata, atau produksi. "Ada" berarti uji atau aturan yang sudah ada di repositori; tidak satu pun cek ini diimplementasikan hari ini.

| ID | Cek | Hasil yang diharapkan | Lapisan | MASVS dan MASTG | Cakupan yang ada, pemilik |
|---|---|---|---|---|---|
| S-01 | Bandingkan daftar izin manifest Android dengan allowlist (`INTERNET`) | Izin tambahan apa pun menggagalkan | Statis, build | MASVS-PRIVACY-1; MASTG-TEST-0024, MASTG-TEST-0255, MASTG-DEMO-0033 | Tidak ada; dibaca manual dalam riset ini |
| S-02 | iOS: daftar kunci deskripsi penggunaan dan privacy manifest build produk | Tanpa kunci untuk sensor tak terpakai; kunci sesuai fitur yang disetujui | Statis, produk | MASVS-PRIVACY-1; MASTG-BEST-0051 | Tidak berlaku di pohon ini (tanpa plist) |
| S-03 | HarmonyOS: daftar izin yang diminta modul produk | Hanya izin yang disetujui | Statis, produk | MASVS-PRIVACY-1; tidak ada uji MASTG khusus Harmony yang dikutip | Belum terverifikasi; produk |
| S-04 | Web: tegaskan `Permissions-Policy` pada server preview dan kedua contoh deploy menolak kamera, mikrofon, geolokasi, dan setiap sensor yang tak dipakai; di browser nyata, permintaan pengambilan ditolak | Header ada dan penolakan teramati | Statis dan browser | MASVS-PRIVACY-1 secara analogi; tidak ada uji MASTG khusus web yang dikutip | Header di tiga tempat; tanpa uji (G-01); pemilik CSP web #16 |
| S-05 | Fitur mock dengan izin ditolak | State terdegradasi ditampilkan; nol panggilan ke API pengambilan; `fetch` palsu mencatat nol permintaan yang membawa data pengambilan | Mock, unit | MASVS-PRIVACY-1, MASVS-PRIVACY-4; MASTG-TEST-0024 | Tidak ada |
| S-06 | Fitur mock saat izin dicabut di tengah sesi | Pengambilan berhenti pada pemakaian berikutnya; state ditampilkan; tanpa loop percobaan ulang | Mock, perangkat | MASVS-PRIVACY-4; MASTG-TEST-0024 | Tidak ada |
| S-07 | Aplikasi ke latar belakang saat pengambilan mock | Pengambilan berhenti, buffer dibuang, tidak ada yang dikirim; batas platform dinyatakan per target (kebijakan sensor latar belakang berbeda antarsistem operasi dan tidak diverifikasi) | Mock, emulator, perangkat | MASVS-PRIVACY-1 | Tidak ada |
| S-08 | Logout saat pengambilan mock atau tampilan persetujuan terbuka | Logout server dipanggil, rekaman sesi lokal dihapus meski panggilan gagal (ADR-0004 D3), pengambilan dan state persetujuan di memori dihapus | Mock, unit | MASVS-STORAGE-2 | Aturan penghapusan terdokumentasi dan satu uji klien mengunci logout pelanggan; tidak ada uji untuk state pengambilan |
| S-09 | Pindai statis bundle hasil build dan sumber untuk API clipboard, kamera, lokasi, dan notifikasi | Nol kecocokan kecuali ada catatan yang disetujui | Statis | MASVS-PRIVACY-1 | Nol kecocokan lewat pencarian manual hari ini |
| S-10 | Payload push sintetis dengan string penanda | Penanda tidak pernah muncul di pratinjau layar kunci; hanya teks generik | Perangkat | MASTG-TEST-0005, MASTG-BEST-0027 | Terblokir: tidak ada push di v1 |
| S-11 | Layar sensitif di app switcher; cache keyboard untuk field kata sandi dan OTP | Tidak ada konten terbaca di recents bila produk melindunginya; tidak ada saran tersimpan | Perangkat | MASTG-TEST-0010, MASTG-TEST-0006 | Tidak ada; G-07, G-08 |
| S-12 | Log jaringan dari proses sintetis melalui penolakan, pencabutan, dan latar belakang | Tidak ada permintaan di luar panggilan API yang terdokumentasi | Proxy, mock | MASVS-PRIVACY-3 (transparansi), MASVS-NETWORK; pemilik transport #18 | Aturan http-hanya-di-loopback yang ada; belum dijalankan |

Batasan platform: emulator dan browser tidak mereproduksi dengan setia indikator hardware, pembatasan latar belakang, pratinjau layar kunci, atau dialog izin sistem; S-06, S-07, S-10, dan S-11 memerlukan perangkat per target, dan tidak ada jalan di perangkat untuk Android, iOS, atau HarmonyOS (status.md). Jalan berjendela desktop belum dilakukan di macOS atau Windows. Hasil dari mock hanya membuktikan logika aplikasi sendiri.

## Daftar celah dan kepemilikan

Kolom mengikuti definisi selesai pada issue. Sumber dan versi untuk setiap baris: pohon di `main` `ef54d57`. Gerbang untuk setiap baris: Gate 9 sebelum implementasi apa pun; tidak ada gerbang rilis atau deploy yang disentuh.

| ID | Temuan | Risiko | Pemilik | Issue yang ada | Disposisi usulan | Uji |
|---|---|---|---|---|---|---|
| G-01 | `Permissions-Policy` web menyebut empat fitur dan tidak ada uji yang menegaskannya; server `dev` tidak mengirimnya | Sedang untuk sensor mendatang; rendah hari ini (tanpa kode sensor) | Deploy web | #16 memiliki CSP dan drift header; Permissions-Policy bersebelahan, tidak disebut di sana | Tambahkan perluasan header dan asersi sebagai issue baru setelah review, agar #16 tidak melebar | S-04 |
| G-02 | Tidak ada pemeriksaan otomatis yang menjaga izin Android tetap minimal | Rendah sekarang, naik dengan fitur baru | Host Android | Tidak ada | Issue baru setelah review | S-01 |
| G-03 | Tidak ada plist iOS, privacy manifest, atau entitlements di pohon | Tidak diketahui | Produk turunan, host iOS | Tidak ada | Dokumentasikan sebagai milik produk; verifikasi di PoC produk pertama | S-02 |
| G-04 | Tidak ada deskriptor modul HarmonyOS; izin belum terverifikasi | Tidak diketahui | Produk turunan, host Harmony | Tidak ada | Verifikasi di PoC | S-03 |
| G-05 | Model izin dan sandbox Lynxtron belum terverifikasi; entitlements, hardened runtime, dan penandatanganan adalah TODO | Tidak diketahui | Desktop | #13 dan #14 hanya mencakup penyimpanan sesi | Butir riset baru setelah review; jangan mengasumsikan paritas dengan browser | S-09, S-12 |
| G-06 | Konfigurasi keamanan jaringan khusus debug Android diwajibkan README tetapi tidak ada di pohon | Rendah; kenyamanan dev versus keamanan rilis | Host Android | #18 memiliki kebijakan transport | Laporkan ke #18 sebagai pengamatan; tanpa issue baru | S-12 |
| G-07 | Tanpa perlindungan recents atau screenshot; batas yang diakui untuk screenshot dan perekaman | Sedang untuk layar persetujuan atau data pribadi | Produk turunan | Terkait #27 | Keputusan produk per layar | S-11 |
| G-08 | Atribut cache keyboard pada input kata sandi dan OTP belum terverifikasi | Rendah sampai sedang | UI aplikasi | Tidak ada | Verifikasi di perangkat, lalu putuskan | S-11 |
| G-09 | Aturan pratinjau notifikasi belum ada karena push belum ada | Prospektif | Pemilik kontrak host | #27 untuk prompt persetujuan | Tetapkan bersama kenaikan kontrak yang menambah push | S-10 |
| G-10 | Berkas sesi desktop dan salinan `.corrupt` | Diketahui | Desktop | #13, #14 | Tanpa pekerjaan baru; hanya dirujuk | Tidak ada di sini |

Pemilik yang ada dipakai ulang, tanpa duplikasi: penyimpanan sesi dan berkas desktop (#13, #14), CSP web (#16), http polos dan certificate pinning (#18), UX persetujuan (#27). Riset saudara `docs/openbot-hermes-reference-2026-11-25.md` (draf PR 28) membahas state persetujuan dan sama-sama tidak menambah kapabilitas baru.

## Penilaian dampak

- **Keamanan.** Kontrol terkuat hari ini adalah ketiadaan: tanpa kode sensor dan satu izin Android. Titik terlemah adalah target yang belum terverifikasi dan header web yang belum ditegaskan. Tidak ada temuan sensitif yang diungkap di dokumen ini; tidak ada secret atau pengenal nyata yang dibaca.
- **Privasi.** Tidak ada data pribadi nyata yang dipakai atau disimpan untuk riset ini. UU 27/2022 beserta harapan hak subjek data, minimisasi, dan persetujuan dirujuk lewat tautan; teks pasalnya tidak dibaca di sini dan tidak ada kesimpulan hukum yang ditarik (perlu penasihat hukum). Fitur apa pun di bawah spesifikasi di atas memerlukan tinjauan privasinya sendiri.
- **Aksesibilitas.** Spesifikasi mewajibkan state izin, penjelasan, dan kontrol berhenti berupa teks, dalam kedua bahasa, dan dapat dijangkau teknologi bantu. Perilaku live region di Lynx belum terverifikasi (lihat riset persetujuan di draf PR #28).
- **Tanpa pelewatan.** Ini hanya riset: tanpa perubahan produksi, tanpa keputusan Gate 9 atau Gate 15, tanpa perubahan pada ADR yang diterima.

## Status rujukan (dibuka 2026-11-29)

"Dibuka" berarti alamat memberi respons sukses saat diminta. "Dibaca" berarti teks dibaca. "Tidak terverifikasi" berarti tidak diperiksa di sini.

| Rujukan | Status |
|---|---|
| [OWASP MASVS](https://mas.owasp.org/MASVS/) | Dibuka; ID kontrol MASVS-STORAGE-1 dan -2, MASVS-PLATFORM-1 sampai -3, dan MASVS-PRIVACY-1 sampai -4 terlihat di indeks; teks dibaca hanya untuk MASVS-PRIVACY-1 ("meminimalkan akses ke data dan sumber daya sensitif"); redaksi kontrol lain tidak dinyatakan ulang |
| [OWASP MASTG](https://mas.owasp.org/MASTG/) | Dibuka; ID uji, praktik terbaik, dan demo di atas dibaca dari judul di indeks (TEST-0003, -0005, -0006, -0009, -0010, -0024, -0255; BEST-0014, -0015, -0026, -0027, -0051; DEMO-0033); prosedur uji tidak dibaca atau dijalankan |
| [MITRE ATT&CK T1123 Audio Capture](https://attack.mitre.org/techniques/T1123/) | Dibuka; judul dikonfirmasi; dipakai sebagai rujukan ancaman pengambilan mikrofon terselubung, teks prosedur tidak dinyatakan ulang |
| [Issue #16](https://github.com/ahliweb/awcms-lynx/issues/16) | Dibuka; bagian awal dibaca (CSP web dan drift header) |
| UU 27/2022, teks resmi di situs kementerian (ditautkan di #29) | Dibuka (respons sukses); teks pasal **tidak dibaca**; tidak ada pasal yang dikutip |
| Gambaran umum izin Android dan spesifikasi W3C Permissions Policy | Dibuka; tidak dibaca; tidak diandalkan untuk klaim di atas |
| Video latar di #29 | Tidak dibuka; issue sendiri menyatakan transkrip tidak tersedia dan bukan bukti klaim tertentu |
| Dokumentasi privasi Apple dan izin Harmony | **Tidak terverifikasi saat pengambilalihan**: tidak ada halaman yang dibuka; pernyataan khusus platform dibatasi pada isi pohon itu sendiri |
| Bawaan browser untuk fitur berkebijakan yang tak disebut di header, atribut `<input>` Lynx, model izin Lynxtron, perilaku perangkat apa pun | **Tidak terverifikasi saat pengambilalihan** |

## Changelog
- v0.1.0 (2026-11-29): bukti izin per target, spesifikasi default-deny, permukaan data, cek sintetis S-01 sampai S-12 dipetakan ke MASVS dan MASTG, daftar celah G-01 sampai G-10, penilaian dampak, status rujukan; status pelacak menurut keputusan pemilik 2026-11-29 (ditutup saat merge; implementasi adalah issue baru setelah review dan Gate 9).
