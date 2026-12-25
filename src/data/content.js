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
    badge: '🌱',
    description: 'Belajar mengenali sinyal lapar, haus, dan bahasa tubuh dasar Ayam, Sapi, serta Kerbau.'
  },
  {
    level: 2,
    xpRequired: 120,
    title: 'Peternak Teliti',
    psychStage: 'Tahap Ketelitian & Literasi Dasar',
    badge: '📖',
    description: 'Membaca label pakan dan aturan obat dengan saksama untuk mencegah keracunan ternak.'
  },
  {
    level: 3,
    xpRequired: 280,
    title: 'Peternak Empatis',
    psychStage: 'Tahap Empati & Komunikasi',
    badge: '💚',
    description: 'Memahami emosi ternak saat stres, menyimak nasihat dokter hewan, dan merawat dengan lembut.'
  },
  {
    level: 4,
    xpRequired: 480,
    title: 'Peternak Bijaksana',
    psychStage: 'Tahap Pengambilan Keputusan Kritis',
    badge: '🧠',
    description: 'Tenang saat kondisi darurat, mampu menganalisis penyebab keracunan, dan memilih solusi tepat.'
  },
  {
    level: 5,
    xpRequired: 740,
    title: 'Maestro Peternak Nusantara',
    psychStage: 'Tahap Kematangan Psikologi & Literasi Tinggi',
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
  { id: 'benang_wol', name: 'Benang Wol', icon: '🧵', sellPrice: 70, category: 'olahan' }
];

export const PRODUCT_MAP = Object.fromEntries(FARM_PRODUCTS.map((p) => [p.id, p]));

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

