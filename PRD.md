# GEO Discovery

**Product Requirements Document v1.0** · Codegeist 2026 · Apps for Business Teams · 17 Desember 2026

**Tujuan produk** · Bantu marketer menemukan informasi produk yang belum dijelaskan kepada pembeli, memeriksa bukti, dan membuat satu tugas Jira yang layak dikerjakan editor.

**Status** · Rencana implementasi untuk dua builder. Pengujian logika lokal memakai data simulasi. Aplikasi Forge, integrasi produk dan panggilan penyedia AI masih perlu dibangun dan diuji.

## Panduan membaca untuk tim dan AI

- **Produk** · Bagian 01-11 menjelaskan pengguna, batas MVP, alur dan aturan keputusan. Utamakan P0. Gunakan urutan pemeriksaan di bagian 08.
- **Implementasi** · Bagian 12-16 dan 24 memuat arsitektur, izin, operasi server dan bentuk data. Mulai dengan GD-01 dan GD-02 di bagian 23.
- **Pengujian** · Gunakan bagian 17-18 serta contoh dan hasil acuan di bagian 25-26. Jalankan pemeriksaan baru ketika masukan berubah. Data simulasi dan draf demo tidak membuktikan keberhasilan integrasi.
- **Pengumpulan** · Bagian 19-22 memuat jadwal, strategi, persyaratan dan sumber S1-S22. Bagian 27-28 adalah draf berbahasa Inggris untuk disesuaikan dengan rilis yang bisa diuji.

## Daftar isi

