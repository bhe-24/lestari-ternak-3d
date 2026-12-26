// Bank konten Bahasa Indonesia, Tingkatan Psikologi, Pakan, dan Mini-Game Lestari Ternak 3D

export const SPECIES_INFO = {
  ayam: {
    label: 'Ayam',
    icon: '🐓',
    produceId: 'telur_segar',
    produceName: 'Telur Segar',
    produceValue: 22,
    growthFactor: 0.55,
    voiceLabel: 'kluk-kluk',
    careTip: 'Ayam menyukai dedak dan jagung kering bersih. Waspadai biji berjamur aflatoksin!'
  },
  sapi: {
    label: 'Sapi',
    icon: '🐄',
    produceId: 'susu_murni',
    produceName: 'Susu Murni',
    produceValue: 40,
    growthFactor: 1.0,
    voiceLabel: 'moo',
    careTip: 'Sapi memerlukan rumput gajah segar, air sumur jernih, serta suasana kandang yang tenang.'
  },
  kerbau: {
    label: 'Kerbau',
    icon: '🐃',
    produceId: 'pupuk_organik',
    produceName: 'Pupuk Organik & Tenaga Bajak',
    produceValue: 48,
    growthFactor: 1.1,
    voiceLabel: 'ngoek',
    careTip: 'Kerbau butuh berkubang agar suhu tubuh stabil dan tidak mudah stres atau kepanasan.'
  },
  kambing: {
    label: 'Kambing',
    icon: '🐐',
    produceId: 'susu_kambing',
    produceName: 'Susu Kambing',
    produceValue: 34,
    growthFactor: 0.7,
    voiceLabel: 'mbee',
    careTip: 'Kambing lincah dan suka mengunyah dedaunan. Beri hijauan bersih dan jauhkan dari daun singkong mentah.'
  },
  bebek: {
    label: 'Bebek',
    icon: '🦆',
    produceId: 'telur_bebek',
    produceName: 'Telur Bebek',
    produceValue: 26,
    growthFactor: 0.55,
    voiceLabel: 'kwek',
    careTip: 'Bebek suka air bersih untuk minum dan membersihkan paruh. Beri jagung, kangkung, dan air jernih.'
  },
  domba: {
    label: 'Domba',
    icon: '🐑',
    produceId: 'wol_domba',
    produceName: 'Wol Domba',
    produceValue: 36,
    growthFactor: 0.8,
    voiceLabel: 'mbek',
    careTip: 'Domba berwol tebal perlu disikat agar bersih dan nyaman. Beri rumput segar dan air sumur.'
  },
  kelinci: {
    label: 'Kelinci',
    icon: '🐇',
    produceId: 'kompos_kelinci',
    produceName: 'Kompos Kelinci',
    produceValue: 24,
    growthFactor: 0.5,
    voiceLabel: 'cit-cit',
    careTip: 'Kelinci menyukai wortel dan kangkung segar. Pencernaannya halus, jadi jangan beri pakan basi.'
  },
  kuda: {
    label: 'Kuda',
    icon: '🐎',
    produceId: null,
    produceName: 'Jasa Tunggang & Tarik',
    produceValue: 55,
    growthFactor: 1.2,
    voiceLabel: 'ihihi',
    careTip: 'Kuda perlu rumput, wortel, air melimpah, dan sikat rutin agar surai serta kulitnya tetap sehat.'
  }
};

export const ALL_SPECIES = Object.keys(SPECIES_INFO);

// Tahap pertumbuhan (dalam hari permainan; dikalikan growthFactor per spesies)
export const GROWTH_STAGES = [
  { key: 'newborn', label: 'Baru Lahir', upto: 1 },
  { key: 'baby', label: 'Bayi', upto: 3 },
  { key: 'young', label: 'Remaja', upto: 6 },
  { key: 'adult', label: 'Dewasa', upto: Infinity }
];

export function growthInfo(animal) {
  const f = (SPECIES_INFO[animal.species] || {}).growthFactor || 1;
  const days = animal.ageDays ?? 99;
  const adultAt = 6 * f;
  const t = Math.max(0, Math.min(1, days / adultAt));
  let stage = GROWTH_STAGES[GROWTH_STAGES.length - 1];
  for (const st of GROWTH_STAGES) {
    if (days < st.upto * f) { stage = st; break; }
  }
  return { t, stage: stage.key, label: stage.label, days, adultAt };
}

// Kepribadian (sifat dasar) memengaruhi perilaku otonom hewan di dunia 3D.
export const TRAITS = {
  friendly: { label: 'Ramah', icon: '🤗', desc: 'Suka mendekati dan mengikuti Peternak.' },
  shy: { label: 'Pemalu', icon: '🫣', desc: 'Menjaga jarak sampai merasa aman dan akrab.' },
  active: { label: 'Lincah', icon: '⚡', desc: 'Banyak bergerak dan cepat berpindah tempat.' },
  playful: { label: 'Jahil', icon: '🎈', desc: 'Suka melompat dan menghampiri teman.' },
  calm: { label: 'Tenang', icon: '🍃', desc: 'Gerakannya pelan dan lebih banyak beristirahat.' },
  curious: { label: 'Penasaran', icon: '🔎', desc: 'Suka memeriksa Peternak dan benda di sekitar.' }
};
export const TRAIT_KEYS = Object.keys(TRAITS);

export const LEVELS = [
  {
    level: 1,
    xpRequired: 0,
    title: 'Peternak Pemula',
    psychStage: 'Tahap Pengenalan & Kepekaan',
    literacyStage: 'Penjelajah Kata & Sinyal Ternak',
    badge: '🌱',
    description: 'Belajar mengenali sinyal lapar, haus, dan bahasa tubuh dasar Ayam, Sapi, serta Kerbau.'
  },
  {
    level: 2,
    xpRequired: 120,
    title: 'Peternak Teliti',
    psychStage: 'Tahap Ketelitian & Literasi Dasar',
    literacyStage: 'Pembaca Label & Petunjuk Kandang',
    badge: '📖',
    description: 'Membaca label pakan dan aturan obat dengan saksama untuk mencegah keracunan ternak.'
  },
  {
    level: 3,
    xpRequired: 280,
    title: 'Peternak Empatis',
    psychStage: 'Tahap Empati & Komunikasi',
    literacyStage: 'Penyimak & Pengamat Desa',
    badge: '💚',
    description: 'Memahami emosi ternak saat stres, menyimak nasihat dokter hewan, dan merawat dengan lembut.'
  },
  {
    level: 4,
    xpRequired: 480,
    title: 'Peternak Bijaksana',
    psychStage: 'Tahap Pengambilan Keputusan Kritis',
    literacyStage: 'Pemecah Masalah Lapangan',
    badge: '🧠',
    description: 'Tenang saat kondisi darurat, mampu menganalisis penyebab keracunan, dan memilih solusi tepat.'
  },
  {
    level: 5,
    xpRequired: 740,
    title: 'Maestro Peternak Nusantara',
    psychStage: 'Tahap Kematangan Psikologi & Literasi Tinggi',
    literacyStage: 'Pustakawan Peternak Nusantara',
    badge: '🏆',
    description: 'Teladan peternak yang menyatukan kasih sayang, ketelitian membaca, dan kecakapan menyimak.'
  }
];

export const INITIAL_ANIMALS = [
  {
    id: 'ayam-jago',
    name: 'Si Jago',
    species: 'ayam',
    variant: 'merah',
    breed: 'Ayam Kampung',
    homeOffset: { x: -2.0, z: 1.4 },
    personality: 'Berani & lincah',
    trait: 'active'
  },
  {
    id: 'ayam-putih',
    name: 'Si Putih',
    species: 'ayam',
    variant: 'putih',
    breed: 'Ayam Petelur',
    homeOffset: { x: 1.9, z: -1.4 },
    personality: 'Lembut & suka ketenangan',
    trait: 'calm'
  },
  {
    id: 'sapi-melati',
    name: 'Melati',
    species: 'sapi',
    variant: 'perah',
    breed: 'Sapi Perah',
    homeOffset: { x: -0.4, z: 0.2 },
    personality: 'Setia & sensitif suara keras',
    trait: 'shy'
  },
  {
    id: 'kerbau-bima',
    name: 'Bima',
    species: 'kerbau',
    variant: 'lumpur',
    breed: 'Kerbau Lumpur',
    homeOffset: { x: -1.1, z: 0.9 },
    personality: 'Tangguh & senang air sejuk',
    trait: 'friendly'
  },
  {
    id: 'kambing-cempe',
    name: 'Cempe',
    species: 'kambing',
    variant: 'coklat',
    breed: 'Kambing Kacang',
    homeOffset: { x: 0.2, z: -0.3 },
    personality: 'Lincah & suka melompat',
    trait: 'playful',
    ageDays: 1.0
  },
  {
    id: 'bebek-meri',
    name: 'Meri',
    species: 'bebek',
    variant: 'putih',
    breed: 'Bebek Peking',
    homeOffset: { x: -0.6, z: 0.2 },
    personality: 'Mungil & penasaran',
    trait: 'curious',
    ageDays: 0.25
  },
  {
    id: 'domba-bulu',
    name: 'Bulu',
    species: 'domba',
    variant: 'putih',
    breed: 'Domba Garut',
    homeOffset: { x: 0.0, z: -0.2 },
    personality: 'Lembut & tenang',
    trait: 'calm',
    ageDays: 3.2
  },
  {
    id: 'kelinci-milo',
    name: 'Milo',
    species: 'kelinci',
    variant: 'putih',
    breed: 'Kelinci Lokal',
    homeOffset: { x: 0.1, z: 0.3 },
    personality: 'Pemalu & cepat akrab',
    trait: 'shy',
    ageDays: 0.8
  },
  {
    id: 'kuda-surya',
    name: 'Surya',
    species: 'kuda',
    variant: 'coklat',
    breed: 'Kuda Sumba',
    homeOffset: { x: 0.0, z: -0.2 },
    personality: 'Ramah & setia',
    trait: 'friendly',
    ageDays: 4.5
  }
];

export const ADOPTABLE_ANIMALS = [
  { id: 'ayam-kuning', name: 'Si Kuning', species: 'ayam', variant: 'kuning', breed: 'Ayam Kedu Kuning', cost: 45, unlockLevel: 1, personality: 'Ceria & penasaran', trait: 'curious' },
  { id: 'bebek-alabio', name: 'Gemi', species: 'bebek', variant: 'hijau', breed: 'Bebek Alabio', cost: 40, unlockLevel: 1, personality: 'Riang & suka air', trait: 'playful' },
  { id: 'kelinci-abu', name: 'Kapas', species: 'kelinci', variant: 'abu', breed: 'Kelinci Abu', cost: 50, unlockLevel: 1, personality: 'Mungil & pemalu', trait: 'shy' },
  { id: 'kambing-etawa', name: 'Bumi', species: 'kambing', variant: 'putih', breed: 'Kambing Etawa Putih', cost: 85, unlockLevel: 2, personality: 'Lincah & penasaran', trait: 'active' },
  { id: 'sapi-bintang', name: 'Bintang', species: 'sapi', variant: 'bali', breed: 'Sapi Bali', cost: 110, unlockLevel: 2, personality: 'Kuat & ramah', trait: 'friendly' },
  { id: 'domba-awan', name: 'Awan', species: 'domba', variant: 'putih', breed: 'Domba Garut', cost: 95, unlockLevel: 3, personality: 'Lembut & suka ditemani', trait: 'friendly' },
  { id: 'kerbau-gagah', name: 'Gagah', species: 'kerbau', variant: 'gagah', breed: 'Kerbau Rawa', cost: 140, unlockLevel: 3, personality: 'Tenang & berwibawa', trait: 'calm' },
  { id: 'kuda-pelangi', name: 'Pelangi', species: 'kuda', variant: 'hitam', breed: 'Kuda Hitam Sumba', cost: 170, unlockLevel: 4, personality: 'Gagah & penuh semangat', trait: 'playful' }
];

// Items with explicit Bahasa Indonesia labels so reading carefully prevents poisoning!
export const ITEMS = [
  {
    id: 'dedak_segar',
    name: 'Dedak Padi Segar',
    category: 'pakan',
    icon: '🌾',
    species: ['ayam', 'bebek', 'kelinci', 'kambing', 'domba', 'sapi', 'kerbau', 'kuda'],
    cost: 10,
    isToxic: false,
    labelText: 'LABEL: Dedak padi halus, kering, aroma harum alami. Simpan di tempat teduh. Kedaluwarsa: 6 bulan lagi.',
    effects: { hunger: 32, health: 4, calmness: 6 }
  },
  {
    id: 'jagung_pipil',
    name: 'Jagung Pipil Kering',
    category: 'pakan',
    icon: '🌽',
    species: ['ayam', 'bebek'],
    cost: 12,
    isToxic: false,
    labelText: 'LABEL: Jagung pipil pilihan kadar air 12%. Bebas jamur, cocok untuk energi Ayam Kampung dan Petelur.',
    effects: { hunger: 38, health: 5, calmness: 5 }
  },
  {
    id: 'rumput_gajah',
    name: 'Rumput Gajah Muda',
    category: 'pakan',
    icon: '🌿',
    species: ['kambing', 'domba', 'sapi', 'kerbau', 'kuda'],
    cost: 14,
    isToxic: false,
    labelText: 'LABEL: Hijauan segar dipotong pagi hari dari kebun bebas pestisida. Tinggi serat untuk Sapi dan Kerbau.',
    effects: { hunger: 38, health: 6, calmness: 8 }
  },
  {
    id: 'jerami_fermentasi',
    name: 'Jerami Fermentasi Bersih',
    category: 'pakan',
    icon: '🧺',
    species: ['kambing', 'domba', 'sapi', 'kerbau', 'kuda'],
    cost: 16,
    isToxic: false,
    labelText: 'LABEL: Jerami olahan bersih beraroma asam manis segar. Tidak berlendir dan aman untuk pencernaan ruminansia.',
    effects: { hunger: 42, health: 5, calmness: 6 }
  },
  {
    id: 'air_sumur',
    name: 'Air Sumur Jernih',
    category: 'minum',
    icon: '💧',
    species: ['ayam', 'bebek', 'kelinci', 'kambing', 'domba', 'sapi', 'kerbau', 'kuda'],
    cost: 6,
    isToxic: false,
    labelText: 'LABEL: Air bersih tak berbau, jernih, suhu sejuk alami. Wajib tersedia setiap hari.',
    effects: { hydration: 45, calmness: 8, health: 3 }
  },
  {
    id: 'vitamin_ternak',
    name: 'Vitamin Ternak Lengkap',
    category: 'obat',
    icon: '💊',
    species: ['ayam', 'bebek', 'kelinci', 'kambing', 'domba', 'sapi', 'kerbau', 'kuda'],
    cost: 24,
    isToxic: false,
    labelText: 'LABEL: Suplemen elektrolit & vitamin B kompleks. Dosis sesuai takaran untuk menjaga daya tahan tubuh.',
    effects: { health: 26, calmness: 10, hydration: 10 }
  },
  {
    id: 'penawar_racun',
    name: 'Arang Aktif & Oralit',
    category: 'penawar',
    icon: '🧪',
    species: ['ayam', 'bebek', 'kelinci', 'kambing', 'domba', 'sapi', 'kerbau', 'kuda'],
    cost: 28,
    isToxic: false,
    curesPoison: true,
    labelText: 'LABEL: Penawar racun darurat (karbon aktif & cairan elektrolit). Mengikat zat toksik di lambung ternak.',
    effects: { health: 30, hydration: 22, calmness: 15 }
  },
  {
    id: 'wortel_segar',
    name: 'Wortel Segar Manis',
    category: 'pakan',
    icon: '🥕',
    species: ['kelinci', 'kuda', 'kambing', 'domba'],
    cost: 11,
    isToxic: false,
    labelText: 'LABEL: Wortel segar dicuci bersih, renyah dan manis alami. Potong kecil, cocok untuk kelinci dan kuda.',
    effects: { hunger: 34, health: 5, calmness: 9 }
  },
  {
    id: 'kangkung_air',
    name: 'Kangkung Segar',
    category: 'pakan',
    icon: '🥬',
    species: ['bebek', 'kelinci'],
    cost: 9,
    isToxic: false,
    labelText: 'LABEL: Kangkung air muda dari kolam bersih, tidak layu dan tidak berlendir. Disukai bebek dan kelinci.',
    effects: { hunger: 34, health: 5, calmness: 7 }
  },
  // Trap / toxic items (detectable by reading the Indonesian label!)
  {
    id: 'jagung_berjamur',
    name: 'Jagung Karung Lama',
    category: 'pakan',
    icon: '🍄',
    species: ['ayam', 'bebek', 'kelinci', 'kambing', 'domba', 'sapi', 'kerbau', 'kuda'],
    cost: 4,
    isToxic: true,
    poisonReason: 'Mengandung jamur aflatoksin berbahaya (bercak hijau & bau apek)! Merusak hati ternak.',
    labelText: 'LABEL: Diskon murah! Terlihat bercak hijau abu-abu dan berbau apek lembap. Sebagian biji menggumpal.'
  },
  {
    id: 'rumput_pestisida',
    name: 'Rumput Pinggir Kebun',
    category: 'pakan',
    icon: '⚠️',
    species: ['kelinci', 'kambing', 'domba', 'sapi', 'kerbau', 'kuda'],
    cost: 5,
    isToxic: true,
    poisonReason: 'Baru disemprot pestisida kimia kurang dari 2 jam lalu! Menyebabkan kejang dan keracunan akut.',
    labelText: 'LABEL: Catatan lapangan — lahan ini BARU SAJA disemprot obat pembasmi hama pagi ini. Bau menyengat.'
  },
  {
    id: 'daun_singkong_mentah',
    name: 'Daun Singkong Mentah',
    category: 'pakan',
    icon: '🍃',
    species: ['ayam', 'bebek', 'kelinci', 'kambing', 'domba', 'sapi', 'kerbau', 'kuda'],
    cost: 5,
    isToxic: true,
    poisonReason: 'Mengandung asam sianida (HCN) tinggi karena belum dilayukan atau direbus terlebih dahulu!',
    labelText: 'LABEL: Baru dipetik segar dari kebun, BELUM dilayukan maupun dikeringkan. Getah masih banyak.'
  },
  {
    id: 'air_limbah',
    name: 'Air Genangan Selokan',
    category: 'minum',
    icon: '🫧',
    species: ['ayam', 'bebek', 'kelinci', 'kambing', 'domba', 'sapi', 'kerbau', 'kuda'],
    cost: 2,
    isToxic: true,
    poisonReason: 'Tercemar deterjen dan bakteri patogen berbahaya dari saluran limbah!',
    labelText: 'LABEL: Air tampak keruh kecokelatan, berbusa tipis, dan tercium bau sabun bekas cucian.'
  },
  {
    id: 'salep_luar',
    name: 'Cairan Obat Luka Luar',
    category: 'obat',
    icon: '🧴',
    species: ['ayam', 'bebek', 'kelinci', 'kambing', 'domba', 'sapi', 'kerbau', 'kuda'],
    cost: 15,
    isToxic: true,
    poisonReason: 'Obat antiseptik luar TIDAK BOLEH diminumkan! Menyebabkan iritasi dan keracunan saluran cerna.',
    labelText: 'PERINGATAN: HANYA UNTUK PEMAKAIAN LUAR! Jauhkan dari mulut, pakan, dan air minum ternak.'
  }
];

