# Lisensi & Sumber Aset Audio — Lestari Ternak 3D

Proyek ini menyimpan manifest kategori audio yang **legal untuk penggunaan komersial** di [`src/data/audioCatalog.js`](src/data/audioCatalog.js).

## Kategori Audio (8 Kategori)
1. **NPC Voice** (`assets/audio/npc_voice/`) — Freesound (filter CC0) / OpenGameArt Casual Voice Lines (CC0 / CC BY 4.0).
2. **Animal Sounds** (`assets/audio/animals/`) — OpenGameArt / Freesound CC0 / Wikimedia Commons (verifikasi lisensi per file).
3. **Environment** (`assets/audio/environment/`) — Sonniss GDC Game Audio Bundle (Royalty-Free License v2.0, tanpa atribusi, dilarang dijual ulang mentah) & Pixabay Sound Effects (Content License).
4. **Interaction** (`assets/audio/interaction/`) — Kenney Interface Sounds & RPG Audio (**CC0 1.0 Universal**).
5. **Footsteps** (`assets/audio/footsteps/`) — Kenney Impact Sounds (**CC0 1.0 Universal**).
6. **Building** (`assets/audio/building/`) — Kenney Impact Sounds / Freesound CC0 wood & hammer foley.
7. **Cooking** (`assets/audio/cooking/`) — Pixabay Sound Effects / Sonniss GDC Bundle (sizzle, boil, chime).
8. **Music** (`assets/audio/music/`) — OpenGameArt CC0 acoustic cozy village loops.

## Catatan Build Offline & Web/APK
- Untuk menjaga ukuran bundle tunggal (`dist/index.html`) dan `LestariTernak3D.apk` tetap sangat ringan, bebas latensi, dan 100% offline-ready, `AudioManager.js` saat ini memakai buffer PCM DSP lokal yang di-preload sekali saat gesture pengguna pertama.
- Seluruh kunci buffer (`npc_voice_*`, `animal_*`, `build_*`, `cook_*`, `water_*`, `door_open`, `sleep_chime`, `morning_rooster`) sudah dirancang **drop-in**: cukup tempatkan file `.ogg`/`.mp3` hasil unduhan dari sumber resmi di atas dan panggil `audio.loadExternalManifest(manifest)` untuk mengganti buffer lokal tanpa mengubah kode gameplay.
- **Tidak ada** audio yang diambil dari video YouTube atau game komersial lain.
