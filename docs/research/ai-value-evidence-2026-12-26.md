# bukti nilai AI untuk kontrak klien persona

Version: v0.1.0  
Last updated: 2026-12-26  
Status: PROPOSED — F0/REF research; no runtime execution  
Changeset: initial evidence protocol and case  
Repository/base: `ahliweb/awcms-lynx@34d4312eb30096480e8a611ebfa4a667fd3488fe`  
Issue: #52; related: #40, #27; docs/backend-integration.md; docs/lynx-runtime.md

## Tujuan dan ruang lingkup

Rancang kartu bukti per perubahan typed client dan per target perangkat, tanpa klaim device support.

Riset sumber menunjukkan hasil AI sangat kontekstual (Peng 2023 dan METR 2025 berlawanan pada tugas/populasi berbeda; DORA 2025 observasional). Paparan pekerjaan bukan kehilangan pekerjaan (ILO 2025/ASEAN 2026). Karena itu tidak mengadopsi angka 10x, penghematan 90% atau kesimpulan PHK dari video sebagai target. Kartu bukti spesifik di bawah memakai standar lintas-portofolio internal tanpa menduplikasi catatan sensitif.

## Persona-client exercise

**English summary:** Evaluate one typed-client change against documented product API mocks, actor scopes and per-target evidence; contract success does not imply native-device readiness.

1. Select a synthetic persona e.g. customer submitting an idempotent mutation via the typed API client, never direct fetch in a screen.
2. Exercise success, expired/denied actor token, invalid payload, network retry/conflicting idempotency key and permission denial; use contract vectors and mocks where permitted.
3. Verify single-flight UI where applicable and no exposed provider keys, backend implementation, or cross-actor response. Do not add undocumented API endpoints.
4. Record Android build, emulator, actual device independently; for iOS, HarmonyOS, web, macOS and Windows record target-specific PoC evidence or NOT RUN. Existing Android CI evidence is not a device run.
5. Reviewer captures error-state UX, accessibility and platform limitations, then decides acceptance per target.

Evidence card: API/contract ref | actor scope | negative tests | idempotency | build | emulator | device | reviewer | cost. No product/runtime/device claim or new CI pipeline; all experimental results NOT RUN.

## Protokol bukti (usulan, bukan gate baru)

Catat run_id, task class, AC, base/head SHA, fixture/contract version, provider/model/version dan effort (bila tersedia), waktu aktif manusia (planning/review/rework), waktu elapsed, CI/queue, biaya model estimasi dan billed aktual secara terpisah, retry/failure, hasil review serta evidence link. Jangan simpan prompt mentah, token rahasia, PII, isi pelanggan atau atribut penilaian individu. Unknown bukan nol; bedakan NOT RUN, FAIL, PASS, SKIPPED. 

Cost per accepted slice = total biaya yang sebanding dari seluruh percobaan (termasuk gagal, retry dan review) / jumlah slice yang diterima. Hitung hanya jika denominator > 0 dan cakupan diketahui. Laporkan estimasi dan aktual pada dua basis terpisah; rekonsiliasi dan FX bertanggal bila ada. Jangan hitung ulang komponen biaya yang sudah tercakup. Gunakan task cycle time; istilah deployment lead time hanya untuk deployment nyata.

Cocokkan kompleksitas, AC dan fixture pada baseline/candidate; tetapkan window, model, sampling, budget, kriteria penerimaan dan batas percobaan sebelum pilot disetujui. Review independen sebisa mungkin buta terhadap metode; catat selection bias dan learning effects. Keamanan, isolasi, kontrak dan gate wajib adalah hard reject, bukan skor yang dapat dikompensasi kecepatan. Hentikan jika ada risiko tinggi/insiden; tidak ada testing produksi. Baseline dua bulan atau unknown; belum ada target persentase atau penghematan. Jangan menciptakan eksperimen paralel jika pilot yang ada sudah mencakupnya.

Trace Goal -> AC -> Threat/control -> Contract/Data/Auth -> Issue -> Evidence -> Review -> Decision. ISO/IEC 27001, 27002, 27005, 27034, 27701 dan 42001 serta NIST SSDF/AI RMF dipakai sebagai referensi kontrol, bukan klaim sertifikasi. Minimasi data, access control, retensi dan review manusia mengikuti UU PDP/PP 71 dan kebijakan repo. Tidak mengubah governance, release atau status readiness.

## Acceptance criteria

Membedakan proof contract, build, emulator dan actual device per target; tidak mengeklaim iOS/HarmonyOS/desktop run bila belum terbukti.

Current evidence: source/repository inspection only; pilot NOT RUN, no measured savings, CI/review pending. Adoption, gate changes and production require separate approval. Rollback for this docs-only proposal is revert of its commit if merged in future; no migration or production impact.

## References (checked 2026-12-26)

- Peng et al. (2023), controlled HTTP-server task: https://arxiv.org/abs/2302.06590
- METR (2025), experienced open-source developers: https://arxiv.org/abs/2507.09089 ; 2026 methodological update: https://metr.org/blog/2026-02-24-uplift-update/
- DORA (2025), AI as organizational amplifier: https://dora.dev/research/2025/dora-report/
- ILO (2025), occupational exposure: https://www.ilo.org/publications/generative-ai-and-jobs-refined-global-index-occupational-exposure
- ILO (2026), ASEAN exposure brief: https://www.ilo.org/sites/default/files/2026-07/ILO%20Brief%20ASEAN%20AI%20v11%20clean.pdf
- NIST SSDF: https://csrc.nist.gov/projects/ssdf ; AI RMF GenAI profile: https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence
- ISO/IEC 42001:2023: https://www.iso.org/standard/42001 ; UU 27/2022: https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022 ; PP 71/2019: https://peraturan.bpk.go.id/Details/122030/pp-no-71-tahun-2019

## Changelog

- v0.1.0 (2026-12-26): initial research draft, no runtime change.