export const ITEM_MAP = Object.fromEntries(ITEMS.map((it) => [it.id, it]));

// Mini-Game 1: Pilah Pakan Cerdas (Membaca Literasi)
export const FEED_SORT_CARDS = [
  {
    id: 's1',
    title: 'Jagung Pipil Kering Bersertifikat',
    label: 'Kadar air 12%, butiran kuning cerah, disimpan di gudang kering dan berventilasi baik.',
    safe: true,
    vocab: 'ventilasi',
    vocabMeaning: 'Pertukaran udara agar ruangan tidak lembap.',
    explain: 'Benar! Kadar air rendah dan ventilasi mencegah tumbuhnya jamur berbahaya.'
  },
  {
    id: 's2',
    title: 'Dedak Karung Basah Bercak Hijau',
    label: 'Karung bocor terkena hujan. Terdapat gumpalan berwarna hijau dan aroma apek menyengat.',
    safe: false,
    vocab: 'aflatoksin',
    vocabMeaning: 'Racun alami dari jamur yang dapat mematikan ternak.',
    explain: 'Tepat! Gumpalan hijau berbau apek menandakan jamur aflatoksin beracun.'
  },
  {
    id: 's3',
    title: 'Rumput Gajah Segar Pagi Hari',
    label: 'Dipanen dari padang hijauan organik, tidak disemprot bahan kimia, dicuci dari debu.',
    safe: true,
    vocab: 'hijauan',
    vocabMeaning: 'Tanaman pakan ternak seperti rumput dan daun-daunan aman.',
    explain: 'Bagus! Rumput organik bersih sangat menyehatkan lambung Sapi dan Kerbau.'
  },
  {
    id: 's4',
    title: 'Cairan Desinfektan Kandang',
    label: 'Peringatan pada botol: "Beracun bila tertelan. Gunakan hanya untuk menyemprot lantai kandang."',
    safe: false,
    vocab: 'desinfektan',
    vocabMeaning: 'Bahan kimia pembasmi kuman di benda mati atau lantai.',
    explain: 'Cermat sekali! Desinfektan hanya untuk lantai kandang, bukan pakan atau minuman.'
  },
  {
    id: 's5',
    title: 'Daun Singkong Segar Belum Dilayukan',
    label: 'Baru dipetik langsung dari pohon 10 menit lalu. Tidak melewati proses penjemuran.',
    safe: false,
    vocab: 'sianida',
    vocabMeaning: 'Zat racun alami berbahaya yang ada di daun singkong mentah.',
    explain: 'Betul! Daun singkong wajib dilayukan dulu agar kadar sianidanya hilang.'
  },
  {
    id: 's6',
    title: 'Jerami Fermentasi Aroma Harum',
    label: 'Warna cokelat keemasan, tekstur lembut, tidak berlendir, dan beraroma asam manis segar.',
    safe: true,
    vocab: 'fermentasi',
    vocabMeaning: 'Pengolahan pakan dengan bantuan mikroba baik agar lebih bergizi.',
    explain: 'Hebat! Fermentasi yang berhasil berbau harum asam manis, bukan busuk.'
  },
  {
    id: 's7',
    title: 'Air Sumur Jernih & Tidak Berbau',
    label: 'Diambil dari bak penampungan tertutup, bebas lumut pekat, dan diganti rutin setiap pagi.',
    safe: true,
    vocab: 'hidrasi',
    vocabMeaning: 'Keseimbangan cairan di dalam tubuh makhluk hidup.',
    explain: 'Benar! Air bersih menjaga hidrasi dan suhu tubuh ternak.'
  },
  {
    id: 's8',
    title: 'Rumput Pinggir Lahan Pestisida',
    label: 'Terdapat papan peringatan kecil: "Lahan baru disemprot herbisida 1 jam yang lalu."',
    safe: false,
    vocab: 'herbisida',
    vocabMeaning: 'Bahan kimia pembasmi gulma/rumput liar yang beracun bagi ternak.',
    explain: 'Tepat! Rumput yang terkena herbisida bisa menyebabkan keracunan mematikan.'
  },
  {
    id: 's9',
    title: 'Vitamin B Kompleks Kadar Sesuai',
    label: 'Kemasan tersegel rapat, kedaluwarsa masih 10 bulan lagi, aturan pakai tertulis jelas.',
    safe: true,
    vocab: 'segel',
    vocabMeaning: 'Penutup rapat pengaman agar isi kemasan tidak tercemar.',
    explain: 'Cerdas! Memeriksa segel dan tanggal kedaluwarsa adalah ciri Peternak Teliti.'
  },
  {
    id: 's10',
    title: 'Sisa Makanan Basi Berlendir',
    label: 'Disimpan di ember terbuka selama 3 hari, muncul buih putih dan lalat mengerumuni.',
    safe: false,
    vocab: 'kontaminasi',
    vocabMeaning: 'Tercemarnya pakan atau air oleh kotoran, racun, atau bakteri.',
    explain: 'Bagus! Makanan basi berlendir membawa bakteri yang mengancam nyawa ternak.'
  },
  {
    id: 's11',
    title: 'Arang Aktif & Oralit Ternak',
    label: 'Disimpan di kotak P3K kandang. Digunakan sebagai pertolongan pertama saat keracunan.',
    safe: true,
    vocab: 'antidot',
    vocabMeaning: 'Penawar atau penetral racun di dalam tubuh.',
    explain: 'Betul! Arang aktif berperan sebagai antidot untuk menyerap racun.'
  },
  {
    id: 's12',
    title: 'Botol Tanpa Label dari Gudang Lama',
    label: 'Cairan keruh tidak dikenal, tidak ada nama obat, tidak ada tanggal kedaluwarsa.',
    safe: false,
    vocab: 'kedaluwarsa',
    vocabMeaning: 'Batas waktu aman suatu bahan boleh digunakan atau dikonsumsi.',
    explain: 'Sangat tepat! Jangan pernah memberikan bahan tanpa label jelas kepada ternak.'
  }
];

// Mini-Game 2: Radio drh. Sari (Mendengarkan / Menyimak Bahasa Indonesia)
export const LISTENING_EPISODES = [
  {
    id: 'l1',
    title: 'Episode 1: Mengenali Keracunan Pakan pada Ayam',
    speaker: 'drh. Sari (Dokter Hewan Desa)',
    audioText: 'Halo Peternak hebat! Jika ayam tiba-tiba sempoyongan, jengger tampak pucat, dan di sekitar paruh ada buih, segera periksa apakah ia memakan jagung berjamur. Pisahkan ayam ke kandang karantina yang tenang, lalu berikan arang aktif dicampur air bersih.',
    question: 'Apa tindakan pertama yang paling tepat menurut drh. Sari saat ayam terlihat sempoyongan dan berbuih?',
    options: [
      'Memisahkan ayam ke kandang karantina yang tenang dan memeriksa sumber pakan',
      'Menyuruh ayam berlari agar racun keluar lewat keringat',
      'Memberikan tambahan jagung dari karung yang sama'
    ],
    correct: 0,
    vocab: 'karantina',
    vocabMeaning: 'Pemisahan sementara ternak sakit agar aman dan tidak menulari yang lain.'
  },
  {
    id: 'l2',
    title: 'Episode 2: Psikologi Tenang untuk Sapi Perah',
    speaker: 'drh. Sari (Dokter Hewan Desa)',
    audioText: 'Tahukah Peternak? Sapi perah sangat peka terhadap suara keras dan bentakan. Bila sapi merasa takut atau stres, nafsu makannya menurun dan produksi susu berkurang drastis. Sapalah sapi dengan suara lembut sebelum memerah.',
    question: 'Mengapa Peternak dianjurkan menyapa sapi dengan suara lembut?',
    options: [
      'Agar sapi tidak merasa takut atau stres sehingga mau makan dan menghasilkan susu baik',
      'Agar sapi cepat tertidur sepanjang hari',
      'Agar kandang sapi tidak perlu dibersihkan'
    ],
    correct: 0,
    vocab: 'empati',
    vocabMeaning: 'Kemampuan memahami dan merasakan kondisi perasaan makhluk lain.'
  },
  {
    id: 'l3',
    title: 'Episode 3: Rahasia Sehat Kerbau Lumpur',
    speaker: 'drh. Sari (Dokter Hewan Desa)',
    audioText: 'Kerbau memiliki sedikit kelenjar keringat, sehingga di siang hari yang terik ia wajib berkubang di air atau lumpur bersih. Jangan membiarkan kerbau kepanasan tanpa tempat berteduh karena dapat memicu kelelahan panas dan emosi gelisah.',
    question: 'Apa alasan utama kerbau perlu berkubang saat cuaca terik?',
    options: [
      'Karena kelenjar keringat kerbau sedikit, sehingga berkubang membantu menurunkan suhu tubuh',
      'Supaya kerbau tidak pernah minum air sumur',
      'Agar tanduk kerbau berubah menjadi putih'
    ],
    correct: 0,
    vocab: 'kubangan',
    vocabMeaning: 'Cekungan berisi air atau lumpur tempat kerbau mendinginkan tubuh.'
  },
  {
    id: 'l4',
    title: 'Episode 4: Bahaya Daun Singkong Mentah',
    speaker: 'drh. Sari (Dokter Hewan Desa)',
    audioText: 'Sering kali peternak terburu-buru memberikan daun singkong yang baru dipetik. Padahal daun singkong mentah menyimpan zat racun sianida. Cara amannya adalah melayukan daun di bawah sinar matahari selama satu hari sebelum diberikan.',
    question: 'Bagaimana cara aman mengolah daun singkong sebelum diberikan kepada sapi atau kerbau?',
    options: [
      'Dilayukan di bawah sinar matahari selama satu hari',
      'Diberikan langsung saat getahnya masih menetes',
      'Direndam di air selokan agar lunak'
    ],
    correct: 0,
    vocab: 'melayukan',
    vocabMeaning: 'Membiarkan daun diangin-anginkan/dijemur agar kadar air dan racun alaminya berkurang.'
  },
  {
    id: 'l5',
    title: 'Episode 5: Membaca Peringatan Obat',
    speaker: 'drh. Sari (Dokter Hewan Desa)',
    audioText: 'Ingat selalu aturan emas di kotak obat kandang: baca kalimat peringatan sebelum membuka tutup botol. Obat luka luar berlabel merah hanya dioleskan pada kulit, bukan dicampurkan ke dalam air minum ternak.',
    question: 'Apa risiko jika obat luka luar dicampurkan ke air minum ternak?',
    options: [
      'Dapat menyebabkan keracunan saluran cerna yang membahayakan nyawa',
      'Membuat air minum menjadi terasa lebih manis',
      'Tidak ada risiko apa pun sama sekali'
    ],
    correct: 0,
    vocab: 'saluran cerna',
    vocabMeaning: 'Organ tubuh yang mengolah makanan dan minuman seperti lambung dan usus.'
  },
  {
    id: 'l6',
    title: 'Episode 6: Mengelola Emosi Saat Ternak Sakit',
    speaker: 'drh. Sari (Dokter Hewan Desa)',
    audioText: 'Ketika melihat hewan kesayangan sakit atau keracunan, rasa panik adalah hal yang wajar. Namun Peternak yang matang psikologinya akan menarik napas dalam tiga kali, membaca gejala dengan jernih, lalu mengambil langkah penyelamatan satu per satu.',
    question: 'Langkah pengendalian diri apa yang disarankan saat menghadapi kondisi darurat di kandang?',
    options: [
      'Menarik napas dalam, membaca gejala dengan jernih, lalu bertindak bertahap',
      'Panik dan segera pergi meninggalkan kandang',
      'Memberi semua obat secara bersamaan tanpa membaca aturan'
    ],
    correct: 0,
    vocab: 'regulasi emosi',
    vocabMeaning: 'Kemampuan menenangkan dan mengendalikan perasaan diri saat menghadapi tekanan.'
  }
];

// Mini-Game 3: Cerita & Dilema Psikologi Peternak
export const PSYCH_DILEMMAS = [
  {
    id: 'd1',
    title: 'Hujan Deras & Si Putih yang Cemas',
    story: 'Malam itu petir menggelegar di atas kandang. Si Putih, ayam petelur yang lembut, tampak gemetar di pojok dan menolak makan karena <mark data-vocab="stres">stres</mark>. Sebagai Peternak, apa langkahmu?',
    vocab: { stres: 'Tekanan psikologis atau rasa takut yang mengganggu kesehatan fisik.' },
    choices: [
      {
        text: 'Menghampirinya dengan tenang, berbicara pelan, memastikan atap tidak bocor, dan menyalakan lampu hangat.',
        feedback: 'Luar biasa! Kehadiranmu yang tenang memulihkan rasa aman Si Putih.',
        delta: { empati: 12, regulasiEmosi: 8, keputusan: 6 },
        xp: 35
      },
      {
        text: 'Membentaknya agar tidak berisik lalu menutup pintu rapat-rapat.',
        feedback: 'Suara keras justru memperburuk rasa takut dan bisa membuat ayam berhenti bertelur.',
        delta: { empati: -6, regulasiEmosi: -8, keputusan: -4 },
        xp: 10
      },
      {
        text: 'Membiarkannya saja sampai besok pagi karena hujan merepotkan.',
        feedback: 'Mengabaikan rasa cemas ternak dapat menurunkan daya tahan tubuhnya.',
        delta: { empati: -3, ketelitian: -4 },
        xp: 12
      }
    ]
  },
  {
    id: 'd2',
    title: 'Tawaran Pakan Murah dari Pedagang Keliling',
    story: 'Seorang pedagang menawarkan 3 karung jagung sangat murah. Namun kamu melihat tulisan samar dan bercak hijau akibat <mark data-vocab="kelembapan">kelembapan</mark> di sudut karung.',
    vocab: { kelembapan: 'Kondisi udara atau benda yang basah sehingga memicu jamur tumbuh.' },
    choices: [
      {
        text: 'Menolak dengan sopan, menjelaskan risiko jamur aflatoksin, dan memilih pakan kering bersertifikat.',
        feedback: 'Keputusan sangat teliti! Kamu melindungi seluruh ayam dan sapi dari risiko keracunan.',
        delta: { ketelitian: 14, keputusan: 10, empati: 4 },
        xp: 40
      },
      {
        text: 'Membelinya karena hemat uang, nanti tinggal diberikan sedikit-sedikit.',
        feedback: 'Berbahaya! Sekecil apa pun jamur aflatoksin tetap dapat menumpuk dan meracuni hati ternak.',
        delta: { ketelitian: -8, keputusan: -8 },
        xp: 8
      },
      {
        text: 'Membelinya untuk diberikan kepada kerbau saja karena tubuh kerbau besar.',
        feedback: 'Keliru! Tubuh besar tidak membuat kerbau kebal terhadap racun jamur.',
        delta: { ketelitian: -6, keputusan: -6 },
        xp: 10
      }
    ]
  },
  {
    id: 'd3',
    title: 'Bima Si Kerbau Enggan Keluar Kubangan',
    story: 'Matahari siang sangat terik. Bima menolak ditarik keluar dari <mark data-vocab="kubangan">kubangan</mark> karena tubuhnya masih panas. Jika dipaksa, ia bisa mengamuk dan terluka.',
    vocab: { kubangan: 'Tempat berair atau berlumpur untuk menyejukkan tubuh kerbau.' },
    choices: [
      {
        text: 'Memberinya waktu mendinginkan tubuh, menyediakan air minum bersih, dan menjadwalkan aktivitas sore hari.',
        feedback: 'Bijaksana sekali! Kamu membaca kebutuhan biologis sekaligus menjaga keselamatan.',
        delta: { empati: 12, keputusan: 10, regulasiEmosi: 6 },
        xp: 38
      },
      {
        text: 'Menarik talinya sekuat tenaga sambil marah-marah.',
        feedback: 'Pemaksaan menimbulkan trauma psikologis dan cedera fisik pada kerbau maupun Peternak.',
        delta: { empati: -8, regulasiEmosi: -10 },
        xp: 8
      },
      {
        text: 'Mengeringkan kubangan agar Bima tidak punya pilihan.',
        feedback: 'Sangat berisiko! Tanpa pendinginan, kerbau bisa mengalami kelelahan panas fatal.',
        delta: { empati: -6, keputusan: -8 },
        xp: 8
      }
    ]
  },
  {
    id: 'd4',
    title: 'Melati Tampak Lemas Setelah Memakan Rumput',
    story: 'Setelah makan rumput dekat batas kebun, Melati berdiri goyah dan mengeluarkan air liur berlebih. Kamu menduga adanya <mark data-vocab="intoksikasi">intoksikasi</mark> pestisida.',
    vocab: { intoksikasi: 'Kondisi keracunan akibat zat kimia berbahaya masuk ke tubuh.' },
    choices: [
      {
        text: 'Menarik napas agar tidak panik, segera menghentikan pakan itu, memberi arang aktif, dan memantau kondisi.',
        feedback: 'Tanggap dan tenang! Kesiapanmu menyelamatkan nyawa Melati.',
        delta: { regulasiEmosi: 12, keputusan: 12, ketelitian: 8 },
        xp: 45
      },
      {
        text: 'Ikut panik dan mencoba memberikan cairan obat luka luar ke mulut sapi.',
        feedback: 'Berbahaya! Kepanikan membuat salah memilih obat sehingga keracunan bertambah parah.',
        delta: { regulasiEmosi: -10, ketelitian: -10 },
        xp: 8
      },
      {
        text: 'Menunggu hingga besok siapa tahu sembuh sendiri.',
        feedback: 'Terlambat bertindak pada kasus keracunan akut dapat berakibat kematian.',
        delta: { keputusan: -10, empati: -6 },
        xp: 8
      }
    ]
  },
  {
    id: 'd5',
    title: 'Si Jago Melindungi Wilayahnya',
    story: 'Saat kamu membersihkan kandang terlalu cepat, Si Jago mengepakkan sayap dengan gelisah. Ini adalah bentuk <mark data-vocab="teritorial">teritorial</mark> alami ayam kampung.',
    vocab: { teritorial: 'Sikap naluriah menjaga wilayah atau ruang pribadi agar merasa aman.' },
    choices: [
      {
        text: 'Memperlambat gerakan tangan, menaburkan sedikit jagung kering, dan membersihkan dari sudut lain dulu.',
        feedback: 'Cerdas dan peka! Kamu membangun rasa percaya dengan Si Jago tanpa memicu pertarungan.',
        delta: { empati: 10, regulasiEmosi: 10, ketelitian: 6 },
        xp: 35
      },
      {
        text: 'Mengusirnya dengan sapu agar cepat minggir.',
        feedback: 'Tindakan itu membuat ayam trauma dan semakin agresif saat kamu mendekat.',
        delta: { empati: -6, regulasiEmosi: -6 },
        xp: 10
      },
      {
        text: 'Membatalkan pembersihan kandang selamanya.',
        feedback: 'Kandang kotor memicu penyakit dan bakteri berbahaya.',
        delta: { ketelitian: -6, keputusan: -4 },
        xp: 10
      }
    ]
  },
  {
    id: 'd6',
    title: 'Refleksi Saat Hewan Ternak Sakit Berat',
    story: 'Salah satu ternak tetangga meninggal akibat keracunan air limbah. Kamu merasa sedih dan cemas jika hal serupa terjadi di peternakanmu. Apa sikap <mark data-vocab="resiliensi">resiliensi</mark> terbaik?',
    vocab: { resiliensi: 'Ketangguhan mental untuk bangkit, belajar, dan berbenah setelah kesulitan.' },
    choices: [
      {
        text: 'Mengakui rasa sedih, mengevaluasi sumber air di kandang sendiri, dan berbagi info literasi dengan tetangga.',
        feedback: 'Kematangan psikologi tingkat tinggi! Kamu mengubah rasa cemas menjadi langkah pencegahan nyata.',
        delta: { regulasiEmosi: 14, empati: 12, ketelitian: 8 },
        xp: 45
      },
      {
        text: 'Menutup diri dan menyalahkan keadaan tanpa memeriksa bak air sendiri.',
        feedback: 'Menghindari evaluasi membuat risiko bahaya tetap mengintai ternakmu.',
        delta: { regulasiEmosi: -6, keputusan: -6 },
        xp: 10
      },
      {
        text: 'Menertawakan kelalaian tetangga karena merasa peternakan sendiri pasti aman.',
        feedback: 'Rasa percaya diri berlebihan bisa membuat Peternak lengah membaca tanda bahaya.',
        delta: { empati: -10, ketelitian: -6 },
        xp: 8
      }
    ]
  }
];

