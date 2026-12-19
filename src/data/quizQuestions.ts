export type QuizCategory = 'Donghua' | 'Anime' | 'Karakter' | 'Jurus & Kultivasi';

export interface QuizQuestion {
  id: number;
  category: QuizCategory;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const QUIZ_CATEGORIES: Array<'Semua' | QuizCategory> = [
  'Semua',
  'Donghua',
  'Anime',
  'Karakter',
  'Jurus & Kultivasi',
];

export const TRIVIA_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    category: 'Donghua',
    question: 'Siapakah nama tokoh utama dalam donghua legendaris "Renegade Immortal" (Xian Ni)?',
    options: ['Han Li', 'Wang Lin', 'Bai Xiaochun', 'Meng Hao'],
    correctIndex: 1,
    explanation: 'Wang Lin adalah protagonis utama yang gigih menempuh jalan kultivasi menentang langit di Renegade Immortal.',
  },
  {
    id: 2,
    category: 'Anime',
    question: 'Apa sistem kekuatan utama yang digunakan bajak laut tingkat tinggi di dunia "One Piece"?',
    options: ['Haki & Buah Iblis', 'Qi Kultivasi', 'Chakra & Ninjutsu', 'Nen & Zetsu'],
    correctIndex: 0,
    explanation: 'One Piece terkenal dengan kekuatan Buah Iblis serta tiga jenis Haki (Armament, Observation, Conqueror).',
  },
  {
    id: 3,
    category: 'Donghua',
    question: 'Dalam "Tales of Herding Gods", di mana Qin Mu dibesarkan sejak kecil?',
    options: ['Keluarga Kerajaan', 'Desa Orang Tua (Great Ruins)', 'Sekte Pedang Langit', 'Klan Naga'],
    correctIndex: 1,
    explanation: 'Qin Mu dibesarkan oleh sembilan tetua sakti di Desa Besar (Village of Disabled Elders) wilayah Great Ruins.',
  },
  {
    id: 4,
    category: 'Karakter',
    question: 'Siapakah protagonis dari "Battle Through the Heavens" (BTTH)?',
    options: ['Tang San', 'Xiao Yan', 'Shi Hao', 'Lin Dong'],
    correctIndex: 1,
    explanation: 'Xiao Yan memulai perjalanan kultivasinya kembali setelah dibantu roh guru Yao Lao dan api surgawi.',
  },
  {
    id: 5,
    category: 'Anime',
    question: 'Siapakah nama kapten Regu Pengintai (Survey Corps) ke-13 dalam "Attack on Titan"?',
    options: ['Levi Ackerman', 'Erwin Smith', 'Hange Zoe', 'Keith Shadis'],
    correctIndex: 1,
    explanation: 'Erwin Smith memimpin Survey Corps ke-13 dengan strategi berani sebelum diteruskan oleh Hange Zoe.',
  },
  {
    id: 6,
    category: 'Karakter',
    question: 'Dalam "Perfect World", apa nama panggilan masa kecil protagonis Shi Hao?',
    options: ['Xiao Yan', 'Xiao Budian (Si Mungil)', 'Wang Lin', 'Luo Feng'],
    correctIndex: 1,
    explanation: 'Shi Hao dijuluki Xiao Budian oleh penduduk Desa Batu (Stone Village) karena tubuhnya yang mungil namun luar biasa kuat.',
  },
  {
    id: 7,
    category: 'Jurus & Kultivasi',
    question: 'Apa nama teknik kutukan terkenal milik Satoru Gojo di "Jujutsu Kaisen"?',
    options: ['Malevolent Shrine', 'Limitless & Six Eyes', 'Idle Transfiguration', 'Chimera Shadow Garden'],
    correctIndex: 1,
    explanation: 'Gojo mewarisi kombinasi langka Limitless dan Six Eyes yang membuatnya mengendalikan ruang pada tingkat atom.',
  },
  {
    id: 8,
    category: 'Jurus & Kultivasi',
    question: 'Senjata tersembunyi legendaris apa yang menjadi ciri khas Tang San di "Soul Land"?',
    options: ['Pedang Langit', 'Lotus Kemarahan Buddha', 'Tombak Naga', 'Cincin Jiwa'],
    correctIndex: 1,
    explanation: 'Tang San membawa ilmu Sekte Tang termasuk senjata tersembunyi Lotus Kemarahan Buddha ke Benua Douluo.',
  },
  {
    id: 9,
    category: 'Donghua',
    question: 'Dalam "A Record of a Mortal\'s Journey to Immortality", benda misterius apa yang membantu Han Li menanam obat?',
    options: ['Botol Hijau Kecil', 'Cincin Naga', 'Bola Kristal', 'Gelas Giok'],
    correctIndex: 0,
    explanation: 'Botol hijau kecil misterius milik Han Li dapat mempercepat pertumbuhan tanaman obat spiritual secara drastis.',
  },
  {
    id: 10,
    category: 'Anime',
    question: 'Siapakah nama pemburu bayangan yang menjadi protagonis utama dalam "Solo Leveling"?',
    options: ['Baek Yoonho', 'Sung Jinwoo', 'Choi Jong-In', 'Cha Hae-In'],
    correctIndex: 1,
    explanation: 'Sung Jinwoo bangkit dari hunter peringkat E terlemah menjadi Shadow Monarch setelah selamat dari Double Dungeon.',
  },
  {
    id: 11,
    category: 'Jurus & Kultivasi',
    question: 'Apa nama teknik pernapasan awal yang dikuasai Tanjiro Kamado dalam "Demon Slayer"?',
    options: ['Pernapasan Petir', 'Pernapasan Air', 'Pernapasan Angin', 'Pernapasan Batu'],
    correctIndex: 1,
    explanation: 'Tanjiro mempelajari Pernapasan Air dari Sakonji Urokodaki sebelum membangkitkan tarian Hinokami Kagura.',
  },
  {
    id: 12,
    category: 'Karakter',
    question: 'Di "Swallowed Star", siapakah tokoh utama bumi yang memulai perjalanan dari pejuang melawan monster?',
    options: ['Luo Feng', 'Ye Fan', 'Chen Ping\'an', 'Ji Ning'],
    correctIndex: 0,
    explanation: 'Luo Feng adalah pejuang spiritual dari Bumi yang kemudian melangkah menuju peradaban antarbintang di Swallowed Star.',
  },
  {
    id: 13,
    category: 'Donghua',
    question: 'Dalam "Throne of Seal" (Shen Yin Wangzuo), ksatria jenis apakah Long Haochen?',
    options: ['Ksatria Pemburu', 'Ksatria Retribusi & Pelindung (Anak Cahaya)', 'Penyihir Api', 'Pendeta Angin'],
    correctIndex: 1,
    explanation: 'Long Haochen memiliki energi cahaya bawaan tinggi sebagai Putra Cahaya di Kuil Ksatria.',
  },
  {
    id: 14,
    category: 'Anime',
    question: 'Berapa tahun sekali penyihir kelas satu dapat mengikuti ujian khusus di dunia "Frieren"?',
    options: ['1 tahun sekali', '3 tahun sekali', '5 tahun sekali', '10 tahun sekali'],
    correctIndex: 1,
    explanation: 'Ujian Penyihir Kelas Satu diadakan setiap tiga tahun sekali di kota Äußerst.',
  },
  {
    id: 15,
    category: 'Jurus & Kultivasi',
    question: 'Dalam "Battle Through the Heavens", jenis api apa yang disebut memiliki peringkat legendaris di dunia?',
    options: ['Api Bintang', 'Api Surgawi (Heavenly Flame)', 'Api Hutan', 'Api Bulan'],
    correctIndex: 1,
    explanation: 'Xiao Yan berburu dan menggabungkan berbagai Heavenly Flame untuk memperkuat teknik kultivasi Mantra Api.',
  },
  {
    id: 16,
    category: 'Karakter',
    question: 'Siapakah rival utama Naruto Uzumaki sekaligus sahabat seperjuangannya di Tim 7?',
    options: ['Gaara', 'Sasuke Uchiha', 'Neji Hyuga', 'Rock Lee'],
    correctIndex: 1,
    explanation: 'Sasuke Uchiha merupakan anggota terakhir klan Uchiha yang menjadi rival abadi sekaligus sahabat Naruto.',
  },
];