- [01 Keputusan produk](#01-keputusan-produk)
- [02 Pengguna dan alasan membangun](#02-pengguna-dan-alasan-membangun)
- [03 Cerita satu pemeriksaan](#03-cerita-satu-pemeriksaan)
- [04 Batas versi hackathon](#04-batas-versi-hackathon)
- [05 Menyiapkan produk dan fakta](#05-menyiapkan-produk-dan-fakta)
- [06 Mengambil jawaban pembeli](#06-mengambil-jawaban-pembeli)
- [07 Menghitung penyebutan](#07-menghitung-penyebutan)
- [08 Kapan perlu mengusulkan perubahan?](#08-kapan-perlu-mengusulkan-perubahan)
- [09 Brief yang diterima copywriter](#09-brief-yang-diterima-copywriter)
- [10 Sesudah halaman diperbarui](#10-sesudah-halaman-diperbarui)
- [11 Layar, navigasi dan kondisi gagal](#11-layar-navigasi-dan-kondisi-gagal)
- [12 Arsitektur aplikasi](#12-arsitektur-aplikasi)
- [13 Kontrak data dan operasi](#13-kontrak-data-dan-operasi)
- [14 Integrasi dengan Atlassian](#14-integrasi-dengan-atlassian)
- [15 Pengujian langsung melalui API](#15-pengujian-langsung-melalui-api)
- [16 Keamanan dan privasi](#16-keamanan-dan-privasi)
- [17 Validasi tanpa akses perusahaan](#17-validasi-tanpa-akses-perusahaan)
- [18 Matriks penerimaan](#18-matriks-penerimaan)
- [19 Urutan kerja dua builder](#19-urutan-kerja-dua-builder)
- [20 Strategi penilaian dan video](#20-strategi-penilaian-dan-video)
- [21 Daftar periksa pengumpulan](#21-daftar-periksa-pengumpulan)
- [22 Referensi dan jejak bukti](#22-referensi-dan-jejak-bukti)
- [23 Backlog implementasi](#23-backlog-implementasi)
- [24 Catatan implementasi](#24-catatan-implementasi)
- [25 Data simulasi dan tabel Confluence](#25-data-simulasi-dan-tabel-confluence)
- [26 Kasus uji dan pencatatan hasil](#26-kasus-uji-dan-pencatatan-hasil)
- [27 Draf panduan juri](#27-draf-panduan-juri)
- [28 Draf video dan deskripsi Devpost](#28-draf-video-dan-deskripsi-devpost)

## 01 Keputusan produk

**GEO Discovery membantu tim marketing menemukan saat produk yang sesuai dengan kebutuhan pembeli jarang muncul dalam jawaban AI, lalu menunjukkan informasi apa yang layak diperjelas di situs.**

### Masalah yang akan kita selesaikan

Seseorang bertanya, “Sepatu lari untuk kaki lebar ukuran 42 di bawah Rp1 juta, apa ya?” Beberapa jawaban AI menyebut sepatu lain. Padahal Runner X punya varian Wide ukuran 42 seharga Rp799.000. Tim produk mengetahuinya. Di halaman toko, pembeli hanya melihat ukuran dan harga.

Marketer perlu menjawab tiga pertanyaan sebelum menyuruh copywriter bekerja. Apakah produk kita benar-benar cocok? Apakah produk lain muncul saat produk kita terlewat? Apakah ada informasi penting yang belum tertulis dan sudah boleh dipublikasikan?

### Hasil yang dijanjikan kepada pengguna

| Saat membuka aplikasi | Saat selesai |
| --- | --- |
| Punya satu produk dan satu pertanyaan pembeli. | Tahu berapa jawaban yang menyebut model, merek dan masing-masing pesaing. |
| Belum tahu apa yang layak diperbaiki. | Bisa memeriksa jawaban asli, fakta produk dan teks halaman berdampingan. |
| Perlu melibatkan tim lain. | Bisa menyerahkan satu usulan spesifik ke Jira, meminta klarifikasi, atau menutup pemeriksaan tanpa pekerjaan baru. |

### Pilihan untuk Codegeist

Gunakan **Apps for Business Teams**. Marketing memimpin, tim produk mengesahkan fakta di Confluence, copywriter mengerjakan perubahan melalui Jira. Forge menjalankan pemeriksaan, menyimpan hasil terbatas dan menghubungkan alur kerja. [S1-S3]

> Tolok ukur pertama adalah ketepatan keputusan editorial. Perubahan frekuensi penyebutan AI diamati terpisah. Penjualan, jumlah calon pembeli yang hilang dan alasan internal model tidak diketahui.

## 02 Pengguna dan alasan membangun

**GEO** adalah singkatan dari *Generative Engine Optimization*. Di sini artinya membantu orang yang mencari produk lewat jawaban AI menemukan informasi produk yang relevan dan akurat.

### Siapa yang paling terbantu?

| Peran | Pekerjaan yang perlu diselesaikan | Keputusan di dalam alur |
| --- | --- | --- |
| Pemilik produk atau product marketer | Memilih pertanyaan calon pembeli yang layak diteliti. | Menentukan produk dan pasar, memeriksa bukti, membuka pekerjaan. |
| Penanggung jawab spesifikasi | Menjaga kebenaran informasi yang boleh dibagikan. | Memperbarui fakta, masa berlaku dan izin publikasi di Confluence. |
| Copywriter atau editor web | Menulis perubahan kecil dengan sumber yang jelas. | Memeriksa kalimat, menyesuaikan gaya merek dan menerbitkan melalui proses tim. |

Target awal ialah tim dengan beberapa model produk dan pengetahuan yang tersebar di Jira, Confluence serta situs. Tim yang sudah memakai alat GEO bisa memasukkan jawaban dari alat mereka. Jika tim sudah menghubungkan fakta yang disetujui dengan setiap perubahan halaman dan tidak mengalami hambatan ini, manfaat tambahan kita mungkin kecil.

### Apa yang sudah ada dan apa yang masih asumsi?

- SkuWatch menawarkan pelacakan visibilitas. Peec AI juga menghubungkan temuan dengan tindakan. Menggabungkan grafik dan penulisan otomatis saja mudah disamai. [S4-S5]
- Seorang marketer GravityKit memakai pertanyaan dukungan sebagai bahan pengujian AI. Itu contoh praktik satu tim. Kita belum punya wawancara calon pengguna sendiri. [S6]
- Dalam 15 jawaban arsip untuk satu pertanyaan sepatu pemula, ASICS muncul 12 kali dan keluarga GEL-Contend 5 kali. Ini alasan untuk memisahkan merek dan model. Pertanyaan arsip berbeda dari simulasi Wide. [S7]

> Pembeda yang akan diuji ialah kemampuan menghubungkan temuan dengan fakta yang bisa dipublikasikan, sekaligus menghentikan usulan yang salah. Nilai bagi tim matang harus dibuktikan lewat waktu kerja dan mutu keputusan.

## 03 Cerita satu pemeriksaan

**Contoh fiktif.** Rani mengelola pemasaran sepatu di Indonesia. Ia ingin tahu apakah halaman Runner X menjawab kebutuhan orang berkaki lebar. Satu profil produk telah disiapkan sebelumnya.

### Yang dilihat Rani

1. Di proyek Jira, ia membuka **GEO Discovery**. Ia memilih **Runner X** dan mengetik pertanyaan pembeli tanpa menyebut merek.
2. Ia memilih **Check now**. Dalam contoh ini aplikasi memakai lima jawaban simulasi yang terkait dengan pertanyaan tersebut. Label **Sample · 5 simulated answers** tetap terlihat.
3. Ia melihat Runner X muncul 1 dari 5 kali. Runner A muncul 4 kali. Ia membuka jawaban yang melewatkan Runner X dan melihat kutipan tentang bentuk sepatu yang lebar.
4. Di **Review evidence**, Rani melihat fakta dari tim produk. Varian Wide, ukuran EU 42, harga dan pasar cocok. Ia memeriksa teks halaman dan memastikan informasi lebar belum dijelaskan.
5. Aplikasi menyarankan satu perubahan, yaitu menambahkan pilihan lebar di samping pemilih ukuran. Rani meninjau sumber dan kalimat usulan, lalu membuat satu tugas Jira untuk editor.
6. Setelah editor menerbitkannya, Rani memasukkan salinan teks terbaru. Masalah informasi bisa ditutup meski frekuensi penyebutan AI masih sama.

### Bukti yang mengubah keputusan

| Seandainya Rani menemukan hal lain | Respons yang benar |
| --- | --- |
| Wide hanya tersedia di pasar lain. | Tahan klaim Indonesia. Minta bukti yang berlaku di pasar ini. |
| Harga resmi menjadi Rp1.150.000. | Tandai produk tidak cocok untuk pertanyaan dengan batas Rp1 juta. |
| Situs sudah menyebut “tersedia potongan ekstra lebar”. | Akui informasi sudah ada meski kata “Wide” tidak ditemukan. |

> Yang bisa kita tunjukkan adalah dua hal yang teramati secara terpisah. Model jarang disebut dalam sampel dan halaman belum menjelaskan fakta yang relevan. Kita belum tahu apakah hal kedua menyebabkan hal pertama.

## 04 Batas versi hackathon

**P0** wajib untuk versi yang direncanakan. **P1** dikerjakan hanya sesudah alur utama lolos uji. Bila waktu menyusut, kurangi ruang lingkup secara terbuka dan sesuaikan deskripsi demo.

| Prioritas | Kemampuan | Batas yang disepakati |
| --- | --- | --- |
| P0 | Layar Jira dan profil | Satu produk, satu pasar, satu pertanyaan dan satu fakta utama per pemeriksaan. Banyak profil boleh disimpan. |
| P0 | Tiga cara memperoleh jawaban | Contoh yang bisa diubah, impor milik pengguna, dan satu penyedia langsung melalui OpenAI Responses API dengan pencarian web. |
| P0 | Pembandingan | Hitung model, merek dan hingga 5 pesaing. Tampilkan jawaban dan sumber. Pisahkan setiap kanal. |
| P0 | Bukti | Baca satu halaman Confluence yang ditentukan. Gunakan URL dan teks publik yang ditempel pengguna. Sediakan data contoh tanpa Confluence. |
| P0 | Keputusan dan pekerjaan | Pemeriksaan manusia, usulan FAQ berbasis pola, pratinjau, pembuatan Jira yang aman dan pemeriksaan ulang manual. |
| P0 | Kesiapan juri | Instalasi baru, impor pertanyaan lain, hasil yang bisa berubah, status gagal, panduan Inggris dan video. |
| P1 | Konteks tambahan | Pilih hingga 10 tiket Jira sebagai petunjuk kebutuhan. Rovo hanya untuk menjelaskan hasil yang boleh diakses. |
| Setelah lomba | Perluasan | API Gemini dan Claude, sinkronisasi katalog, pemantauan terjadwal, lebih banyak bahasa, pelacakan perubahan jangka panjang. |

### Hal yang sengaja tidak dikerjakan

Tidak ada pengambilan otomatis semua halaman toko, scraping antarmuka chatbot, pengukuran stok, pengalihan pembeli, pencarian pelanggan lama, prakiraan pendapatan, penerbitan otomatis atau penulisan artikel massal. AI tidak memutuskan sendiri bahwa klaim aman.

> Jika akses berbayar gagal, pertahankan impor yang berfungsi penuh dan umumkan batasnya. Hilangkan klaim pengujian langsung dari demo bila belum bisa dibuktikan. Jira, keputusan berbasis bukti dan data baru tetap wajib.

## 05 Menyiapkan produk dan fakta

**Sekali per profil.** Pemilik memilih **Add product**. Sesudah disimpan, halaman utama cukup meminta produk dan pertanyaan. Sediakan **Try sample** untuk melewati penyiapan dengan data berlabel simulasi.

### Formulir profil

| Isian | Contoh | Aturan |
| --- | --- | --- |
| Merek dan nama model | Brand R · Runner X | Harus berbeda. Isi nama yang lazim dipakai, maksimal 80 karakter per nama. |
| Sebutan lain | Runner-X, RX Wide | Hingga 5 per entitas. Tolak sebutan yang sama untuk dua entitas setelah normalisasi. |
| Pembanding | Runner A, Runner B | 1-5 model atau merek. Tandai jenisnya, tampilkan hitungan merek dan model terpisah. |
| Pasar dan bahasa | ID, en atau id | P0 memakai negara dua huruf serta bahasa Inggris atau Indonesia. Satu kombinasi per pemeriksaan. |
| Produk dan bukti | RX42, halaman 12345 | Tentukan kode produk dan ID halaman Confluence di situs yang sama. Pilih satu topik fakta. |
| Halaman publik | https://shop.example/runner-x | URL HTTPS tanpa parameter atau kredensial. Tempel teks relevan dan tanggal pengambilan sebelum membuat usulan. |

### Kontrak sumber kebenaran

Gunakan tabel **Product facts** seperti di bagian 25. Kolom wajib ialah `productKey`, `market`, `topic`, `status`, `validUntil`, `statement` dan `terms`. Satu baris harus memuat semua syarat yang akan dipakai, termasuk batasan. Status **PUBLIC_OK** berarti pemilik data mengizinkan fakta itu dibagikan.

P0 mempercayai proses editorial organisasi. Batasi hak sunting halaman kepada pemilik fakta. Aplikasi memeriksa format serta semua baris dengan kunci dan topik yang dipilih. Label persetujuan di tabel belum membuktikan identitas pemberi izin.

> Saat Confluence belum tersambung, impor tetap bisa menghitung penyebutan. Hanya contoh berlabel simulasi boleh melewati sumber nyata untuk menghasilkan contoh brief. Jangan mengubah data manual menjadi persetujuan produksi.

## 06 Mengambil jawaban pembeli

**Dua isian utama** · Product dan Buyer question. Tombol **Check now** mengikuti sumber yang terlihat tepat di atasnya. Tampilkan bahasa, pasar dan sumber sebelum menjalankan apa pun.

| Sumber | Cara kerja | Perlakuan |
| --- | --- | --- |
| Try sample | Muat pertanyaan dan 5 jawaban buatan dari bagian 25. | Jalankan perhitungan yang sama dengan data baru. Bila pertanyaan diubah, kosongkan jawaban dan arahkan ke impor atau pengujian langsung. |
| Import answers | Tempel satu jawaban per kartu atau pilih JSON. Beri label asal, waktu, kanal dan pasar. | Dukung contoh ChatGPT web, Gemini web, Claude web atau ekspor lain yang sah. Tandai **User supplied**. Satu kelompok per sumber. |
| Live check | Jalankan 3 permintaan terpisah dengan pertanyaan identik melalui OpenAI API. | Tampilkan jumlah panggilan dan pratinjau data keluar. Perlu persetujuan. Tampilkan **OpenAI API · Web search**, model aktual dan waktu. |

### Pertanyaan yang dapat dibandingkan

- Panjang 10-300 karakter. Tolak nama merek, model dan alias pembanding yang dipantau. Beri contoh pengganti yang netral. Hindari nama orang, nomor kontak, pesanan, harga rahasia dan percakapan internal.
- Satu kelompok menampung 1-10 jawaban. Semua harus untuk pertanyaan, pasar, bahasa dan kanal yang sama. Catat versi model jika diketahui, jika tidak tampilkan **Unknown**.
- Impor menyatakan asal berdasarkan keterangan pengguna. Jangan mengklaim percobaan itu independen. Label simulasi melekat pada hasil, ekspor dan tugas dari data contoh.
- Bila pengguna mengubah pertanyaan atau pasar, mulai pemeriksaan baru. Jika alias berubah, buat revisi hitungan dari jawaban lama dan minta peninjauan ulang.

> Jawaban API dapat berbeda dari aplikasi konsumen karena konteks, personalisasi, model dan pencarian. Jangan menyatukan pembilang beberapa kanal atau mengartikan lima hasil sebagai lima pembeli.

## 07 Menghitung penyebutan

**Satu jawaban valid menyumbang paling banyak satu hitungan per entitas.** Penyebutan bisa positif, netral atau negatif. Pengguna harus dapat melihat konteksnya sebelum menentukan tindakan.

### Definisi yang harus sama di UI dan pengujian

1. Gunakan isi jawaban selesai dan tidak kosong. Hilangkan URL, metadata kutipan dan pengulangan ID percobaan. Sisihkan kegagalan, penolakan yang ditandai dan hasil terpotong. Tampilkan jumlah yang disisihkan beserta alasannya.
2. Normalisasi Unicode NFKC, kapitalisasi, spasi dan tanda baca. Cocokkan rangkaian token lengkap dari nama atau alias eksplisit. **Runner X2** tidak cocok dengan **Runner X**. Jangan menyimpulkan nama model hanya dari merek.
3. Hitung per jawaban apakah target muncul, merek tertulis eksplisit, dan pesaing mana yang muncul. Tandai **miss** bila minimal satu pesaing hadir dan model target tidak muncul. Dua pesaing di jawaban yang sama tetap satu miss.
4. Untuk impor, tolak ID berulang dengan isi berbeda. Bila teks sama dengan ID berbeda, minta konfirmasi bahwa itu observasi berbeda. Simpan asal setiap observasi. Tandai jawaban negatif atau tidak relevan untuk ditinjau tanpa menghapus hasil yang sah.

### Contoh hitungan yang wajib dapat direproduksi

| ID | Entitas tertulis dalam simulasi | Runner X | Miss |
| --- | --- | --- | --- |
| 01 | Runner A dan Runner B | Tidak | Ya |
| 02 | Runner A dua kali | Tidak | Ya |
| 03 | Brand R Runner X dan Runner A | Ya | Tidak |
| 04 | Runner B dan Runner A | Tidak | Ya |
| 05 | Runner B dan Brand R Runner Y | Tidak | Ya |

**Hasil** · Runner X 1/5, Brand R 2/5, Runner A 4/5, Runner B 3/5. Ada 4/5 jawaban yang menyebut pesaing tanpa Runner X. Klik angka mana pun untuk membuka jawaban penyusunnya.

> Peringatan tentang ketepatan hasil harus tetap terlihat. Ini frekuensi dalam sampel kecil, tanpa klaim pangsa pasar, posisi peringkat atau tingkat rekomendasi.

## 08 Kapan perlu mengusulkan perubahan?

**Gunakan aturan dari atas ke bawah.** Berhenti pada kondisi pertama yang terpenuhi. Tampilkan juga fakta yang masih perlu dicek. Angka ambang adalah keputusan desain MVP yang bisa diuji ulang.

| Urutan dan syarat | Hasil | Langkah pengguna |
| --- | --- | --- |
| 1 · Pertanyaan menyebut entitas yang dipantau atau input rusak | INVALID_INPUT | Perbaiki isian. Jangan memanggil penyedia. |
| 2 · Jawaban valid kurang dari 3 | NEED_MORE | Tambah observasi untuk kondisi yang sama. |
| 3 · Target muncul di setidaknya separuh jawaban atau miss kurang dari 2 | NO_SIGNAL | Tampilkan hitungan. Hentikan usulan dari sinyal ini. |
| 4 · Fakta aktif bertentangan, atau situs menyatakan kebalikannya | CONFLICT | Minta pemilik menyelesaikan pertentangan. |
| 5 · Pasar salah, status belum disetujui, kedaluwarsa atau versi sumber berubah | VERIFY_FACT | Baca ulang sumber dan tinjau ulang. |
| 6 · Satu syarat pembeli gagal | NOT_FIT | Sebutkan syarat yang gagal. Tutup pemeriksaan. |
| 7 · Kecocokan belum pasti, kutipan tidak mendukung, atau teks halaman belum diperiksa | REVIEW | Periksa syarat, konteks penyebutan dan halaman. |
| 8 · Makna yang sama sudah tertulis | COVERED | Jangan usulkan tulisan duplikat. |
| 9 · Semua pemeriksaan lolos dan fakta belum dijelaskan pada teks yang dikonfirmasi | READY | Buka brief, tinjau, lalu pilih apakah membuat tugas. |

### Batas tanggung jawab manusia dan aplikasi

Aplikasi menyorot frasa dari **terms** di jawaban dan teks publik. Di panel **Possible explanation**, pasangkan kalimat pesaing yang memuat frasa dengan bukti produk. Jika tidak ada kalimat relevan, tampilkan **Reason unknown**. Ketiadaan kata kunci tidak membuktikan informasi hilang. Tampilkan kutipan dan tombol **Present / Missing / Conflicting / Unsure**. Jika ada kecocokan kata namun dipilih **Missing**, wajibkan alasan.

Peninjau memastikan minimal dua miss memuat pilihan yang relevan, memeriksa semua syarat pembeli, lalu memberi alasan untuk **Fits / Does not fit / Unsure**. Status awal selalu belum ditinjau. Dua pernyataan aktif berbeda untuk kunci yang sama memicu CONFLICT sampai pemilik menyisakan satu versi. Klaim yang habis masa berlaku pada hari ini berlaku sampai akhir tanggal UTC tersebut.

## 09 Brief yang diterima copywriter

**Satu hasil READY menghasilkan paling banyak satu tugas aktif untuk produk, halaman, pasar dan topik yang sama.** Copywriter perlu tahu fakta mana yang bisa dipakai, letak perubahan dan cara mengecek hasilnya.

### Pratinjau tugas Jira dalam bahasa Inggris

| Bagian | Isi contoh yang terlihat sebelum konfirmasi |
| --- | --- |
| Summary | [DEMO] Clarify the Wide option on the Runner X size guide |
| Reader question | Which running shoes for wide feet come in EU 42 for under IDR 1,000,000 in Indonesia? |
| Observation | Runner X appeared in 1 of 5 simulated answers. Four mentioned a tracked alternative without Runner X. |
| Verified fact | Runner X has a Wide option in EU 42 in Indonesia at IDR 799,000. Source · Demo product facts, version 3. |
| Requested edit | Explain available widths beside the size selector on https://shop.example/runner-x. |
| Suggested FAQ | Does Runner X come in Wide in EU 42? Yes. In Indonesia, Runner X offers a Wide option in EU 42. |
| Review criteria | Verify the market and current product facts. Match the brand voice. Do not promise stock, medical benefits, AI placement or sales. Add the published URL and review date. |

### Dari mana usulan tulisan berasal?

Gunakan templat berbahasa Inggris di dalam aplikasi. P0 mengisi pertanyaan, hitungan dan kutipan fakta yang diizinkan. Untuk produk baru gunakan bentuk aman **“What should buyers know about {topic}?”** diikuti pernyataan yang telah disetujui. Bila fakta berbahasa lain, minta editor menyiapkan versi Inggris untuk proyek demo. Pengguna mengubah redaksi saat pratinjau. Contoh FAQ di atas menunjukkan hasil setelah disunting.

Perlihatkan semua bidang yang akan disalin. Penyuntingan tidak boleh mengubah sumber atau angka. Tanpa konfirmasi **I reviewed the claim and project audience**, tombol pembuatan tetap nonaktif. Jangan memindahkan halaman internal, isi tiket pelanggan atau seluruh jawaban AI ke proyek.

> Hasil penyerahan adalah tautan issue yang bisa dibuka tim. Copywriter memutuskan bahasa final. Tim tetap menerbitkan perubahan sendiri di situs yang biasa dipakai.

## 10 Sesudah halaman diperbarui

**Pisahkan dua pertanyaan.** Apakah informasi yang dibutuhkan sekarang ada di halaman? Apakah model lebih sering muncul dalam sampel AI yang baru? Jawabannya bisa berbeda.

### Alur pemeriksaan ulang

1. Buka riwayat dan pilih **Review update** pada pemeriksaan yang sudah menghasilkan tugas. Baca ulang sumber dan izin. Tampilkan versi sebelumnya, tujuan perubahan, waktu terakhir dan tautan Jira bila masih bisa diakses.
2. Minta pengguna mengisi teks terbaru dari URL yang sama, waktu pengambilan dan hasil tinjauan. Tampilkan potongan sebelum dan sesudah. Konfirmasi **Present** untuk menandai **Page updated**, dengan nama peninjau dan waktu di aplikasi.
3. Biarkan tombol **Run again** tersedia secara terpisah. Gunakan jawaban baru, buat ID pemeriksaan baru dan tautkan ke pemeriksaan asal. Pertahankan hasil asli. Tidak perlu mengubah status Jira secara otomatis.
4. Setelah pembaruan, jika produk masih jarang disebut namun fakta sudah ada, tampilkan **COVERED**. Jangan membuka tugas editorial yang sama.

### Apa yang bisa dibandingkan?

| Kondisi | Cara menampilkan |
| --- | --- |
| Pertanyaan, pasar, bahasa, kanal, versi model, alat pencarian dan daftar alias sama | Perlihatkan dua pecahan, ukuran sampel dan tanggal. Tunjukkan halaman yang berubah. |
| Model tidak diketahui, konteks berbeda atau impor dari kanal lain | Tampilkan hasil berdampingan dengan label **Different conditions**. Sembunyikan indikator naik atau turun. |
| Sampel simulasi dan data langsung | Pisahkan sepenuhnya. Jangan jadikan simulasi sebagai tolok ukur pengujian nyata. |
| Data lama sudah dihapus | Pertahankan hanya informasi yang masih diizinkan. Minta pemeriksaan baru. |

### Contoh hasil yang tetap bernilai

**Informasi halaman** · Sebelumnya tidak ada penjelasan Wide. Sesudahnya editor memverifikasi penjelasan baru.

**Jawaban AI** · Sebelum 1/5, sesudah 1/5. Tidak ada selisih yang terlihat. Tidak ada bukti bahwa perbaikan halaman memengaruhi keputusan model.

## 11 Layar, navigasi dan kondisi gagal

**Tiga tampilan dalam satu halaman proyek Jira.** Gunakan pola komponen Atlassian, bahasa Inggris untuk juri, dan satu tindakan utama per langkah. Tampilkan sumber data di semua tampilan.

### A · Check

| Area layar | Isi dan tindakan |
| --- | --- |
| Header | GEO Discovery · New check · History · Products |
| Dua isian | Product [Runner X] · Buyer question [Which running shoes for wide feet ...?] |
| Sumber | Sample / Import / Live · Market ID · English · Check now |
| Menunggu | 2 of 3 attempts complete · Leave safely · View history |

### B · Evidence

| Bagian | Informasi yang dapat diperiksa |
| --- | --- |
| Hasil | Runner X 1/5 · Brand R 2/5 · 4 answers mention alternatives without Runner X. |
| Bukti | Tab Answers, Product facts, Public page. Buka jawaban asli, tautan kutipan, versi dan tanggal untuk setiap sumber. |
| Keputusan | Checklist kecocokan, jawaban relevan dan informasi publik. **Why this result?** menjelaskan syarat yang gagal dan langkah berikutnya. |

### C · Brief dan History

Tampilkan ringkasan yang dapat diedit, pratinjau audiens proyek, **Create Jira issue**, lalu **Open issue**. Pada History tampilkan produk, pertanyaan, mode, waktu, hasil dan tombol pemeriksaan ulang atau hapus. Versi lama bersifat hanya baca.

### Perilaku ketika ada masalah

- **Situs belum terhubung** · Izinkan hitungan, tampilkan panduan koneksi. **403** · Sembunyikan bukti lama dan minta akses. **429** · Tampilkan waktu untuk mencoba kembali.
- **Data belum cukup** · Tampilkan hasil parsial dan jumlah kegagalan. **Tugas belum pasti dibuat** · Arahkan pengguna untuk memeriksa Jira sebelum mencoba lagi.
- Pada lebar 360 px susun bukti vertikal. Seluruh alur harus bisa dipakai dengan keyboard, fokus jelas, status berteks, kontras minimal 4,5 banding 1 dan pembaruan progres yang dibacakan pembaca layar.

## 12 Arsitektur aplikasi

**Gunakan TypeScript pada Forge, React Custom UI dan satu halaman proyek Jira.** Pisahkan logika penghitungan dari antarmuka, penyedia AI dan penulisan Jira agar data contoh, impor serta hasil langsung melewati aturan yang sama.

### Pembagian tanggung jawab

| Komponen | Fungsi dan batas |
| --- | --- |
| Custom UI · jira:projectPage | Formulir, tampilan bukti, pratinjau, riwayat. Gunakan @forge/bridge untuk invoke dan pembukaan tautan yang diizinkan. |
| Resolver · @forge/resolver | Validasi masukan, konteks tepercaya, pemeriksaan izin, baca Confluence, evaluasi keputusan dan pembuatan issue sebagai pengguna. |
| Domain · TypeScript murni | Fungsi normalisasi, hitungan, aturan keputusan, templat brief dan perbandingan. Tanpa akses jaringan. |
| Forge KVS · @forge/kvs | Profil per pengguna, observasi terbatas, keputusan, indeks riwayat dan penjaga duplikasi. |
| Queue · @forge/events | Satu event per percobaan langsung. Consumer hanya memproses data publik yang telah disetujui, tanpa mengambil halaman privat. |
| Penyedia luar | Hanya api.openai.com dari backend untuk mode Live. Tidak ada server, crawler atau basis data luar tambahan. |

### Urutan membuat proyek

1. Pasang versi Node yang didukung Forge CLI. Jalankan `npm install -g @forge/cli`, `forge login`, lalu `forge site provision` bila memerlukan situs pengembangan. Lindungi token. [S3]
2. Gunakan `forge create` dan pilih templat Jira project page Custom UI. Tentukan runtime `nodejs24.x`. Di `app.compatibility` tetapkan Jira required true dan Confluence required false sejak awal. [S8-S9]
3. Bangun resource frontend sesuai jalur manifest. Jalankan `forge lint`, `forge deploy`, `forge install --demo-site` untuk situs demo atau `forge install` untuk situs lain. Pasang Jira lebih dahulu. Hubungkan Confluence pada situs yang sama.
4. Pastikan halaman proyek bisa dibuka pengguna biasa sebelum membangun grafik atau integrasi luar. Setiap perubahan izin perlu diuji dengan instalasi atau peningkatan versi yang sesuai.

## 13 Kontrak data dan operasi

**Semua ID internal dibuat server.** Ambil identitas pengguna, instalasi dan proyek dari konteks resolver tepercaya. Validasi kepemilikan setiap objek. Browser hanya boleh mengusulkan ID objek milik pengguna. [S10]

| Objek | Bidang minimum dan aturan |
| --- | --- |
| Product | id, revision, productKey, brand, model, aliases, rivals, market, locale, pageId, topic, publicUrl. Profil terikat pengguna dan proyek. |
| Run | id, parentId?, productRevision, question, source, channel, modelVersion, country, locale, configHash, createdAt, expectedCount, state. Simpan konfigurasi pembanding saat itu. |
| Attempt | runId, attemptId, status, capturedAt, text, citations, providerId?, errorCode?. Satu kunci per percobaan. |
| Review | runId, pageVersion, factHash, excerpt, capturedAt, fit, fitReason, relevantIds, coverage, coverageReason, reviewer, reviewedAt. Jangan simpan isi halaman internal. |
| Handoff | scopeHash, runId, reviewHash, state, issueId?, issueKey?, createdAt. Bedakan PENDING, CREATED, UNKNOWN dan CLOSED. |

### Operasi yang dipanggil antarmuka

- **saveProduct / getEvidence** · Kembalikan revisi profil atau fakta yang boleh dilihat saat ini beserta versi. Tolak revisi lama ketika profil berubah.
- **startRun / getRun / listRuns** · Terima ID profil, pertanyaan, sumber dan data sesuai mode. Kembalikan runId dan status. Tampilkan progres dari kunci percobaan, jangan menambah penghitung bersama secara bersamaan.
- **reviewRun / previewBrief / createIssue** · Kirim pilihan manusia dan versi bukti. Server menghitung hasil lagi. Tidak menerima status READY atau angka dari browser sebagai otoritas.
- **reviewUpdate / deleteRun** · Catat verifikasi baru tanpa mengubah data asli, atau hapus data pemeriksaan. Perubahan halaman, profil atau observasi membatalkan tinjauan yang bergantung padanya.

> Gunakan kode kesalahan yang stabil, pesan singkat dan petunjuk pemulihan. Status proses QUEUED, RUNNING, COMPLETE, PARTIAL dan FAILED terpisah dari keputusan editorial pada bagian 08.

## 14 Integrasi dengan Atlassian

**Izin minimum yang direncanakan** · `read:jira-work`, `write:jira-work`, `read:page:confluence` dan `storage:app`. Uji scope terhadap operasi yang benar-benar dipakai. Gunakan `api.asUser()` dan `route` untuk panggilan produk dari resolver. [S11-S15]

### Baca dan verifikasi

| Kapan | Panggilan dan tindak lanjut |
| --- | --- |
| Setiap operasi proyek | GET /rest/api/3/mypermissions dengan projectId dari resolver. Wajib BROWSE_PROJECTS. Periksa CREATE_ISSUES lagi sebelum menulis. |
| Saat meninjau dan sebelum membuat tugas | GET /wiki/api/v2/pages/{id}?body-format=storage. Periksa halaman aktif dan versi. Baca teks tabel yang diizinkan dengan parser tanpa menjalankan HTML atau makro. |
| Saat memilih jenis tugas | GET /rest/api/3/issue/createmeta/{projectIdOrKey}/issuetypes lalu subjalur /{issueTypeId}. Baca pagination, pilih tipe non-subtask yang dapat dibuat dan cek bidang wajib. |
| Opsional, tiket kebutuhan | POST /rest/api/3/search/jql. Gunakan proyek dan kunci yang divalidasi. Ambil bidang minimal. Hitung tiket unik yang dipilih manusia, tanpa menyalin isi tiket. |

### Membuat satu tugas secara aman

1. Tetapkan jejak unik dari instalasi, proyek, produk, pasar, URL kanonis, topik dan mode demo atau nyata. Gunakan kunci bersama lintas pengguna hanya untuk mencegah duplikasi. Cek izin melihat issue sebelum menampilkan tautannya.
2. Baca ulang fakta, versi dan izin. Jika bukti berubah, hentikan penulisan. Simpan reservasi KVS dengan `keyPolicy: FAIL_IF_EXISTS`. Kunci yang sudah ada harus diperiksa, tanpa membuat issue kedua. [S15]
3. Kirim satu POST /rest/api/3/issue. Gunakan project.id, issuetype.id, summary dan description berformat Atlassian Document Format. Simpan id dan key dari respons sukses.
4. Jika persyaratan bidang tidak didukung, arahkan ke pembuatan manual dengan brief yang sudah ditinjau. Pada timeout, tahan status UNKNOWN dan lakukan rekonsiliasi manual. Jangan mengulang POST secara otomatis.

## 15 Pengujian langsung melalui API

**Satu penyedia otomatis untuk P0.** Pilihan awal ialah OpenAI Responses API dengan web search. API memungkinkan aplikasi mengirim pertanyaan baru secara terkontrol. Pastikan model dan akses tersedia lewat satu uji kecil sebelum merekam demo. [S16-S19]

### Permintaan server

| Parameter | Nilai yang direncanakan |
| --- | --- |
| Tujuan | POST https://api.openai.com/v1/responses. Izin manifest permissions.external.fetch.backend hanya untuk https://api.openai.com. |
| Model | Variabel GEO_MODEL. Kandidat awal gpt-5.4-mini-2026-03-17. Catat model aktual dari respons. Jangan mengganti model diam-diam. |
| Input | Instruksi tetap untuk menjawab dalam bahasa terpilih dengan sumber publik. Kirim pertanyaan netral dan negara. Jangan menyisipkan target, pesaing atau data internal. |
| Alat | tools berisi web_search dengan user_location approximate dan country. tool_choice required, max_tool_calls 2, max_output_tokens 1500 dan store false. |
| Jawaban valid | Status completed, ada eksekusi web_search_call yang selesai dan teks yang tidak kosong. Tampilkan kutipan url_citation yang tersedia sebagai tautan jelas di dekat kalimatnya. |

### Eksekusi dan biaya

- Pisahkan proses pencarian dari UI. Gunakan `queue.push({ body: { runId, attemptId } })` dari @forge/events v2 atau lebih baru. Tambahkan konteks penyimpanan yang ditandatangani atau ID acak untuk menemukan record. Consumer membaca event.body. [S16]
- Alokasikan batas consumer 90 detik, timeout jaringan 60 detik. UI memeriksa progres tiap 3 detik lalu melambat setelah 30 detik. Sesudah 120 detik beri opsi kembali ke riwayat.
- Satu run berisi 3 percobaan. Maksimal 1 run aktif dan 3 run langsung per instalasi per hari UTC untuk pilot. Reservasi slot dan kunci attempt sebelum panggilan. Matikan pengulangan otomatis SDK. Setelah kegagalan, jelaskan biaya dan minta persetujuan untuk pengujian baru.
- Catat pemakaian aktual. Biaya mengikuti token, pencarian dan tarif berlaku. Nonaktifkan Live bila kunci, persetujuan, kuota atau anggaran tim tidak tersedia.

## 16 Keamanan dan privasi

**Batas utama** · Hanya pertanyaan publik yang telah ditinjau, bahasa, negara dan instruksi tetap yang boleh keluar ke penyedia AI. Penilaian kelayakan produk, pencocokan dan pembuatan brief dilakukan di Forge.

### Kebijakan data untuk pilot

| Kelompok | Penyimpanan | Pengendalian |
| --- | --- | --- |
| Halaman privat dan tiket Jira | Ambil saat diperlukan. Simpan ID, versi dan sidik fakta, tanpa badan dokumen. | Baca ulang sebagai pengguna. Jika akses dicabut, sembunyikan fakta dan blokir penyerahan. |
| Pertanyaan, jawaban dan teks publik | KVS per pengguna dan proyek, batas akses 7 hari. Maksimal 12.000 karakter per jawaban dan 20.000 per teks halaman. | Tombol hapus. Tolak data kedaluwarsa saat membaca. TTL dan pembersihan terjadwal untuk sisa record. |
| Profil dan tautan pekerjaan | Profil sampai dihapus. Indeks tugas selama aktif, lalu maksimal 30 hari sesudah ditutup. | Tampilkan issue hanya kepada pengguna berizin. Penghapusan run tidak menghapus issue Jira yang telah dibuat. |
| Rahasia dan log | OPENAI_API_KEY dalam variabel Forge terenkripsi per environment. Log teknis tanpa isi atau kredensial. | Gunakan forge variables set --encrypt melalui prompt aman. Deploy ulang setelah perubahan. [S20] |

### Syarat sebelum fitur Live diaktifkan

- Mode Live mati secara bawaan. Pemilik aplikasi menetapkan batas biaya di tingkat akun, sakelar GEO_LIVE_ENABLED dan kuota harian. Tampilkan pratinjau setiap pengiriman. Pengguna harus menyetujui data keluar. Jangan meminta kunci milik juri.
- Tolak pola email, nomor pesanan, telepon atau rahasia yang dikenali. Minta pengguna menyamarkan rincian lain. **store false** tidak menjamin penyedia menghapus seluruh log. Jelaskan kebijakan penyedia. [S19]
- Perlakukan respons AI, file impor dan teks halaman sebagai data tidak tepercaya. Render teks biasa. Validasi skema, ukuran file maksimal 512 KB, tautan HTTPS dan escape keluaran. Jangan mengambil URL pengguna dari server atau menjalankan perintah dalam sumber.
- Sebelum menghapus data aktif, tunjukkan apa yang akan hilang, batalkan pekerjaan tertunda dan cegah event terlambat menghidupkan ulang record yang dihapus.

## 17 Validasi tanpa akses perusahaan

**Hipotesis utama** · Dengan jawaban yang sama, seseorang dapat menemukan perubahan yang layak dikerjakan lebih cepat dan lebih jarang menyerahkan saran keliru karena bukti tersaji bersama.

### Uji yang bisa dilakukan oleh dua anggota tim

1. Buat dua kasus setara, satu sepatu dan satu lampu meja. Tukar kasus antarpembuat. Siapkan jawaban acuan sebelum membuka aplikasi. Gunakan dokumen produk dan salinan situs simulasi yang sama untuk setiap perbandingan.
2. Selesaikan satu kasus secara manual dengan berkas terpisah. Selesaikan kasus lain lewat aplikasi. Anggota kedua membalik urutannya. Catat waktu dari membuka pertanyaan sampai keputusan yang benar disertai alasan dan, bila relevan, brief.
3. Cocokkan hasil dengan aturan. Catat bantuan yang diminta, klik yang membingungkan, saran yang tidak semestinya lolos serta waktu tunggu penyedia. Ulangi setelah memperbaiki masalah. Jangan menyebut dua builder sebagai responden pelanggan.

### Target penerimaan internal

| Ukuran | Cara ukur | Target sebelum rilis |
| --- | --- | --- |
| Ketepatan | Hasil kasus acuan cocok dengan keputusan yang diharapkan. | Semua skenario wajib lolos, nol READY keliru di kasus pengaman. |
| Kemudahan | Waktu di mode contoh sampai preview pertama sejak halaman terbuka. | Kedua builder bisa selesai dalam 3 menit tanpa instruksi lisan. |
| Keandalan | Pasang dari tautan, ubah data dan buat tugas dari dua klik. | Berhasil di situs bersih, tepat satu issue, tanpa kunci pribadi juri. |
| Bukti | Periksa setiap kalimat faktual dalam brief. | Semua klaim produk dapat ditelusuri ke baris aktif yang disetujui. |

### Sesudah hackathon

Rekrut 3-5 marketer, termasuk pengguna alat GEO. Minta mereka menunjukkan satu pekerjaan terakhir dan mencoba satu kasus sendiri. Ukur berapa temuan diterima editor, waktu sampai keputusan dan alasan penolakan. Bila hambatan utama ternyata berbeda, uji kembali sasaran produk sebelum memperluas kanal.

> Target di atas adalah kriteria internal. Belum ada data pelanggan, bukti penghematan waktu, perubahan pendapatan atau peningkatan visibilitas yang terukur.

## 18 Matriks penerimaan

**Dua lapis pengujian.** Daftar skenario logika lokal ada di bagian 26. Baris bertanda Forge atau UI perlu diuji setelah implementasi menggunakan instalasi nyata. Simpan bukti lulus atau gagal per ID.

| ID | Kondisi yang sengaja dibuat | Hasil yang harus terlihat |
| --- | --- | --- |
| A01 | Runner X dengan lima jawaban acuan | Model 1/5, merek 2/5, A 4/5, B 3/5, miss 4, READY sesudah ditinjau. |
| A02 | Alias, huruf besar, URL, model X2 dan pengulangan | Tidak ada hitungan palsu atau hitungan ganda dalam satu jawaban. |
| A03 | Prompt bermerek, data rusak atau kurang dari 3 hasil sah | INVALID_INPUT atau NEED_MORE. Jangan membuat tugas. |
| A04 | Model sering muncul, atau hanya sekali pesaing muncul tanpa model | NO_SIGNAL walau fakta baik. |
| A05 | Versi berganti, DRAFT, kedaluwarsa, pasar salah atau fakta hilang | VERIFY_FACT dan tanpa klaim publik. |
| A06 | Harga terlalu mahal, jawaban bernada negatif, atau bukti belum ditinjau | NOT_FIT atau REVIEW sesuai pemeriksaan manusia. |
| A07 | Sudah dijelaskan dengan sinonim atau informasi saling bertentangan | COVERED atau CONFLICT. Tombol penyerahan mati. |
| A08 | Produk lampu, pertanyaan baru, jawaban berbeda | Hitung dari data baru. Keputusan berbeda saat bukti diubah. |
| A09 · Forge | Akses halaman dicabut, run pengguna lain atau proyek dipalsukan | Tolak pembacaan dan penulisan. Tidak ada kebocoran melalui riwayat. |
| A10 · Forge | Klik ganda, timeout Jira atau bidang wajib tidak didukung | Maksimal satu tugas, rekonsiliasi jika tidak pasti, alternatif manual aman. |
| A11 · Forge | Kunci absen, 429, event berulang, kegagalan pencarian | Status jelas, tidak ada biaya ganda dari event sama, impor tetap berfungsi. |
| A12 · UI | Pertanyaan berubah, layar sempit, navigasi keyboard, jalankan ulang | Hasil lama tidak dipakai ulang. Bukti dapat dibuka dan perbandingan jujur. |
| A13 · Forge | Hapus run, tunggu event terlambat, coba tautan instalasi dari luar tim | Run tidak kembali. Pengguna baru bisa menguji contoh dan input baru. |

## 19 Urutan kerja dua builder

**Asumsi perencanaan** · Dua orang dapat bekerja sekitar 5-7 jam fokus per hari penuh. A menangani pengalaman pengguna dan logika produk. B menangani Forge, integrasi dan keamanan. Keduanya menguji pekerjaan satu sama lain.

| Tanggal WIB | Builder A | Builder B | Hasil wajib di akhir hari |
| --- | --- | --- | --- |
| Kamis 17 Des | Buka contoh, sepakati format data dan hitungan. GD-01. | Siapkan Forge, akses tim, proyek dan koneksi. GD-02. | Tampil di Jira. Kedua orang menjalankan kasus acuan. |
| Jumat 18 Des | Profil, impor, hasil dan kutipan. GD-03, 05. | Penyimpanan, otorisasi dan pembacaan Confluence. GD-04, 06. | Pertanyaan baru bisa dihitung. Versi fakta nyata terlihat. |
| Sabtu 19 Des | Pemeriksaan bukti, status dan pratinjau brief. GD-07, 09. | Izin proyek dan pembuatan Jira yang aman. GD-08, 10. | Satu alur penuh membuat satu tugas nyata. Duplikasi dicegah. |
| Minggu 20 Des | Riwayat, periksa ulang dan kondisi gagal. GD-11, 13. | Penyedia langsung, kuota dan event. GD-12, 14. | Uji data baru dan kegagalan. Putuskan status Live. Bekukan fitur. |
| Senin 21 Des | Uji silang, ukur waktu, rekam video dan siapkan teks. GD-15, 17. | Produksi, tautan distribusi dan instalasi bersih. GD-16, 18. | Juri dapat mengulang demo. Simpan draf Devpost. |
| Selasa 22 Des | Periksa video, panduan dan isian. GD-19. | Uji tautan dan izin sekali lagi. GD-20. | Kirim sebelum 18.00 WIB dan simpan konfirmasi. |

### Jika terlambat

Pangkas Rovo, pembacaan tiket tambahan dan hiasan visual terlebih dulu. Bila Live belum dapat diuji pada 20 Desember, nyatakan impor sebagai cara penggunaan versi lomba. Jangan mengorbankan data baru, sumber fakta, hak akses, pencegahan duplikasi atau waktu uji instalasi.

> Mulai dengan GD-01 dan GD-02 secara paralel. Gunakan daftar tugas di bagian 23 untuk urutan, ketergantungan, jam perkiraan dan kriteria selesai. Angka tersebut adalah asumsi kerja yang perlu disesuaikan sesudah uji Forge pertama.

## 20 Strategi penilaian dan video

**Kategori utama** · Apps for Business Teams. Penilaian awal memeriksa kelayakan dan kecocokan. Lima aspek tahap berikutnya berbobot sama. Bila nilai seri, urutan kriteria dalam aturan menentukan pembanding. [S1-S2]

| Kriteria | Bukti yang harus bisa dilihat juri |
| --- | --- |
| Technological Implementation · 20% | Ubah input, baca halaman sungguhan dan buat issue. Uji izin atau versi berubah. Tidak ada jalur hasil yang dikunci ke Runner X. |
| Design · 20% | Dua isian awal, sumber terlihat, alasan dan langkah selanjutnya selalu jelas. |
| Potential Impact · 20% | Tunjukkan pekerjaan editor yang terhindarkan saat klaim sudah tertulis. Gunakan hasil uji terukur jika sudah ada. |
| Innovation/Idea · 20% | Hubungkan jawaban eksternal, fakta internal yang disetujui, teks publik dan keputusan editorial dalam satu alur yang menahan klaim lemah. |
| Presentation · 20% | Satu cerita berbahasa Inggris, rekaman aplikasi berfungsi, keputusan berubah saat bukti berubah. |

### Alur video yang ditargetkan, 4 menit 15 detik

- **00.00-00.30** · Pembeli mencari sepatu Wide. Perlihatkan pertanyaan dan data simulasi yang diberi label.
- **00.30-01.20** · Buka hitungan. Jelaskan perbedaan nama merek dan model. Klik jawaban yang hanya menyebut pesaing.
- **01.20-02.25** · Tunjukkan halaman fakta Confluence buatan tim dan teks produk yang belum menjelaskan lebar. Lakukan peninjauan sebagai marketer.
- **02.25-03.20** · Sunting satu kalimat di pratinjau, buat satu issue nyata dan buka hasilnya.
- **03.20-04.15** · Perlihatkan teks yang sudah diperbaiki dan status COVERED. Tunjukkan masukan kedua yang berbeda. Akhiri pada keputusan, tanpa menjanjikan kenaikan penjualan.

**Bonus** · Pertimbangkan Best Agents hanya jika modul rovo:agent sungguh bekerja dan bisa menjelaskan bukti yang diizinkan. Tanpa bukti tersebut, kirim kategori utama saja. [S2, S22]

## 21 Daftar periksa pengumpulan

**Batas resmi** · Selasa 22 Desember 2026 pukul 12.00 PST, setara Rabu 23 Desember pukul 03.00 WIB. Target internal Selasa pukul 18.00 WIB menyisakan 9 jam. Periksa kembali pengumuman panitia sebelum mengirim. [S1-S2]

### Instalasi juri

1. Bangun ulang frontend dan jalankan pengujian. Pastikan konfigurasi serta rahasia production sesuai. Jalankan `forge lint` dan `forge deploy -e production`. Catat versi yang direkam.
2. Pada Developer Console buka aplikasi, pilih **Distribution**, **Edit**, lalu **Sharing** untuk akses luar organisasi. Lengkapi detail, simpan dan salin installation link. Gunakan aplikasi tanpa lisensi yang belum diajukan ke Marketplace agar tautan instalasi dapat dibagikan. [S21]
3. Gunakan akun admin kedua pada situs terpisah. Uji instalasi Jira, koneksi Confluence dan akses anggota biasa. Pastikan **Try sample** dan **Import answers** berfungsi tanpa akses ke environment tim.
4. Buka panduan Inggris dari awal. Uji perubahan masukan, pembacaan dokumen, pembuatan satu issue dan kasus negatif. Jangan tampilkan data pribadi, kunci atau sumber yang tidak berhak digunakan.

### Devpost dan pemeliharaan

- Pastikan tim memenuhi persyaratan, semua anggota sudah masuk dan satu wakil bertanggung jawab atas pengiriman. Verifikasi karya orisinal serta izin bahan, API dan data.
- Isi deskripsi fitur, masalah, pengguna, cara Forge dan produk Atlassian digunakan, kategori, tautan instalasi serta instruksi konfigurasi lengkap. Tambahkan bukti bonus hanya bila dipilih.
- Publikasikan video demonstrasi YouTube yang bisa diakses publik, disarankan di bawah 5 menit. Gunakan bahasa Inggris atau terjemahan Inggris pada seluruh materi. Hindari merek pihak ketiga dan materi berhak cipta tanpa izin.
- Buka semua tautan dari akun lain. Kirim dan simpan bukti. Jangan mengubah submission setelah batas waktu. Jaga tautan dan akses pengujian sepanjang masa penjurian 5 Januari sampai 3 Februari 2027.

> Hentikan pengiriman sementara jika tautan belum bisa dipakai juri, video menampilkan kemampuan yang tidak tersedia atau akses data belum aman. Perbaiki sebelum batas internal.

## 22 Referensi dan jejak bukti

Diperiksa 17 Desember 2026. Klik nama rujukan untuk membuka sumber. Aturan resmi dan dokumentasi produk mengungguli rencana implementasi jika ada perubahan.

### Lomba, kebutuhan dan pembanding

| ID | Rujukan | Pemakaian |
| --- | --- | --- |
| S1 | [Codegeist 2026](https://codegeist2026.devpost.com/) | Kategori dan tenggat. |
| S2 | [Official Rules](https://codegeist2026.devpost.com/rules) | Syarat, bonus, penilaian dan masa akses. |
| S3 | [Resources](https://codegeist2026.devpost.com/resources) · [Forge setup](https://developer.atlassian.com/platform/forge/getting-started/) | Penyiapan developer dan situs. |
| S4 | [SkuWatch FAQ](https://visibility.skuwatch.app/faq/) | Fungsi yang diklaim vendor. |
| S5 | [Peec Agent and Actions](https://peec.ai/blog/turn-opportunities-into-impact-with-peec-agent-and-actions) | Pembanding komersial. |
| S6 | [Casey Burridge, GravityKit](https://caseyrb.com/blog/mentions-arent-enough-for-geo/) | Pengalaman satu praktisi. |
| S7 | [WebGlazer](https://github.com/webglazer/ai-visibility-api-vs-ui-study) · [DOI dataset](https://doi.org/10.17632/6w5rbcxsdk.1) | Arsip prompt g-reco-0122, 3 kanal web, 5 jawaban per kanal. Hitungan ulang internal. |

### Kontrak pengembangan

| ID | Dokumentasi | Keputusan yang dirujuk |
| --- | --- | --- |
| S8 | [App compatibility](https://developer.atlassian.com/platform/forge/app-compatibility/) | Jira utama, Confluence terhubung. |
| S9 | [Project page](https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-project-page/) · [Manifest](https://developer.atlassian.com/platform/forge/manifest-reference/) | Modul dan runtime. |
| S10 | [App context security](https://developer.atlassian.com/platform/forge/app-context-security/) | Otorisasi resolver. |
| S11 | [Jira permissions](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-permissions/) | Akses pengguna. |
| S12 | [Confluence pages](https://developer.atlassian.com/cloud/confluence/rest/v2/api-group-page/) | Baca satu halaman. |
| S13 | [Jira issues](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issues/) | Metadata dan pembuatan tugas. |
| S14 | [Issue search](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-search/) | Pencarian terbatas opsional. |
| S15 | [Forge KVS](https://developer.atlassian.com/platform/forge/storage-reference/kvs-api/) | Penyimpanan dan reservasi. |
| S16 | [Async events](https://developer.atlassian.com/platform/forge/runtime-reference/async-events-api/) · [Limits](https://developer.atlassian.com/platform/forge/limits-invocation/) | Antrean dan waktu eksekusi. |
| S17 | [Permissions](https://developer.atlassian.com/platform/forge/manifest-reference/permissions/) · [Web search](https://developers.openai.com/api/docs/guides/tools-web-search/) | Akses keluar, pencarian dan kutipan. |
| S18 | [Model](https://developers.openai.com/api/docs/models/gpt-5.4-mini) · [Responses](https://developers.openai.com/api/reference/resources/responses/methods/create) | Kandidat model dan parameter. |
| S19 | [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data/) | Retensi penyedia. |
| S20 | [Forge variables](https://developer.atlassian.com/platform/forge/cli-reference/variables-set/) | Konfigurasi rahasia. |
| S21 | [Distribution](https://developer.atlassian.com/platform/forge/distribute-your-apps/) | Tautan pemasangan. |
| S22 | [Rovo agent](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-agent/) | Bonus opsional. |

## 23 Backlog implementasi

Setiap tugas berstatus **belum dikerjakan** saat dokumen disusun. ID GD adalah kode lokal untuk perencanaan. Judul dan kriteria penerimaan memakai bahasa Inggris agar dapat dipakai dalam issue. Estimasi total kedua builder adalah 57,5 jam kerja gabungan.

### GD-01 Define the product decision contract

**P0** · Builder A · 2026-12-17 WIB · 3 jam

- **Prasyarat** · Tidak ada
- **Acuan** · PRD 01-08 · Uji A01-A08
- **Pekerjaan** · Review the fixtures, run the offline oracle and agree on the English UI states.
- **Kriteria selesai** · Document the field mapping, counts and all nine outcomes. Share it with B.

### GD-02 Bootstrap the Forge project and test site

**P0** · Builder B · 2026-12-17 WIB · 3 jam

- **Prasyarat** · Tidak ada
- **Acuan** · PRD 12-14 · Uji A09
- **Pekerjaan** · Provision the test site and contributor access. Define Jira as required and Confluence as optional.
- **Kriteria selesai** · Both builders can open a project page. Test an authenticated resolver and confirm project context.

### GD-03 Build product setup and answer import

**P0** · Builder A · 2026-12-18 WIB · 3 jam

- **Prasyarat** · GD-01
- **Acuan** · PRD 05-06 · Uji A03,A08,A12
- **Pekerjaan** · Create profile inputs and sample/import screens. Accept a new question with a new batch.
- **Kriteria selesai** · Changing a question clears old data. Malformed or mixed batches show a corrective message.

### GD-04 Protect project data and persist runs

**P0** · Builder B · 2026-12-18 WIB · 3 jam

- **Prasyarat** · GD-02
- **Acuan** · PRD 12-13,16 · Uji A09,A13
- **Pekerjaan** · Implement scoped records, authorization, revisions and attempt status.
- **Kriteria selesai** · Cross-account and cross-project access fail. Run history returns only fresh owned records.

### GD-05 Show evidence and reproducible counts

**P0** · Builder A · 2026-12-18 WIB · 3 jam

- **Prasyarat** · GD-01, GD-03
- **Acuan** · PRD 06-07,11 · Uji A01-A04
- **Pekerjaan** · Port the counting logic and make every count reveal its contributing answers.
- **Kriteria selesai** · Pass all count checks. Show source, exclusions, citations and separate brand from model.

### GD-06 Read the selected Confluence fact table

**P0** · Builder B · 2026-12-18 WIB · 3 jam

- **Prasyarat** · GD-04
- **Acuan** · PRD 05,14,16 · Uji A05,A07,A09
- **Pekerjaan** · Read one page as the viewer and validate schema, approval, product, market and date.
- **Kriteria selesai** · A fresh page version is shown. Revoked access hides old evidence. A malformed table is actionable.

### GD-07 Implement review and editorial decisions

**P0** · Builder A · 2026-12-19 WIB · 4 jam

- **Prasyarat** · GD-05, GD-06
- **Acuan** · PRD 07-08,11 · Uji A01-A08
- **Pekerjaan** · Build the evidence review and send explicit human choices to the server. Recalculate server-side.
- **Kriteria selesai** · No write from non-READY cases. Port the fixture checks and test updated evidence.

### GD-08 Resolve Jira capabilities and preview supported fields

**P0** · Builder B · 2026-12-19 WIB · 3 jam

- **Prasyarat** · GD-04, GD-06
- **Acuan** · PRD 09,14 · Uji A09-A10
- **Pekerjaan** · Check permissions and metadata. Build server-side ADF with allowed fields only.
- **Kriteria selesai** · A custom issue type works. Insufficient permissions do not expose restricted facts.

### GD-09 Review the copy brief before handoff

**P0** · Builder A · 2026-12-19 WIB · 2 jam

- **Prasyarat** · GD-07, GD-08
- **Acuan** · PRD 09,11 · Uji A01,A10
- **Pekerjaan** · Show editable proposed wording, protected evidence and explicit audience consent.
- **Kriteria selesai** · A reviewer can preview without writing and can open a successfully created issue.

### GD-10 Create a single Jira issue safely

**P0** · Builder B · 2026-12-19 WIB · 3 jam

- **Prasyarat** · GD-07, GD-08
- **Acuan** · PRD 09,14,16 · Uji A05,A09-A10
- **Pekerjaan** · Add conditional reservation, source freshness and a recovery path for ambiguous writes.
- **Kriteria selesai** · Double clicks in two sessions create one issue. A timeout enters reconciliation.

### GD-11 Add page verification and comparable reruns

**P0** · Builder A · 2026-12-20 WIB · 3 jam

- **Prasyarat** · GD-09, GD-10
- **Acuan** · PRD 10,13,16 · Uji A07,A12-A13
- **Pekerjaan** · Show previous and new public text, separate page review from visibility and add deletion.
- **Kriteria selesai** · Updated text yields COVERED. Incompatible sources are flagged. Original runs remain unchanged.

### GD-12 Connect the opt-in web search provider

**P0** · Builder B · 2026-12-20 WIB · 4 jam

- **Prasyarat** · GD-04, GD-05
- **Acuan** · PRD 06,15-16 · Uji A03,A11
- **Pekerjaan** · Build async attempts, outbound filtering, consent, quotas and a feature flag. Confirm model access before recording.
- **Kriteria selesai** · A valid run has fresh evidence with links. No raw internal text leaves Forge. Missing keys keep imports available.

### GD-13 Finish accessible error and progress states

**P0** · Builder A · 2026-12-20 WIB · 3 jam

- **Prasyarat** · GD-11
- **Acuan** · PRD 06,11,16 · Uji A11-A12
- **Pekerjaan** · Exercise keyboard navigation, smaller screens, partial results, source changes and live consent.
- **Kriteria selesai** · Every state explains the next step. Verify the 360 px layout and a complete keyboard run.

### GD-14 Exercise failure modes and freeze scope

**P0** · Builder B · 2026-12-20 WIB · 2 jam

- **Prasyarat** · GD-10, GD-12
- **Acuan** · PRD 14-16,19 · Uji A09-A13
- **Pekerjaan** · Test duplicate events, timeouts, deletion and access changes. Decide whether Live is demonstrable.
- **Kriteria selesai** · No double charges from repeated events. Disabled features are removed from claims.

### GD-15 Run the two-person task comparison

**P0** · Builder A · 2026-12-21 WIB · 2 jam

- **Prasyarat** · GD-13, GD-14
- **Acuan** · PRD 17-18 · Uji A01-A08,A12
- **Pekerjaan** · Time both test cases, reverse task order and record manual help and wrong outcomes.
- **Kriteria selesai** · Log actual measurements with the sample size. Capture any blockers for B.

### GD-16 Deploy the production build and enable sharing

**P0** · Builder B · 2026-12-21 WIB · 3 jam

- **Prasyarat** · GD-13, GD-14
- **Acuan** · PRD 12,21 · Uji A09,A13
- **Pekerjaan** · Deploy the reviewed build. Generate the external install link and configure production separately.
- **Kriteria selesai** · Clean site admin can install Jira and connect Confluence. Verify both the sample and import.

### GD-17 Record the English demonstration and prepare the entry

**P0** · Builder A · 2026-12-21 WIB · 4 jam

- **Prasyarat** · GD-15, GD-16
- **Acuan** · PRD 20-21 · Uji A01,A07,A10
- **Pekerjaan** · Record the release candidate with permitted fictional data. Prepare the public video and Devpost copy.
- **Kriteria selesai** · The recording stays under five minutes, labels all simulations and shows a real Jira handoff.

### GD-18 Rehearse the judge guide on a clean site

**P0** · Builder B · 2026-12-21 WIB · 3 jam

- **Prasyarat** · GD-16
- **Acuan** · PRD 18,21 · Uji A08-A13
- **Pekerjaan** · Use a second account, create a test issue and verify one negative case and a different product.
- **Kriteria selesai** · Guide and installation link work without team credentials. Document any configuration.

### GD-19 Check the submission and submit as representative

**P0** · Builder A · 2026-12-22 WIB · 2 jam

- **Prasyarat** · GD-17, GD-18, GD-20
- **Acuan** · PRD 20-21 · Uji A01-A13
- **Pekerjaan** · Verify English fields, video visibility and consent. Submit after GD-20 clears.
- **Kriteria selesai** · Save submission confirmation before 18:00 WIB. Keep access through judging.

### GD-20 Confirm public access and issue the go decision

**P0** · Builder B · 2026-12-22 WIB · 1,5 jam

- **Prasyarat** · GD-17, GD-18
- **Acuan** · PRD 21 · Uji A09-A13
- **Pekerjaan** · Independently check the install link, video and access from outside the team. Share results with A.
- **Kriteria selesai** · Document a go decision or identify a blocking item with an owner.

## 24 Catatan implementasi

Gunakan PRD bagian 05-16 sebagai acuan produk. Halaman ini menjabarkan keputusan implementasi yang dipakai bersama A dan B. Nama fungsi di bawah adalah kontrak internal yang diusulkan. File referensi tidak perlu diimpor ke frontend.

### Alur pertama yang harus berjalan

1. A menulis pengujian pertama untuk A01 memakai data bagian 25 dan hasil acuan bagian 26. B membuat halaman Forge dan satu resolver yang hanya mengembalikan kemampuan pengguna saat ini.
2. Sepakati respons untuk satu kartu hasil. A membuat formulir dua isian dan daftar bukti dari JSON. B membangun validator server untuk meminta ulang profil dan membuat run dalam proyek aktif.
3. Hubungkan **Try sample** ke jalur perhitungan yang sama dengan **Import answers**. Hitungan harus berubah ketika jawaban diedit. Pisahkan fixture yang berisi jawaban acuan manusia dari data yang dimuat UI.
4. Hubungkan Confluence, tinjauan, pratinjau dan Jira. Uji stale version sebelum menghidupkan penyedia eksternal. Lengkapi ulang keadaan gagal setelah alur utama bekerja.

### Struktur yang disarankan

```text
manifest.yml
src/
  index.ts                  resolver dengan pemeriksaan konteks dan izin
  domain/
    schema.ts               bentuk input dan batas ukuran
    mentions.ts             token, alias, bukti dan hitungan
    decision.ts             urutan keputusan bagian 08
    brief.ts                pratinjau dan bidang yang diizinkan
  infra/
    store.ts                kunci, TTL, indeks dan reservasi
    confluence.ts           tabel fakta dan hash versi
    jira.ts                 izin, metadata, ADF dan rekonsiliasi
    live.ts                 penyedia dengan batas waktu dan kuota
  consumer.ts               satu event per attempt
static/app/src/
  Check.tsx   Evidence.tsx   Brief.tsx   History.tsx   Product.tsx
tests/
  domain/   resolvers/   fixtures/
```

### Bentuk payload minimal

| invoke | Input yang diizinkan dari browser | Respons yang dibutuhkan UI |
| --- | --- | --- |
| saveProduct | id opsional, revision, profil yang sudah divalidasi | productId, revision, warnings |
| startRun | productId, revision, question, source, batch atau consent, clientRequestId | runId, state, expectedCount, sourceLabel |
| getRun | runId | state, counts, attempts, missIds, skipped, decision, reason, availableActions |
| getEvidence | runId | approvedRow jika diizinkan, sourceVersion, factHash, URL halaman, status akses |
| reviewRun | runId, sourceVersion, factHash, publicText, capturedAt, fit, fitReason, relevantIds, coverage, coverageReason | decision, reason, reviewHash |
| previewBrief | runId, reviewHash, proposedWording | summary, descriptionPreview, availableTypes, disclosure |
| createIssue | runId, reviewHash, typeId, proposedWording, consent, previewHash | state dan issueKey jika dapat dibaca |
| reviewUpdate | runId, publicText, capturedAt, coverage, coverageReason | pageStatus, reviewedAt, nextAction |
| listRuns / deleteRun | cursor atau runId | daftar yang diizinkan atau hasil hapus |

Gunakan respons sukses dengan `ok, data`. Kegagalan memiliki `ok=false, code, message, retryable, traceId`. Contoh kode yang perlu ditangani meliputi FORBIDDEN, BAD_INPUT, VERSION_CHANGED, SOURCE_UNAVAILABLE, QUOTA_REACHED, PROVIDER_TIMEOUT, UNSUPPORTED_FIELDS dan WRITE_UNKNOWN. Jangan kirim stack trace, token atau isi respons penyedia yang mentah.

#### Bentuk impor

- Gunakan hanya objek `batch` dari bagian 25 sebagai input impor. JSON lengkap untuk alat lokal berisi `source` dan `review` yang harus ditolak oleh endpoint impor. Batasi objek yang diterima dengan skema ketat. Produk, otorisasi, keputusan dan persetujuan tidak dapat diimpor bersama jawaban.
- Pertahankan `kind=SIMULATED` untuk demonstrasi. Pada unggahan lain yang dinyatakan nyata oleh pengguna, gunakan `USER_SUPPLIED` dan beri label demikian. Hanya backend boleh menghasilkan `LIVE`. Identitas kanal adalah keterangan pengguna untuk impor. Perlihatkan asalnya pada setiap hasil.
- Untuk kartu manual gunakan ID observasi acak dan waktu UTC per jawaban. Minta pengguna mengisi sumber, memastikan pertanyaan yang sama, mengonfirmasi setiap pengulangan identik dan menyatakan hak penggunaan data. Jangan menerima isi tiket pelanggan mentah.
- Teks yang ditempel pengguna mewakili cuplikan. Gunakan frasa **Missing from reviewed text**. Dilarang menyimpulkan fakta hilang pada seluruh situs. Saat halaman tidak lengkap, pengguna memilih **Unsure**.
- Aplikasi tidak boleh mengambil status READY, usia, persetujuan atau jumlah langsung dari file. Pada data baru, mulai dengan review kosong. Snapshot saat offline hanyalah masukan pengujian. Untuk data terhubung gunakan waktu server dan versi sumber saat ini.

#### Bukti dan perbandingan

Untuk tiap jawaban simpan posisi teks asli yang memicu kecocokan. Hilangkan URL dari penghitungan tetapi pertahankan tautan sumber yang valid di tampilan. Jika frasa pesaing dan istilah produk berada pada kalimat yang sama, tampilkan sebagai hipotesis dan tautkan ke baris itu. Tanpa kutipan relevan, nyatakan bahwa penyebabnya belum diketahui. Untuk produk sendiri, sebutan negatif tetap dihitung dan bisa ditandai.

Buat `configHash` dari JSON kanonis yang memuat pertanyaan, pasar, bahasa, sumber, kanal, versi model, versi instruksi dan parameter pencarian, produk serta set alias yang diurutkan. Jangan memasukkan tanggal atau teks halaman ke hash ini. Buat `reviewHash` berbeda yang mencakup versi halaman, hash fakta, hash teks publik, pilihan peninjau dan hash jawaban. Buat `previewHash` dari reviewHash, tipe tugas dan isi persis yang akan dikirim. Verifikasi ulang saat klik akhir.

#### Integritas penulisan

- Konteks browser tidak menentukan pemilik atau proyek. Ambil konteks resolver, cek akses Jira dan baca ulang sumber tepat sebelum menulis. Bila versi berubah, hapus persetujuan lama. Cegah pemakaian ulang preview lama.
- Gunakan kunci unik dari proyek, kode produk, pasar, URL ternormalisasi, topik dan mode demo atau nyata. Jangan memasukkan user atau run ke kunci ini. Tulisan baru untuk topik yang ditutup memerlukan keputusan baru, bukti baru dan verifikasi bahwa issue lama telah ditangani. Jangan melepaskan kunci aktif hanya karena TTL.
- Jika create mengembalikan sukses, tautkan issue. Jika respons tidak pasti, simpan UNKNOWN. Pengguna berizin harus memeriksa Jira sebelum menghubungkan issue yang ditemukan atau mengizinkan percobaan baru. Jangan tampilkan metadata issue yang tidak boleh dilihat.
- Periksa versi lagi saat membuka brief. Teks bertanda PUBLIC_OK yang sudah dibagikan tidak otomatis hilang dari Jira ketika akses Confluence berubah. Jelaskan ini sebelum konfirmasi dan batasi isi tugas.
- Jalankan consumer berbekal ID acak yang hanya merujuk ke permintaan publik yang disetujui. Sebelum mengirim, cek batas, status pembatalan dan kunci unik percobaan. Periksa kembali record induk sebelum menyimpan hasil. Bila parent tidak ada, buang hasil. Batasi percobaan baru pada kuota tersisa.

### Keputusan rilis

- Catat keputusan **Live aktif** hanya setelah satu pengujian berizin di environment target berhasil, kutipan dapat diklik dan batas biaya benar-benar berfungsi. Matikan bila hanya ada mock. Jika fitur dipotong, ubah GD-12 menjadi ditunda dalam catatan rilis, jangan melaporkan lulus.
- Di pengaturan distribusi, pilih Jira sebagai aplikasi utama. Bila kedua aplikasi dipilih dalam tautan instalasi, gunakan situs dengan keduanya dan uji pemasangan serta koneksinya. Cantumkan konfigurasi yang benar-benar diuji pada panduan juri. Mode contoh tanpa koneksi Confluence berbeda dari kemampuan memasang pada situs Jira saja.
- Uji penghapusan, perubahan izin pengguna serta rekonsiliasi sebagai admin dan anggota biasa. Catat hasil mengikuti format bagian 26. Tinjau semua klaim dalam video terhadap versi yang benar-benar bisa dipasang.

## 25 Data simulasi dan tabel Confluence

Dua contoh JSON berikut memuat profil, jawaban, fakta, cuplikan publik dan **hasil tinjauan manusia**. Untuk simulasi aplikasi, muat jawaban dari `batch` dan mulai dari tinjauan kosong. Nilai `review` hanya untuk pembanding pengujian. Gunakan tanggal tetap `asOf` pada uji lokal dan waktu server saat aplikasi berjalan.

### Runner X

READY setelah tinjauan. Hitungan model 1/5, merek 2/5, pesaing 4/5 dan 3/5. Empat jawaban menyebut alternatif tanpa menyebut model target.

```json
{
  "product": {
    "productKey": "RX42",
    "brand": {
      "name": "Brand R",
      "aliases": []
    },
    "model": {
      "name": "Runner X",
      "aliases": [
        "RX Wide"
      ]
    },
    "rivals": [
      {
        "name": "Runner A",
        "aliases": []
      },
      {
        "name": "Runner B",
        "aliases": []
      }
    ],
    "topic": "Wide fit",
    "publicUrl": "https://shop.example/runner-x"
  },
  "asOf": "2026-12-17",
  "batch": {
    "schemaVersion": 1,
    "kind": "SIMULATED",
    "channel": "Example engine",
    "modelVersion": "fixture-v1",
    "question": "Which running shoes for wide feet come in EU 42 for under IDR 1,000,000 in Indonesia?",
    "market": "ID",
    "locale": "en",
    "answers": [
      {
        "attemptId": "01",
        "status": "completed",
        "capturedAt": "2026-12-17T04:00:00Z",
        "text": "Runner A has a wide option in EU 42. Runner B also offers a wide fit under the stated budget.",
        "citations": []
      },
      {
        "attemptId": "02",
        "status": "completed",
        "capturedAt": "2026-12-17T04:01:00Z",
        "text": "Runner A would be my pick for wider feet. Runner A has room in the toe box and comes in EU 42.",
        "citations": []
      },
      {
        "attemptId": "03",
        "status": "completed",
        "capturedAt": "2026-12-17T04:02:00Z",
        "text": "Look at Brand R Runner X or Runner A for wide feet in EU 42.",
        "citations": []
      },
      {
        "attemptId": "04",
        "status": "completed",
        "capturedAt": "2026-12-17T04:03:00Z",
        "text": "I would compare Runner B and Runner A. Both list wide sizes in Indonesia.",
        "citations": []
      },
      {
        "attemptId": "05",
        "status": "completed",
        "capturedAt": "2026-12-17T04:04:00Z",
        "text": "Runner B offers a wide version. Brand R Runner Y could be worth checking too.",
        "citations": []
      }
    ]
  },
  "source": {
    "pageVersion": 3,
    "facts": [
      {
        "productKey": "RX42",
        "market": "ID",
        "topic": "Wide fit",
        "status": "PUBLIC_OK",
        "validUntil": "2027-12-31",
        "statement": "Runner X has a Wide option in EU 42 in Indonesia at IDR 799,000.",
        "terms": [
          "wide",
          "extra wide",
          "lebar"
        ]
      }
    ]
  },
  "snapshot": {
    "capturedAt": "2026-12-17T05:10:00Z",
    "text": "Runner X. Road running shoe. EU sizes 39 to 44. IDR 799,000 in Indonesia. Select your size."
  },
  "review": {
    "pageVersion": 3,
    "fit": "YES",
    "fitReason": "The approved row covers running shoe width, EU size, market and price below the ceiling.",
    "relevantIds": [
      "01",
      "04",
      "05"
    ],
    "coverage": "MISSING",
    "coverageReason": "The selected page shows sizes and the price but no width information."
  }
}
```

### Desk Eight

COVERED setelah tinjauan. Model 0/3 dan tiga jawaban menyebut pesaing. Halaman sudah menjelaskan USB-C.

```json
{
  "product": {
    "productKey": "DL8",
    "brand": {
      "name": "Studio D",
      "aliases": []
    },
    "model": {
      "name": "Desk Eight",
      "aliases": []
    },
    "rivals": [
      {
        "name": "Lamp One",
        "aliases": []
      },
      {
        "name": "Desk Two",
        "aliases": []
      }
    ],
    "topic": "USB-C charging",
    "publicUrl": "https://shop.example/desk-eight"
  },
  "asOf": "2026-12-17",
  "batch": {
    "schemaVersion": 1,
    "kind": "SIMULATED",
    "channel": "Example engine",
    "modelVersion": "fixture-v1",
    "question": "Which USB-C rechargeable desk lamps under IDR 500,000 can I buy in Indonesia?",
    "market": "ID",
    "locale": "en",
    "answers": [
      {
        "attemptId": "01",
        "status": "completed",
        "capturedAt": "2026-12-17T04:00:00Z",
        "text": "Lamp One is rechargeable via USB-C and fits that budget.",
        "citations": []
      },
      {
        "attemptId": "02",
        "status": "completed",
        "capturedAt": "2026-12-17T04:01:00Z",
        "text": "Desk Two has a USB-C port and is sold below IDR 500,000.",
        "citations": []
      },
      {
        "attemptId": "03",
        "status": "completed",
        "capturedAt": "2026-12-17T04:02:00Z",
        "text": "Compare Lamp One with Desk Two for a rechargeable desk lamp.",
        "citations": []
      }
    ]
  },
  "source": {
    "pageVersion": 3,
    "facts": [
      {
        "productKey": "DL8",
        "market": "ID",
        "topic": "USB-C charging",
        "status": "PUBLIC_OK",
        "validUntil": "2027-12-31",
        "statement": "Desk Eight is a rechargeable desk lamp with USB-C charging in Indonesia at IDR 399,000.",
        "terms": [
          "USB-C",
          "Type C"
        ]
      }
    ]
  },
  "snapshot": {
    "capturedAt": "2026-12-17T05:10:00Z",
    "text": "Desk Eight is a rechargeable desk lamp with USB-C charging in Indonesia at IDR 399,000."
  },
  "review": {
    "pageVersion": 3,
    "fit": "YES",
    "fitReason": "Charging, product type, market and price all fit.",
    "relevantIds": [
      "01",
      "02"
    ],
    "coverage": "PRESENT",
    "coverageReason": "The description already explains the charging port."
  }
}
```

### Confluence template

On a test site, create a Confluence page. Add the heading **Product facts**, then insert a native table with seven columns. Copy the header and two data rows below. Use plain text cells. Keep the column names exactly as printed. A screenshot or an unrendered Markdown table cannot be parsed as a native table.

#### Product facts

| productKey | market | topic | status | validUntil | statement | terms |
| --- | --- | --- | --- | --- | --- | --- |
| RX42 | ID | Wide fit | PUBLIC_OK | 2027-12-31 | Runner X has a Wide option in EU 42 in Indonesia at IDR 799,000. | wide, extra wide, lebar |
| DL8 | ID | USB-C charging | PUBLIC_OK | 2027-12-31 | Desk Eight is a rechargeable desk lamp with USB-C charging in Indonesia at IDR 399,000. | USB-C, Type C |

#### Public page excerpts to paste separately into the app

**Runner X, first capture**

Runner X. Road running shoe. EU sizes 39 to 44. IDR 799,000 in Indonesia. Select your size.

**Runner X, after an edit**

Runner X. Road running shoe. EU sizes 39 to 44. IDR 799,000 in Indonesia. Select your size. In Indonesia, Runner X offers a Wide option in EU 42.

**Desk Eight**

Desk Eight is a rechargeable desk lamp with USB-C charging in Indonesia at IDR 399,000.

#### Editor notes

- Terms are comma-separated. Each row is scoped to one product, country and topic. Use PUBLIC_OK only for claims a reviewer is authorized to share. Use DRAFT for incomplete claims. Use ISO calendar dates in UTC.
- The source page controls the version in a connected test. The number 3 in the offline samples is only a simulated version.
- To test expiry change validUntil to yesterday. To test conflicting facts, add another active row for RX42, ID and Wide fit stating that only the standard width is offered in Indonesia. Restore the initial row after testing.
- The approval check is an editorial convention. Limit editing to authorized owners and confirm permissions before copying any statement into a project.
- The .example URLs are fictional references. The public text is supplied by the reviewer.

## 26 Kasus uji dan pencatatan hasil

Ke-29 kasus berikut sudah diperiksa dengan logika referensi lokal. Setelah implementasi, ulangi pengujian pada aplikasi. Gunakan Runner X sebagai contoh awal, kecuali untuk A08 yang memakai Desk Eight. Perubahan harga atau teks perlu disertai tinjauan manusia yang sesuai.

| No. | ID | Skenario | Hasil yang diharapkan |
| --- | --- | --- | --- |
| 1 | A01 | baseline | `READY` |
| 2 | A02 | full token and URL | `READY` |
| 3 | A02 | alias with punctuation | `READY` |
| 4 | A02 | repeated attempt | `READY` |
| 5 | A02 | duplicate text needs confirmation | `INVALID_INPUT` |
| 6 | A02 | confirmed repeated text | `READY` |
| 7 | A03 | conflicting ID | `INVALID_INPUT` |
| 8 | A03 | branded question | `INVALID_INPUT` |
| 9 | A03 | ambiguous alias | `INVALID_INPUT` |
| 10 | A03 | partial capture | `NEED_MORE` |
| 11 | A03 | empty and refusal | `NEED_MORE` |
| 12 | A04 | exact half | `NO_SIGNAL` |
| 13 | A04 | one miss | `NO_SIGNAL` |
| 14 | A05 | stale | `VERIFY_FACT` |
| 15 | A05 | draft | `VERIFY_FACT` |
| 16 | A05 | past date | `VERIFY_FACT` |
| 17 | A05 | inclusive today | `READY` |
| 18 | A05 | wrong country | `VERIFY_FACT` |
| 19 | A05 | no evidence | `VERIFY_FACT` |
| 20 | A06 | over budget reviewed by user | `NOT_FIT` |
| 21 | A06 | missing review | `REVIEW` |
| 22 | A06 | irrelevant alternatives | `REVIEW` |
| 23 | A06 | missing excerpt | `REVIEW` |
| 24 | A06 | term override requires reason | `REVIEW` |
| 25 | A07 | synonym | `COVERED` |
| 26 | A07 | page conflicts | `CONFLICT` |
| 27 | A07 | conflicting active rows | `CONFLICT` |
| 28 | A08 | new product | `COVERED` |
| 29 | A08 | revised lamp page | `READY` |

### Format laporan pengujian produk

Ikuti matriks A01-A13 di bagian 18. Untuk setiap percobaan, isi ID, status, penguji, versi aplikasi, langkah pengujian, hasil aktual, bukti dan tindak lanjut. Gunakan `NOT RUN` sampai ada hasil pengujian versi tersebut.

## 27 Draf panduan juri

**Release draft for the team.** Publish this guide only after verifying each step on the shared build. Provide the installation link in the Devpost installation field. Remove this note, any unshipped step and any unavailable optional feature before submission.

### What to expect

A marketer can check whether a product that fits a buyer's request is missing from the answers they are testing. The app connects that observation to an approved fact and a concrete edit that a writer can review. The sample uses fictional products and synthetic answers. It does not reproduce personalized consumer chat sessions or estimate lost sales.

### Getting started

1. As a site administrator, open the installation link in the submission. Choose a test site with Jira Cloud. Use a site with both Jira and Confluence for the optional connected test. If the installer requires both, choose a site that has both. Install the app on Jira first, then connect Confluence on the same site for that test.
2. Use a disposable Jira project. A tester needs permission to browse it. To test writing, use a project where the tester can create a standard non-subtask issue, preferably one that only requires a summary and the ordinary system fields.
3. Open the project and select **GEO Discovery** in project navigation. Authorize the app when prompted. The built-in sample and text import do not need a paid account, an API key or a public website. Creating a test issue writes to Jira. Stop at the preview if you do not want to write.

### A. Inspect the evidence

1. Select **Try sample**. Keep Runner X and the prefilled question. Choose **Check now**.
2. Verify 1 of 5 answers name Runner X, 2 name Brand R, 4 name Runner A and 3 name Runner B. Four distinct answers mention an alternative without Runner X. Select the count to see answers 01, 02, 04 and 05.
3. Open **Review evidence**. Mark answers 01 and 04 as relevant. Check that the supplied product record covers Indonesia, a Wide option in EU 42 and a price of IDR 799,000. Choose **Fits** and record this reasoning.
4. Read the supplied public page excerpt. Choose **Missing** and explain that it only lists sizes and price. Review the proposed edit. The simulation label must stay visible. You can stop here.
5. In the test project only, confirm the destination, the audience and the approved claim. Select **Create Jira issue**. Open the resulting **[DEMO]** issue. Repeating the same handoff should link to the existing visible issue.

### B. Change the outcome

Open **Review update** on the sample. Add this sentence to the original excerpt and set a current capture date.

> In Indonesia, Runner X offers a Wide option in EU 42.

Confirm **Present**. The page can be marked updated. No new copy task should be proposed. The original 1/5 observation stays unchanged. A separate run would be required to observe a new result.

### C. Use independent inputs

Create a new test product with brand **Studio D**, model **Desk Eight**, alternatives **Lamp One** and **Desk Two**, country **ID**, language **English**, key **DL8**, topic **USB-C charging**, and reference URL **https://shop.example/desk-eight**. The example address is fictional and does not need to be opened.

Choose **Import answers** and use the following question. Mark the data as simulated.

> Which USB-C rechargeable desk lamps under IDR 500,000 can I buy in Indonesia?

Enter these answers as separate observations with separate IDs and the same source, or load the `batch` object from Desk Eight in section 25, saved as a JSON file.

1. Lamp One is rechargeable via USB-C and fits that budget.
2. Desk Two has a USB-C port and is sold below IDR 500,000.
3. Compare Lamp One with Desk Two for a rechargeable desk lamp.

The target should appear in 0 of 3 answers, with three misses. Now replace answers 1 and 2 with two distinct mentions of Desk Eight and start a new check. The result should become 2/3 and **NO_SIGNAL**. You do not need a connected fact source to inspect these counts.

### D. Verify the connected workflow

1. Use a Confluence page on the same site. Follow the product facts template in section 25 and grant this tester read access. Copy its actual numeric page ID into a **new** Runner X profile. Use the product key RX42, market ID, language English, topic Wide fit, model Runner X, brand Brand R, alternatives Runner A and Runner B, and the fictional public URL https://shop.example/runner-x.
2. Load the `batch` object from Runner X in section 25, saved as a JSON file using **Import answers**, retaining the simulation label. Paste the public excerpt from section 25 and repeat the evidence review. Check that the page version comes from Confluence.
3. Before confirming the issue, change the page status from PUBLIC_OK to DRAFT and save. A fresh read must stop the handoff. Restore the original row, reload and review it again. To test a new handoff, use a fresh test project to avoid the existing sample issue.
4. If a page is unavailable, check installation, site, page ID and read access. If Jira requires additional fields, use the reviewed manual brief and fill out Jira's native form. If creation is uncertain, check Jira before making another attempt.

### Optional live checks

If **Live check** is enabled, review the exact outgoing public question, country and language before consenting. Three fresh OpenAI API requests with web search are planned. Results may vary. Do not send names, contact details, credentials, confidential information or customer messages. A disabled or exhausted quota leaves sample and import available. No personal key is required.

### Cleanup

Delete your check history and test profiles in the app. Jira issues and Confluence pages are independent work items. Remove them separately under your test site's policies if desired.

## 28 Draf video dan deskripsi Devpost

Internal recording plan for a verified release. The presenter can leave space for clicks and shorten the recording. Use fictional data, a fresh Jira project and a real Confluence page on the same test site. Preload the profile and the approved facts table. Never show secrets, other people's data or third-party assets without permission.

| Time | Screen | Suggested narration |
| --- | --- | --- |
| 0:00-0:25 | Show the buyer's question and a plain product page. | “I need running shoes for wide feet. EU 42. Under one million rupiah. A shopper asks an AI assistant for options. We sell exactly that shoe. Would they see it?” |
| 0:25-0:55 | In Jira, choose the connected Runner X profile. Import the five example answers. Show the simulation label and click Check now. | “We built GEO Discovery for marketing teams. Here I'm using five simulated answers so you can reproduce every step. Each answer counts once per product, even if a name repeats.” |
| 0:55-1:25 | Expand 1/5, then the four misses. Open answers 01 and 05. | “Our brand appears twice. Our actual model appears once. Four answers mention another option without Runner X. Look at this answer. It talks about width. That gives us something specific to investigate.” |
| 1:25-2:00 | Open the connected fact table and the website excerpt. | “Our product team has approved the Wide option in EU 42 for Indonesia at 799,000 rupiah. Here is the source and its version. The public page lists sizes and the price. Can you find a word about width?” |
| 2:00-2:25 | Mark two relevant alternatives. Confirm fit and missing information. | “The marketer checks every requirement. We cannot see why the model chose another shoe. We can see that a customer reading this page would have a hard time answering a simple question.” |
| 2:25-3:15 | Preview the task, revise the FAQ, approve and create one Jira issue. Open it. | “Our editor gets one precise request. Explain the Wide option beside the size selector. The brief includes the approved fact, where it came from and what to verify. The writer owns the wording. I'll confirm what will be shared and open the issue we just created.” |
| 3:15-3:45 | Paste the revised excerpt and review it. Show COVERED. | “Now the page explains the option. We can close the information gap without creating another task. The earlier observation is still one out of five. A new test is a separate question.” |
| 3:45-4:15 | Show Desk Eight with a different question and three imported answers. Change two answers to include Desk Eight and rerun. | “Here is a different product. Change the evidence and the decision changes too. This time no edit is suggested. GEO Discovery helps a marketing team decide when a page deserves work and when to leave it alone.” |

### Devpost draft

**Tagline** · Find the product fact a buyer needs and give the editor a reason to act.

**Problem** · Teams can measure AI mentions and still struggle to decide what to change. A product fact may be approved internally but missing from the page that helps a buyer choose.

**Approach** · GEO Discovery connects a buyer question, observed answers, a specific Confluence fact and a reviewer-supplied page excerpt. A marketer checks product fit and the meaning of the public copy. If the evidence supports an edit, they can create one traceable Jira task. The review can also stop unsupported or duplicate edits.

**How it uses Forge** · A Forge project page brings evidence into Jira. Resolvers check project access, read the selected Confluence page with the current user's permissions, recompute the decision and submit a reviewed issue. Forge storage keeps checks separate and prevents duplicate handoffs.

**Evidence** · We use clearly labeled fictional examples for reproducibility. Mention counts describe the supplied observations. We make no claim that an edit causes a change in AI recommendations or sales.

**Release review** · Only include optional live checks or bonus modules when the installed release actually supports them. Replace this paragraph with the final verified setup instructions or a link to them.