// Mini-Game 4: Tanggap Darurat Penawar Racun (3-step Bahasa Indonesia protocol)
export const EMERGENCY_SCENARIOS = [
  {
    id: 'e1',
    title: 'Darurat: Dugaan Jamur Aflatoksin',
    symptomText: 'Gejala tertulis: Ternak tampak lesu, berjalan sempoyongan, tidak mau makan, dan ditemukan sisa jagung berbercak hijau di dekat palung.',
    steps: [
      {
        prompt: 'Langkah 1 — Tindakan awal untuk menghentikan paparan racun?',
        options: [
          'Singkirkan pakan berjamur dan pisahkan ternak ke area tenang (karantina)',
          'Tambahkan air panas ke jagung berjamur lalu berikan lagi',
          'Biarkan sisa pakan tetap di palung'
        ],
        correct: 0
      },
      {
        prompt: 'Langkah 2 — Bahan apa yang tepat diberikan untuk mengikat racun di lambung?',
        options: [
          'Arang Aktif & Oralit (Penawar Racun)',
          'Cairan Obat Luka Luar',
          'Air Genangan Selokan'
        ],
        correct: 0
      },
      {
        prompt: 'Langkah 3 — Bagaimana menjaga pemulihan psikologis ternak?',
        options: [
          'Berikan air sumur jernih, suhu sejuk, dan pantau dengan suara tenang',
          'Gunakan suara keras agar ternak tetap terjaga',
          'Kurangi air minum selama dua hari'
        ],
        correct: 0
      }
    ]
  },
  {
    id: 'e2',
    title: 'Darurat: Residu Pestisida pada Rumput',
    symptomText: 'Gejala tertulis: Sapi atau kerbau mengeluarkan air liur berlebih, otot gemetar ringan, dan baru saja memakan rumput dari tepi kebun berbau kimia tajam.',
    steps: [
      {
        prompt: 'Langkah 1 — Apa prioritas utama Peternak dalam 1 menit pertama?',
        options: [
          'Hentikan pemberian rumput itu, tenangkan diri, dan catat sumber bahan kimia',
          'Tarik paksa ternak berlari memutari kandang',
          'Campurkan daun singkong mentah sebagai penetral'
        ],
        correct: 0
      },
      {
        prompt: 'Langkah 2 — Penawar darurat yang aman adalah...',
        options: [
          'Arang Aktif & cairan elektrolit (Oralit)',
          'Sabun cuci piring',
          'Pestisida dosis lebih kecil'
        ],
        correct: 0
      },
      {
        prompt: 'Langkah 3 — Langkah pencegahan agar tidak terulang?',
        options: [
          'Selalu baca catatan lapangan & beri tanda pada lahan yang baru disemprot',
          'Panen rumput di tempat yang sama tanpa memeriksa bau',
          'Hapus label peringatan di gudang'
        ],
        correct: 0
      }
    ]
  }
];

// ===== FASE 3: PERTANIAN, PRODUK, RESEP OLAHAN & PENINGKATAN BANGUNAN =====

export const CROPS = [
  {
    id: 'gandum',
    seedId: 'benih_gandum',
    seedName: 'Benih Gandum',
    name: 'Gandum Emas',
    icon: '🌾',
    seedCost: 8,
    growSeconds: 36,
    yieldQty: 2,
    produceId: 'gandum',
    color: 0xe6be4c,
    shape: 'wheat'
  },
  {
    id: 'buah_segar',
    seedId: 'benih_buah',
    seedName: 'Benih Buah Berry',
    name: 'Buah Berry Segar',
    icon: '🍓',
    seedCost: 10,
    growSeconds: 42,
    yieldQty: 2,
    produceId: 'buah_segar',
    color: 0xe63946,
    shape: 'berry'
  },
  {
    id: 'jagung_pipil',
    seedId: 'benih_jagung',
    seedName: 'Benih Jagung',
    name: 'Jagung Pipil',
    icon: '🌽',
    seedCost: 7,
    growSeconds: 34,
    yieldQty: 2,
    produceId: 'jagung_pipil',
    color: 0xf4c44e,
    shape: 'corn'
  },
  {
    id: 'wortel_segar',
    seedId: 'benih_wortel',
    seedName: 'Benih Wortel',
    name: 'Wortel Organik',
    icon: '🥕',
    seedCost: 6,
    growSeconds: 30,
    yieldQty: 2,
    produceId: 'wortel_segar',
    color: 0xf77f00,
    shape: 'carrot'
  },
  {
    id: 'rumput_gajah',
    seedId: 'benih_rumput',
    seedName: 'Benih Rumput Gajah',
    name: 'Rumput Gajah',
    icon: '🌿',
    seedCost: 5,
    growSeconds: 26,
    yieldQty: 2,
    produceId: 'rumput_gajah',
    color: 0x3a9d4a,
    shape: 'grass'
  }
];

export const CROP_MAP = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const FARM_PRODUCTS = [
  { id: 'telur_segar', name: 'Telur Segar', icon: '🥚', sellPrice: 22, category: 'hasil' },
  { id: 'telur_bebek', name: 'Telur Bebek', icon: '🥚', sellPrice: 26, category: 'hasil' },
  { id: 'susu_murni', name: 'Susu Murni', icon: '🥛', sellPrice: 40, category: 'hasil' },
  { id: 'susu_kambing', name: 'Susu Kambing', icon: '🥛', sellPrice: 34, category: 'hasil' },
  { id: 'wol_domba', name: 'Wol Domba', icon: '🧶', sellPrice: 36, category: 'hasil' },
  { id: 'pupuk_organik', name: 'Pupuk Organik', icon: '🪴', sellPrice: 32, category: 'hasil', isFertilizer: true },
  { id: 'kompos_kelinci', name: 'Kompos Kelinci', icon: '🪴', sellPrice: 24, category: 'hasil', isFertilizer: true },
  { id: 'gandum', name: 'Gandum Emas', icon: '🌾', sellPrice: 18, category: 'hasil' },
  { id: 'buah_segar', name: 'Buah Berry Segar', icon: '🍓', sellPrice: 20, category: 'hasil' },
  { id: 'keju_artisan', name: 'Keju Nusantara', icon: '🧀', sellPrice: 78, category: 'olahan' },
  { id: 'kue_desa', name: 'Kue Bolu Desa', icon: '🍰', sellPrice: 76, category: 'olahan' },
  { id: 'tepung_gandum', name: 'Tepung Gandum', icon: '🥖', sellPrice: 62, category: 'olahan' },
  { id: 'selai_buah', name: 'Selai Buah', icon: '🫙', sellPrice: 68, category: 'olahan' },
  { id: 'benang_wol', name: 'Benang Wol', icon: '🧵', sellPrice: 70, category: 'olahan' },
  // Bahan pasar & hasil masakan dapur (Fase 7)
  { id: 'daging_segar_pasar', name: 'Daging Segar Pasar', icon: '🥩', sellPrice: 28, category: 'bahan' },
  { id: 'telur_goreng', name: 'Telur Goreng Hangat', icon: '🍳', sellPrice: 44, category: 'masakan', energyRestore: 28 },
  { id: 'roti_desa', name: 'Roti Desa Panggang', icon: '🍞', sellPrice: 54, category: 'masakan', energyRestore: 36 },
  { id: 'sup_sayuran', name: 'Sup Sayuran Segar', icon: '🍲', sellPrice: 58, category: 'masakan', energyRestore: 42 },
  { id: 'susu_hangat', name: 'Susu Hangat Madu', icon: '🥛', sellPrice: 50, category: 'masakan', energyRestore: 34 },
  { id: 'kue_spesial', name: 'Kue Spesial Lembah', icon: '🎂', sellPrice: 92, category: 'masakan', energyRestore: 52 },
  { id: 'salad_segar', name: 'Salad Kebun Segar', icon: '🥗', sellPrice: 48, category: 'masakan', energyRestore: 32 },
  { id: 'olahan_daging', name: 'Tumis Daging Rempah', icon: '🍛', sellPrice: 88, category: 'masakan', energyRestore: 58 }
];

export const PRODUCT_MAP = Object.fromEntries(FARM_PRODUCTS.map((p) => [p.id, p]));

export const COOKING_RECIPES = [
  {
    id: 'cook_telur_goreng',
    name: 'Telur Goreng Hangat',
    icon: '🍳',
    outputId: 'telur_goreng',
    inputs: [{ anyOf: ['telur_segar', 'telur_bebek'], qty: 1, label: '1 Telur' }],
    duration: 5,
    energyRestore: 28,
    xp: 16
  },
  {
    id: 'cook_roti',
    name: 'Roti Desa Panggang',
    icon: '🍞',
    outputId: 'roti_desa',
    inputs: [{ anyOf: ['gandum', 'tepung_gandum'], qty: 1, label: '1 Gandum / Tepung' }],
    duration: 6,
    energyRestore: 36,
    xp: 18
  },
  {
    id: 'cook_sup',
    name: 'Sup Sayuran Segar',
    icon: '🍲',
    outputId: 'sup_sayuran',
    inputs: [
      { anyOf: ['wortel_segar'], qty: 1, label: '1 Wortel' },
      { anyOf: ['kangkung_air', 'rumput_gajah'], qty: 1, label: '1 Kangkung / Hijauan' }
    ],
    duration: 7,
    energyRestore: 42,
    xp: 20
  },
  {
    id: 'cook_susu_hangat',
    name: 'Susu Hangat Madu',
    icon: '🥛',
    outputId: 'susu_hangat',
    inputs: [{ anyOf: ['susu_murni', 'susu_kambing'], qty: 1, label: '1 Susu' }],
    duration: 4,
    energyRestore: 34,
    xp: 15
  },
  {
    id: 'cook_kue',
    name: 'Kue Spesial Lembah',
    icon: '🎂',
    outputId: 'kue_spesial',
    inputs: [
      { anyOf: ['telur_segar', 'telur_bebek'], qty: 1, label: '1 Telur' },
      { anyOf: ['gandum', 'tepung_gandum'], qty: 1, label: '1 Gandum / Tepung' },
      { anyOf: ['buah_segar'], qty: 1, label: '1 Buah Berry' }
    ],
    duration: 8,
    energyRestore: 52,
    xp: 26
  },
  {
    id: 'cook_salad',
    name: 'Salad Kebun Segar',
    icon: '🥗',
    outputId: 'salad_segar',
    inputs: [
      { anyOf: ['wortel_segar'], qty: 1, label: '1 Wortel' },
      { anyOf: ['buah_segar', 'kangkung_air'], qty: 1, label: '1 Buah / Kangkung' }
    ],
    duration: 4,
    energyRestore: 32,
    xp: 16
  },
  {
    id: 'cook_daging',
    name: 'Tumis Daging Rempah',
    icon: '🍛',
    outputId: 'olahan_daging',
    inputs: [
      { anyOf: ['daging_segar_pasar'], qty: 1, label: '1 Daging Pasar' },
      { anyOf: ['wortel_segar', 'jagung_pipil'], qty: 1, label: '1 Wortel / Jagung' }
    ],
    duration: 8,
    energyRestore: 58,
    xp: 28
  }
];

export const COOKING_MAP = Object.fromEntries(COOKING_RECIPES.map((r) => [r.id, r]));

export const MARKET_GROCERIES = [
  { id: 'daging_segar_pasar', name: 'Daging Segar Pasar', icon: '🥩', cost: 28, desc: 'Bahan segar dari pasar desa untuk memasak Tumis Daging Rempah.' }
];

export const RECIPES = [
  {
    id: 'make_keju',
    name: 'Keju Nusantara',
    icon: '🧀',
    outputId: 'keju_artisan',
    inputs: [{ anyOf: ['susu_murni', 'susu_kambing'], qty: 1, label: '1 Susu (Sapi/Kambing)' }],
    duration: 6,
    xp: 18
  },
  {
    id: 'make_kue',
    name: 'Kue Bolu Desa',
    icon: '🍰',
    outputId: 'kue_desa',
    inputs: [{ anyOf: ['telur_segar', 'telur_bebek'], qty: 2, label: '2 Telur (Ayam/Bebek)' }],
    duration: 6,
    xp: 18
  },
  {
    id: 'make_tepung',
    name: 'Tepung Gandum',
    icon: '🥖',
    outputId: 'tepung_gandum',
    inputs: [{ anyOf: ['gandum'], qty: 2, label: '2 Gandum Emas' }],
    duration: 5,
    xp: 15
  },
  {
    id: 'make_selai',
    name: 'Selai Buah',
    icon: '🫙',
    outputId: 'selai_buah',
    inputs: [{ anyOf: ['buah_segar'], qty: 2, label: '2 Buah Segar' }],
    duration: 6,
    xp: 16
  },
  {
    id: 'make_benang',
    name: 'Benang Wol',
    icon: '🧵',
    outputId: 'benang_wol',
    inputs: [{ anyOf: ['wol_domba'], qty: 1, label: '1 Wol Domba' }],
    duration: 5,
    xp: 16
  }
];

export const BUILDING_UPGRADES = [
  {
    id: 'kandang_unggas',
    name: 'Kandang Ayam & Bebek',
    icon: '🐓',
    species: ['ayam', 'bebek'],
    costs: [0, 75, 150],
    perks: ['Dasar', '+25% hasil & lebih bersih', '+50% hasil & peluang panen ganda']
  },
  {
    id: 'kandang_besar',
    name: 'Kandang Sapi, Kerbau & Kuda',
    icon: '🐄',
    species: ['sapi', 'kerbau', 'kuda'],
    costs: [0, 100, 200],
    perks: ['Dasar', '+25% hasil & atap teduh', '+50% hasil, lentera & panen ganda']
  },
  {
    id: 'kandang_kecil',
    name: 'Kandang Kambing, Domba & Kelinci',
    icon: '🐑',
    species: ['kambing', 'domba', 'kelinci'],
    costs: [0, 85, 170],
    perks: ['Dasar', '+25% hasil & atap nyaman', '+50% hasil, lentera & panen ganda']
  },
  {
    id: 'dapur_olahan',
    name: 'Rumah Olah & Gudang',
    icon: '🧀',
    species: [],
    costs: [0, 90, 180],
    perks: ['2 slot olah', '3 slot olah • +30% cepat', '4 slot olah • +60% cepat']
  }
];

// ===== FASE 4: MUSIM, CUACA, WAKTU & 9 WILAYAH DUNIA TERBUKA =====

export const SEASONS = [
  {
    key: 'semi',
    label: 'Semi',
    icon: '🌸',
    skyTint: 0x9bd7f2,
    groundTint: 0x6ea84b,
    cropMult: 1.15,
    weights: { cerah: 4, berawan: 3, hujan: 2, berangin: 1 }
  },
  {
    key: 'panas',
    label: 'Panas',
    icon: '☀️',
    skyTint: 0x7ecbf7,
    groundTint: 0x7ab044,
    cropMult: 1.0,
    weights: { cerah: 5, berawan: 2, berangin: 2, hujan_deras: 1 }
  },
  {
    key: 'gugur',
    label: 'Gugur',
    icon: '🍂',
    skyTint: 0xc7d8e8,
    groundTint: 0x969a42,
    cropMult: 0.95,
    weights: { berawan: 3, berangin: 3, berkabut: 2, hujan: 2 }
  },
  {
    key: 'dingin',
    label: 'Dingin',
    icon: '❄️',
    skyTint: 0xc8dced,
    groundTint: 0x9cb3a6,
    cropMult: 0.85,
    weights: { bersalju: 4, berkabut: 3, berawan: 2, cerah: 1 }
  }
];

