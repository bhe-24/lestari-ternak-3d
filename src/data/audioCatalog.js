// Katalog Aset Audio Berlisensi Komersial (8 Kategori) — Lestari Ternak 3D (Fase 7)
// Seluruh sumber di bawah ini berlisensi legal untuk game komersial (CC0 / Content License / Royalty-Free).
// Saat ini playback offline memakai buffer PCM sintetis lokal (0 latensi & 0 kuota jaringan)
// dengan manifest siap drop-in (.ogg/.mp3) melalui audio.loadExternalManifest().

export const AUDIO_CATEGORIES = [
  'NPC Voice',
  'Animal Sounds',
  'Environment',
  'Interaction',
  'Footsteps',
  'Building',
  'Cooking',
  'Music'
];

export const AUDIO_ASSET_CATALOG = [
  {
    category: 'NPC Voice',
    key: 'npc_voice_*',
    source: 'Freesound (CC0 Filter) / OpenGameArt Casual Voice Lines',
    license: 'CC0 1.0 / CC BY 4.0',
    attributionRequired: 'Opsional untuk CC0; wajib kredit pencipta untuk CC BY',
    usage: 'Sapaan, tawa, kaget, sedih, senang & variasi intonasi per NPC (Pak Budi, Ibu Ratna, drh. Sari, Bang Darmo, Mbak Citra, Raka).',
    url: 'https://freesound.org/'
  },
  {
    category: 'Animal Sounds',
    key: 'animal_*',
    source: 'Wikimedia Commons / OpenGameArt Farm Animals / Freesound CC0',
    license: 'CC0 1.0 / CC BY-SA 3.0 (cek tiap file)',
    attributionRequired: 'Periksa halaman sumber tiap file',
    usage: 'Rekaman asli ayam, sapi, kerbau, kambing, bebek, domba, kelinci, dan kuda.',
    url: 'https://opengameart.org/'
  },
  {
    category: 'Environment',
    key: 'amb_*',
    source: 'Sonniss Game Audio GDC Bundle / Pixabay Sound Effects',
    license: 'Sonniss GDC Royalty-Free License v2.0 / Pixabay Content License',
    attributionRequired: 'Tidak wajib atribusi (dilarang menjual ulang file mentah)',
    usage: 'Aliran sungai panjang, angin bukit, hujan, kicau burung, jangkrik malam, dan ombak pelabuhan.',
    url: 'https://gdc.sonniss.com/'
  },
  {
    category: 'Interaction',
    key: 'click/coin/levelup/door_open',
    source: 'Kenney Interface Sounds & RPG Audio',
    license: 'CC0 1.0 Universal (Public Domain)',
    attributionRequired: 'Tidak wajib',
    usage: 'Klik UI, buka pintu rumah, koin, panen, hadiah surat, naik level.',
    url: 'https://kenney.nl/assets/interface-sounds'
  },
  {
    category: 'Footsteps',
    key: 'step_* / water_splash',
    source: 'Kenney Impact Sounds (130 Foley Files)',
    license: 'CC0 1.0 Universal (Public Domain)',
    attributionRequired: 'Tidak wajib',
    usage: 'Langkah rumput, tanah, kayu jembatan, lantai rumah, dan cipratan air sungai.',
    url: 'https://kenney.nl/assets/impact-sounds'
  },
  {
    category: 'Building',
    key: 'build_place / build_rotate / build_remove',
    source: 'Kenney Impact Sounds / Freesound CC0 Wood & Hammer',
    license: 'CC0 1.0 Universal',
    attributionRequired: 'Tidak wajib',
    usage: 'Penempatan bangunan, putar objek, geser furnitur, bongkar/hapus.',
    url: 'https://kenney.nl/assets/impact-sounds'
  },
  {
    category: 'Cooking',
    key: 'cook_sizzle / cook_boil / cook_done',
    source: 'Pixabay Sound Effects / Sonniss GDC Bundle',
    license: 'Pixabay Content License / Sonniss GDC Royalty-Free',
    attributionRequired: 'Tidak wajib atribusi',
    usage: 'Wajan mendesis, air panci mendidih, dan lonceng masakan matang.',
    url: 'https://pixabay.com/sound-effects/'
  },
  {
    category: 'Music',
    key: 'bgm_nusantara',
    source: 'OpenGameArt CC0 Cozy Acoustic Loops',
    license: 'CC0 1.0 Universal',
    attributionRequired: 'Tidak wajib (disarankan mencantumkan nama komposer)',
    usage: 'Musik latar pedesaan hangat siang/malam & irama damai di dalam rumah.',
    url: 'https://opengameart.org/'
  }
];
