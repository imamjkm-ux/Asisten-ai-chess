# JKM CHESS ASSISTANT

Web app latihan dan analisis catur dengan tampilan gaming. Dapat di-host gratis di GitHub Pages.

## Fitur
- Papan catur interaktif (klik bidak lalu kotak tujuan).
- Input FEN untuk memuat posisi.
- Editor bidak untuk menyusun posisi latihan.
- Undo, reset, kosongkan papan, dan putar papan.
- Analisis posisi melalui Lichess Cloud Eval, menampilkan evaluasi dan hingga 3 variasi kandidat.
- Riwayat langkah.

## Jalankan lokal
Buka `index.html` di browser dengan koneksi internet. Untuk hasil paling konsisten, jalankan melalui server lokal atau GitHub Pages.

## Deploy ke GitHub Pages
1. Buat repository baru, misalnya `jkm-chess-assistant`.
2. Ekstrak ZIP ini.
3. Upload `index.html`, `style.css`, `app.js`, dan `README.md` ke root repository.
4. Buka **Settings → Pages**.
5. Pada **Build and deployment**, pilih **Deploy from a branch**.
6. Pilih branch `main`, folder `/ (root)`, lalu **Save**.
7. Tunggu proses deployment. Situs akan tersedia di `https://USERNAME.github.io/jkm-chess-assistant/`.

## Catatan teknis
- `chess.js` dimuat dari cdnjs untuk aturan, legal moves, dan FEN.
- Analisis memakai endpoint publik Lichess Cloud Eval. Ini layanan cloud, bukan Stockfish lokal yang berjalan di perangkat.
- Cloud Eval hanya mengembalikan posisi yang tersedia dalam cache. Jika posisi belum tersedia, aplikasi akan memberi pesan dan tidak mengarang rekomendasi.
- Koneksi internet diperlukan untuk library dan analisis.
- Gunakan sebagai alat belajar, latihan, dan evaluasi setelah pertandingan atau pada permainan yang mengizinkan bantuan engine. Jangan gunakan untuk memperoleh bantuan tersembunyi dalam pertandingan yang melarangnya.

## Struktur
```
jkm-chess-assistant/
├── index.html
├── style.css
├── app.js
└── README.md
```