export const WEATHERS = [
  { key: 'cerah', label: 'Cerah', icon: '☀️' },
  { key: 'berawan', label: 'Berawan', icon: '⛅' },
  { key: 'hujan', label: 'Hujan', icon: '🌧️' },
  { key: 'hujan_deras', label: 'Hujan Deras', icon: '⛈️' },
  { key: 'berkabut', label: 'Berkabut', icon: '🌫️' },
  { key: 'berangin', label: 'Berangin', icon: '💨' },
  { key: 'bersalju', label: 'Bersalju', icon: '❄️' }
];

export const WEATHER_MAP = Object.fromEntries(WEATHERS.map((w) => [w.key, w]));

export const REGIONS = [
  {
    id: 'green_valley',
    name: 'Lembah Hijau',
    icon: '🏡',
    x: 0,
    z: 0,
    radius: 22,
    spawn: { x: -0.6, z: -1.2 },
    mapPos: { x: 50, y: 50 },
    defaultUnlocked: true,
    unlockLevel: 1,
    cost: 0,
    desc: 'Peternakan utama dengan 8 kandang hewan, lahan tanam, dan Rumah Olah.',
    resources: 'Ternak, Tanaman, Rumah Olah'
  },
  {
    id: 'little_village',
    name: 'Desa Kecil',
    icon: '🏘️',
    x: -28,
    z: -8,
    radius: 19,
    spawn: { x: -20, z: -3.5 },
    mapPos: { x: 18, y: 46 },
    defaultUnlocked: true,
    unlockLevel: 1,
    cost: 0,
    desc: 'Rumah warga dan Balai Desa untuk belajar empati dan cerita desa.',
    resources: 'Balai Desa, Dilema Warga'
  },
  {
    id: 'sunny_market',
    name: 'Pasar Cerah',
    icon: '🏪',
    x: -18,
    z: 26,
    radius: 19,
    spawn: { x: -13, z: 20 },
    mapPos: { x: 26, y: 78 },
    defaultUnlocked: true,
    unlockLevel: 1,
    cost: 0,
    sellBonus: 0.15,
    desc: 'Warung Koperasi dan pasar ramai. Bonus +15% harga jual hasil panen & olahan!',
    resources: 'Toko Benih, Adopsi, Bonus Jual +15%'
  },
  {
    id: 'windy_hill',
    name: 'Bukit Berangin',
    icon: '🌬️',
    x: 2,
    z: -32,
    radius: 19,
    spawn: { x: 2, z: -22 },
    mapPos: { x: 52, y: 18 },
    defaultUnlocked: true,
    unlockLevel: 1,
    cost: 0,
    desc: 'Perbukitan sejuk dengan Pos drh. Sari dan kincir angin yang berputar.',
    resources: 'Klinik drh. Sari, Radio Edukasi'
  },
  {
    id: 'blue_lake',
    name: 'Danau Biru',
    icon: '🌊',
    x: 34,
    z: -28,
    radius: 20,
    spawn: { x: 28, z: -22 },
    mapPos: { x: 80, y: 20 },
    defaultUnlocked: false,
    unlockLevel: 1,
    cost: 40,
    desc: 'Danau jernih dan dermaga kayu untuk mengambil air bersih serta kangkung.',
    resources: 'Air Sumur Jernih, Kangkung Segar'
  },
  {
    id: 'flower_garden',
    name: 'Taman Bunga',
    icon: '🌸',
    x: 10,
    z: 38,
    radius: 19,
    spawn: { x: 8, z: 31 },
    mapPos: { x: 58, y: 84 },
    defaultUnlocked: false,
    unlockLevel: 1,
    cost: 45,
    desc: 'Taman bunga warna-warni dengan gazebo untuk memetik buah berry dan benih.',
    resources: 'Buah Berry Segar, Benih Buah'
  },
  {
    id: 'golden_forest',
    name: 'Hutan Emas',
    icon: '🍂',
    x: 36,
    z: 28,
    radius: 20,
    spawn: { x: 30, z: 22 },
    mapPos: { x: 82, y: 78 },
    defaultUnlocked: false,
    unlockLevel: 2,
    cost: 65,
    desc: 'Hutan rindang bernuansa keemasan kaya buah liar, jagung, dan rumput.',
    resources: 'Buah Segar, Benih Gandum, Rumput'
  },
  {
    id: 'snow_valley',
    name: 'Lembah Salju',
    icon: '❄️',
    x: -38,
    z: -34,
    radius: 21,
    spawn: { x: -30, z: -28 },
    mapPos: { x: 18, y: 16 },
    defaultUnlocked: false,
    unlockLevel: 2,
    cost: 80,
    desc: 'Lembah bersalju tenang dengan pondok kayu dan mata air pegunungan segar.',
    resources: 'Air Jernih, Vitamin Ternak'
  },
  {
    id: 'harbor_town',
    name: 'Kota Pelabuhan',
    icon: '⚓',
    x: 48,
    z: 0,
    radius: 21,
    spawn: { x: 40, z: 0 },
    mapPos: { x: 88, y: 50 },
    defaultUnlocked: false,
    unlockLevel: 3,
    cost: 100,
    sellBonus: 0.25,
    desc: 'Dermaga laut dengan mercusuar & kapal. Bonus +25% harga jual barang olahan!',
    resources: 'Pasar Ekspor Olahan (+25%)'
  }
];

export const REGION_MAP = Object.fromEntries(REGIONS.map((r) => [r.id, r]));

// ===== FASE 5: SISTEM NPC 3D, RUTINITAS HARIAN, DIALOG, HUBUNGAN & MISI WARGA =====

export const RELATIONSHIP_TIERS = [
  { min: 0, label: 'Kenalan', icon: '👋', color: '#6b7280' },
  { min: 20, label: 'Ramah', icon: '🙂', color: '#2a7f9e' },
  { min: 45, label: 'Akrab', icon: '🤝', color: '#2b9348' },
  { min: 70, label: 'Sahabat', icon: '💚', color: '#c97a16' },
  { min: 90, label: 'Keluarga Desa', icon: '🌟', color: '#b5485d' }
];

export function getRelationshipTier(affinity = 0) {
  let tier = RELATIONSHIP_TIERS[0];
  for (const t of RELATIONSHIP_TIERS) {
    if (affinity >= t.min) tier = t;
  }
  return tier;
}

