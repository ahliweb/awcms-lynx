🇮🇩 Bahasa Indonesia · 🇬🇧 [English (sumber)](deployment.md)

# Deployment

Satu sumber, enam target yang dapat dikirim. Setiap target terdiri dari **host** dan bundle yang dimuatnya; backend di-deploy secara terpisah oleh produk turunan (ADR-0001 D2). Lakukan build bundle terlebih dahulu: `bun run build:mobile` → `apps/mobile/dist/main.lynx.bundle`, `apps/mobile/dist/main.web.bundle`.

## Konfigurasi per lingkungan

`PUBLIC_AWCMS_*` (`.env.example`) disisipkan langsung ke dalam kode pada saat build; host dapat menimpa kunci yang sama saat runtime melalui `globalProps` Lynx. Penyiapan yang umum: satu bundle per lingkungan (development, staging, production) yang di-build dengan `.env.<mode>`, atau satu bundle dengan host yang meneruskan `apiBaseUrl` untuk lingkungan tersebut. Tidak ada secret yang dimasukkan ke dalam keduanya.

## Target

| Target | Host | Artifact | Langkah | Detail |
| --- | --- | --- | --- | --- |
| Android | `hosts/android` (Kotlin, LynxView) | APK / AAB dengan `main.lynx.bundle` di assets | `bun run build:mobile`, lalu `./gradlew assembleRelease`/`bundleRelease` di `hosts/android` (task Gradle menyalin bundle ke assets; ganti application id, tambahkan signing dan aturan R8 lebih dulu — hanya build debug yang terverifikasi); unggah ke Play | [`hosts/android/README.md`](../hosts/android/README.md) |
| iOS | `hosts/ios` (Swift, LynxView via CocoaPods) | IPA dengan bundle sebagai resource | sama, dari proyek demo Swift; signing, App Store Connect | [`hosts/ios/README.md`](../hosts/ios/README.md) |
| HarmonyOS | `hosts/harmony` (ArkTS) | HAP dengan bundle di `rawfile` | sama, dari proyek demo Harmony; signing DevEco, AppGallery | [`hosts/harmony/README.md`](../hosts/harmony/README.md) |
| Web | `apps/web` (`<lynx-view>`) | file statis `apps/web/dist/` | `bun run build`; sajikan di balik reverse proxy yang meneruskan `/api` dan `/feed.json` ke backend, dengan CSP dan header di `apps/web/deploy/` | [`apps/web/README.md`](../apps/web/README.md) |
| macOS | `apps/desktop` (Lynxtron) | `.dmg` / `.zip` | `bun run build:desktop`, `bun run --cwd apps/desktop pack` di Mac; signing Developer ID dan notarisasi (tanpa identitas, `pack` melabeli berkas `*-UNSIGNED.*`; checklist rilis ada di README) | [`apps/desktop/README.md`](../apps/desktop/README.md) |
| Windows | `apps/desktop` (Lynxtron) | installer NSIS | sama di Windows; signing Authenticode (berkas tanpa tanda tangan berlabel `*-UNSIGNED.*`) | [`apps/desktop/README.md`](../apps/desktop/README.md) |
| Pengembangan di ponsel | Lynx Explorer | URL dev-server | `bun run dev`, pindai kode QR | [Panduan cepat Lynx](https://lynxjs.org/guide/start/quick-start.html) |

Lynx Explorer adalah sandbox khusus untuk pengembangan: ia tidak memiliki `AwcmsHostBridge`, sehingga session hanya tersimpan di memori dan layar Settings menyatakan hal tersebut.

## Kekhususan Web

- **Origin yang sama.** Rute staf awcms tidak memiliki CORS; rute commerce awcms-one hanya menerima domain tenant yang terdaftar. Sajikan aplikasi web pada origin yang Anda konfigurasikan sebagai `PUBLIC_AWCMS_API_BASE_URL` dan proxy `/api/*` serta `/feed.json` ke backend (`apps/web/deploy/Caddyfile.example`, `nginx.conf.example`).
- **CSP.** Lynx for Web masih memerlukan `'unsafe-eval'` (web-core membangun JS aplikasi dengan `Function`/`eval`), `blob:`, dan satu hash `sha256-`, semuanya terikat pada `@lynx-js/web-core` 0.26.5; hitung ulang hash dan periksa ulang `'unsafe-eval'` saat web-core ditingkatkan. `img-src`/`media-src` hanya mengizinkan `'self'`, origin API/storefront, dan `PUBLIC_AWCMS_MEDIA_ORIGINS`; `https:` bersifat opt-in lewat `PUBLIC_AWCMS_CSP_ALLOW_HTTPS_MEDIA=true`. Jika indeks storefront berada di origin lain, tambahkan origin tersebut ke `connect-src`. nginx menyertakan satu snippet header (`apps/web/deploy/nginx-security-headers.conf.example`) di setiap location, sehingga `/api/` juga mendapat HSTS, CSP, dan `nosniff`.
- **Caching.** `static/**` menggunakan content hash (`immutable`); `index.html` dan `*.bundle` memiliki nama yang stabil (`no-cache`).
- **SEO.** App shell mengirim `noindex, nofollow`: aplikasi persona bukan permukaan pencarian, SEO publik tetap berada pada situs Astro (awcms ADR-0146).

## Prasyarat backend

| Profil | Backend harus… |
| --- | --- |
| `awcms` | menyediakan `/api/v1` melalui https; untuk sign-in native, jalankan login tanpa Turnstile (profil LAN/offline) atau sediakan desain auth yang mendukung native (`docs/backend-integration.md` §Gaps) |
| `awcms-one` | melakukan resolusi tenant untuk request tanpa `Origin` (`PUBLIC_TENANT_RESOLUTION_MODE=host_default` atau `PUBLIC_DEFAULT_TENANT_ID`), atau aplikasi mengatur `originHeader`; menyajikan indeks statis storefront untuk katalog; mendaftarkan domain aplikasi web sebagai domain tenant jika tidak disajikan pada origin yang sama |

## Checklist release (per produk)

- [ ] App id, nama, dan ikon sudah diganti (placeholder `id.ahliweb.awcms.lynx`).
- [ ] `PUBLIC_AWCMS_API_BASE_URL` untuk production harus https (http polos hanya untuk loopback); pengecualian cleartext/ATS hanya ada di build debug. `PUBLIC_AWCMS_ALLOW_INSECURE_LAN_HTTP` tidak disetel kecuali produk adalah deployment offline-LAN terisolasi ([Keamanan](security.id.md#transport-tls-dan-certificate-pinning)). Certificate pinning adalah keputusan produk, bukan default template.
- [ ] Hasil PoC dicatat per target di `docs/status.md` milik produk (build, penyimpanan aman, sign-in/out, aksesibilitas dengan screen reader, performa pada perangkat kelas bawah, perilaku offline).
- [ ] Signing sudah dikonfigurasi; build release hanya memuat bundle yang dikemas (tanpa URL dev-server).
- [ ] `bun run check` berhasil; versi diberi tag dari changeset.
