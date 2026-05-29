# Space Shooter — Muhammad Hans Dzaki Ma'Arif (XI-RPL1 / 24)

Space Shooter adalah game arcade aksi 2D berbasis HTML5 Canvas di mana kamu harus bertahan hidup dari gelombang serangan pesawat alien yang tak terbatas. Manuver kapalmu dengan lincah, manfaatkan power-up tembakan tiga arah, kalahkan Bos kapal induk, dan raih skor setinggi mungkin untuk menjadi legenda luar angkasa!

---

## 🎮 Cara Bermain & Kontrol

Untuk memainkan game ini secara lokal:
1. Jalankan web server lokal di folder game, misalnya menggunakan Python:
   ```bash
   python -m http.server 8000
   ```
2. Buka browser dan akses alamat:
   ```
   http://localhost:8000
   ```

### Kontrol Keyboard:
*   **Panah Arah / WASD**: Menggerakkan Kapal.
*   **Spasi (Spacebar)**: Menembakkan Peluru.
*   **Tombol P**: Menjeda game (Pause / Unpause).
*   **Tombol H**: **Hyperspace (Teleport)** ke posisi acak untuk menghindari musuh seketika.
*   **Tombol Enter / Spasi** (di Splash Screen): Mulai Game.
*   **Tombol R** (di Game Over Screen): Main Lagi.

---

## 🚀 Fitur Unggulan

### 1. Sistem Boss Fight (Tantangan Utama)
Ketika skor Anda mencapai kelipatan **1000**, musuh kecil akan berhenti muncul dan Kapal Induk (Boss) besar akan turun dari atas layar!
*   **Status & HP Bar**: Memiliki nyawa yang tebal dengan Bar HP khusus di bagian atas layar.
*   **Pola Serangan**: Menembakkan peluru ke 3 arah sekaligus.
*   **Hadiah**: Mengalahkan Bos memberikan bonus **+500 poin** dan menjatuhkan item Power-Up secara instan.

### 2. Efek Hyperspace (Tantangan Bonus)
Menekan tombol **H** memicu lompatan ruang (teleportasi) instan ke lokasi acak di layar. Fitur ini dirancang dengan aman sehingga tidak akan berteleportasi ke luar batas layar ataupun memicu teleportasi berkali-kali secara tidak terkendali (dilengkapi dengan auto-reset key).

### 3. Power-Up & Mekanik Tembakan
*   **Triple Shot**: Beberapa musuh yang hancur memiliki peluang 15% menjatuhkan item petir kuning (`⚡`). Mengambilnya akan mengaktifkan tembakan 3 arah selama 5 detik.
*   **Musuh Zig-Zag**: Sebesar 35% musuh berjenis zig-zag berwarna merah (`#ff6b6b`) yang meliuk-liuk sehingga lebih menantang untuk ditembak.

### 4. Estetika Visual (Game Feel & Polish)
*   **Glow Neon Effect**: Kapal pemain dan musuh memiliki efek bersinar (neon glow) yang modern.
*   **Animasi Knalpot Dinamis**: Api pendorong kapal berkedip secara acak menggunakan perhitungan `Math.random()` pada ukuran dan transparansi, memberikan kesan mesin yang menyala aktif.
*   **Efek Partikel Ledakan**: Ledakan musuh dan efek teleportasi menggunakan sistem partikel yang menyebar 360 derajat menggunakan fungsi trigonometri `Math.cos()` dan `Math.sin()`.
*   **Parallax Starfield**: Latar belakang bintang bergerak dengan kecepatan berbeda-beda guna menciptakan efek kedalaman ruang 3D.

### 5. Fitur Pendukung Lainnya
*   **Save High Score**: Skor terbaik otomatis tersimpan di perangkat melalui `localStorage`.
*   **Sfx Audio**: Sound Effect tembakan, benturan, dan ledakan yang dibuat dinamis menggunakan *Web Audio API* (tanpa memerlukan file audio eksternal).