export const NPCS = [
  {
    id: 'pak_budi',
    name: 'Pak Budi',
    role: 'Petani & Tetua Kebun',
    icon: '👨‍🌾',
    scale: 1.0,
    personality: 'Hangat, sabar, dan kaya pengalaman berkebun.',
    favorites: ['gandum', 'tepung_gandum'],
    appearance: {
      bodyType: 'b', skin: '#b6784c', faceShape: 'bulat', hairStyle: 'jambul',
      hairColor: '#6c757d', eyeStyle: 'ramah', expression: 'senang',
      shirt: 'rompi_peternak', pants: '#3a322c', shoes: '#6f482b',
      hat: 'caping', accessory: 'celemek'
    },
    schedule: {
      pagi: { x: 18.8, z: 2.8, region: 'green_valley', activity: 'work', label: 'Merawat kebun hijauan' },
      siang: { x: 19.6, z: 0.4, region: 'green_valley', activity: 'work', label: 'Memeriksa jagung' },
      sore: { x: -22.2, z: -3.2, region: 'little_village', activity: 'idle', label: 'Bersantai di Balai Desa' },
      malam: { x: -23.5, z: -5.2, region: 'little_village', activity: 'sit', label: 'Istirahat malam' }
    },
    fallbackSlot: { x: 18.8, z: 2.8, region: 'green_valley', activity: 'work', label: 'Merawat kebun hijauan' },
    dialogs: [
      {
        prompt: 'Selamat datang, Peternak! Tanah yang gembur dan disiram pagi hari membuat gandum cepat menguning.',
        choices: [
          { text: 'Terima kasih tipsnya, Pak!', reply: 'Sama-sama! Kalau panen gandum, jangan ragu diolah jadi tepung.', affinityDelta: 10, xp: 12, psych: { ketelitian: 2 }, npcExpr: 'semangat', playerExpr: 'senang' },
          { text: 'Bapak tidak lelah kerja terus?', reply: 'Haha, kalau dikerjakan dengan tenang justru bikin hati senang.', affinityDelta: 12, xp: 12, psych: { empati: 3 }, npcExpr: 'senang', playerExpr: 'senang' },
          { text: 'Saya cuma lewat sebentar.', reply: 'Tidak apa-apa, pintu kebun selalu terbuka untukmu.', affinityDelta: 4, xp: 5, psych: {}, npcExpr: 'netral', playerExpr: 'netral' }
        ]
      },
      {
        prompt: 'Lihat bukit kecil di timur laut kandangmu! Dari atas Bukit Pandang, seluruh lembah kelihatan indah.',
        choices: [
          { text: 'Wah, nanti saya coba mendaki!', reply: 'Mantap! Jangan lupa jaga langkah saat jalan menanjak ya.', affinityDelta: 11, xp: 12, psych: { keputusan: 2 }, npcExpr: 'semangat', playerExpr: 'semangat' },
          { text: 'Apakah ada tanaman liar di sana?', reply: 'Kadang ada rumput segar dan Raka sering bermain di puncaknya.', affinityDelta: 9, xp: 10, psych: { ketelitian: 2 }, npcExpr: 'senang', playerExpr: 'kaget' }
        ]
      },
      {
        prompt: 'Rumput yang terkena pestisida sangat berbahaya bagi ternak. Selalu cuci atau periksa asalnya dulu.',
        choices: [
          { text: 'Siap, saya selalu baca label!', reply: 'Bagus sekali! Itu ciri Peternak yang bertanggung jawab.', affinityDelta: 12, xp: 14, psych: { ketelitian: 3 }, npcExpr: 'senang', playerExpr: 'fokus' },
          { text: 'Oh begitu ya, saya baru tahu.', reply: 'Bagus sudah tahu sekarang. Papan Literasi di lumbung juga banyak petunjuknya.', affinityDelta: 8, xp: 10, psych: { ketelitian: 2 }, npcExpr: 'netral', playerExpr: 'kaget' }
        ]
      },
      {
        contextual: true,
        clueText: 'Catatan kebun Pak Budi: "Daun singkong yang baru dipetik harus dijemur dan dilayukan selama 1 hari agar zat <mark data-vocab="sianida">sianida</mark> alaminya turun."',
        prompt: 'Menurut catatanku tadi, apa yang harus kita lakukan sebelum memberi daun singkong kepada sapi atau kerbau?',
        vocab: {
          word: 'sianida',
          meaning: 'Zat racun alami pada daun singkong mentah yang berkurang jika dilayukan atau dimasak.',
          context: 'Pak Budi selalu melayukan daun singkong di bawah matahari sebelum diberikan ke ternak.'
        },
        choices: [
          { text: 'Menjemur dan melayukannya selama satu hari lebih dulu supaya aman.', reply: 'Tepat sekali, Peternak! Membaca catatan dulu memang menyelamatkan ternak.', affinityDelta: 16, xp: 18, isBest: true, psych: { ketelitian: 3 }, npcExpr: 'semangat', playerExpr: 'fokus' },
          { text: 'Memberikannya langsung selagi getah putihnya masih segar.', reply: 'Wah jangan, daun singkong mentah masih mengandung sianida tinggi.', affinityDelta: 4, xp: 6, isBest: false, psych: {}, npcExpr: 'cemas', playerExpr: 'netral' },
          { text: 'Menyimpannya di ember air selokan semalaman.', reply: 'Air selokan justru mencemari pakan dengan bakteri berbahaya.', affinityDelta: 4, xp: 6, isBest: false, psych: {}, npcExpr: 'cemas', playerExpr: 'netral' }
        ]
      },
      {
        contextual: true,
        clueText: 'Papan jadwal kebun: "Saat hujan turun, tanaman di petak terbuka otomatis terairi penuh tanpa perlu disiram lagi. Beri <mark data-vocab="kompos">kompos</mark> agar panen tambah lebat."',
        prompt: 'Hari ini sedang hujan lebat. Menurut papan jadwal tadi, kegiatan mana yang paling tepat untuk kebun?',
        vocab: {
          word: 'kompos',
          meaning: 'Pupuk alami hasil penguraian bahan organik atau kotoran ternak untuk menyuburkan tanah.',
          context: 'Kompos kelinci dan pupuk organik kerbau membuat panen di petak lahan meningkat.'
        },
        choices: [
          { text: 'Hemat waktu penyiraman, cabut gulma atau tambah kompos agar tanah makin subur.', reply: 'Mantap! Kamu menangkap isi papan jadwal dengan jeli sekali.', affinityDelta: 16, xp: 18, isBest: true, psych: { keputusan: 3 }, npcExpr: 'senang', playerExpr: 'senang' },
          { text: 'Menyiram terus berulang-ulang di tengah hujan deras.', reply: 'Sudah basah oleh hujan, jadi tenagamu bisa dipakai merawat ternak dulu.', affinityDelta: 6, xp: 8, isBest: false, psych: {}, npcExpr: 'netral', playerExpr: 'netral' },
          { text: 'Membiarkan gulma tumbuh menutupi seluruh tanaman.', reply: 'Gulma tetap perlu dibersihkan supaya nutrisi tidak terbagi.', affinityDelta: 5, xp: 6, isBest: false, psych: {}, npcExpr: 'netral', playerExpr: 'netral' }
        ]
      }
    ]
  },
  {
    id: 'ibu_ratna',
    name: 'Ibu Ratna',
    role: 'Pedagang Koperasi',
    icon: '👩‍🍳',
    scale: 0.98,
    personality: 'Ceria, teliti menghitung, dan senang berbagi resep desa.',
    favorites: ['keju_artisan', 'kue_desa', 'selai_buah'],
    appearance: {
      bodyType: 'a', skin: '#d99b6c', faceShape: 'bulat', hairStyle: 'sanggul',
      hairColor: '#2a1f1b', eyeStyle: 'ramah', expression: 'senang',
      shirt: 'kebaya_hijau', pants: '#3a322c', shoes: '#6f482b',
      hat: 'bando_bunga', accessory: 'syal'
    },
    schedule: {
      pagi: { x: -13.2, z: 22.8, region: 'sunny_market', activity: 'greeting', label: 'Menyambut pembeli pasar' },
      siang: { x: -13.2, z: 22.8, region: 'sunny_market', activity: 'idle', label: 'Menjaga Warung Koperasi' },
      sore: { x: -14.8, z: 21.8, region: 'sunny_market', activity: 'work', label: 'Menata barang dagangan' },
      malam: { x: -20.4, z: -4.6, region: 'little_village', activity: 'idle', label: 'Kembali ke Desa Kecil' }
    },
    fallbackSlot: { x: -13.2, z: 22.8, region: 'sunny_market', activity: 'idle', label: 'Menjaga Warung Koperasi' },
    dialogs: [
      {
        prompt: 'Halo Peternak! Di Pasar Cerah ini semua hasil ternak dan olahan dibeli 15% lebih tinggi, lho!',
        choices: [
          { text: 'Wah untung banget, Bu!', reply: 'Iya dong! Apalagi kalau susu diolah dulu jadi Keju Nusantara.', affinityDelta: 10, xp: 12, psych: { keputusan: 2 }, npcExpr: 'semangat', playerExpr: 'semangat' },
          { text: 'Koperasi Ibu selalu rapi ya.', reply: 'Terima kasih! Kerapian bikin pembeli nyaman memilih pakan aman.', affinityDelta: 12, xp: 12, psych: { empati: 2 }, npcExpr: 'senang', playerExpr: 'senang' },
          { text: 'Saya mau lihat-lihat dulu.', reply: 'Silakan! Kalau butuh benih baru, cek tab Benih di toko ya.', affinityDelta: 5, xp: 6, psych: {}, npcExpr: 'netral', playerExpr: 'netral' }
        ]
      },
      {
        prompt: 'Kota Pelabuhan di timur jauh memberi bonus +25% untuk barang olahan. Cocok kalau kamu sudah punya stok keju!',
        choices: [
          { text: 'Terima kasih infonya, Bu!', reply: 'Senang bisa membantu usaha peternakanmu berkembang!', affinityDelta: 11, xp: 12, psych: { keputusan: 3 }, npcExpr: 'senang', playerExpr: 'kaget' },
          { text: 'Saya suka mengolah di Rumah Olah.', reply: 'Hemat bahan, untung besar! Teruskan semangatmu, Peternak.', affinityDelta: 10, xp: 11, psych: { ketelitian: 2 }, npcExpr: 'semangat', playerExpr: 'senang' }
        ]
      },
      {
        prompt: 'Cuaca kadang cepat berubah. Kalau hujan turun, tanaman di ladang langsung terairi otomatis!',
        choices: [
          { text: 'Asyik, bisa hemat waktu!', reply: 'Betul! Waktumu bisa dipakai mengelus ternak atau ngobrol di desa.', affinityDelta: 10, xp: 10, psych: { regulasiEmosi: 2 }, npcExpr: 'senang', playerExpr: 'senang' },
          { text: 'Ternak juga butuh tempat berteduh ya.', reply: 'Benar sekali! Tingkatkan kandang biar mereka makin nyaman.', affinityDelta: 12, xp: 13, psych: { empati: 3 }, npcExpr: 'semangat', playerExpr: 'fokus' }
        ]
      },
      {
        contextual: true,
        clueText: 'Daftar harga koperasi: "Telur Segar mentah = 22 koin. Untuk membuat 1 Kue Bolu Desa (76 koin) di Rumah Olah dibutuhkan 2 butir telur."',
        prompt: 'Menurut daftar di meja kasir itu, mana yang memberi hasil koin lebih besar dari 2 butir telur?',
        vocab: {
          word: 'omzet',
          meaning: 'Total uang yang diterima dari penjualan barang hasil ternak atau olahan.',
          context: 'Mengolah telur menjadi kue bolu membantu meningkatkan omzet Warung Koperasi.'
        },
        choices: [
          { text: 'Mengolah 2 telur menjadi 1 Kue Bolu Desa (76 koin) lebih tinggi daripada menjual mentah (44 koin).', reply: 'Pintar banget hitungannya! Itulah keuntungan mengolah hasil ternak dulu!', affinityDelta: 16, xp: 18, isBest: true, psych: { keputusan: 3 }, npcExpr: 'semangat', playerExpr: 'senang' },
          { text: 'Menjual 2 telur mentah langsung karena 44 koin lebih besar dari 76 koin.', reply: 'Coba periksa lagi angkanya ya, 76 koin jauh lebih besar dari 44 koin.', affinityDelta: 5, xp: 6, isBest: false, psych: {}, npcExpr: 'netral', playerExpr: 'netral' },
          { text: 'Membagi telur mentah tanpa menghitung biaya dan nilai jual.', reply: 'Boleh berbagi hadiah, tapi untuk jualan tetap perlu teliti membaca daftar harga.', affinityDelta: 6, xp: 8, isBest: false, psych: {}, npcExpr: 'netral', playerExpr: 'netral' }
        ]
      },
      {
        contextual: true,
        clueText: 'Peringatan gudang toko: "Simpan pakan kering jauh dari hujan dan selalu periksa tanggal <mark data-vocab="kedaluwarsa">kedaluwarsa</mark> serta segel karung."',
        prompt: 'Kalau ada karung jagung murah tetapi segelnya sobek dan bau apek, sebaiknya bagaimana?',
        vocab: {
          word: 'kedaluwarsa',
          meaning: 'Batas waktu aman suatu bahan pakan atau obat sebelum rusak dan berbahaya.',
          context: 'Ibu Ratna selalu memeriksa tanggal kedaluwarsa sebelum menaruh pakan di rak koperasi.'
        },
        choices: [
          { text: 'Tolak karung itu dan pilih pakan bersegel utuh dengan tanggal aman.', reply: 'Tepat sekali! Koperasi sehat selalu mengutamakan keselamatan ternak pelanggan.', affinityDelta: 16, xp: 18, isBest: true, psych: { ketelitian: 3 }, npcExpr: 'senang', playerExpr: 'fokus' },
          { text: 'Tetap beli karena harganya paling murah di pasar.', reply: 'Hemat sesaat bisa membahayakan ternak kalau jagungnya berjamur, Peternak.', affinityDelta: 5, xp: 6, isBest: false, psych: {}, npcExpr: 'cemas', playerExpr: 'netral' },
          { text: 'Hapus tanggal pada karung supaya tidak ada yang tahu.', reply: 'Wah jangan! Kejujuran label itu penting banget untuk keselamatan bersama.', affinityDelta: 4, xp: 6, isBest: false, psych: {}, npcExpr: 'cemas', playerExpr: 'netral' }
        ]
      }
    ]
  },
  {
    id: 'drh_sari',
    name: 'drh. Sari',
    role: 'Dokter Hewan Desa',
    icon: '👩‍⚕️',
    scale: 0.99,
    personality: 'Teliti, tenang saat darurat, dan penuh kasih pada hewan.',
    favorites: ['susu_murni', 'susu_kambing', 'buah_segar'],
    appearance: {
      bodyType: 'a', skin: '#f0c7a4', faceShape: 'tirus', hairStyle: 'hijab',
      hairColor: '#5a3a29', eyeStyle: 'ramah', expression: 'netral',
      shirt: 'kemeja_desa', pants: '#2b4162', shoes: '#d9d0be',
      hat: 'tanpa_topi', accessory: 'kacamata'
    },
    schedule: {
      pagi: { x: 3.4, z: -24.2, region: 'windy_hill', activity: 'idle', label: 'Menyiapkan klinik di Bukit Berangin' },
      siang: { x: 2.2, z: -23.5, region: 'windy_hill', activity: 'work', label: 'Memeriksa catatan kesehatan' },
      sore: { x: -2.8, z: -3.5, region: 'green_valley', activity: 'work', label: 'Menjenguk ternak di Lembah Hijau' },
      malam: { x: 1.2, z: -25.2, region: 'windy_hill', activity: 'sit', label: 'Beristirahat di pos klinik' }
    },
    fallbackSlot: { x: 3.4, z: -24.2, region: 'windy_hill', activity: 'idle', label: 'Menyiapkan klinik di Bukit Berangin' },
    dialogs: [
      {
        prompt: 'Hai Peternak! Senang melihatmu mendaki Bukit Berangin. Bagaimana kabar kesehatan hewan-hewanmu?',
        choices: [
          { text: 'Semua sehat dan terawat, Dok!', reply: 'Luar biasa! Rutin menyikat dan memberi air bersih memang kuncinya.', affinityDelta: 12, xp: 14, psych: { empati: 3 }, npcExpr: 'semangat', playerExpr: 'senang' },
          { text: 'Apa pertolongan pertama saat keracunan?', reply: 'Pisahkan hewan agar tenang, lalu segera beri Arang Aktif & Oralit!', affinityDelta: 12, xp: 15, psych: { ketelitian: 3, regulasiEmosi: 2 }, npcExpr: 'fokus', playerExpr: 'fokus' },
          { text: 'Hanya mau menyapa dokter.', reply: 'Terima kasih sudah mampir! Udara bukit di sini menyegarkan sekali.', affinityDelta: 6, xp: 8, psych: {}, npcExpr: 'senang', playerExpr: 'senang' }
        ]
      },
      {
        prompt: 'Hewan punya kepribadian berbeda. Ada yang pemalu, aktif, sampai yang suka mengikuti Peternak.',
        choices: [
          { text: 'Jadi harus sabar mendekati yang pemalu ya.', reply: 'Betul! Membungkuk sedikit saat mendekat membuat mereka merasa aman.', affinityDelta: 13, xp: 14, psych: { empati: 3 }, npcExpr: 'senang', playerExpr: 'senang' },
          { text: 'Pantas sapi di kandang suka menoleh!', reply: 'Ia sedang mengenali suara dan ketenangan langkahmu.', affinityDelta: 10, xp: 11, psych: { empati: 2 }, npcExpr: 'semangat', playerExpr: 'kaget' }
        ]
      },
      {
        prompt: 'Jangan lupa dengarkan siaran Radio drh. Sari di papan klinik ini jika ingin melatih menyimak.',
        choices: [
          { text: 'Siap Dok, nanti saya dengarkan!', reply: 'Bagus! Pengetahuan yang baik menyelamatkan banyak nyawa ternak.', affinityDelta: 10, xp: 12, psych: { ketelitian: 2 }, npcExpr: 'senang', playerExpr: 'semangat' },
          { text: 'Apakah Dokter butuh susu segar untuk uji gizi?', reply: 'Iya kebetulan! Cek tab Misi kalau kamu punya susu di tas.', affinityDelta: 12, xp: 12, psych: { empati: 2 }, npcExpr: 'semangat', playerExpr: 'senang' }
        ]
      },
      {
        contextual: true,
        clueText: 'Buku saku klinik: "Obat luka luar berlabel merah hanya dioleskan pada kulit dan <mark data-vocab="antiseptik">antiseptik</mark> tersebut beracun bila tertelan ternak."',
        prompt: 'Kalau seekor ayam tampak lemas karena keracunan pakan, apakah cairan obat luka luar itu boleh diminumkan?',
        vocab: {
          word: 'antiseptik',
          meaning: 'Zat pembersih kuman pada luka luar kulit; tidak boleh diminum atau dicampur ke pakan.',
          context: 'drh. Sari mengingatkan agar antiseptik luar disimpan terpisah dari botol vitamin minum.'
        },
        choices: [
          { text: 'Tidak boleh, segera gunakan Arang Aktif & Oralit lalu pisahkan ayam ke tempat tenang.', reply: 'Sempurna! Ketelitianmu membaca peringatan menyelamatkan nyawa ternak.', affinityDelta: 16, xp: 18, isBest: true, psych: { ketelitian: 4 }, npcExpr: 'semangat', playerExpr: 'fokus' },
          { text: 'Boleh sedikit supaya kuman di perut ikut bersih.', reply: 'Berbahaya sekali! Obat luar justru melukai saluran cerna ayam.', affinityDelta: 4, xp: 6, isBest: false, psych: {}, npcExpr: 'cemas', playerExpr: 'netral' },
          { text: 'Dicampur langsung ke seluruh bak air minum kandang.', reply: 'Jangan ya, itu akan membuat seluruh ternak di kandang ikut keracunan.', affinityDelta: 4, xp: 6, isBest: false, psych: {}, npcExpr: 'cemas', playerExpr: 'netral' }
        ]
      },
      {
        contextual: true,
        clueText: 'Catatan medis: "Kerbau memiliki sedikit kelenjar keringat, jadi ia wajib <mark data-vocab="berkubang">berkubang</mark> agar suhu tubuhnya stabil saat siang terik."',
        prompt: 'Bima terlihat gelisah saat cuaca sangat panas di luar kubangan. Langkah paling tepat apa?',
        vocab: {
          word: 'berkubang',
          meaning: 'Berendam di air atau lumpur sejuk untuk membantu kerbau menurunkan panas tubuh.',
          context: 'Setiap siang terik, Bima berkubang di kolam kandangnya supaya tetap tenang.'
        },
        choices: [
          { text: 'Biarkan Bima berkubang hingga sejuk dan sediakan air minum bersih di dekatnya.', reply: 'Tepat! Kamu benar-benar memahami kebutuhan alami kerbau lumpur.', affinityDelta: 16, xp: 18, isBest: true, psych: { empati: 3 }, npcExpr: 'senang', playerExpr: 'senang' },
          { text: 'Paksa Bima berlari di bawah matahari supaya berkeringat.', reply: 'Kelenjar keringat kerbau sedikit, dipaksa lari justru membuatnya kelelahan panas.', affinityDelta: 4, xp: 6, isBest: false, psych: {}, npcExpr: 'cemas', playerExpr: 'netral' },
          { text: 'Tutup kolam kubangan sepanjang musim panas.', reply: 'Kerbau justru sangat memerlukan kolam tersebut saat udara panas.', affinityDelta: 4, xp: 6, isBest: false, psych: {}, npcExpr: 'netral', playerExpr: 'netral' }
        ]
      }
    ]
  },
  {
    id: 'bang_darmo',
    name: 'Bang Darmo',
    role: 'Nelayan & Penjaga Dermaga',
    icon: '🎣',
    scale: 1.03,
    personality: 'Santai, humoris, dan hafal arah angin laut.',
    favorites: ['telur_bebek', 'kue_desa', 'benang_wol'],
    appearance: {
      bodyType: 'b', skin: '#8a5533', faceShape: 'bulat', hairStyle: 'pendek',
      hairColor: '#2a1f1b', eyeStyle: 'bulat', expression: 'senang',
      shirt: 'biru_langit', pants: '#2b4162', shoes: '#231d19',
      hat: 'topi_rimba', accessory: 'tas_selempang'
    },
    schedule: {
      pagi: { x: 15.8, z: -2.0, region: 'green_valley', activity: 'fish', label: 'Memancing di sungai jembatan' },
      siang: { x: 29.0, z: -22.8, region: 'blue_lake', activity: 'fish', label: 'Memancing di Danau Biru' },
      sore: { x: 43.2, z: 0.8, region: 'harbor_town', activity: 'fish', label: 'Menjaga dermaga pelabuhan' },
      malam: { x: 15.2, z: -2.5, region: 'green_valley', activity: 'sit', label: 'Santai dekat jembatan' }
    },
    fallbackSlot: { x: 15.8, z: -2.0, region: 'green_valley', activity: 'fish', label: 'Memancing di sungai jembatan' },
    dialogs: [
      {
        prompt: 'Woi Peternak! Air sungai dekat jembatan jernih banget pagi ini, bikin pikiran langsung adem.',
        choices: [
          { text: 'Dapat ikan banyak, Bang?', reply: 'Baru dapat ketenangan dulu! Rezeki ikan menyusul pelan-pelan.', affinityDelta: 11, xp: 12, psych: { regulasiEmosi: 3 }, npcExpr: 'semangat', playerExpr: 'senang' },
          { text: 'Air sungai bisa buat ternak juga?', reply: 'Yang paling aman tetap air sumur bersih atau mata air danau ya!', affinityDelta: 12, xp: 12, psych: { ketelitian: 2 }, npcExpr: 'netral', playerExpr: 'fokus' },
          { text: 'Semangat mancingnya, Bang!', reply: 'Makasih! Mampir lagi kalau mau ngobrol santai.', affinityDelta: 6, xp: 7, psych: {}, npcExpr: 'senang', playerExpr: 'senang' }
        ]
      },
      {
        prompt: 'Kalau Danau Biru sudah terbuka, kamu bisa ambil air jernih dan kangkung segar gratis di dermaga!',
        choices: [
          { text: 'Mantap, bebek saya suka kangkung!', reply: 'Nah pas banget! Kangkung segar bikin bebek sehat dan lincah.', affinityDelta: 11, xp: 12, psych: { empati: 2 }, npcExpr: 'senang', playerExpr: 'semangat' },
          { text: 'Suatu hari saya mau ke Pelabuhan juga.', reply: 'Keren! Mercusuarnya menyala terang banget pas malam hari.', affinityDelta: 10, xp: 11, psych: { keputusan: 2 }, npcExpr: 'semangat', playerExpr: 'kaget' }
        ]
      },
      {
        prompt: 'Kalau sedang buru-buru atau cemas, coba tarik napas pelan seperti ombak danau.',
        choices: [
          { text: 'Benar juga, jadi lebih tenang!', reply: 'Beternak itu perjalanan santai, bukan lomba lari.', affinityDelta: 12, xp: 13, psych: { regulasiEmosi: 3 }, npcExpr: 'senang', playerExpr: 'senang' },
          { text: 'Siap kapten Darmo!', reply: 'Hahaha, bisa aja kamu!', affinityDelta: 10, xp: 10, psych: {}, npcExpr: 'semangat', playerExpr: 'semangat' }
        ]
      },
      {
        contextual: true,
        clueText: 'Catatan dermaga: "Kapal barang baru bersandar di Kota Pelabuhan saat sore. Barang olahan mendapat bonus harga +25%, sedangkan bahan mentah hanya +10%."',
        prompt: 'Kalau kamu membawa 1 Keju Nusantara dan ingin untung paling tinggi, ke mana sebaiknya kamu menjualnya?',
        vocab: {
          word: 'pasang surut',
          meaning: 'Naik dan turunnya permukaan air laut yang terjadi secara berkala setiap hari.',
          context: 'Bang Darmo selalu memperhatikan pasang surut air sebelum menambatkan perahu di dermaga.'
        },
        choices: [
          { text: 'Ke Kota Pelabuhan karena barang olahan mendapat bonus +25%.', reply: 'Jitu banget! Keju Nusantara memang paling laku di dermaga timur.', affinityDelta: 16, xp: 18, isBest: true, psych: { keputusan: 3 }, npcExpr: 'semangat', playerExpr: 'senang' },
          { text: 'Dibuang saja ke laut biar tidak berat dibawa.', reply: 'Waduh jangan dong, sayang banget hasil kerja keras di Rumah Olah!', affinityDelta: 4, xp: 6, isBest: false, psych: {}, npcExpr: 'kaget', playerExpr: 'netral' },
          { text: 'Dijual ke tengah hutan tanpa pembeli.', reply: 'Di hutan tidak ada pasar ekspor seperti di dermaga, Peternak.', affinityDelta: 5, xp: 6, isBest: false, psych: {}, npcExpr: 'netral', playerExpr: 'netral' }
        ]
      },
      {
        contextual: true,
        clueText: 'Pesan papan sungai: "Jangan biarkan air bercampur sabun cuci mengalir ke tempat minum ternak. Ambil air dari sumber yang <mark data-vocab="terlindung">terlindung</mark>."',
        prompt: 'Tadi aku lihat ada ember air keruh berbusa di dekat jalan. Boleh nggak dipakai buat minum bebekmu?',
        vocab: {
          word: 'terlindung',
          meaning: 'Tertutup atau aman dari kotoran, debu, hujan, maupun bahan kimia.',
          context: 'Air minum ternak sebaiknya disimpan di wadah terlindung agar tetap jernih.'
        },
        choices: [
          { text: 'Tidak boleh, karena air berbusa tercemar sabun; ambil air sumur atau Danau Biru saja.', reply: 'Mantap! Ketelitianmu bikin bebek dan ikan sungai tetap sehat.', affinityDelta: 16, xp: 18, isBest: true, psych: { ketelitian: 3 }, npcExpr: 'senang', playerExpr: 'fokus' },
          { text: 'Boleh saja asal dicampur sedikit daun.', reply: 'Daun tidak bisa menghilangkan zat deterjen di air berbusa.', affinityDelta: 5, xp: 6, isBest: false, psych: {}, npcExpr: 'cemas', playerExpr: 'netral' },
          { text: 'Boleh kalau diberikan malam hari.', reply: 'Mau pagi atau malam, air tercemar tetap berbahaya bagi ternak.', affinityDelta: 5, xp: 6, isBest: false, psych: {}, npcExpr: 'netral', playerExpr: 'netral' }
        ]
      }
    ]
  },
  {
    id: 'mbak_citra',
    name: 'Mbak Citra',
    role: 'Pengrajin & Penjaga Taman',
    icon: '🎨',
    scale: 0.96,
    personality: 'Kreatif, lembut, dan gemar merangkai bunga serta wol.',
    favorites: ['wol_domba', 'benang_wol', 'selai_buah'],
    appearance: {
      bodyType: 'a', skin: '#f0c7a4', faceShape: 'tirus', hairStyle: 'panjang',
      hairColor: '#8d5524', eyeStyle: 'bulat', expression: 'senang',
      shirt: 'batik_nusantara', pants: '#4f5d3e', shoes: '#d9d0be',
      hat: 'bando_bunga', accessory: 'celemek'
    },
    schedule: {
      pagi: { x: 5.8, z: -5.8, region: 'green_valley', activity: 'work', label: 'Belajar olah hasil di Rumah Olah' },
      siang: { x: 7.2, z: 31.8, region: 'flower_garden', activity: 'work', label: 'Merawat Taman Bunga' },
      sore: { x: 7.8, z: 32.8, region: 'flower_garden', activity: 'idle', label: 'Melukis bunga di gazebo' },
      malam: { x: -21.2, z: -5.0, region: 'little_village', activity: 'sit', label: 'Merajut di Balai Desa' }
    },
    fallbackSlot: { x: 5.8, z: -5.8, region: 'green_valley', activity: 'work', label: 'Belajar olah hasil di Rumah Olah' },
    dialogs: [
      {
        prompt: 'Hai Peternak! Roda Rumah Olah berputar indah ya saat kamu sedang membuat keju atau benang wol.',
        choices: [
          { text: 'Iya, saya juga suka gaya rambut Mbak!', reply: 'Hihi terima kasih! Kamu bisa ganti gaya rambut & ekspresi di tombol 🎨.', affinityDelta: 12, xp: 12, psych: { empati: 2 }, npcExpr: 'semangat', playerExpr: 'senang' },
          { text: 'Benang wol bisa dipakai apa saja?', reply: 'Nilainya tinggi di pasar, apalagi di Kota Pelabuhan!', affinityDelta: 10, xp: 12, psych: { keputusan: 2 }, npcExpr: 'senang', playerExpr: 'kaget' },
          { text: 'Semangat berkarya ya, Mbak!', reply: 'Terima kasih banyak! Sampai jumpa lagi.', affinityDelta: 6, xp: 8, psych: {}, npcExpr: 'senang', playerExpr: 'senang' }
        ]
      },
      {
        prompt: 'Taman Bunga di selatan punya buah berry segar dan benih bunga setiap beberapa saat.',
        choices: [
          { text: 'Wah cocok buat bikin selai buah!', reply: 'Benar! Selai buah manis buatan sendiri selalu laris.', affinityDelta: 11, xp: 12, psych: { ketelitian: 2 }, npcExpr: 'semangat', playerExpr: 'senang' },
          { text: 'Pasti warnanya cantik sekali di sana.', reply: 'Iya, kupu-kupu dan bunga bermekaran tiap musim semi.', affinityDelta: 10, xp: 10, psych: { empati: 2 }, npcExpr: 'senang', playerExpr: 'senang' }
        ]
      },
      {
        prompt: 'Sesekali ganti warna pakaian atau topi biar suasana beternak makin ceria!',
        choices: [
          { text: 'Siap, saya mau coba bando bunga!', reply: 'Pasti cocok banget! Ekspresimu juga bisa berubah otomatis saat beraktivitas.', affinityDelta: 12, xp: 12, psych: { regulasiEmosi: 2 }, npcExpr: 'semangat', playerExpr: 'semangat' },
          { text: 'Saya lebih suka caping tradisional.', reply: 'Klasik dan teduh! Identitas Peternak Nusantara banget.', affinityDelta: 10, xp: 10, psych: {}, npcExpr: 'senang', playerExpr: 'senang' }
        ]
      },
      {
        contextual: true,
        clueText: 'Catatan resep Mbak Citra: "Untuk memintal 1 gulung benang hangat di Rumah Olah, kita cukup menyiapkan 1 wol domba yang sudah bersih dan disisir rapi."',
        prompt: 'Aku ingin membuat 2 gulung Benang Wol untuk musim dingin. Menurut catatan resep tadi, berapa wol domba yang perlu disiapkan?',
        vocab: {
          word: 'pintal',
          meaning: 'Proses memilin serat kapas atau wol hingga berubah menjadi benang panjang.',
          context: 'Mbak Citra membantu Peternak mempelajari cara pintal wol domba menjadi benang.'
        },
        choices: [
          { text: 'Siapkan 2 wol domba bersih agar cukup untuk 2 gulung benang.', reply: 'Benar sekali! Perhitungan dan bacaanmu teliti banget, Peternak!', affinityDelta: 16, xp: 18, isBest: true, psych: { ketelitian: 3 }, npcExpr: 'semangat', playerExpr: 'senang' },
          { text: 'Cukup 1 wol domba untuk semua pesanan.', reply: 'Wah nanti benangnya cuma jadi 1 gulung dong, kurang satu.', affinityDelta: 6, xp: 8, isBest: false, psych: {}, npcExpr: 'netral', playerExpr: 'netral' },
          { text: 'Tidak perlu wol, cukup pakai rumput gajah.', reply: 'Kalau rumput gajah itu pakan ternak, bukan bahan benang wol.', affinityDelta: 5, xp: 6, isBest: false, psych: {}, npcExpr: 'kaget', playerExpr: 'netral' }
        ]
      },
      {
        contextual: true,
        clueText: 'Papan taman: "Lebah dan kupu-kupu membantu <mark data-vocab="nektar">nektar</mark> bunga berpindah menjadi serbuk sari agar buah berry lebat."',
        prompt: 'Kalau ada yang menyuruh kita mengusir semua kupu-kupu dari Taman Bunga, bagaimana tanggapanmu?',
        vocab: {
          word: 'nektar',
          meaning: 'Cairan manis yang dihasilkan bunga sebagai makanan alami bagi lebah dan kupu-kupu.',
          context: 'Saat mencari nektar, kupu-kupu ikut membantu penyerbukan bunga menjadi buah.'
        },
        choices: [
          { text: 'Biarkan kupu-kupu tetap hinggap karena mereka membantu penyerbukan buah berry.', reply: 'Setuju banget! Itulah harmoni taman dan peternakan desa kita.', affinityDelta: 16, xp: 18, isBest: true, psych: { empati: 3 }, npcExpr: 'senang', playerExpr: 'senang' },
          { text: 'Usir saja semua agar bunganya tidak pernah disentuh.', reply: 'Nanti penyerbukan terganggu dan buah berry justru berkurang.', affinityDelta: 5, xp: 6, isBest: false, psych: {}, npcExpr: 'cemas', playerExpr: 'netral' },
          { text: 'Tutup seluruh taman memakai terpal gelap.', reply: 'Bunga butuh sinar matahari dan udara terbuka agar tetap mekar.', affinityDelta: 4, xp: 6, isBest: false, psych: {}, npcExpr: 'kaget', playerExpr: 'netral' }
        ]
      }
    ]
  },
  {
    id: 'raka',
    name: 'Raka',
    role: 'Bocah Penjelajah Bukit',
    icon: '🧒',
    scale: 0.82,
    personality: 'Lincah, penuh rasa ingin tahu, dan suka memanjat bukit!',
    favorites: ['buah_segar', 'kue_desa', 'telur_segar'],
    appearance: {
      bodyType: 'a', skin: '#d99b6c', faceShape: 'bulat', hairStyle: 'ikal',
      hairColor: '#2a1f1b', eyeStyle: 'bulat', expression: 'semangat',
      shirt: 'kaos_tani', pants: '#3a322c', shoes: '#d9d0be',
      hat: 'tanpa_topi', accessory: 'tas_selempang'
    },
    schedule: {
      pagi: { x: 17.8, z: -13.6, region: 'green_valley', activity: 'play', label: 'Bermain di puncak Bukit Pandang' },
      siang: { x: 18.0, z: -13.2, region: 'green_valley', activity: 'play', label: 'Melihat kandang dari bukit' },
      sore: { x: -20.0, z: -1.8, region: 'little_village', activity: 'play', label: 'Bermain di Desa Kecil' },
      malam: { x: -22.5, z: -5.5, region: 'little_village', activity: 'idle', label: 'Mendengar dongeng di rumah' }
    },
    fallbackSlot: { x: 17.8, z: -13.6, region: 'green_valley', activity: 'play', label: 'Bermain di puncak Bukit Pandang' },
    dialogs: [
      {
        prompt: 'Waaah Kak Peternak berhasil naik ke bukit! Dari sini kandang ayam sama sungai kelihatan keren banget kan?',
        choices: [
          { text: 'Iya seru banget, Raka!', reply: 'Horeee! Coba tekan tombol membungkuk 🙇 biar kayak lagi mengintip kelinci!', affinityDelta: 14, xp: 15, psych: { empati: 3 }, npcExpr: 'semangat', playerExpr: 'semangat' },
          { text: 'Hati-hati ya main di puncak bukit.', reply: 'Siap Kak! Aku selalu turun pelan-pelan kok.', affinityDelta: 11, xp: 12, psych: { regulasiEmosi: 2 }, npcExpr: 'senang', playerExpr: 'fokus' },
          { text: 'Kamu suka hewan apa?', reply: 'Suka kelinci sama kuda! Tapi paling lucu pas anak ayam menetas.', affinityDelta: 10, xp: 10, psych: { empati: 2 }, npcExpr: 'semangat', playerExpr: 'senang' }
        ]
      },
      {
        prompt: 'Tadi aku lihat Kakak bisa ganti ekspresi wajah! Paling keren kalau lagi kaget 😮!',
        choices: [
          { text: 'Haha iya, ini buat seru-seruan!', reply: 'Keren banget Kak! Nanti kita main ke Bukit Berangin juga ya!', affinityDelta: 12, xp: 12, psych: { regulasiEmosi: 2 }, npcExpr: 'semangat', playerExpr: 'kaget' },
          { text: 'Raka rajin belajar baca juga nggak?', reply: 'Rajin dong! Aku paling suka baca nama-nama hewan di papan!', affinityDelta: 12, xp: 13, psych: { ketelitian: 2 }, npcExpr: 'senang', playerExpr: 'senang' }
        ]
      },
      {
        prompt: 'Kalau ada hewan yang sedih, aku suka elus pelan biar dia senang lagi!',
        choices: [
          { text: 'Hebat! Kamu calon Peternak baik!', reply: 'Hehehe makasih Kak! Jadi semangat belajar merawat ternak!', affinityDelta: 13, xp: 14, psych: { empati: 3 }, npcExpr: 'semangat', playerExpr: 'senang' },
          { text: 'Jangan lupa cuci tangan sesudahnya ya.', reply: 'Siap! Habis pegang hewan harus bersih!', affinityDelta: 11, xp: 12, psych: { ketelitian: 3 }, npcExpr: 'senang', playerExpr: 'fokus' }
        ]
      },
      {
        contextual: true,
        clueText: 'Catatan Raka: "Tadi pagi aku melihat <mark data-vocab="pelangi">pelangi</mark> kecil di kabut dekat puncak Bukit Pandang. Pemandangannya paling jelas sebelum matahari tepat di atas kepala!"',
        prompt: 'Kalau Kakak ingin melihat pemandangan berkabut pagi seperti yang kutulis tadi, kapan waktu paling pas mendaki Bukit Pandang?',
        vocab: {
          word: 'pelangi',
          meaning: 'Lengkungan warna di langit akibat cahaya matahari menembus titik air hujan atau kabut.',
          context: 'Di Bukit Pandang, pelangi tipis sering muncul pada pagi hari saat udara lembap dan matahari mulai terbit.'
        },
        choices: [
          { text: 'Berangkat pagi hari sebelum siang agar kabut masih tipis dan sejuk.', reply: 'Tepat sekali! Kakak baca catatanku dengan teliti ya! Yuk ketemu di puncak!', affinityDelta: 16, xp: 18, isBest: true, psych: { ketelitian: 3 }, npcExpr: 'semangat', playerExpr: 'senang' },
          { text: 'Berangkat tengah malam saat gelap gulita.', reply: 'Wah gelap banget Kak, pemandangan bukitnya nggak bakal kelihatan.', affinityDelta: 5, xp: 6, isBest: false, psych: {}, npcExpr: 'kaget', playerExpr: 'netral' },
          { text: 'Menunggu saat tengah hari yang terik sekali.', reply: 'Siang bolong biasanya kabutnya sudah hilang semua, Kak.', affinityDelta: 6, xp: 8, isBest: false, psych: {}, npcExpr: 'netral', playerExpr: 'netral' }
        ]
      },
      {
        contextual: true,
        clueText: 'Pesan papan kayu di pohon: "Anak kelinci mudah kaget oleh suara langkah cepat. Dekati perlahan sambil <mark data-vocab="membungkuk">membungkuk</mark> rendah agar terasa bersahabat."',
        prompt: 'Aku ingin mengenalkan wortel ke Milo si kelinci pemalu. Menurut pesan di papan itu, bagaimana caraku mendekatinya?',
        vocab: {
          word: 'membungkuk',
          meaning: 'Menundukkan badan lebih rendah agar tidak tampak mengancam bagi hewan kecil.',
          context: 'Saat mendekati kelinci atau anak ayam, Peternak membungkuk pelan supaya ternak merasa aman.'
        },
        choices: [
          { text: 'Melangkah pelan sambil membungkuk rendah agar Milo tidak takut.', reply: 'Nah bener banget! Nanti kupakai tombol 🙇 biar Milo nyaman mendekat!', affinityDelta: 16, xp: 18, isBest: true, psych: { empati: 3 }, npcExpr: 'semangat', playerExpr: 'senang' },
          { text: 'Berlari sekencang mungkin sambil berteriak menyapa.', reply: 'Waduh, nanti Milo malah lari masuk ke pojok kandang!', affinityDelta: 4, xp: 6, isBest: false, psych: {}, npcExpr: 'cemas', playerExpr: 'netral' },
          { text: 'Melompat-lompat tepat di depan pagarnya.', reply: 'Kalau lompat-lompat pasti Milo kaget banget deh.', affinityDelta: 5, xp: 6, isBest: false, psych: {}, npcExpr: 'netral', playerExpr: 'netral' }
        ]
      }
    ]
  }
];

export const NPC_MAP = Object.fromEntries(NPCS.map((n) => [n.id, n]));

export const SOCIAL_QUESTS = [
  {
    id: 'q_budi_gandum',
    npcId: 'pak_budi',
    title: 'Panen Gandum untuk Lumbung Desa',
    desc: 'Antarkan 1 Gandum Emas atau 1 Tepung Gandum kepada Pak Budi.',
    anyOf: ['gandum', 'tepung_gandum'],
    qty: 1,
    rewardCoins: 45,
    rewardXp: 25,
    rewardAffinity: 15
  },
  {
    id: 'q_ratna_olahan',
    npcId: 'ibu_ratna',
    title: 'Cicipi Olahan Peternakan',
    desc: 'Bawakan 1 Keju Nusantara atau 1 Kue Bolu Desa untuk Warung Koperasi.',
    anyOf: ['keju_artisan', 'kue_desa'],
    qty: 1,
    rewardCoins: 65,
    rewardXp: 30,
    rewardAffinity: 18
  },
  {
    id: 'q_sari_susu',
    npcId: 'drh_sari',
    title: 'Sampel Gizi Susu Segar',
    desc: 'Serahkan 1 Susu Murni atau 1 Susu Kambing ke drh. Sari di Bukit Berangin.',
    anyOf: ['susu_murni', 'susu_kambing'],
    qty: 1,
    rewardCoins: 55,
    rewardXp: 30,
    rewardAffinity: 18
  },
  {
    id: 'q_darmo_telur',
    npcId: 'bang_darmo',
    title: 'Bekal Telur Melaut',
    desc: 'Antarkan 1 Telur Segar atau 1 Telur Bebek kepada Bang Darmo.',
    anyOf: ['telur_segar', 'telur_bebek'],
    qty: 1,
    rewardCoins: 45,
    rewardXp: 25,
    rewardAffinity: 15
  },
  {
    id: 'q_citra_buah',
    npcId: 'mbak_citra',
    title: 'Bahan Kerajinan & Selai',
    desc: 'Bawakan 1 Buah Berry Segar atau 1 Wol Domba untuk Mbak Citra.',
    anyOf: ['buah_segar', 'wol_domba'],
    qty: 1,
    rewardCoins: 55,
    rewardXp: 28,
    rewardAffinity: 16
  },
  {
    id: 'q_raka_bukit',
    npcId: 'raka',
    title: 'Tantangan Mendaki Bukit',
    desc: 'Daki Bukit Pandang atau Bukit Berangin lalu sapa Raka!',
    type: 'visit_hill',
    rewardCoins: 40,
    rewardXp: 25,
    rewardAffinity: 18
  }
];

// ===== FASE 6: SISTEM LITERASI TERINTEGRASI =====

export const VOCAB_CATALOG = [
  // 8 Spesies Hewan
  {
    id: 'v_ayam',
    word: 'unggas',
    meaning: 'Kelompok hewan berkaki dua, berbulu, dan bertelur seperti ayam dan bebek.',
    context: 'Si Jago dan Si Putih termasuk unggas yang membutuhkan jagung kering bebas jamur.',
    category: 'hewan',
    icon: '🐓',
    triggerType: 'species',
    triggerKey: 'ayam'
  },
  {
    id: 'v_sapi',
    word: 'ruminansia',
    meaning: 'Ternak pemamah biak dengan lambung khusus pengolah serat tumbuhan seperti sapi, kerbau, kambing, dan domba.',
    context: 'Sapi perah Melati adalah ruminansia yang menghasilkan susu segar dari rumput gajah.',
    category: 'hewan',
    icon: '🐄',
    triggerType: 'species',
    triggerKey: 'sapi'
  },
  {
    id: 'v_kerbau',
    word: 'kubangan',
    meaning: 'Cekungan berisi air atau lumpur bersih tempat kerbau menyejukkan suhu tubuhnya.',
    context: 'Bima senang berendam di kubangan saat siang terik agar tetap tenang dan segar.',
    category: 'hewan',
    icon: '🐃',
    triggerType: 'species',
    triggerKey: 'kerbau'
  },
  {
    id: 'v_kambing',
    word: 'hijauan',
    meaning: 'Tanaman pakan ternak berupa rumput dan dedaunan segar yang aman dari pestisida.',
    context: 'Cempe makan hijauan muda setiap pagi supaya tubuhnya tumbuh kuat.',
    category: 'hewan',
    icon: '🐐',
    triggerType: 'species',
    triggerKey: 'kambing'
  },
  {
    id: 'v_bebek',
    word: 'selaput',
    meaning: 'Lapisan kulit tipis di antara jari kaki bebek yang membantunya berenang di air.',
    context: 'Kaki berselaput membuat Meri lincah berenang di kolam kecil dekat kandang bebek.',
    category: 'hewan',
    icon: '🦆',
    triggerType: 'species',
    triggerKey: 'bebek'
  },
  {
    id: 'v_domba',
    word: 'wol',
    meaning: 'Serat bulu tebal dan lembut dari domba yang bisa dipintal menjadi benang hangat.',
    context: 'Bulu dirawat dan disikat rutin agar wol dombanya bersih sebelum diolah.',
    category: 'hewan',
    icon: '🐑',
    triggerType: 'species',
    triggerKey: 'domba'
  },
  {
    id: 'v_kelinci',
    word: 'herbivora',
    meaning: 'Hewan pemakan tumbuhan seperti sayuran, rumput, dan umbi-umbian.',
    context: 'Sebagai herbivora kecil, Milo menyukai wortel dan kangkung yang dicuci bersih.',
    category: 'hewan',
    icon: '🐇',
    triggerType: 'species',
    triggerKey: 'kelinci'
  },
  {
    id: 'v_kuda',
    word: 'surai',
    meaning: 'Rambut panjang yang tumbuh di sepanjang leher bagian atas kuda.',
    context: 'Surai Surya tampak rapi dan berkilau setelah disikat dengan sabar oleh Peternak.',
    category: 'hewan',
    icon: '🐎',
    triggerType: 'species',
    triggerKey: 'kuda'
  },
  // 6 Tanaman & Olahan
  {
    id: 'v_gandum',
    word: 'bulir',
    meaning: 'Butiran biji-bijian yang tumbuh rapat pada tangkai tanaman seperti gandum.',
    context: 'Saat bulir gandum menguning penuh, petak lahan siap dipanen menjadi tepung.',
    category: 'tanaman',
    icon: '🌾',
    triggerType: 'crop',
    triggerKey: 'gandum'
  },
  {
    id: 'v_jagung',
    word: 'pipil',
    meaning: 'Biji jagung yang sudah dilepaskan dari tongkolnya dan dikeringkan.',
    context: 'Jagung pipil kering disimpan di tempat teduh supaya tidak berjamur.',
    category: 'tanaman',
    icon: '🌽',
    triggerType: 'crop',
    triggerKey: 'jagung_pipil'
  },
  {
    id: 'v_wortel',
    word: 'umbi',
    meaning: 'Bagian tanaman yang menggembung di dalam tanah sebagai cadangan makanan.',
    context: 'Wortel adalah umbi berwarna oranye yang renyah dan disukai kelinci serta kuda.',
    category: 'tanaman',
    icon: '🥕',
    triggerType: 'crop',
    triggerKey: 'wortel_segar'
  },
  {
    id: 'v_buah',
    word: 'panen',
    meaning: 'Kegiatan memetik atau mengumpulkan hasil tanaman maupun ternak yang telah matang.',
    context: 'Panen buah berry dari lahan yang disiram dan dipupuk menghasilkan lebih banyak buah.',
    category: 'tanaman',
    icon: '🍓',
    triggerType: 'crop',
    triggerKey: 'buah_segar'
  },
  {
    id: 'v_rumput',
    word: 'pakan serat',
    meaning: 'Makanan ternak kaya serat dari batang dan daun rumput untuk melancarkan pencernaan.',
    context: 'Rumput gajah muda menjadi pakan serat utama bagi sapi, kerbau, dan domba.',
    category: 'tanaman',
    icon: '🌿',
    triggerType: 'crop',
    triggerKey: 'rumput_gajah'
  },
  {
    id: 'v_rumah_olah',
    word: 'fermentasi',
    meaning: 'Proses pengolahan bahan alami dengan bantuan mikroba baik untuk menghasilkan cita rasa dan gizi baru.',
    context: 'Di Rumah Olah, susu murni mengalami proses pengolahan dan fermentasi menjadi Keju Nusantara.',
    category: 'tanaman',
    icon: '🧀',
    triggerType: 'station',
    triggerKey: 'rumah_olah'
  },
  // 9 Wilayah Nusantara
  {
    id: 'v_green_valley',
    word: 'lembah',
    meaning: 'Tanah rendah yang luas di antara perbukitan, subur untuk bertani dan beternak.',
    context: 'Lembah Hijau menjadi pusat kandang, lahan tanam, dan aliran sungai jernih peternakan kita.',
    category: 'wilayah',
    icon: '🏡',
    triggerType: 'region',
    triggerKey: 'green_valley'
  },
  {
    id: 'v_little_village',
    word: 'gotong royong',
    meaning: 'Kebiasaan warga bekerja sama saling membantu demi kebaikan bersama.',
    context: 'Warga Desa Kecil menjunjung gotong royong saat berbagi pakan dan merawat Balai Desa.',
    category: 'wilayah',
    icon: '🏘️',
    triggerType: 'region',
    triggerKey: 'little_village'
  },
  {
    id: 'v_sunny_market',
    word: 'koperasi',
    meaning: 'Usaha bersama yang dikelola untuk kesejahteraan anggotanya melalui jual beli yang adil.',
    context: 'Warung Koperasi di Pasar Cerah membeli hasil panen Peternak dengan bonus harga.',
    category: 'wilayah',
    icon: '🏪',
    triggerType: 'region',
    triggerKey: 'sunny_market'
  },
  {
    id: 'v_windy_hill',
    word: 'kincir angin',
    meaning: 'Alat berbaling-baling yang digerakkan oleh hembusan angin untuk membantu pekerjaan desa.',
    context: 'Baling-baling kincir angin di Bukit Berangin terus berputar sejuk di dekat klinik drh. Sari.',
    category: 'wilayah',
    icon: '🌬️',
    triggerType: 'region',
    triggerKey: 'windy_hill'
  },
  {
    id: 'v_blue_lake',
    word: 'mata air',
    meaning: 'Sumber keluarnya air bersih alami dari dalam tanah atau pegunungan.',
    context: 'Danau Biru menampung mata air jernih yang baik untuk minum ternak dan kangkung air.',
    category: 'wilayah',
    icon: '🌊',
    triggerType: 'region',
    triggerKey: 'blue_lake'
  },
  {
    id: 'v_flower_garden',
    word: 'penyerbukan',
    meaning: 'Peristiwa jatuhnya serbuk sari pada bunga yang membantu tanaman berbuah.',
    context: 'Kupu-kupu di Taman Bunga membantu penyerbukan sehingga berry tumbuh lebat.',
    category: 'wilayah',
    icon: '🌸',
    triggerType: 'region',
    triggerKey: 'flower_garden'
  },
  {
    id: 'v_golden_forest',
    word: 'ekosistem',
    meaning: 'Hubungan saling bergantung antara tumbuhan, hewan, air, tanah, dan udara di suatu tempat.',
    context: 'Hutan Emas memiliki ekosistem seimbang yang menyediakan buah liar dan rumput sehat.',
    category: 'wilayah',
    icon: '🍂',
    triggerType: 'region',
    triggerKey: 'golden_forest'
  },
  {
    id: 'v_snow_valley',
    word: 'dataran tinggi',
    meaning: 'Wilayah tanah yang terletak jauh lebih tinggi dari permukaan laut dan berudara sejuk.',
    context: 'Lembah Salju merupakan dataran tinggi yang tenang dengan air pegunungan yang jernih.',
    category: 'wilayah',
    icon: '❄️',
    triggerType: 'region',
    triggerKey: 'snow_valley'
  },
  {
    id: 'v_harbor_town',
    word: 'dermaga',
    meaning: 'Struktur tempat kapal bersandar untuk menurunkan dan mengangkut barang dagangan.',
    context: 'Di dermaga Kota Pelabuhan, barang olahan peternakan dihargai tinggi untuk pengiriman jauh.',
    category: 'wilayah',
    icon: '⚓',
    triggerType: 'region',
    triggerKey: 'harbor_town'
  }
];

export const VOCAB_MAP = Object.fromEntries(VOCAB_CATALOG.map((v) => [v.id, v]));

export const LITERACY_LETTERS = [
  {
    id: 'surat_pak_budi',
    kind: 'surat',
    kindLabel: 'Surat Warga',
    icon: '✉️',
    sender: 'Pak Budi (Tetua Kebun)',
    title: 'Menjaga Tanah Tetap Subur',
    unlockLevel: 1,
    bodyHtml: 'Salam hangat, Peternak!<br/><br/>Pagi ini saya mengamati tanah di sebelah barat kandang ayam. Tanah yang dicangkul menjadi <mark data-vocab="gembur">gembur</mark> sehingga akar gandum dan wortel mudah menyerap air. Kalau sempat, coba kunjungi satu petak lahan dan lakukan perawatan—entah mencangkul, menanam benih, menyiram, atau memanen yang sudah siap.',
    taskText: 'Lakukan 1 aktivitas di petak lahan 3D (olah tanah, tanam, siram, rawat, atau panen).',
    actionType: 'farm_plot',
    guideTarget: { type: 'plot', id: 'plot-0', label: 'Petak Lahan #1' },
    vocab: {
      word: 'gembur',
      meaning: 'Tanah yang lunak, berongga, tidak keras, sehingga mudah ditembus akar dan air.',
      context: 'Sebelum menanam benih, Peternak mencangkul lahan agar tanahnya gembur.'
    },
    rewardCoins: 30,
    rewardXp: 28,
    rewardItems: { benih_gandum: 1, pupuk_organik: 1 }
  },
  {
    id: 'pengumuman_kandang',
    kind: 'pengumuman',
    kindLabel: 'Papan Pengumuman',
    icon: '📌',
    sender: 'Pengurus Lembah Hijau',
    title: 'Jadwal Kebersihan & Sanitasi Kandang',
    unlockLevel: 1,
    bodyHtml: 'PENGUMUMAN MINGGUAN:<br/><br/>Untuk menjaga kenyamanan 8 spesies ternak kita, mohon jalankan <mark data-vocab="sanitasi">sanitasi</mark> ringan setiap hari. Hewan yang tubuh dan kandangnya bersih lebih jarang stres dan menghasilkan susu, telur, serta wol yang lebih baik.',
    taskText: 'Sikat 1 hewan ternak atau bersihkan 1 area kandang di dunia 3D.',
    actionType: 'groom_or_clean',
    guideTarget: { type: 'animal', id: 'sapi-melati', label: 'Melati (Sapi)' },
    vocab: {
      word: 'sanitasi',
      meaning: 'Usaha menjaga kebersihan lingkungan dan tubuh makhluk hidup guna mencegah penyakit.',
      context: 'Rutin menyikat bulu domba dan membersihkan lantai kandang adalah bagian dari sanitasi.'
    },
    rewardCoins: 28,
    rewardXp: 26,
    rewardItems: { vitamin_ternak: 1 }
  },
  {
    id: 'petunjuk_drh_sari',
    kind: 'petunjuk',
    kindLabel: 'Petunjuk Perawatan',
    icon: '📋',
    sender: 'drh. Sari (Klinik Bukit Berangin)',
    title: 'Panduan Singkat Pakan & Air Aman',
    unlockLevel: 1,
    bodyHtml: 'Catatan singkat untuk Peternak:<br/><br/>Selalu baca label sebelum membuka karung pakan atau botol minum. Hindari bercak hijau, bau apek, dan cairan obat luar. Berikan air sumur jernih serta pakan sesuai spesies untuk menjaga keseimbangan <mark data-vocab="elektrolit">elektrolit</mark> dan energi ternak.',
    taskText: 'Baca label lalu berikan 1 pakan atau air aman kepada salah satu ternak.',
    actionType: 'feed_safe',
    guideTarget: { type: 'animal', id: 'ayam-jago', label: 'Si Jago (Ayam)' },
    vocab: {
      word: 'elektrolit',
      meaning: 'Mineral penting dalam cairan tubuh yang membantu otot, saraf, dan hidrasi bekerja baik.',
      context: 'Air bersih dan oralit menjaga elektrolit ternak tetap seimbang saat cuaca panas.'
    },
    rewardCoins: 32,
    rewardXp: 30,
    rewardItems: { air_sumur: 2, dedak_segar: 1 }
  },
  {
    id: 'surat_ibu_ratna',
    kind: 'surat',
    kindLabel: 'Surat Warga',
    icon: '✉️',
    sender: 'Ibu Ratna (Warung Koperasi)',
    title: 'Peluang Olahan di Rumah Olah',
    unlockLevel: 1,
    bodyHtml: 'Halo Peternak!<br/><br/>Pembeli di Pasar Cerah dan Kota Pelabuhan kini sangat menyukai produk buatan desa seperti Keju Nusantara dan Kue Bolu Desa. Mengolah bahan mentah akan memberi <mark data-vocab="nilai tambah">nilai tambah</mark> sehingga keuntunganmu naik lebih besar daripada menjual bahan mentah saja.',
    taskText: 'Mulai mengolah 1 resep atau ambil 1 hasil olahan di Rumah Olah.',
    actionType: 'craft_item',
    guideTarget: { type: 'station', id: 'rumah_olah', label: 'Rumah Olah' },
    vocab: {
      word: 'nilai tambah',
      meaning: 'Kenaikan harga dan manfaat suatu hasil panen setelah diolah menjadi barang jadi.',
      context: 'Mengubah susu menjadi keju memberikan nilai tambah yang besar bagi peternakan.'
    },
    rewardCoins: 38,
    rewardXp: 32,
    rewardItems: { susu_murni: 1, telur_segar: 1 }
  },
  {
    id: 'pengumuman_bukit',
    kind: 'pengumuman',
    kindLabel: 'Papan Pengumuman',
    icon: '📌',
    sender: 'Pos Informasi Desa',
    title: 'Rute Pandang Bukit Berangin',
    unlockLevel: 2,
    bodyHtml: 'Kabar baik bagi para Peternak!<br/><br/>Jalur menuju Bukit Pandang dan Bukit Berangin kini aman dilalui. Dari puncak bukit, kamu bisa melihat <mark data-vocab="panorama">panorama</mark> lembah dan aliran sungai sekaligus mampir menyapa Raka atau drh. Sari di pos klinik.',
    taskText: 'Daki salah satu bukit 3D, atau sapa Raka / drh. Sari di perbukitan.',
    actionType: 'hill_or_bukit',
    guideTarget: { type: 'station', id: 'pos_drh', label: 'Pos drh. Sari' },
    vocab: {
      word: 'panorama',
      meaning: 'Pemandangan alam yang luas dan terbuka tanpa terhalang.',
      context: 'Panorama sawah, sungai, dan kandang terlihat sangat jelas dari puncak Bukit Pandang.'
    },
    rewardCoins: 42,
    rewardXp: 36,
    rewardItems: { buah_segar: 2 }
  },
  {
    id: 'petunjuk_musim',
    kind: 'petunjuk',
    kindLabel: 'Petunjuk Perawatan',
    icon: '📋',
    sender: 'Kelompok Tani & Ternak Desa',
    title: 'Memetik Pakan Alami di Sekitar Desa',
    unlockLevel: 2,
    bodyHtml: 'Tips hemat dan sehat:<br/><br/>Jangan lupa memanfaatkan <mark data-vocab="pakan alami">pakan alami</mark> bebas pestisida dari Perkebunan Hijauan di sisi timur jembatan, atau dari wilayah lain seperti Danau Biru dan Taman Bunga saat sudah terbuka. Periksa selalu kesegaran daun sebelum diberikan.',
    taskText: 'Petik pakan segar di Perkebunan Hijauan atau sumber daya wilayah lain.',
    actionType: 'forage_any',
    guideTarget: { type: 'station', id: 'kebun_hijauan', label: 'Perkebunan Hijauan' },
    vocab: {
      word: 'pakan alami',
      meaning: 'Makanan ternak yang dipetik langsung dari alam atau kebun organik tanpa zat kimia berbahaya.',
      context: 'Rumput gajah dan kangkung bersih dari kebun desa merupakan contoh pakan alami.'
    },
    rewardCoins: 40,
    rewardXp: 35,
    rewardItems: { rumput_gajah: 2, jagung_pipil: 1 }
  }
];

export const LETTER_MAP = Object.fromEntries(LITERACY_LETTERS.map((l) => [l.id, l]));

export const STORY_CHAPTERS = [
  {
    id: 'story_lembah',
    chapter: 1,
    title: 'Lembah Pertama & Jembatan Kayu',
    regionId: 'green_valley',
    regionName: 'Lembah Hijau',
    locationHint: 'Tepi utara jembatan dekat Sungai Lembah Hijau',
    icon: '📜',
    x: 13.4,
    z: -4.4,
    radius: 3.1,
    excerpt: 'Catatan awal pendirian kandang di tepi sungai berair jernih.',
    bodyHtml: 'Dahulu kala, sungai kecil di Lembah Hijau menjadi alasan utama para tetua membangun kandang pertama di sini. Aliran air yang tenang menandai tanah yang <mark data-vocab="subur">subur</mark> dan aman bagi rumput gajah. Sebuah jembatan kayu dibangun agar warga mudah menyeberang menuju kebun hijauan tanpa menginjak aliran air.',
    vocab: {
      word: 'subur',
      meaning: 'Tanah yang kaya unsur hara sehingga tanaman dapat tumbuh lebat dan sehat.',
      context: 'Di dekat sungai Lembah Hijau, tanahnya subur untuk menanam gandum dan rumput.'
    },
    rewardXp: 25,
    rewardCoins: 15
  },
  {
    id: 'story_bukit_pandang',
    chapter: 2,
    title: 'Lonceng Angin di Bukit Pandang',
    regionId: 'green_valley',
    regionName: 'Lembah Hijau',
    locationHint: 'Puncak Bukit Pandang (timur laut kandang)',
    icon: '⛰️',
    x: 17.4,
    z: -14.8,
    radius: 3.1,
    excerpt: 'Kisah tempat pengamatan ternak yang paling digemari anak-anak desa.',
    bodyHtml: 'Setiap sore, warga dulu naik ke Bukit Pandang untuk memeriksa cuaca sebelum matahari terbenam. Dari <mark data-vocab="puncak">puncak</mark> ini, mereka bisa melihat awan gelap datang dari jauh sehingga sempat menyiapkan atap kandang dan mengajak kerbau kembali dari kubangan.',
    vocab: {
      word: 'puncak',
      meaning: 'Bagian tertinggi dari sebuah bukit atau gunung.',
      context: 'Dari puncak Bukit Pandang, Peternak dapat melihat seluruh lembah dan pergerakan awan.'
    },
    rewardXp: 28,
    rewardCoins: 18
  },
  {
    id: 'story_desa',
    chapter: 3,
    title: 'Kisah Balai Desa & Musyawarah',
    regionId: 'little_village',
    regionName: 'Desa Kecil',
    locationHint: 'Halaman selatan Balai Desa di Desa Kecil',
    icon: '🏡',
    x: -26.2,
    z: -1.4,
    radius: 3.1,
    excerpt: 'Tradisi warga saling mendengar cerita saat musim pancaroba.',
    bodyHtml: 'Balai Desa Kecil dibangun lewat <mark data-vocab="musyawarah">musyawarah</mark> bersama antara peternak, pengrajin, dan dokter hewan. Setiap kali hujan deras atau musim kering tiba, warga duduk melingkar untuk bertukar informasi label pakan, berbagi benih cadangan, dan memastikan tidak ada kandang yang kekurangan air bersih.',
    vocab: {
      word: 'musyawarah',
      meaning: 'Berbincang bersama secara tenang untuk mencari kesepakatan dan solusi terbaik.',
      context: 'Warga mengadakan musyawarah di Balai Desa agar pengelolaan pakan tetap aman.'
    },
    rewardXp: 28,
    rewardCoins: 18
  },
  {
    id: 'story_pasar',
    chapter: 4,
    title: 'Buku Timbangan Warung Koperasi',
    regionId: 'sunny_market',
    regionName: 'Pasar Cerah',
    locationHint: 'Sisi barat Warung Koperasi di Pasar Cerah',
    icon: '🏪',
    x: -17.4,
    z: 24.8,
    radius: 3.1,
    excerpt: 'Mengapa kejujuran timbangan dan label membuat pasar dipercaya.',
    bodyHtml: 'Nenek Ibu Ratna menyimpan buku kecil berisi catatan berat telur, susu, dan gandum setiap minggu. Ia percaya bahwa <mark data-vocab="transparansi">transparansi</mark> — menuliskan tanggal panen dan kondisi bahan apa adanya — adalah kunci kepercayaan pembeli selama bertahun-tahun.',
    vocab: {
      word: 'transparansi',
      meaning: 'Sikap terbuka dan jujur dalam menyampaikan informasi tanpa menyembunyikan kekurangan.',
      context: 'Menulis label pakan secara jelas menunjukkan transparansi kepada sesama Peternak.'
    },
    rewardXp: 28,
    rewardCoins: 18
  },
  {
    id: 'story_bukit_angin',
    chapter: 5,
    title: 'Siaran Pertama dari Bukit Berangin',
    regionId: 'windy_hill',
    regionName: 'Bukit Berangin',
    locationHint: 'Dekat pos klinik di puncak Bukit Berangin',
    icon: '🌬️',
    x: -1.4,
    z: -30.0,
    radius: 3.1,
    excerpt: 'Awal mula Radio drh. Sari mengudara ke seluruh penjuru desa.',
    bodyHtml: 'Dulu, banyak Peternak tinggal berjauhan sehingga sulit datang ke klinik saat hujan. drh. Sari lalu memasang antena kecil dekat kincir angin agar pesan kesehatan ternak dapat disiarkan lewat <mark data-vocab="frekuensi">frekuensi</mark> radio desa. Kini semua orang bisa menyimak cara merawat ayam, sapi, dan kerbau sambil bekerja.',
    vocab: {
      word: 'frekuensi',
      meaning: 'Gelombang getaran suara atau radio yang dipakai untuk mengirim siaran.',
      context: 'Warga menyetel frekuensi Radio drh. Sari untuk menyimak tips perawatan ternak.'
    },
    rewardXp: 30,
    rewardCoins: 20
  },
  {
    id: 'story_danau',
    chapter: 6,
    title: 'Penjaga Mata Air Danau Biru',
    regionId: 'blue_lake',
    regionName: 'Danau Biru',
    locationHint: 'Tepi selatan dermaga Danau Biru',
    icon: '🌊',
    x: 31.2,
    z: -24.8,
    radius: 3.1,
    excerpt: 'Janji warga untuk tidak membuang limbah ke dekat danau.',
    bodyHtml: 'Air Danau Biru selalu jernih karena para sesepuh menanam akar bambu dan rumput di tepiannya. Akar tersebut berfungsi sebagai penyaring alami yang mencegah <mark data-vocab="pencemaran">pencemaran</mark> lumpur maupun sisa cucian masuk ke mata air tempat kangkung segar tumbuh.',
    vocab: {
      word: 'pencemaran',
      meaning: 'Masuknya kotoran atau zat berbahaya yang merusak kebersihan air, tanah, atau udara.',
      context: 'Menjaga tepian danau bebas limbah mencegah pencemaran air minum ternak.'
    },
    rewardXp: 32,
    rewardCoins: 22
  },
  {
    id: 'story_taman',
    chapter: 7,
    title: 'Buku Sketsa Mbak Citra',
    regionId: 'flower_garden',
    regionName: 'Taman Bunga',
    locationHint: 'Bukit Taman Bunga di dekat gazebo',
    icon: '🌸',
    x: 11.4,
    z: 37.2,
    radius: 3.1,
    excerpt: 'Cara warna bunga menginspirasi kerajinan benang wol desa.',
    bodyHtml: 'Di gazebo Taman Bunga, Mbak Citra mencatat warna kelopak bunga pada tiap musim. Ia menyadari bahwa menjaga <mark data-vocab="keanekaragaman">keanekaragaman</mark> tanaman tidak hanya membuat desa indah, tetapi juga mengundang lebah dan kupu-kupu yang menyuburkan kebun buah berry.',
    vocab: {
      word: 'keanekaragaman',
      meaning: 'Keberagaman jenis makhluk hidup, tumbuhan, atau hasil alam di suatu tempat.',
      context: 'Keanekaragaman bunga dan ternak membuat desa Nusantara terasa hidup dan lestari.'
    },
    rewardXp: 32,
    rewardCoins: 22
  },
  {
    id: 'story_pelabuhan',
    chapter: 8,
    title: 'Mercusuar & Harapan dari Dermaga',
    regionId: 'harbor_town',
    regionName: 'Kota Pelabuhan',
    locationHint: 'Dekat dermaga timur Kota Pelabuhan',
    icon: '⚓',
    x: 44.5,
    z: -3.6,
    radius: 3.1,
    excerpt: 'Bagaimana hasil olahan desa kecil menyeberang ke pulau lain.',
    bodyHtml: 'Setiap senja, lampu <mark data-vocab="mercusuar">mercusuar</mark> menyala untuk memandu kapal pengangkut bahan makanan. Keju Nusantara, selai buah, dan benang wol dari lembah kita kini dikenal banyak kota karena selalu dikirim dalam kemasan bersih dan berlabel lengkap.',
    vocab: {
      word: 'mercusuar',
      meaning: 'Menara tinggi berlampu terang di tepi laut sebagai penunjuk arah bagi kapal.',
      context: 'Cahaya mercusuar Kota Pelabuhan membantu kapal dagang bersandar dengan aman saat malam.'
    },
    rewardXp: 35,
    rewardCoins: 25
  }
];

export const STORY_MAP = Object.fromEntries(STORY_CHAPTERS.map((s) => [s.id, s]));

export const PROBLEM_SCENARIOS = [
  {
    id: 'prob_bebek_haus',
    minLevel: 1,
    tierLabel: 'Dasar (Lv.1)',
    icon: '🦆',
    title: 'Bebek Tampak Gelisah di Siang Terik',
    context: 'Cuaca siang hari sangat panas dan kering. Kamu memeriksa kandang bebek sambil membaca tiga catatan singkat berikut:',
    clues: [
      'Palung air di sudut kandang bebek sudah hampir kosong sejak pagi.',
      'Di dekat pagar luar ada genangan air selokan keruh berbau sabun.',
      'Di gudang tersedia ember tertutup berisi <mark data-vocab="air jernih">air jernih</mark> dari sumur.'
    ],
    question: 'Langkah mana yang paling tepat untuk menyelamatkan kenyamanan dan kesehatan bebek?',
    vocab: {
      word: 'air jernih',
      meaning: 'Air bersih tidak berwarna, tidak berbau, dan bebas dari busa maupun kotoran.',
      context: 'Air jernih wajib tersedia setiap hari agar bebek bisa minum dan membersihkan paruh.'
    },
    choices: [
      {
        text: 'Mengganti isi palung dengan air sumur jernih dari ember tertutup dan memastikan tempat berteduh terbuka.',
        isBest: true,
        feedback: 'Keputusan sangat tepat! Air bersih dari ember tertutup aman diminum dan menurunkan suhu tubuh bebek.',
        xp: 35,
        coins: 22,
        items: { air_sumur: 1, kangkung_air: 1 }
      },
      {
        text: 'Mengarahkan bebek minum di genangan air selokan agar cepat selesai.',
        isBest: false,
        feedback: 'Hati-hati! Catatan menyebut air selokan keruh dan berbau sabun sehingga bisa meracuni bebek.',
        xp: 8,
        coins: 5
      },
      {
        text: 'Menunggu sampai sore baru mengisi air agar tidak capek berjalan.',
        isBest: false,
        feedback: 'Menunda air minum saat cuaca panas bisa membuat unggas dehidrasi dan stres.',
        xp: 10,
        coins: 6
      }
    ]
  },
  {
    id: 'prob_gandum_lambat',
    minLevel: 1,
    tierLabel: 'Dasar (Lv.1)',
    icon: '🌾',
    title: 'Gandum Tumbuh Lambat di Petak Barat',
    context: 'Pak Budi meminta bantuanmu membaca keadaan petak lahan #2 yang pertumbuhannya tertinggal:',
    clues: [
      'Layar status petak menunjukkan ikon tanah kering dan kelembapan sangat rendah.',
      'Di sela tunas gandum mulai muncul beberapa <mark data-vocab="gulma">gulma</mark> liar.',
      'Di tasmu tersedia satu kantong pupuk organik dari hasil kandang kerbau.'
    ],
    question: 'Tindakan berurutan mana yang paling masuk akal berdasarkan petunjuk di atas?',
    vocab: {
      word: 'gulma',
      meaning: 'Tumbuhan liar pengganggu yang berebut air dan unsur hara dengan tanaman utama.',
      context: 'Membersihkan gulma membantu gandum dan wortel tumbuh jauh lebih cepat.'
    },
    choices: [
      {
        text: 'Siram petak hingga lembap, bersihkan gulma liar, lalu beri pupuk organik secukupnya.',
        isBest: true,
        feedback: 'Cerdas! Kelembapan pulih, gulma tidak lagi berebut gizi, dan pupuk organik mempercepat panen.',
        xp: 35,
        coins: 24,
        items: { benih_gandum: 1 }
      },
      {
        text: 'Membiarkan gulma tumbuh tinggi supaya gandum tidak kepanasan.',
        isBest: false,
        feedback: 'Gulma justru menyerap air dan nutrisi yang sangat dibutuhkan oleh tunas gandum.',
        xp: 8,
        coins: 5
      },
      {
        text: 'Mencabut semua tunas gandum lalu membuangnya ke sungai.',
        isBest: false,
        feedback: 'Tunas gandum masih sehat; yang dibutuhkan adalah air, pembersihan gulma, dan pupuk.',
        xp: 6,
        coins: 4
      }
    ]
  },
  {
    id: 'prob_sapi_stres',
    minLevel: 2,
    tierLabel: 'Menengah (Lv.2)',
    icon: '🐄',
    title: 'Produksi Susu Melati Menurun',
    context: 'Melati si sapi perah masih mau makan sedikit, tetapi tidak menghasilkan susu secepat biasanya. Periksa petunjuk di sekitar kandang:',
    clues: [
      'Dua hari terakhir hujan lebat membuat lantai kandang agak kotor dan lembap.',
      'Tingkat <mark data-vocab="kenyamanan">kenyamanan</mark> dan kebersihan Melati turun di bawah 50%.',
      'Anak-anak sempat bermain terlalu berisik di dekat pagar sapi.'
    ],
    question: 'Apa solusi menyeluruh paling efektif untuk memulihkan Melati?',
    vocab: {
      word: 'kenyamanan',
      meaning: 'Perasaan tenang, bersih, dan aman yang dirasakan ternak di lingkungan kandangnya.',
      context: 'Kenyamanan sapi perah sangat berpengaruh pada kelancaran produksi susu murni.'
    },
    choices: [
      {
        text: 'Membersihkan kandang serta menyikat Melati, menyapa dengan suara lembut, dan memberi rumput gajah segar.',
        isBest: true,
        feedback: 'Analisis mantap! Kamu menangani faktor kebersihan sekaligus ketenangan suasana kandang.',
        xp: 42,
        coins: 30,
        items: { rumput_gajah: 2 }
      },
      {
        text: 'Memberi pakan dua kali lipat tanpa membersihkan lantai kandang yang lembap.',
        isBest: false,
        feedback: 'Masalah utama Melati adalah kebersihan dan rasa tenang, bukan semata porsi makan.',
        xp: 10,
        coins: 6
      },
      {
        text: 'Memaksa Melati segera diperah sambil berteriak agar cepat selesai.',
        isBest: false,
        feedback: 'Suara keras justru menurunkan rasa aman sapi sehingga produksi susu makin tersendat.',
        xp: 6,
        coins: 4
      }
    ]
  },
  {
    id: 'prob_olahan_pasar',
    minLevel: 2,
    tierLabel: 'Menengah (Lv.2)',
    icon: '🧀',
    title: 'Strategi Menjual Hasil Panen Minggu Ini',
    context: 'Kamu sedang menabung koin untuk membuka wilayah Danau Biru atau meningkatkan kandang. Ibu Ratna mengirim tiga catatan harga:',
    clues: [
      'Susu Murni mentah bernilai 40 koin di Lembah Hijau.',
      'Mengolah 1 Susu di Rumah Olah menjadi Keju Nusantara bernilai dasar 78 koin.',
      'Di Pasar Cerah ada bonus <mark data-vocab="margin">margin</mark> +15% untuk semua hasil dan olahan.'
    ],
    question: 'Jika waktu pengolahan cukup, rencana mana yang menghasilkan koin paling optimal?',
    vocab: {
      word: 'margin',
      meaning: 'Selisih keuntungan antara biaya/nilai awal bahan dan harga jual setelah diolah atau dipasarkan tepat.',
      context: 'Menjual keju di Pasar Cerah memberi margin keuntungan lebih tinggi daripada menjual susu mentah.'
    },
    choices: [
      {
        text: 'Mengolah susu menjadi Keju Nusantara di Rumah Olah, lalu menjualnya di Pasar Cerah (+15%).',
        isBest: true,
        feedback: 'Tepat sekali! Menggabungkan nilai tambah pengolahan dengan bonus wilayah memaksimalkan tabungan koin.',
        xp: 44,
        coins: 34,
        items: { susu_murni: 1 }
      },
      {
        text: 'Menjual semua susu mentah langsung di dekat kandang dengan harga biasa.',
        isBest: false,
        feedback: 'Boleh saja saat terburu-buru, tetapi keuntungannya jauh lebih kecil dibanding mengolahnya dulu.',
        xp: 14,
        coins: 10
      },
      {
        text: 'Menyimpan susu terus-menerus sampai tidak pernah dipakai atau dijual.',
        isBest: false,
        feedback: 'Tanpa perputaran hasil panen, koin untuk membuka wilayah dan merawat kandang tidak bertambah.',
        xp: 8,
        coins: 6
      }
    ]
  },
  {
    id: 'prob_wabah_jamur',
    minLevel: 3,
    tierLabel: 'Lanjutan (Lv.3)',
    icon: '🧪',
    title: 'Menelusuri Dugaan Pakan Berjamur',
    context: 'Setelah hujan berhari-hari, salah satu ayam terlihat lesu. Kamu menemukan tiga petunjuk di gudang pakan:',
    clues: [
      'Atap gudang sudut utara bocor sedikit sehingga satu karung jagung terasa lembap.',
      'Terdapat bercak kehijauan dan bau apek yang mengarah pada <mark data-vocab="kontaminasi">kontaminasi</mark> jamur.',
      'Karung jagung lain disimpan di rak tinggi tertutup dan masih kering beraroma harum.'
    ],
    question: 'Langkah penyelamatan dan pencegahan jangka panjang mana yang paling lengkap?',
    vocab: {
      word: 'kontaminasi',
      meaning: 'Tercemarnya pakan, air, atau alat oleh kotoran, jamur, maupun zat berbahaya.',
      context: 'Memisahkan karung basah mencegah kontaminasi menyebar ke pakan sehat lainnya.'
    },
    choices: [
      {
        text: 'Pisahkan ayam lesu dan siapkan penawar bila perlu, singkirkan karung lembap, lalu pindahkan stok kering menjauhi kebocoran.',
        isBest: true,
        feedback: 'Luar biasa teliti! Kamu melindungi hewan yang sakit sekaligus mencegah kasus serupa terulang.',
        xp: 52,
        coins: 40,
        items: { penawar_racun: 1, jagung_pipil: 1 }
      },
      {
        text: 'Mencampur karung basah dengan karung kering agar bercak hijaunya tidak terlalu kelihatan.',
        isBest: false,
        feedback: 'Sangat berbahaya! Jamur dan racunnya justru menular ke seluruh stok pakan kering.',
        xp: 6,
        coins: 4
      },
      {
        text: 'Hanya memberi air minum tambahan tanpa membuang karung jagung yang lembap.',
        isBest: false,
        feedback: 'Selama sumber kontaminasi tidak disingkirkan, ternak tetap berisiko makan pakan berjamur.',
        xp: 12,
        coins: 8
      }
    ]
  },
  {
    id: 'prob_cuaca_ekstrem',
    minLevel: 3,
    tierLabel: 'Lanjutan (Lv.3)',
    icon: '⛈️',
    title: 'Menghadapi Perubahan Musim & Hujan Deras',
    context: 'Papan cuaca Desa Kecil memperingatkan peralihan ke musim dingin dan hujan deras akhir pekan ini:',
    clues: [
      'Tanaman di lahan terbuka otomatis terairi saat hujan, tetapi pertumbuhan musim dingin sedikit lebih lambat.',
      'Ternak membutuhkan tempat teduh, air bersih terpisah dari selokan, dan stok pakan kering cukup.',
      'Di Kota Pelabuhan, harga barang olahan memiliki <mark data-vocab="prioritas">prioritas</mark> permintaan tinggi (+25%).'
    ],
    question: 'Rencana kerja Peternak mana yang paling siap menghadapi perubahan musim tersebut?',
    vocab: {
      word: 'prioritas',
      meaning: 'Hal yang didahulukan karena paling penting dan mendesak.',
      context: 'Keselamatan ternak dan stok pakan kering selalu menjadi prioritas saat cuaca berubah.'
    },
    choices: [
      {
        text: 'Amankan stok pakan kering & tingkatkan kandang, biarkan hujan mengairi lahan, lalu olah stok hasil untuk dijual saat aman.',
        isBest: true,
        feedback: 'Strategi matang! Kamu menyatukan perawatan ternak, penghematan waktu saat hujan, dan kesiapan ekonomi.',
        xp: 55,
        coins: 42,
        items: { vitamin_ternak: 1, dedak_segar: 1 }
      },
      {
        text: 'Menyiram lahan berkali-kali di tengah hujan deras sambil membiarkan gudang pakan terbuka.',
        isBest: false,
        feedback: 'Air hujan sudah mengairi lahan otomatis; membiarkan gudang terbuka malah merusak pakan kering.',
        xp: 10,
        coins: 6
      },
      {
        text: 'Mengabaikan persiapan pakan kering karena berharap hujan berhenti sendiri.',
        isBest: false,
        feedback: 'Perubahan musim perlu diantisipasi lebih awal supaya ternak tetap aman dan hangat.',
        xp: 10,
        coins: 6
      }
    ]
  }
];

export const PROBLEM_MAP = Object.fromEntries(PROBLEM_SCENARIOS.map((p) => [p.id, p]));



