// AUTO-GENERATED FREE ANIME GIF STICKERS CATALOG
// Combined from acceptable-anime-gifs registry + Gifukai API action mappings

export type AnimeGifCategoryId =
  | 'all'
  | 'happy'
  | 'sad'
  | 'hug'
  | 'shock'
  | 'angry'
  | 'sleep';

export interface AnimeGifStickerItem {
  id: string;
  anime: string;
  characters: string[];
  sentiments: string[];
  category: Exclude<AnimeGifCategoryId, 'all'>;
  url: string;
  source?: 'archive' | 'gifukai';
}

export const ANIME_GIF_CATEGORIES: Array<{
  id: AnimeGifCategoryId;
  label: string;
}> = [
  { id: 'all', label: 'Semua' },
  { id: 'happy', label: 'Happy/Ketawa' },
  { id: 'sad', label: 'Sad/Nangis' },
  { id: 'hug', label: 'Hug/Pat' },
  { id: 'shock', label: 'Shock/Kaget' },
  { id: 'angry', label: 'Angry/Marah' },
  { id: 'sleep', label: 'Sleep/Santai' },
];

export const GIFUKAI_ACTION_TO_CATEGORY: Record<string, Exclude<AnimeGifCategoryId, 'all'>> = {
  happy: 'happy',
  smile: 'happy',
  laugh: 'happy',
  dance: 'happy',
  cheer: 'happy',
  clap: 'happy',
  wink: 'happy',
  wave: 'happy',
  cry: 'sad',
  sad: 'sad',
  pout: 'sad',
  facepalm: 'sad',
  hug: 'hug',
  pat: 'hug',
  kiss: 'hug',
  cuddle: 'hug',
  boop: 'hug',
  handhold: 'hug',
  blush: 'hug',
  shock: 'shock',
  surprised: 'shock',
  panic: 'shock',
  stare: 'shock',
  slap: 'angry',
  punch: 'angry',
  kick: 'angry',
  bite: 'angry',
  angry: 'angry',
  bonk: 'angry',
  sleep: 'sleep',
  sleepy: 'sleep',
  yawn: 'sleep',
  sip: 'sleep',
  eat: 'sleep',
  nom: 'sleep',
  comfy: 'sleep',
};

export const GIF_STICKER_PREFIX = 'gif:';

export function encodeGifStickerValue(url: string): string {
  const clean = String(url || '').trim();
  if (!clean) return '';
  return clean.startsWith(GIF_STICKER_PREFIX) ? clean : `${GIF_STICKER_PREFIX}${clean}`;
}

export function isGifStickerValue(raw?: string): boolean {
  const val = String(raw || '').trim();
  if (!val) return false;
  if (val.startsWith(GIF_STICKER_PREFIX)) {
    const u = val.slice(GIF_STICKER_PREFIX.length).trim();
    return /^https:\/\//i.test(u);
  }
  return /^https:\/\//i.test(val);
}

export function extractGifStickerUrl(raw?: string): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (val.startsWith(GIF_STICKER_PREFIX)) {
    return val.slice(GIF_STICKER_PREFIX.length).trim();
  }
  if (/^https:\/\//i.test(val)) return val;
  return '';
}

export const ANIME_GIF_STICKERS: AnimeGifStickerItem[] = [
  {
    "id": "10165_Nichijou-0001",
    "anime": "Nichijou",
    "characters": [
      "Hakase Shinonome",
      "Sakamoto"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://media1.tenor.com/images/ca6180262fb95f373e2808f75effecb1/tenor.gif?itemid=5631139"
  },
  {
    "id": "10165_Nichijou-0002",
    "anime": "Nichijou",
    "characters": [
      "Yuuko Aioi",
      "Mother Aioi"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://thumbs.gfycat.com/AllValuableJuliabutterfly-size_restricted.gif"
  },
  {
    "id": "10165_Nichijou-0003",
    "anime": "Nichijou",
    "characters": [
      "Nano Shinonome",
      "Hakase Shinonome",
      "Sakamoto"
    ],
    "sentiments": [
      "love"
    ],
    "category": "hug",
    "url": "https://i.gifer.com/QhdQ.gif"
  },
  {
    "id": "10165_Nichijou-0004",
    "anime": "Nichijou",
    "characters": [
      "Yuuko Aioi"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://data.whicdn.com/images/246943076/original.gif"
  },
  {
    "id": "10165_Nichijou-0005",
    "anime": "Nichijou",
    "characters": [
      "Yuuko Aioi",
      "Mai Minakami",
      "Mio Naganohara"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://24.media.tumblr.com/a4f4c72048838edb3a01176dbd373285/tumblr_mkhe65E8if1r8tyjfo1_500.gif"
  },
  {
    "id": "10165_Nichijou-0006",
    "anime": "Nichijou",
    "characters": [
      "Yuuko Aioi"
    ],
    "sentiments": [
      "bored"
    ],
    "category": "sleep",
    "url": "https://i.pinimg.com/originals/43/a7/a4/43a7a4a7f681bc92671bad2b7bcdf21f.gif"
  },
  {
    "id": "10165_Nichijou-0007",
    "anime": "Nichijou",
    "characters": [
      "Yuuko Aioi"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://image.myanimelist.net/ui/sefOExMnsDEhRAOFE2OLRfRw-X5yTWsrWkFiUf6zHQUXLINoSQoMrmRFYuB5FA5vf4L93xWKuGx2yN8uJo_QYw"
  },
  {
    "id": "10165_Nichijou-0008",
    "anime": "Nichijou",
    "characters": [
      "Hakase Shinonome",
      "Sakamoto"
    ],
    "sentiments": [
      "shock"
    ],
    "category": "shock",
    "url": "https://66.media.tumblr.com/a04c45bcfcba78ebfdb314ece107d4f9/tumblr_nlimrubnk81r5xzspo1_500.gif"
  },
  {
    "id": "10165_Nichijou-0009",
    "anime": "Nichijou",
    "characters": [
      "Principal Shinonome"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://i.imgur.com/6rcwMdV.gif"
  },
  {
    "id": "10165_Nichijou-0010",
    "anime": "Nichijou",
    "characters": [
      "Principal Shinonome"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://i.imgur.com/hl3qSQw.gif"
  },
  {
    "id": "10165_Nichijou-0011",
    "anime": "Nichijou",
    "characters": [
      "Mio Naganohara"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://25.media.tumblr.com/tumblr_m6r2fnOPGO1qzvtljo1_500.gif"
  },
  {
    "id": "10165_Nichijou-0012",
    "anime": "Nichijou",
    "characters": [
      "Yuuko Aioi"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://66.media.tumblr.com/d2fe289d715e7f5bdaaab43044f46aae/tumblr_mgjpmthAs61r8cfqxo1_400.gif"
  },
  {
    "id": "10278_Idolmaster-0001",
    "anime": "The iDOLM@STER",
    "characters": [
      "Chihaya Kisaragi"
    ],
    "sentiments": [
      "singing"
    ],
    "category": "happy",
    "url": "https://c.tenor.com/J8WPgskXa78AAAAC/chihaya-kisaragi-chihaya.gif"
  },
  {
    "id": "10278_Idolmaster-0002",
    "anime": "The iDOLM@STER",
    "characters": [
      "Chihaya Kisaragi",
      "Haruka Amami"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://i.imgur.com/u7X6VbA.gif"
  },
  {
    "id": "10278_Idolmaster-0003",
    "anime": "The iDOLM@STER",
    "characters": [
      "Chihaya Kisaragi"
    ],
    "sentiments": [
      "crying"
    ],
    "category": "sad",
    "url": "https://archive.nyafuu.org/foolfuuka/boards/c/image/1372/09/1372099431769.gif"
  },
  {
    "id": "10278_Idolmaster-0004",
    "anime": "The iDOLM@STER",
    "characters": [
      "Yukiho Hagiwara"
    ],
    "sentiments": [
      "shock"
    ],
    "category": "shock",
    "url": "https://c.tenor.com/J-QMqbe3g10AAAAC/hagiwara-yukiho-idolmaster.gif"
  },
  {
    "id": "10278_Idolmaster-0005",
    "anime": "The iDOLM@STER",
    "characters": [
      "Iori Minase",
      "Yayoi Takatsuki"
    ],
    "sentiments": [
      "happy"
    ],
    "category": "happy",
    "url": "https://cdn43.picsart.com/167066076000202.gif"
  },
  {
    "id": "10278_Idolmaster-0006",
    "anime": "The iDOLM@STER",
    "characters": [
      "Chihaya Kisaragi"
    ],
    "sentiments": [
      "singing"
    ],
    "category": "happy",
    "url": "https://pa1.narvii.com/6256/78853027f092578f70c013114a47b1714c37b326_00.gif"
  },
  {
    "id": "10278_Idolmaster-0007",
    "anime": "The iDOLM@STER",
    "characters": [
      "Miki Hoshii"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://c.tenor.com/z2G0jerRJvYAAAAC/idolmaster-hoshii_miki.gif"
  },
  {
    "id": "10278_Idolmaster-0008",
    "anime": "The iDOLM@STER",
    "characters": [
      "Iori Minase"
    ],
    "sentiments": [],
    "category": "happy",
    "url": "https://animesher.com/orig/0/81/810/8108/animesher.com_gif-the-idolmster-girl-810850.gif"
  },
  {
    "id": "10278_Idolmaster-0009",
    "anime": "The iDOLM@STER",
    "characters": [
      "Ami Futami",
      "Mami Futami",
      "Hibiki Ganaha"
    ],
    "sentiments": [
      "singing"
    ],
    "category": "happy",
    "url": "https://c.tenor.com/yKSA1FNuwq0AAAAC/idol-master-singing.gif"
  },
  {
    "id": "10278_Idolmaster-0010",
    "anime": "The iDOLM@STER",
    "characters": [
      "Iori Minase",
      "Azusa Miura",
      "Ami Futami"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://i.kym-cdn.com/photos/images/original/001/104/986/18e.gif"
  },
  {
    "id": "10495_Yuru-Yuri-0001",
    "anime": "Yuru Yuri",
    "characters": [
      "Akari Akaza"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://imgur.com/uB35ORX.gif"
  },
  {
    "id": "10495_Yuru-Yuri-0002",
    "anime": "Yuru Yuri",
    "characters": [
      "Kyouko Toshinou"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://gifimage.net/wp-content/uploads/2017/11/eating-anime-gif-9.gif"
  },
  {
    "id": "10495_Yuru-Yuri-0003",
    "anime": "Yuru Yuri",
    "characters": [
      "Kyouko Toshinou"
    ],
    "sentiments": [
      "thumbs_up"
    ],
    "category": "happy",
    "url": "https://adventuresofclumsyrella.files.wordpress.com/2018/04/anime-thumbs-up-gif-25.gif?w=367"
  },
  {
    "id": "10495_Yuru-Yuri-0004",
    "anime": "Yuru Yuri",
    "characters": [
      "Kyouko Toshinou"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://media.tenor.com/images/c046536502567333819dc324c75e765d/tenor.gif"
  },
  {
    "id": "10495_Yuru-Yuri-0005",
    "anime": "Yuru Yuri",
    "characters": [
      "Akari Akaza",
      "Kyouko Toshinou"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://66.media.tumblr.com/a8ba6c71b3050f3c08446c953663f2b6/tumblr_oekibpb6ib1vveadmo1_400.gif"
  },
  {
    "id": "10495_Yuru-Yuri-0006",
    "anime": "Yuru Yuri",
    "characters": [
      "Akari Akaza"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://66.media.tumblr.com/7ade3edceb007ddcbc97444066e69269/tumblr_o85vjot4FM1vveadmo1_400.gif"
  },
  {
    "id": "10495_Yuru-Yuri-0007",
    "anime": "Yuru Yuri",
    "characters": [
      "Kyouko Toshinou",
      "Akari Akaza"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://image.myanimelist.net/ui/BQM6jEZ-UJLgGUuvrNkYUFk2Ae92E1tAeAfjk_pGLpKnHfWiikue5-m1fMe8_1TjRXlLKNwbrQTs1EfUN5ol3A"
  },
  {
    "id": "10711_Plastic-Neesan-0001",
    "anime": "Plastic Neesan",
    "characters": [
      "Iroe Genma",
      "Hazuki Okamoto"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://i.imgur.com/8pFCDrn.gif"
  },
  {
    "id": "11843_Danshi-Koukousei-no-Nichijou-0001",
    "anime": "Danshi Koukousei no Nichijou",
    "characters": [
      "Tadakuni's Little Sister"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://pa1.narvii.com/5626/aad3f0a8834d4f8aca24e93f57dadc7c708228ed_00.gif"
  },
  {
    "id": "11843_Danshi-Koukousei-no-Nichijou-0002",
    "anime": "Danshi Koukousei no Nichijou",
    "characters": [
      "Hidenori Tabata",
      "Yoshitake Tanaka",
      "Tadakuni"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://pa1.narvii.com/5774/e87420d9c9896a62d2baf1e8add4445287eea74f_00.gif"
  },
  {
    "id": "11843_Danshi-Koukousei-no-Nichijou-0003",
    "anime": "Danshi Koukousei no Nichijou",
    "characters": [
      "Hidenori Tabata",
      "Yoshitake Tanaka"
    ],
    "sentiments": [
      "shock"
    ],
    "category": "shock",
    "url": "https://d310a9hpolx59w.cloudfront.net/users/avatars/23769342/mktpl_large/Daily_Life_of_High_School_Boys_Icon.gif"
  },
  {
    "id": "11843_Danshi-Koukousei-no-Nichijou-0004",
    "anime": "Danshi Koukousei no Nichijou",
    "characters": [
      "Hidenori Tabata"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://i.pinimg.com/originals/2e/e3/04/2ee3045b39a44a299aba33c84ebd9a87.gif"
  },
  {
    "id": "12291_Acchi-Kochi-0001",
    "anime": "Acchi Kocchi (TV)",
    "characters": [
      "Tsumiki Miniwa",
      "Io Otonashi"
    ],
    "sentiments": [
      "eating",
      "love"
    ],
    "category": "hug",
    "url": "https://31.media.tumblr.com/b7bba9fdfb521e5fbd26a53c9092de43/tumblr_mruj12y6TL1r922azo1_500.gif"
  },
  {
    "id": "12291_Acchi-Kochi-0002",
    "anime": "Acchi Kocchi (TV)",
    "characters": [
      "Mayoi Katase",
      "Hime Haruno"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://lenarosaliefrances.files.wordpress.com/2014/08/pedobear_acchi_kocchi_584.gif"
  },
  {
    "id": "12815_Shirokuma-Cafe-0001",
    "anime": "Shirokuma Cafe",
    "characters": [
      "Panda"
    ],
    "sentiments": [
      "bored"
    ],
    "category": "sleep",
    "url": "https://data.whicdn.com/images/191120579/original.gif"
  },
  {
    "id": "12815_Shirokuma-Cafe-0002",
    "anime": "Shirokuma Cafe",
    "characters": [
      "Shirokuma",
      "Panda",
      "Penguin",
      "Grizzly"
    ],
    "sentiments": [
      "eating",
      "bored"
    ],
    "category": "sleep",
    "url": "https://38.media.tumblr.com/543fc4f39fd25035ea8dd9fcae4de0bc/tumblr_n57l6qso421rb2cnyo1_500.gif"
  },
  {
    "id": "12815_Shirokuma-Cafe-0003",
    "anime": "Shirokuma Cafe",
    "characters": [
      "Panda"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://i.imgur.com/jJZoCQw.gif"
  },
  {
    "id": "12815_Shirokuma-Cafe-0004",
    "anime": "Shirokuma Cafe",
    "characters": [
      "Panda",
      "Panda Mama"
    ],
    "sentiments": [
      "relaxed"
    ],
    "category": "sleep",
    "url": "https://welcometobridgetown.files.wordpress.com/2018/10/polar-bear-cafe-relaxing.gif"
  },
  {
    "id": "14741_Chuunibyou-demo-Koi-ga-Shitai-0001",
    "anime": "Chuunibyou demo Koi ga Shitai!",
    "characters": [
      "Rikka Takanashi"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://i.pinimg.com/originals/24/04/c9/2404c907f1daaa77a07eb8ca97554ecd.gif"
  },
  {
    "id": "14741_Chuunibyou-demo-Koi-ga-Shitai-0002",
    "anime": "Chuunibyou demo Koi ga Shitai!",
    "characters": [
      "Rikka Takanashi",
      "Yuuta Togashi"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://emmaslaysdragons.files.wordpress.com/2014/07/ihkmvnb5qiyry.gif"
  },
  {
    "id": "15911_Yuyushiki-0001",
    "anime": "Yuyushiki",
    "characters": [
      "Yukari Hinata"
    ],
    "sentiments": [
      "bored"
    ],
    "category": "sleep",
    "url": "https://mrwgifs.com/wp-content/uploads/2014/05/Bored-Girl-In-Yuyushiki-Anime-Playing-With-a-Computer-Screen.gif"
  },
  {
    "id": "16011_Toyko-Ravens-0001",
    "anime": "Tokyo Ravens",
    "characters": [
      "Harutora Tsuchimikado",
      "Kon"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://i.pinimg.com/originals/df/3e/20/df3e20a5bc34b3b125c991dd31c1c49b.gif"
  },
  {
    "id": "16011_Toyko-Ravens-0002",
    "anime": "Tokyo Ravens",
    "characters": [
      "Kon"
    ],
    "sentiments": [
      "shock"
    ],
    "category": "shock",
    "url": "https://33.media.tumblr.com/ce43754b2d0998ff3ff56edcc0003f1f/tumblr_nev0nwp4oU1thjidko7_500.gif"
  },
  {
    "id": "16353_Love-Lab-0001",
    "anime": "Love Lab",
    "characters": [
      "Natsuo Maki",
      "Riko Kurahashi"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://data.whicdn.com/images/272774695/original.gif"
  },
  {
    "id": "16353_Love-Lab-0002",
    "anime": "Love Lab",
    "characters": [
      "Natsuo Maki"
    ],
    "sentiments": [
      "excited"
    ],
    "category": "happy",
    "url": "https://media0.giphy.com/media/JXibbAa7ysN9K/source.gif"
  },
  {
    "id": "16353_Love-Lab-0003",
    "anime": "Love Lab",
    "characters": [
      "Riko Kurahashi"
    ],
    "sentiments": [
      "thumbs_up"
    ],
    "category": "happy",
    "url": "https://media1.tenor.com/images/f8539f656d2ed90be7cd3bbe95d263d2/tenor.gif?itemid=6015959"
  },
  {
    "id": "16417_Tamako-Market-0001",
    "anime": "Tamako Market",
    "characters": [
      "Anko Kitashirakawa"
    ],
    "sentiments": [
      "insult"
    ],
    "category": "angry",
    "url": "https://media.giphy.com/media/4QxQgWZHbeYwM/giphy.gif"
  },
  {
    "id": "16732_Kiniro-Mosaic-0001",
    "anime": "Kiniro Mosaic",
    "characters": [
      "Alice Cartelet",
      "Youko Inokuma"
    ],
    "sentiments": [
      "love"
    ],
    "category": "hug",
    "url": "https://gifimage.net/wp-content/uploads/2018/11/cute-anime-girl-hug-gif-3.gif"
  },
  {
    "id": "16732_Kiniro-Mosaic-0002",
    "anime": "Kiniro Mosaic",
    "characters": [
      "Alice Cartelet",
      "Karen Kujou"
    ],
    "sentiments": [
      "love"
    ],
    "category": "hug",
    "url": "https://media1.tenor.com/images/4ba5c04950f4a7dfc18646d372619212/tenor.gif?itemid=14566836"
  },
  {
    "id": "16742_WataMote-0001",
    "anime": "Watashi ga Motenai no wa Dou Kangaetemo Omaera ga Warui!",
    "characters": [
      "Tomoko Kuroki"
    ],
    "sentiments": [
      "shock"
    ],
    "category": "shock",
    "url": "https://media3.giphy.com/media/13lRBLnBpXXsS4/giphy.gif"
  },
  {
    "id": "17549_Non-Non-Biyori-0001",
    "anime": "Non Non Biyori",
    "characters": [
      "Renge Miyauchi",
      "Natsumi Koshigaya"
    ],
    "sentiments": [
      "shrug"
    ],
    "category": "sleep",
    "url": "https://i.imgur.com/7PbuClC.gif"
  },
  {
    "id": "17549_Non-Non-Biyori-0002",
    "anime": "Non Non Biyori",
    "characters": [
      "Renge Miyauchi",
      "Komari Koshigaya"
    ],
    "sentiments": [
      "celebrate"
    ],
    "category": "happy",
    "url": "https://steamuserimages-a.akamaihd.net/ugc/431571327805824751/01B63867EF98F0125905037E0A37F03A1E66D79D/"
  },
  {
    "id": "17549_Non-Non-Biyori-0003",
    "anime": "Non Non Biyori",
    "characters": [
      "Komari Koshigaya"
    ],
    "sentiments": [
      "crying"
    ],
    "category": "sad",
    "url": "https://66.media.tumblr.com/5c975b28495e8524499eeb9cf9297255/tumblr_p76z0heVxD1uhe17yo1_400.gif"
  },
  {
    "id": "17549_Non-Non-Biyori-0004",
    "anime": "Non Non Biyori",
    "characters": [
      "Renge Miyauchi",
      "Komari Koshigaya",
      "Natsumi Koshigaya",
      "Hotaru Ichijou"
    ],
    "sentiments": [
      "celebrate"
    ],
    "category": "happy",
    "url": "https://pa1.narvii.com/5899/5b011f85f812182106d555e1aed048621533826d_00.gif"
  },
  {
    "id": "18153_Kyoukai-no-Kanata-0001",
    "anime": "Kyoukai no Kanata",
    "characters": [
      "Mirai Kuriyama",
      "Akihito Kanbara",
      "Mitsuki Nase",
      "Hiroomi Nase"
    ],
    "sentiments": [
      "love",
      "attack"
    ],
    "category": "hug",
    "url": "https://i.imgur.com/Pcv65cs.gif"
  },
  {
    "id": "1887_Lucky-Star-0001",
    "anime": "Lucky☆Star",
    "characters": [
      "Konata Izumi"
    ],
    "sentiments": [
      "bored"
    ],
    "category": "sleep",
    "url": "https://media1.giphy.com/media/ASpfgIKxGtrHi/source.gif"
  },
  {
    "id": "1887_Lucky-Star-0002",
    "anime": "Lucky☆Star",
    "characters": [
      "Konata Izumi",
      "Kagami Hiiragi",
      "Tsukasa Hiiragi",
      "Miyuki Takara"
    ],
    "sentiments": [
      "thumbs_up"
    ],
    "category": "happy",
    "url": "https://i.gifer.com/XluS.gif"
  },
  {
    "id": "1887_Lucky-Star-0003",
    "anime": "Lucky☆Star",
    "characters": [
      "Konata Izumi"
    ],
    "sentiments": [
      "bored"
    ],
    "category": "sleep",
    "url": "https://i.imgur.com/y6IKiaR.gif"
  },
  {
    "id": "1887_Lucky-Star-0004",
    "anime": "Lucky☆Star",
    "characters": [
      "Konata Izumi",
      "Kagami Hiiragi"
    ],
    "sentiments": [
      "excited"
    ],
    "category": "happy",
    "url": "https://image.myanimelist.net/ui/ogNrt6xjoxcgp7z0v_1Zi-3E8I5D_8RPLRJHHGL-ZipC9ZYMpRCOsomye7nwr791F96QVa92InqnRSG_S0x6lWCoOdckkrVHFCZPJWVqv1k"
  },
  {
    "id": "1887_Lucky-Star-0005",
    "anime": "Lucky☆Star",
    "characters": [
      "Konata Izumi",
      "Patricia Martin"
    ],
    "sentiments": [
      "love"
    ],
    "category": "hug",
    "url": "https://i.kym-cdn.com/photos/images/original/000/790/805/efe.gif"
  },
  {
    "id": "1887_Lucky-Star-0006",
    "anime": "Lucky☆Star",
    "characters": [
      "Kagami Hiiragi",
      "Tsukasa Hiiragi",
      "Miyuki Takara",
      "Misao Kusakabe"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://steamuserimages-a.akamaihd.net/ugc/41975715024346550/0FBE41F49F6D3C59134D4D80D26BED7B095CB1F8/"
  },
  {
    "id": "1887_Lucky-Star-0007",
    "anime": "Lucky☆Star",
    "characters": [
      "Konata Izumi",
      "Kagami Hiiragi",
      "Tsukasa Hiiragi",
      "Miyuki Takara",
      "Misao Kusakabe",
      "Minami Iwasaki",
      "Yutaka Kobayakawa",
      "Misao Kusakabe",
      "Patricia Martin",
      "Ayano Minegishi"
    ],
    "sentiments": [
      "celebrate"
    ],
    "category": "happy",
    "url": "https://24.media.tumblr.com/cd80262a2cc28ad62ff56d656405cfd4/tumblr_mrkp9abGcZ1sq9yswo1_500.gif"
  },
  {
    "id": "1887_Lucky-Star-0008",
    "anime": "Lucky☆Star",
    "characters": [
      "Konata Izumi",
      "Tsukasa Hiiragi"
    ],
    "sentiments": [
      "thumbs_up"
    ],
    "category": "happy",
    "url": "https://c.tenor.com/yFDrE0-KetUAAAAC/lucky-star-thumbs-up.gif"
  },
  {
    "id": "1887_Lucky-Star-0009",
    "anime": "Lucky☆Star",
    "characters": [
      "Kagami Hiiragi"
    ],
    "sentiments": [
      "embarrassed"
    ],
    "category": "sad",
    "url": "https://c.tenor.com/o0hOvZOnBxkAAAAC/lucky-star-gifs-anime.gif"
  },
  {
    "id": "1887_Lucky-Star-0010",
    "anime": "Lucky☆Star",
    "characters": [
      "Konata Izumi",
      "Kagami Hiiragi",
      "Tsukasa Hiiragi",
      "Miyuki Takara"
    ],
    "sentiments": [
      "excited"
    ],
    "category": "happy",
    "url": "https://giffiles.alphacoders.com/209/209847.gif"
  },
  {
    "id": "199_Spirited-Away-0001",
    "anime": "Spirited Away",
    "characters": [
      "Kaonashi"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://66.media.tumblr.com/46d02caceed413e8d4a94dc6a397aedf/tumblr_ot6fzs9VFr1uxvvvzo1_400.gif"
  },
  {
    "id": "20507_Noragami-0001",
    "anime": "Noragami",
    "characters": [
      "Yato",
      "Yukine"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://media.giphy.com/media/xYy3O2fGTfflS/giphy.gif"
  },
  {
    "id": "20507_Noragami-0002",
    "anime": "Noragami",
    "characters": [
      "Yato"
    ],
    "sentiments": [
      "shock"
    ],
    "category": "shock",
    "url": "https://i.pinimg.com/originals/b2/1e/eb/b21eebc40e9fb6b52d08aaa60216bea3.gif"
  },
  {
    "id": "20541_Mikakunin-de-Shinkoukei-0001",
    "anime": "Mikakunin de Shinkoukei",
    "characters": [
      "Mashiro Mitsumine"
    ],
    "sentiments": [
      "dancing"
    ],
    "category": "happy",
    "url": "https://c.tenor.com/B-0yqZhzZMkAAAAC/dance-loli.gif"
  },
  {
    "id": "20541_Mikakunin-de-Shinkoukei-0002",
    "anime": "Mikakunin de Shinkoukei",
    "characters": [
      "Mashiro Mitsumine"
    ],
    "sentiments": [
      "shock"
    ],
    "category": "shock",
    "url": "https://i.gifer.com/9otw.gif"
  },
  {
    "id": "20541_Mikakunin-de-Shinkoukei-0003",
    "anime": "Mikakunin de Shinkoukei",
    "characters": [
      "Mashiro Mitsumine"
    ],
    "sentiments": [
      "happy"
    ],
    "category": "happy",
    "url": "https://i.pinimg.com/originals/55/16/e6/5516e69d2d158ec1806fa39cabd3f329.gif"
  },
  {
    "id": "20541_Mikakunin-de-Shinkoukei-0004",
    "anime": "Mikakunin de Shinkoukei",
    "characters": [
      "Mashiro Mitsumine",
      "Benio Yonomori"
    ],
    "sentiments": [
      "happy"
    ],
    "category": "happy",
    "url": "https://i.imgur.com/4Ya4jXI.gif"
  },
  {
    "id": "20541_Mikakunin-de-Shinkoukei-0005",
    "anime": "Mikakunin de Shinkoukei",
    "characters": [
      "Mashiro Mitsumine",
      "Hakuya Mitsumine",
      "Kobeni Yonomori"
    ],
    "sentiments": [
      "love"
    ],
    "category": "hug",
    "url": "https://animesher.com/orig/1/141/1412/14121/animesher.com_mikakunin-de-shinkoukei-gif-gifs-1412132.gif"
  },
  {
    "id": "20709_Sabage-bu-0001",
    "anime": "Sabage-bu",
    "characters": [
      "Momoka Sonokawa",
      "Urara Kasugano"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://pa1.narvii.com/6317/707f514d867dc90c943b1c8fcd22e7042cb62bfb_hq.gif"
  },
  {
    "id": "20709_Sabage-bu-0002",
    "anime": "Sabage-bu",
    "characters": [
      "Momoka Sonokawa",
      "Urara Kasugano",
      "Miou Ootori",
      "Kayo Goutokuji",
      "Maya Kyoudou"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://c.tenor.com/3ePr94NP3WYAAAAC/sabagebu-urara.gif"
  },
  {
    "id": "20709_Sabage-bu-0003",
    "anime": "Sabage-bu",
    "characters": [
      "Urara Kasugano",
      "Miou Ootori"
    ],
    "sentiments": [
      "shock"
    ],
    "category": "shock",
    "url": "https://c.tenor.com/s-llBUuflW8AAAAC/sabagebu-anime.gif"
  },
  {
    "id": "20709_Sabage-bu-0004",
    "anime": "Sabage-bu",
    "characters": [
      "Momoka Sonokawa",
      "Urara Kasugano"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://c.tenor.com/moYUm6Q6n34AAAAC/anime-sabagebu.gif"
  },
  {
    "id": "20709_Sabage-bu-0005",
    "anime": "Sabage-bu",
    "characters": [
      "Momoka Sonokawa",
      "Urara Kasugano",
      "Miou Ootori",
      "Kayo Goutokuji",
      "Maya Kyoudou"
    ],
    "sentiments": [],
    "category": "happy",
    "url": "https://i.imgur.com/HW1Aa9m.gif"
  },
  {
    "id": "20709_Sabage-bu-0006",
    "anime": "Sabage-bu",
    "characters": [
      "Kazue Sonokawa"
    ],
    "sentiments": [
      "shock"
    ],
    "category": "shock",
    "url": "https://i.imgur.com/xDGZnNK.gif"
  },
  {
    "id": "21273_GochiUsa-0001",
    "anime": "Gochuumon wa Usagi Desu ka?",
    "characters": [
      "Kokoa Hoto",
      "Sharo Kirima",
      "Chiya Ujimatsu"
    ],
    "sentiments": [
      "celebrate"
    ],
    "category": "happy",
    "url": "https://49.media.tumblr.com/d304a627de8199be92f8aeded8ffc91d/tumblr_nxmitgfJTY1rmf97co1_500.gif"
  },
  {
    "id": "21273_GochiUsa-0002",
    "anime": "Gochuumon wa Usagi Desu ka?",
    "characters": [
      "Chino Kafuu",
      "Kokoa Hoto"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://cdn48.picsart.com/173622129002202.gif"
  },
  {
    "id": "21273_GochiUsa-0003",
    "anime": "Gochuumon wa Usagi Desu ka?",
    "characters": [
      "Chino Kafuu"
    ],
    "sentiments": [],
    "category": "happy",
    "url": "https://i.pinimg.com/originals/ba/b3/9d/bab39de2e95b92fe1245835c34fbdd9f.gif"
  },
  {
    "id": "21273_GochiUsa-0004",
    "anime": "Gochuumon wa Usagi Desu ka?",
    "characters": [
      "Kokoa Hoto"
    ],
    "sentiments": [
      "excited"
    ],
    "category": "happy",
    "url": "https://media1.tenor.com/images/eb9f10615cf0965df45cacfef9fe88e6/tenor.gif?itemid=16351028"
  },
  {
    "id": "21273_GochiUsa-0005",
    "anime": "Gochuumon wa Usagi Desu ka?",
    "characters": [
      "Sharo Kirima"
    ],
    "sentiments": [
      "love"
    ],
    "category": "hug",
    "url": "https://giffiles.alphacoders.com/184/184289.gif"
  },
  {
    "id": "21273_GochiUsa-0006",
    "anime": "Gochuumon wa Usagi Desu ka?",
    "characters": [
      "Megumi Natsu"
    ],
    "sentiments": [
      "embarrassed"
    ],
    "category": "sad",
    "url": "https://image.myanimelist.net/ui/G-Sm6d0qIwQxUGHIp-m2WE-1TOHhknOmfeDDnovw1Bl_44FetLFCOkFIDXxLLQCvm0gYKqvOcuxyYXhaM9t5kzGnDtYhFeELAOeK2HCYT6aeNxAxJNUEeiur2_xac0PA"
  },
  {
    "id": "21273_GochiUsa-0007",
    "anime": "Gochuumon wa Usagi Desu ka?",
    "characters": [
      "Chino Kafuu",
      "Megumi Natsu",
      "Maya Jouga",
      "Tippy"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://i.kym-cdn.com/photos/images/original/000/998/300/fcb.gif"
  },
  {
    "id": "21273_GochiUsa-0008",
    "anime": "Gochuumon wa Usagi Desu ka?",
    "characters": [
      "Sharo Kirima"
    ],
    "sentiments": [
      "shock"
    ],
    "category": "shock",
    "url": "https://i.imgur.com/RkqKihU.gif"
  },
  {
    "id": "21273_GochiUsa-0009",
    "anime": "Gochuumon wa Usagi Desu ka?",
    "characters": [
      "Rize Tedeza"
    ],
    "sentiments": [],
    "category": "happy",
    "url": "https://c.tenor.com/OcG_Kq-7WB4AAAAC/gochuumon-wa-usagi-desu-ka-rize.gif"
  },
  {
    "id": "21273_GochiUsa-0010",
    "anime": "Gochuumon wa Usagi Desu ka?",
    "characters": [
      "Chino Kafuu",
      "Kokoa Hoto"
    ],
    "sentiments": [
      "love",
      "attack"
    ],
    "category": "hug",
    "url": "https://c.tenor.com/z3ajlGIA2K8AAAAC/hug-gochuumon-wa-usagi-desu-ka.gif"
  },
  {
    "id": "21273_GochiUsa-0011",
    "anime": "Gochuumon wa Usagi Desu ka?",
    "characters": [
      "Chino Kafuu",
      "Chiya Ujimatsu"
    ],
    "sentiments": [
      "singing"
    ],
    "category": "happy",
    "url": "https://64.media.tumblr.com/532eefbe9f706ed3beb9c63e76c74024/16373195fa456231-a2/s640x960/a679bc0886610d2d1de1dbf7f06934ee14929532.gif"
  },
  {
    "id": "21273_GochiUsa-0012",
    "anime": "Gochuumon wa Usagi Desu ka?",
    "characters": [
      "Chino Kafuu"
    ],
    "sentiments": [
      "love"
    ],
    "category": "hug",
    "url": "https://oocentral.files.wordpress.com/2017/11/be886ae17935ec1d92830777d1cc1157.gif"
  },
  {
    "id": "2167_Clannad-0001",
    "anime": "Clannad",
    "characters": [
      "Ushio Okazaki"
    ],
    "sentiments": [
      "eating",
      "fail"
    ],
    "category": "sad",
    "url": "https://media.giphy.com/media/moeMypqJLoS2s/giphy.gif"
  },
  {
    "id": "2167_Clannad-0002",
    "anime": "Clannad",
    "characters": [
      "Fuuko Ibuki",
      "Ushio Okazaki"
    ],
    "sentiments": [
      "thumbs_up"
    ],
    "category": "happy",
    "url": "https://78.media.tumblr.com/tumblr_m4dr283VoH1rpc3vlo1_r1_500.gif"
  },
  {
    "id": "2167_Clannad-0003",
    "anime": "Clannad",
    "characters": [
      "Tomoya Okazaki",
      "Fuuko Ibuki"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://media1.tenor.com/images/10737a5037e9588b8847f2077d07d306/tenor.gif?itemid=14835806"
  },
  {
    "id": "2167_Clannad-0004",
    "anime": "Clannad",
    "characters": [
      "Tomoya Okazaki",
      "Fuuko Ibuki",
      "Youhei Sunohara"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://media1.tenor.com/images/70264322699f85c01f01445c2d7b32e4/tenor.gif?itemid=14835803"
  },
  {
    "id": "22789_Barakamon-0001",
    "anime": "Barakamon",
    "characters": [
      "Naru Kotoishi",
      "Sei Handa",
      "Hina Kubota"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://media.giphy.com/media/50k273EVjZjNK/giphy.gif"
  },
  {
    "id": "22789_Barakamon-0002",
    "anime": "Barakamon",
    "characters": [
      "Naru Kotoishi",
      "Sei Handa"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://media1.tenor.com/images/74986bcbee5c4121fecac94c59502578/tenor.gif?itemid=4991199"
  },
  {
    "id": "22789_Barakamon-0003",
    "anime": "Barakamon",
    "characters": [
      "Sei Handa",
      "Director"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://pa1.narvii.com/5766/3c49602654826fa7b0b52090e2438306fcba7b19_hq.gif"
  },
  {
    "id": "28825_Himouto-Umaru-chan-0001",
    "anime": "Himouto! Umaru-chan",
    "characters": [
      "Umaru Doma",
      "Taihei Doma"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://media1.tenor.com/images/5d712e85857780f5a2572ee7fc62171a/tenor.gif?itemid=4769741"
  },
  {
    "id": "28825_Himouto-Umaru-chan-0002",
    "anime": "Himouto! Umaru-chan",
    "characters": [
      "Umaru Doma",
      "Taihei Doma"
    ],
    "sentiments": [],
    "category": "happy",
    "url": "https://lh3.googleusercontent.com/proxy/Al96vLjWAmeS0sGpj14mPAXZUo4POb4yqR-s8IZmkBczgb8AQ13tPpkURvZsrMLEUdMoYnQgalYl1Fu6f6DhN90cmEFihT3UR-OMa_fNN9aba_Sp5mCztcSl_5XHwB2CUJsknVUtUmvdxYgmeXyAAsgE-0jULtyuqA"
  },
  {
    "id": "28825_Himouto-Umaru-chan-0003",
    "anime": "Himouto! Umaru-chan",
    "characters": [
      "Umaru Doma"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://i.kym-cdn.com/photos/images/newsfeed/001/002/209/d31.gif"
  },
  {
    "id": "2890_Ponyo-0001",
    "anime": "Gake no Ue no Ponyo",
    "characters": [
      "Ponyo",
      "Sousuke"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://66.media.tumblr.com/6afdf6a0cafd374b1adaf8157799209e/tumblr_osqveeJ4UC1qzxv73o1_540.gif"
  },
  {
    "id": "30276_One-Punch-Man-0001",
    "anime": "One Punch Man",
    "characters": [
      "Saitama",
      "Speed-o'-Sound Sonic"
    ],
    "sentiments": [
      "attack",
      "eating"
    ],
    "category": "angry",
    "url": "https://i.pinimg.com/originals/95/46/ea/9546eaac49de1c64662e2306191d35ce.gif"
  },
  {
    "id": "30276_One-Punch-Man-0002",
    "anime": "One Punch Man",
    "characters": [
      "Saitama"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://giffiles.alphacoders.com/169/169756.gif"
  },
  {
    "id": "30276_One-Punch-Man-0003",
    "anime": "One Punch Man",
    "characters": [
      "Saitama"
    ],
    "sentiments": [],
    "category": "happy",
    "url": "https://c.tenor.com/IjbGZdXP80EAAAAM/one-punch-man-saitama.gif"
  },
  {
    "id": "30276_One-Punch-Man-0004",
    "anime": "One Punch Man",
    "characters": [
      "Saitama",
      "Genos",
      "Snek"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://s12.favim.com/gif_previews/3/391/3910/39107/3910788.gif"
  },
  {
    "id": "30355_Wakaba-Girl-0001",
    "anime": "Wakaba*Girl",
    "characters": [
      "Mao Kurokawa"
    ],
    "sentiments": [
      "thumbs_up"
    ],
    "category": "happy",
    "url": "https://i.gifer.com/Ojj8.gif"
  },
  {
    "id": "30831_KonoSuba-0001",
    "anime": "Kono Subarashii Sekai ni Shukufuku wo!",
    "characters": [
      "Megumin",
      "Kazuma Satou",
      "Aqua",
      "Lalatina Dustiness Ford"
    ],
    "sentiments": [
      "thumbs_up"
    ],
    "category": "happy",
    "url": "https://i.gifer.com/5HhN.gif"
  },
  {
    "id": "31376_Flying-Witch-0001",
    "anime": "Flying Witch",
    "characters": [
      "Makoto Kowata"
    ],
    "sentiments": [],
    "category": "happy",
    "url": "https://i.kym-cdn.com/photos/images/newsfeed/001/104/745/0e9.gif"
  },
  {
    "id": "31376_Flying-Witch-0002",
    "anime": "Flying Witch",
    "characters": [
      "Makoto Kowata"
    ],
    "sentiments": [
      "thumbs_up"
    ],
    "category": "happy",
    "url": "https://64.media.tumblr.com/ecc2f08e69e42a5a5e3ad3f27362199a/tumblr_oaq30jqQon1tydz8to1_500.gif"
  },
  {
    "id": "31376_Flying-Witch-0003",
    "anime": "Flying Witch",
    "characters": [
      "Nao Ishiwatari",
      "Chito"
    ],
    "sentiments": [],
    "category": "happy",
    "url": "https://pa1.narvii.com/6565/17f03e04b68914bf9465aa3f7bb977b1bc2a9259_hq.gif"
  },
  {
    "id": "31953_New-Game-0001",
    "anime": "New Game!",
    "characters": [
      "Hifumi Takimoto"
    ],
    "sentiments": [
      "shock"
    ],
    "category": "shock",
    "url": "https://i.pinimg.com/originals/a9/c1/55/a9c155522574cc56904c0ba6af3387af.gif"
  },
  {
    "id": "31953_New-Game-0002",
    "anime": "New Game!",
    "characters": [
      "Nene Sakura"
    ],
    "sentiments": [],
    "category": "happy",
    "url": "https://i.pinimg.com/originals/b5/a6/5b/b5a65b848bc39642c5bae8e86b069560.gif"
  },
  {
    "id": "31953_New-Game-0003",
    "anime": "New Game!",
    "characters": [
      "Aoba Suzukaze"
    ],
    "sentiments": [
      "crying"
    ],
    "category": "sad",
    "url": "https://media2.giphy.com/media/Td8donJDFs1XZoUL4p/giphy.gif"
  },
  {
    "id": "32526_Love-Live-Sunshine-0001",
    "anime": "Love Live! Sunshine!!",
    "characters": [
      "Chika Takami",
      "You Watanabe",
      "Riko Sakurauchi"
    ],
    "sentiments": [
      "happy"
    ],
    "category": "happy",
    "url": "https://1.bp.blogspot.com/-GButPZBGZS8/Xyl05hQIPpI/AAAAAAAACLo/gniZLRExOucmDXmPQ2HwI1Qz0o_o3QVwwCLcBGAsYHQ/s500/572bd9651413e5d6b8061bdac4137a7408c47ee0_hq.gif"
  },
  {
    "id": "32526_Love-Live-Sunshine-0002",
    "anime": "Love Live! Sunshine!!",
    "characters": [
      "Chika Takami",
      "You Watanabe",
      "Riko Sakurauchi",
      "Yoshiko Tsushima",
      "Hanamaru Kunikida",
      "Ruby Kurosawa",
      "Dia Kurosawa",
      "Kanan Matsuura",
      "Mari Ohara"
    ],
    "sentiments": [
      "singing",
      "happy"
    ],
    "category": "happy",
    "url": "https://64.media.tumblr.com/90f805cc6278440e43b718736948f67c/6094185728f6ee77-e4/s500x750/18f138b86a00a7ae0fa007d50a570a31e1eec2a0.gif"
  },
  {
    "id": "32526_Love-Live-Sunshine-0003",
    "anime": "Love Live! Sunshine!!",
    "characters": [
      "You Watanabe"
    ],
    "sentiments": [],
    "category": "happy",
    "url": "https://c.tenor.com/5w9dFG1ys4YAAAAC/love-live.gif"
  },
  {
    "id": "32526_Love-Live-Sunshine-0004",
    "anime": "Love Live! Sunshine!!",
    "characters": [
      "You Watanabe"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://i.kym-cdn.com/photos/images/newsfeed/001/312/906/51b.gif"
  },
  {
    "id": "33206_Kobayashi-Dragon-Maid-0001",
    "anime": "Kobayashi-san Chi no Maid Dragon",
    "characters": [
      "Kanna Kamui"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://media1.tenor.com/images/aa94097e87f4386322b9609da96676d6/tenor.gif?itemid=8294804"
  },
  {
    "id": "33206_Kobayashi-Dragon-Maid-0002",
    "anime": "Kobayashi-san Chi no Maid Dragon",
    "characters": [
      "Tooru"
    ],
    "sentiments": [
      "thumbs_up"
    ],
    "category": "happy",
    "url": "https://c.tenor.com/TXvwW9ePAt0AAAAC/dragon-maid-thumbs-up.gif"
  },
  {
    "id": "33206_Kobayashi-Dragon-Maid-0003",
    "anime": "Kobayashi-san Chi no Maid Dragon",
    "characters": [
      "Kanna Kamui"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://media1.tenor.com/images/674df468be43c062b27b9c773528f54e/tenor.gif?itemid=8980006"
  },
  {
    "id": "33206_Kobayashi-Dragon-Maid-0004",
    "anime": "Kobayashi-san Chi no Maid Dragon",
    "characters": [
      "Kanna Kamui",
      "Tooru",
      "Quetzalcoatl",
      "Riko Saikawa",
      "Shouta Magatsuchi"
    ],
    "sentiments": [
      "excited"
    ],
    "category": "happy",
    "url": "https://media1.tenor.com/images/1f31cea234ea925f59260e4fe679457c/tenor.gif?itemid=8037671"
  },
  {
    "id": "33206_Kobayashi-Dragon-Maid-0005",
    "anime": "Kobayashi-san Chi no Maid Dragon",
    "characters": [
      "Tooru"
    ],
    "sentiments": [
      "shrug"
    ],
    "category": "sleep",
    "url": "https://media1.tenor.com/images/8bf3267e5f0a00eef84f9fbb6ac4ac1b/tenor.gif?itemid=13119038"
  },
  {
    "id": "33206_Kobayashi-Dragon-Maid-0006",
    "anime": "Kobayashi-san Chi no Maid Dragon",
    "characters": [
      "Tooru",
      "Kobayashi"
    ],
    "sentiments": [
      "thumbs_up"
    ],
    "category": "happy",
    "url": "https://c.tenor.com/wm61KKEth4sAAAAC/miss-kobayashi-dragon-maid-tooru.gif"
  },
  {
    "id": "33206_Kobayashi-Dragon-Maid-0007",
    "anime": "Kobayashi-san Chi no Maid Dragon",
    "characters": [
      "Tooru"
    ],
    "sentiments": [
      "excited"
    ],
    "category": "happy",
    "url": "https://c.tenor.com/tufVQv0DcKkAAAAC/miss-kobayashi-dragon-maid-tooru.gif"
  },
  {
    "id": "33489_Little-Witch-Academia-0001",
    "anime": "Little Witch Academia (TV)",
    "characters": [
      "Atsuko Kagari",
      "Lotte Jansson"
    ],
    "sentiments": [
      "bored"
    ],
    "category": "sleep",
    "url": "https://37.media.tumblr.com/3166729c74d63823a194d10f00dafd2a/tumblr_mklh92lxiV1ro7l7uo1_500.gif"
  },
  {
    "id": "33489_Little-Witch-Academia-0002",
    "anime": "Little Witch Academia (TV)",
    "characters": [
      "Atsuko Kagari",
      "Lotte Jansson",
      "Sucy Manbavaran"
    ],
    "sentiments": [
      "bored",
      "attack"
    ],
    "category": "angry",
    "url": "https://images6.fanpop.com/image/photos/40600000/Little-witch-Academia-little-witch-academia-40643185-500-278.gif"
  },
  {
    "id": "33731_Gabriel-Dropout-0001",
    "anime": "Gabriel DropOut",
    "characters": [
      "Tapris Sugarbell Chisaki"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://64.media.tumblr.com/25ecbae5fd3ce2e96d020490761a67e2/tumblr_on54diRkXK1twgfw0o1_400.gif"
  },
  {
    "id": "33731_Gabriel-Dropout-0002",
    "anime": "Gabriel DropOut",
    "characters": [
      "Vignette Tsukinose April",
      "Gabriel Tenma White"
    ],
    "sentiments": [
      "excited"
    ],
    "category": "happy",
    "url": "https://i.imgur.com/4wWY0dg.gif"
  },
  {
    "id": "33731_Gabriel-Dropout-0003",
    "anime": "Gabriel DropOut",
    "characters": [
      "Vignette Tsukinose April"
    ],
    "sentiments": [
      "shock"
    ],
    "category": "shock",
    "url": "https://i.kym-cdn.com/photos/images/original/001/216/009/985.gif"
  },
  {
    "id": "33731_Gabriel-Dropout-0004",
    "anime": "Gabriel DropOut",
    "characters": [
      "Tapris Sugarbell Chisaki"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://media1.tenor.com/images/1cfe3123c3bb16b4620c6191977fc6fd/tenor.gif?itemid=8339203"
  },
  {
    "id": "33731_Gabriel-Dropout-0005",
    "anime": "Gabriel DropOut",
    "characters": [
      "Tapris Sugarbell Chisaki",
      "Satanichia Kurumizawa McDowell"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://image.myanimelist.net/ui/FgSQXwnU0GElnZ3SNgHOiCSDNEPAuifII0w-IgFd1l6-rMxJxtSQ4nUItPjH_1EEc3jhVhNGToPYzYwqvO1xCRnouUasc69os3MI5aY4ksQ"
  },
  {
    "id": "33731_Gabriel-Dropout-0006",
    "anime": "Gabriel DropOut",
    "characters": [
      "Vignette Tsukinose April",
      "Gabriel Tenma White",
      "Satanichia Kurumizawa McDowell",
      "Raphiel Shiraha Ainsworth"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://c.tenor.com/8EF2cz2JB88AAAAd/anime-bully.gif"
  },
  {
    "id": "34599_Made-in-Abyss-0001",
    "anime": "Made in Abyss",
    "characters": [
      "Riko",
      "Reg"
    ],
    "sentiments": [
      "love"
    ],
    "category": "hug",
    "url": "https://giffiles.alphacoders.com/196/196672.gif"
  },
  {
    "id": "34599_Made-in-Abyss-0002",
    "anime": "Made in Abyss",
    "characters": [
      "Riko"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://64.media.tumblr.com/527525b29420b7ab669e8f326ee32149/tumblr_pd7s5na5Mx1xuom4do1_540.gif"
  },
  {
    "id": "34599_Made-in-Abyss-0003",
    "anime": "Made in Abyss",
    "characters": [
      "Nanachi",
      "Reg"
    ],
    "sentiments": [
      "love",
      "embarrassed"
    ],
    "category": "sad",
    "url": "https://i.imgur.com/J2MsPXv.gif"
  },
  {
    "id": "34599_Made-in-Abyss-0004",
    "anime": "Made in Abyss",
    "characters": [
      "Reg",
      "Riko"
    ],
    "sentiments": [],
    "category": "happy",
    "url": "https://i.pinimg.com/originals/a3/f7/22/a3f7224f32d1f47ae40e99cd3699fd29.gif"
  },
  {
    "id": "34798_Yuru-Camp-0001",
    "anime": "Yuru Camp△",
    "characters": [
      "Nadeshiko Kagamihara",
      "Rin Shima"
    ],
    "sentiments": [
      "relaxed"
    ],
    "category": "sleep",
    "url": "https://i.imgur.com/V7iDsWU.gif"
  },
  {
    "id": "34798_Yuru-Camp-0002",
    "anime": "Yuru Camp△",
    "characters": [
      "Rin Shima"
    ],
    "sentiments": [
      "fail",
      "attack"
    ],
    "category": "sad",
    "url": "https://66.media.tumblr.com/0590ed7e83fc28a5257f244d6f10eac2/tumblr_p4bymqDjkb1tx45yjo1_400.gif"
  },
  {
    "id": "34798_Yuru-Camp-0003",
    "anime": "Yuru Camp△",
    "characters": [
      "Rin Shima"
    ],
    "sentiments": [
      "excited"
    ],
    "category": "happy",
    "url": "https://media1.tenor.com/images/f7731dde123c8ac0b8af4f45a574d528/tenor.gif?itemid=14894939"
  },
  {
    "id": "34798_Yuru-Camp-0004",
    "anime": "Yuru Camp△",
    "characters": [
      "Nadeshiko Kagamihara"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://i.pinimg.com/originals/d5/b9/d5/d5b9d53b3337e88ae6494a77e8820881.gif"
  },
  {
    "id": "34798_Yuru-Camp-0005",
    "anime": "Yuru Camp△",
    "characters": [
      "Nadeshiko Kagamihara"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://steamuserimages-a.akamaihd.net/ugc/925931972098243314/EC09FE2572FB3F2DA242685A376A9085B4B87370/"
  },
  {
    "id": "34798_Yuru-Camp-0006",
    "anime": "Yuru Camp△",
    "characters": [
      "Nadeshiko Kagamihara",
      "Rin Shima"
    ],
    "sentiments": [
      "relaxed",
      "attack"
    ],
    "category": "angry",
    "url": "https://image.myanimelist.net/ui/BQM6jEZ-UJLgGUuvrNkYUOtcd7svmVPsBOb39JABMSpuJ2Wu6Y-wgnen3U_qF63v0bs_XcyypSbKSdaufsQ7Iw"
  },
  {
    "id": "34798_Yuru-Camp-0007",
    "anime": "Yuru Camp△",
    "characters": [
      "Nadeshiko Kagamihara"
    ],
    "sentiments": [
      "relaxed"
    ],
    "category": "sleep",
    "url": "https://pa1.narvii.com/6744/8efca23e4ccc7a8e45668456f320261c85808491_00.gif"
  },
  {
    "id": "34798_Yuru-Camp-0008",
    "anime": "Yuru Camp△",
    "characters": [
      "Rin Shima"
    ],
    "sentiments": [
      "shock"
    ],
    "category": "shock",
    "url": "https://i.kym-cdn.com/photos/images/newsfeed/001/998/544/ab4.gif"
  },
  {
    "id": "34798_Yuru-Camp-0009",
    "anime": "Yuru Camp△",
    "characters": [
      "Aoi Inuyama"
    ],
    "sentiments": [
      "thumbs_up"
    ],
    "category": "happy",
    "url": "https://c.tenor.com/ovPQKoHymgAAAAAd/aoi-inuyama-yuru-camp.gif"
  },
  {
    "id": "34798_Yuru-Camp-0010",
    "anime": "Yuru Camp△",
    "characters": [
      "Rin Shima"
    ],
    "sentiments": [
      "excited"
    ],
    "category": "happy",
    "url": "https://1.bp.blogspot.com/-1CMBk7176q0/Wlk-aU8GGhI/AAAAAAABCus/0kOWeQknSN8X19AmydXJtZJ0BSwUYPRdACKgBGAs/s1600/Omake%2BGif%2BAnime%2B-%2BYuru%2BCamp%2B-%2BEpisode%2B2%2B-%2BRin%2BReady%2Bto%2BCamp.gif"
  },
  {
    "id": "34798_Yuru-Camp-0011",
    "anime": "Yuru Camp△",
    "characters": [
      "Nadeshiko Kagamihara",
      "Rin Shima",
      "Aoi Inuyama",
      "Chiaki Oogaki",
      "Ena Saitou"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://c.tenor.com/Lh5A66nAflkAAAAC/yuru-camp-slam.gif"
  },
  {
    "id": "34798_Yuru-Camp-0012",
    "anime": "Yuru Camp△",
    "characters": [
      "Chiaki Oogaki",
      "Aoi Inuyama"
    ],
    "sentiments": [
      "thumbs_up"
    ],
    "category": "happy",
    "url": "https://64.media.tumblr.com/b0094ca24b9f89cd9c3abf2bbff95e3c/981bece356bee917-a4/s540x810/bb18c7ba96f3de0959c5fa4a710446357b3f56ba.gif"
  },
  {
    "id": "37614_Hitoribocchi-no-Marumaru-Seikatsu-0001",
    "anime": "Hitoribocchi no Marumaru Seikatsu",
    "characters": [
      "Aru Honshou"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://thumbs.gfycat.com/PaleElatedBellsnake-size_restricted.gif"
  },
  {
    "id": "37614_Hitoribocchi-no-Marumaru-Seikatsu-0002",
    "anime": "Hitoribocchi no Marumaru Seikatsu",
    "characters": [
      "Aru Honshou",
      "Nako Sunao"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://i.imgur.com/Rkb0uV8.gif"
  },
  {
    "id": "37614_Hitoribocchi-no-Marumaru-Seikatsu-0003",
    "anime": "Hitoribocchi no Marumaru Seikatsu",
    "characters": [
      "Nako Sunao"
    ],
    "sentiments": [
      "thumbs_up"
    ],
    "category": "happy",
    "url": "https://c.tenor.com/LbyT0UNhPfEAAAAC/anime-thumbs-up.gif"
  },
  {
    "id": "37614_Hitoribocchi-no-Marumaru-Seikatsu-0004",
    "anime": "Hitoribocchi no Marumaru Seikatsu",
    "characters": [
      "Aru Honshou",
      "Nako Sunao"
    ],
    "sentiments": [
      "excited",
      "happy"
    ],
    "category": "happy",
    "url": "https://64.media.tumblr.com/204e6f1de4d36d11912552427a44a613/tumblr_psr4dnzA6a1y0nwq1o1_540.gif"
  },
  {
    "id": "37614_Hitoribocchi-no-Marumaru-Seikatsu-0005",
    "anime": "Hitoribocchi no Marumaru Seikatsu",
    "characters": [
      "Aru Honshou"
    ],
    "sentiments": [
      "excited",
      "happy"
    ],
    "category": "happy",
    "url": "https://i.pinimg.com/originals/63/62/b0/6362b0967ea728d17555438352bd2945.gif"
  },
  {
    "id": "37993_Wataten-0001",
    "anime": "Watashi ni Tenshi ga Maiorita!",
    "characters": [
      "Miyako Hoshino",
      "Hinata Hoshino"
    ],
    "sentiments": [
      "love",
      "attack"
    ],
    "category": "hug",
    "url": "https://i.kym-cdn.com/photos/images/newsfeed/001/448/225/063.gif"
  },
  {
    "id": "37993_Wataten-0002",
    "anime": "Watashi ni Tenshi ga Maiorita!",
    "characters": [
      "Miyako Hoshino",
      "Hana Shirosaki"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://media1.tenor.com/images/26a2a9c2d504544ecafa884d88079886/tenor.gif?itemid=14210721"
  },
  {
    "id": "37993_Wataten-0003",
    "anime": "Watashi ni Tenshi ga Maiorita!",
    "characters": [
      "Hana Shirosaki"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://i.pinimg.com/originals/a7/53/5b/a7535bd81b0299dfaf11357adfefd0d4.gif"
  },
  {
    "id": "37993_Wataten-0004",
    "anime": "Watashi ni Tenshi ga Maiorita!",
    "characters": [
      "Yuuna Matsumoto"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://c.tenor.com/28MhlA4rXBQAAAAM/wataten-yuchan.gif"
  },
  {
    "id": "37999_Kaguya-sama-wa-Kokurasetai-0001",
    "anime": "Kaguya-sama wa Kokurasetai: Tensai-tachi no Renai Zunousen",
    "characters": [
      "Chika Fujiwara"
    ],
    "sentiments": [
      "excited"
    ],
    "category": "happy",
    "url": "https://media1.tenor.com/images/b924e35dc0eba4e34318e86481db69eb/tenor.gif?itemid=13410604"
  },
  {
    "id": "38619_Joshikousei-no-Mudazukai-0001",
    "anime": "Joshikousei no Mudazukai",
    "characters": [
      "Minami Yamamoto"
    ],
    "sentiments": [],
    "category": "happy",
    "url": "https://c.tenor.com/TKJijflAoWsAAAAd/joshikousei-no-mudazukai-squat.gif"
  },
  {
    "id": "38619_Joshikousei-no-Mudazukai-0002",
    "anime": "Joshikousei no Mudazukai",
    "characters": [
      "Minami Yamamoto"
    ],
    "sentiments": [],
    "category": "happy",
    "url": "https://c.tenor.com/viV5ZVHNmiUAAAAC/joshikouseinomudazukai-joshikousei.gif"
  },
  {
    "id": "38619_Joshikousei-no-Mudazukai-0003",
    "anime": "Joshikousei no Mudazukai",
    "characters": [
      "Saku Momoi",
      "Nozomu Tanaka"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://c.tenor.com/h1uXN9FLjMUAAAAC/joshikousei-no-mudazukai-pocky.gif"
  },
  {
    "id": "38619_Joshikousei-no-Mudazukai-0004",
    "anime": "Joshikousei no Mudazukai",
    "characters": [
      "Akane Kikuchi"
    ],
    "sentiments": [
      "happy"
    ],
    "category": "happy",
    "url": "https://image.myanimelist.net/ui/W1a-Jc991lCLrDuURME2Nb2dLo6jffQF1singOMp2N3BpU6ytxbBOOVugmQVsMdtFiB8nghHCexSEEfaZ7HCWnn9oQF5Vu3RO-UlSQ8F0zTcC-FN3q6VhkbX7njILx0jxnKPtvEFmSCmnebx_R5XoA"
  },
  {
    "id": "39071_Machikado-Mazoku-0001",
    "anime": "Machikado Mazoku",
    "characters": [
      "Yuuko Yoshida",
      "Shion Ogura"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://i.imgur.com/CKwOdAA.gif"
  },
  {
    "id": "39071_Machikado-Mazoku-0002",
    "anime": "Machikado Mazoku",
    "characters": [
      "Yuuko Yoshida",
      "Anri Sata"
    ],
    "sentiments": [],
    "category": "happy",
    "url": "https://64.media.tumblr.com/23c9d859fe04c6e65d6f11482a1a7082/tumblr_pv94irhUoG1qa94xto1_540.gif"
  },
  {
    "id": "39071_Machikado-Mazoku-0003",
    "anime": "Machikado Mazoku",
    "characters": [
      "Yuuko Yoshida",
      "Momo Chiyoda"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://c.tenor.com/9aBNeDGgTIsAAAAC/punch-shamiko.gif"
  },
  {
    "id": "39071_Machikado-Mazoku-0004",
    "anime": "Machikado Mazoku",
    "characters": [
      "Yuuko Yoshida"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://c.tenor.com/RmPCOoWcEwIAAAAC/yuko-yoshida-shamimo.gif"
  },
  {
    "id": "39292_Priconne-0001",
    "anime": "Princess Connect! Re:Dive",
    "characters": [
      "Karyl"
    ],
    "sentiments": [
      "eating",
      "shock",
      "attack"
    ],
    "category": "shock",
    "url": "https://66.media.tumblr.com/2f3ff5405e34ad16378ff9646b6d707d/9501590437e6a8cf-a9/s400x600/7d05badafc2fb1d68bcaffc51071828e75e9a568.gif"
  },
  {
    "id": "39292_Priconne-0002",
    "anime": "Princess Connect! Re:Dive",
    "characters": [
      "Karyl"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://66.media.tumblr.com/f4f4d6c60794dd3bd01a5b32a6577931/19be0f0cd3492e88-5e/s500x750/a8829ec85f7828d878f38b4d7cab5b5e2c580ffa.gif"
  },
  {
    "id": "3958_Kannagi-0001",
    "anime": "Kannagi",
    "characters": [
      "Nagi",
      "Jin Mikuriya"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://25.media.tumblr.com/97a7d7481496b1d4ff6088d9944814e4/tumblr_mvycx77nnx1sgvgllo1_400.gif"
  },
  {
    "id": "3958_Kannagi-0002",
    "anime": "Kannagi",
    "characters": [
      "Nagi"
    ],
    "sentiments": [
      "singing"
    ],
    "category": "happy",
    "url": "https://www.animeyume.com/site_general/kannagi.gif"
  },
  {
    "id": "3958_Kannagi-0003",
    "anime": "Kannagi",
    "characters": [
      "Nagi"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://25.media.tumblr.com/ca66c3c4ff480b001f1e913e8b3ca74b/tumblr_mvzaro3PPv1r922azo1_500.gif"
  },
  {
    "id": "3958_Kannagi-0004",
    "anime": "Kannagi",
    "characters": [
      "Nagi",
      "Jin Mikuriya"
    ],
    "sentiments": [
      "embarrassed"
    ],
    "category": "sad",
    "url": "https://64.media.tumblr.com/ae53f5379f03d383124e46f49b14feaf/tumblr_muwcul7abM1r922azo1_500.gif"
  },
  {
    "id": "3958_Kannagi-0005",
    "anime": "Kannagi",
    "characters": [
      "Nagi",
      "Jin Mikuriya"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://i.gifer.com/origin/d1/d10a6f05a7b7da3aae318d889aba2464.gif"
  },
  {
    "id": "3958_Kannagi-0006",
    "anime": "Kannagi",
    "characters": [
      "Nagi"
    ],
    "sentiments": [
      "singing"
    ],
    "category": "happy",
    "url": "https://i.stack.imgur.com/WHcO8.gif"
  },
  {
    "id": "39730_Houkago-Teibou-Nisshi-0001",
    "anime": "Houkago Teibou Nisshi",
    "characters": [
      "Yuuki Kuroiwa",
      "Hina Tsurugi",
      "Makoto Oono",
      "Natsumi Hodaka"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://4.bp.blogspot.com/-SjwJxyeCPqQ/Xp5Qye1Y8BI/AAAAAAAB1ug/ihpNfDYZ21kqyLFCO0XabYiTJPPA4nKvQCPcBGAsYHg/s1600/Houkago%2BTeibou%2BNisshi%2B-%2BEpisode%2B2%2B-%2BHina%2BSnags%2BNatsumi.gif"
  },
  {
    "id": "39730_Houkago-Teibou-Nisshi-0002",
    "anime": "Houkago Teibou Nisshi",
    "characters": [
      "Hina Tsurugi",
      "Natsumi Hodaka"
    ],
    "sentiments": [
      "happy",
      "love"
    ],
    "category": "hug",
    "url": "https://1.bp.blogspot.com/-4-6qAx1Dv8I/Xpk2Rz70mOI/AAAAAAAB1nM/ElVMWrcQ1Uc-uqgjhtzztdLhvv2qy6eigCPcBGAsYHg/s1600/Houkago%2BTeibou%2BNisshi%2B-%2BEpisode%2B1%2B-%2BNatsumi%2BReunites%2Bwith%2BHina.gif"
  },
  {
    "id": "39730_Houkago-Teibou-Nisshi-0003",
    "anime": "Houkago Teibou Nisshi",
    "characters": [
      "Makoto Oono",
      "Sayaka Kotani"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://i.imgur.com/H7cptU9.gif"
  },
  {
    "id": "40930_Azur-Lane-Bisoku-Zenshin-0001",
    "anime": "Azur Lane: Bisoku Zenshin!",
    "characters": [
      "Javelin"
    ],
    "sentiments": [
      "shock"
    ],
    "category": "shock",
    "url": "https://1.bp.blogspot.com/-DrvampeWwVw/X_0VxvNyHkI/AAAAAAACEaQ/0kTWch-ai6EYfLONiQyaTMDebaTP3IwhACPcBGAsYHg/s1920/Azur%2BLane%2B-%2BBisoku%2BZenshin%2521%2B-%2BEpisode%2B1%2B-%2BJavelin%2BShocked.gif"
  },
  {
    "id": "40930_Azur-Lane-Bisoku-Zenshin-0002",
    "anime": "Azur Lane: Bisoku Zenshin!",
    "characters": [
      "Mikasa"
    ],
    "sentiments": [],
    "category": "happy",
    "url": "https://1.bp.blogspot.com/-VjTjxMCC_8c/YDQvz6O9D2I/AAAAAAACGjo/hNkAhzTfO9kfjUJknEQL7d-da-KWlx3EACPcBGAsYHg/s1920/Azur%2BLane%2B-%2BBisoku%2BZenshin%2521%2B-%2BEpisode%2B7%2B-%2BMikasa%2BWields%2BBroom.gif"
  },
  {
    "id": "40930_Azur-Lane-Bisoku-Zenshin-0004",
    "anime": "Azur Lane: Bisoku Zenshin!",
    "characters": [
      "Ayanami",
      "Z23",
      "Laffey",
      "Javelin"
    ],
    "sentiments": [
      "shock"
    ],
    "category": "shock",
    "url": "https://c.tenor.com/5zGMCp7aaqoAAAAC/azur-lane-bisoku-zenshin-azur-lane.gif"
  },
  {
    "id": "40930_Azur-Lane-Bisoku-Zenshin-0005",
    "anime": "Azur Lane: Bisoku Zenshin!",
    "characters": [
      "Javelin"
    ],
    "sentiments": [
      "love"
    ],
    "category": "hug",
    "url": "https://1.bp.blogspot.com/-j_FZB9Wu_2k/YCHSWmSUuQI/AAAAAAACF4s/239ItKgOmVsa8D-SLyRiEgBU35FeS-kNgCPcBGAsYHg/s1920/Azur%2BLane%2B-%2BBisoku%2BZenshin%2521%2B-%2BEpisode%2B5%2B-%2BJavelin%2BSquees%2BHearts.gif"
  },
  {
    "id": "41169_Love-Live-Superstar-0001",
    "anime": "Love Live! Superstar!!",
    "characters": [
      "Keke Tang"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://1.bp.blogspot.com/-ggWkfZmVgS8/YSRgv-MKX4I/AAAAAAACP1s/n3Xoua6MRTgflusRBvFDEdTJNpb0uYZWgCPcBGAsYHg/s1920/Love%2BLive%2521%2BSuperstar%2521%2521%2B-%2BEpisode%2B5%2B-%2BKeke%2BBrain%2BFreeze.gif"
  },
  {
    "id": "41169_Love-Live-Superstar-0002",
    "anime": "Love Live! Superstar!!",
    "characters": [
      "Sumire Heanna",
      "Kanon Shibuya"
    ],
    "sentiments": [
      "shock"
    ],
    "category": "shock",
    "url": "https://c.tenor.com/5zdHO4kbDzkAAAAd/love-live-superstar-anime.gif"
  },
  {
    "id": "41169_Love-Live-Superstar-0003",
    "anime": "Love Live! Superstar!!",
    "characters": [
      "Sumire Heanna",
      "Keke Tang"
    ],
    "sentiments": [
      "happy"
    ],
    "category": "happy",
    "url": "https://64.media.tumblr.com/f7c8f38ade36d3b17532c530c8450000/d20838bd8e767574-01/s540x810/62ea3d6b3e30d14c29992717fe1ca512cca5cf50.gif"
  },
  {
    "id": "41169_Love-Live-Superstar-0004",
    "anime": "Love Live! Superstar!!",
    "characters": [
      "Kanon Shibuya"
    ],
    "sentiments": [
      "singing",
      "excited"
    ],
    "category": "happy",
    "url": "https://thumbs.gfycat.com/BossyPaleAmoeba-max-1mb.gif"
  },
  {
    "id": "41169_Love-Live-Superstar-0005",
    "anime": "Love Live! Superstar!!",
    "characters": [
      "Kanon Shibuya"
    ],
    "sentiments": [
      "crying"
    ],
    "category": "sad",
    "url": "https://c.tenor.com/poJcBviCDi0AAAAC/shibuya-kanon-love-live-superstar.gif"
  },
  {
    "id": "41169_Love-Live-Superstar-0006",
    "anime": "Love Live! Superstar!!",
    "characters": [
      "Kanon Shibuya"
    ],
    "sentiments": [
      "happy",
      "excited"
    ],
    "category": "happy",
    "url": "https://c.tenor.com/v8b0xEvBnEoAAAAC/love-live-superstar.gif"
  },
  {
    "id": "41169_Love-Live-Superstar-0007",
    "anime": "Love Live! Superstar!!",
    "characters": [
      "Kanon Shibuya",
      "Keke Tang"
    ],
    "sentiments": [
      "shock"
    ],
    "category": "shock",
    "url": "https://64.media.tumblr.com/f9c51f95227a87e52b98f33840694920/54979270f673abab-85/s500x750/94e250c224002b9c9b31c48c0e0d5955d67d7bf2.gif"
  },
  {
    "id": "41169_Love-Live-Superstar-0008",
    "anime": "Love Live! Superstar!!",
    "characters": [
      "Keke Tang",
      "Kanon Shibuya"
    ],
    "sentiments": [
      "shock",
      "singing"
    ],
    "category": "shock",
    "url": "https://1.bp.blogspot.com/-bsxuszLDt_c/YOzG6YTZYyI/AAAAAAACNkI/6cEU3iGf3IY6PxweSuhyjontL4BexxSfwCPcBGAsYHg/s1920/Love%2BLive%2521%2BSuperstar%2521%2521%2B-%2BEpisode%2B1%2B-%2BKeKe%2BWatches%2BKanon%2BSing.gif"
  },
  {
    "id": "41169_Love-Live-Superstar-0009",
    "anime": "Love Live! Superstar!!",
    "characters": [
      "Sumire Heanna"
    ],
    "sentiments": [
      "singing"
    ],
    "category": "happy",
    "url": "https://64.media.tumblr.com/d06cae1469dcb3168d0a0225a3661a6a/a8d675710e21da0a-33/s540x810/d32f207dde494fac15b03a05765e8197438074e3.gif"
  },
  {
    "id": "41169_Love-Live-Superstar-0010",
    "anime": "Love Live! Superstar!!",
    "characters": [
      "Kanon Shibuya",
      "Keke Tang",
      "Sumire Heanna",
      "Chisato Arashi",
      "Ren Hazuki"
    ],
    "sentiments": [
      "happy"
    ],
    "category": "happy",
    "url": "https://64.media.tumblr.com/4b2c6d88b729aadbb5e45476d4b2e807/0b5ccb1af8b43cea-cc/s540x810/a843f63cb1268c15b1e600943af3fad754fb7686.gif"
  },
  {
    "id": "416_Porco-Rosso-0001",
    "anime": "Kurenai no Buta",
    "characters": [
      "Porco Rosso"
    ],
    "sentiments": [
      "thumbs_up"
    ],
    "category": "happy",
    "url": "https://24.media.tumblr.com/tumblr_llko428Rip1qehmh1o1_500.gif"
  },
  {
    "id": "4224_Toradora-0001",
    "anime": "Toradora!",
    "characters": [
      "Taiga Aisaka"
    ],
    "sentiments": [
      "bored"
    ],
    "category": "sleep",
    "url": "https://i.imgur.com/EzAWv47.gif"
  },
  {
    "id": "4224_Toradora-0002",
    "anime": "Toradora!",
    "characters": [
      "Taiga Aisaka",
      "Minori Kushieda"
    ],
    "sentiments": [
      "excited"
    ],
    "category": "happy",
    "url": "https://media3.giphy.com/media/3Cm8cxtSHqu6Q/source.gif"
  },
  {
    "id": "477_Aria-the-Animation-0001",
    "anime": "Aria the Animation",
    "characters": [
      "Akari Mizunashi",
      "Alicia Florence",
      "Aria Pokoteng"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://media1.tenor.com/images/71b5acf53aeb299108f6e632709efbbc/tenor.gif?itemid=10632816"
  },
  {
    "id": "477_Aria-the-Animation-0002",
    "anime": "Aria the Animation",
    "characters": [
      "Akari Mizunashi"
    ],
    "sentiments": [],
    "category": "happy",
    "url": "https://i.pinimg.com/originals/e8/2c/43/e82c43d5a72bea1668f3a1b5344d37cf.gif"
  },
  {
    "id": "477_Aria-the-Animation-0003",
    "anime": "Aria the Animation",
    "characters": [
      "Athena Glory"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://pa1.narvii.com/6243/ed731cab33efc170029da1866b90d6452e2bcc84_hq.gif"
  },
  {
    "id": "477_Aria-the-Animation-0004",
    "anime": "Aria the Animation",
    "characters": [
      "Akari Mizunashi"
    ],
    "sentiments": [
      "celebrate"
    ],
    "category": "happy",
    "url": "https://c.tenor.com/B_Fxf150zewAAAAC/akari-mizunashi-aria.gif"
  },
  {
    "id": "477_Aria-the-Animation-0005",
    "anime": "Aria the Animation",
    "characters": [
      "Alice Carroll"
    ],
    "sentiments": [
      "singing"
    ],
    "category": "happy",
    "url": "https://64.media.tumblr.com/0f3f4bc1490e71f54d1b6f9a8cbb85e3/185062c258b60be2-59/s540x810/c45691ae388a067895c5c74901d03c18e4ec8e10.gif"
  },
  {
    "id": "477_Aria-the-Animation-0006",
    "anime": "Aria the Animation",
    "characters": [
      "Akari Mizunashi",
      "Aria Pokoteng"
    ],
    "sentiments": [
      "happy"
    ],
    "category": "happy",
    "url": "https://image.myanimelist.net/ui/5LYzTBVoS196gvYvw3zjwAdwvyf7yyVSaii09F-VmIU"
  },
  {
    "id": "477_Aria-the-Animation-0007",
    "anime": "Aria the Animation",
    "characters": [
      "Athena Glory"
    ],
    "sentiments": [],
    "category": "happy",
    "url": "https://i.gifer.com/9Zee.gif"
  },
  {
    "id": "477_Aria-the-Animation-0008",
    "anime": "Aria the Animation",
    "characters": [
      "Alicia Florence"
    ],
    "sentiments": [],
    "category": "happy",
    "url": "https://i.pinimg.com/originals/b0/67/ba/b067baf0967dd7e8f1d7736a0a852a98.gif"
  },
  {
    "id": "477_Aria-the-Animation-0009",
    "anime": "Aria the Animation",
    "characters": [
      "Akari Mizunashi"
    ],
    "sentiments": [],
    "category": "happy",
    "url": "https://media2.giphy.com/media/HJlZy7YXwHOuI/giphy.gif"
  },
  {
    "id": "47917_Bocchi-the-Rock-0001",
    "anime": "Bocchi the Rock!",
    "characters": [
      "Hitori Gotou"
    ],
    "sentiments": [
      "party"
    ],
    "category": "happy",
    "url": "https://media.tenor.com/igoHeWItt8oAAAAd/shujinkou-bocchi-the-rock.gif"
  },
  {
    "id": "47917_Bocchi-the-Rock-0002",
    "anime": "Bocchi the Rock!",
    "characters": [
      "Hitori Gotou"
    ],
    "sentiments": [
      "embarrassed"
    ],
    "category": "sad",
    "url": "https://media.tenor.com/q3H6BzODyJAAAAAC/bocchi-bocchi-the-rock.gif"
  },
  {
    "id": "47917_Bocchi-the-Rock-0003",
    "anime": "Bocchi the Rock!",
    "characters": [
      "Hitori Gotou",
      "Ikuyo Kita"
    ],
    "sentiments": [
      "embarrassed"
    ],
    "category": "sad",
    "url": "https://64.media.tumblr.com/b3e55d104b0fdc8e41cee8fceba131eb/de593d5930b60fbc-0f/s640x960/85f7348a5f426f9fbc7d64cb2382fa4c60b0ab8e.gif"
  },
  {
    "id": "47917_Bocchi-the-Rock-0004",
    "anime": "Bocchi the Rock!",
    "characters": [
      "Ryou Yamada"
    ],
    "sentiments": [
      "happy",
      "embarrassed"
    ],
    "category": "sad",
    "url": "https://media.tenor.com/XW8AKTDrh8oAAAAC/bocchi-the-rock-ryo.gif"
  },
  {
    "id": "47917_Bocchi-the-Rock-0005",
    "anime": "Bocchi the Rock!",
    "characters": [
      "Hitori Gotou",
      "Ikuyo Kita",
      "Nijika Ijichi"
    ],
    "sentiments": [
      "embarrassed"
    ],
    "category": "sad",
    "url": "https://media.tenor.com/AfMj1IQE0pMAAAAC/bocchi-the-rock.gif"
  },
  {
    "id": "47917_Bocchi-the-Rock-0006",
    "anime": "Bocchi the Rock!",
    "characters": [
      "Ryou Yamada",
      "Hitori Gotou"
    ],
    "sentiments": [
      "sad"
    ],
    "category": "sad",
    "url": "https://i.kym-cdn.com/photos/images/original/002/474/358/3c5.gif"
  },
  {
    "id": "47917_Bocchi-the-Rock-0007",
    "anime": "Bocchi the Rock!",
    "characters": [
      "Hitori Gotou",
      "Seika Ijichi"
    ],
    "sentiments": [
      "embarrassed"
    ],
    "category": "sad",
    "url": "https://64.media.tumblr.com/fb6e3b7c99feb1b3c78b76093538eea5/6d8a6af16d4d5072-2a/s540x810/e51f8960f17885ca2b70af0b8b6b12e68486e84e.gif"
  },
  {
    "id": "50388_Kunoichi-Tsubaki-no-Mune-no-Uchi-0001",
    "anime": "Kunoichi Tsubaki no Mune no Uchi",
    "characters": [
      "Tsubaki",
      "Sazanka"
    ],
    "sentiments": [
      "love"
    ],
    "category": "hug",
    "url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjnshFWe3-3AzlUTn1X415cvg9ZsVrl2hXlZcd8cDESPGWaaPsZXQjN8QOHBScrQ_w-tjpitKQpOYQaE5Se-Z63FULkItG-GWzl8UF53jS4lNXYFKdG2tcrFOodkcV_cFAwVyBstiy9TNah8_WJ7sNg1Ezk4xYWDqg6GKeNip9PcZ_8WtqCP0g/s1600/Kunoichi%20Tsubaki%20no%20Mune%20no%20Uchi%20-%20Episode%201%20-%20Suzanka%20Nibbles%20Tsubaki%27s%20Ear.gif"
  },
  {
    "id": "50388_Kunoichi-Tsubaki-no-Mune-no-Uchi-0002",
    "anime": "Kunoichi Tsubaki no Mune no Uchi",
    "characters": [
      "Tsubaki"
    ],
    "sentiments": [
      "love"
    ],
    "category": "hug",
    "url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg38layeyvqyNKZyCziiF7jn5rq0jqyrA96BgInuPYvAU6U8QE1Qhy7nluZXVjXxnHSvtE88pFounjD_umkLux9bzsAaWHk0g_8AarZK1UePe1eAVXYr8T2uVOo-V5OppV5H0QQeMW09kb--Gi0OW4fc1BjD5QhqmXLrR4QAV9WmoOsKPrV4a4/s1600/Kunoichi%20Tsubaki%20no%20Mune%20no%20Uchi%20-%20Episode%201%20-%20Tsubaki%20Turns%20Around.gif"
  },
  {
    "id": "50388_Kunoichi-Tsubaki-no-Mune-no-Uchi-0003",
    "anime": "Kunoichi Tsubaki no Mune no Uchi",
    "characters": [
      "Asagao"
    ],
    "sentiments": [
      "bored"
    ],
    "category": "sleep",
    "url": "https://c.tenor.com/f_oUv1HJmcAAAAAC/anime-yawn-asagao.gif"
  },
  {
    "id": "5680_K-On-0001",
    "anime": "K-On!",
    "characters": [
      "Yui Hirasawa"
    ],
    "sentiments": [
      "excited"
    ],
    "category": "happy",
    "url": "https://media.tenor.com/images/0588963747d633be3753fd5032c6ce13/tenor.gif"
  },
  {
    "id": "5680_K-On-0002",
    "anime": "K-On!",
    "characters": [
      "Mio Akiyama",
      "Ritsu Tainaka"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://media1.tenor.com/images/0258c0d29159494fd63eea0e001eda39/tenor.gif?itemid=4874936"
  },
  {
    "id": "5680_K-On-0003",
    "anime": "K-On!",
    "characters": [
      "Mio Akiyama"
    ],
    "sentiments": [
      "shock",
      "embarrassed"
    ],
    "category": "sad",
    "url": "https://media.giphy.com/media/93c09w31Ys65O/giphy.gif"
  },
  {
    "id": "5680_K-On-0004",
    "anime": "K-On!",
    "characters": [
      "Mio Akiyama"
    ],
    "sentiments": [
      "shock"
    ],
    "category": "shock",
    "url": "https://cdn.lowgif.com/full/a2f3bead4dc1030e-surprised-anime-gif-7-gif-images-download.gif"
  },
  {
    "id": "5680_K-On-0005",
    "anime": "K-On!",
    "characters": [
      "Yui Hirasawa"
    ],
    "sentiments": [
      "bored"
    ],
    "category": "sleep",
    "url": "https://media2.giphy.com/media/10N247rib4BlVC/giphy.gif"
  },
  {
    "id": "5680_K-On-0006",
    "anime": "K-On!",
    "characters": [
      "Yui Hirasawa",
      "Mio Akiyama",
      "Ritsu Tainaka",
      "Tsumugi Kotobuki"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://loginportal.funnyjunk.com/gifs/Anime_50fd22_6569568.gif"
  },
  {
    "id": "5680_K-On-0007",
    "anime": "K-On!",
    "characters": [
      "Mio Akiyama",
      "Tsumugi Kotobuki"
    ],
    "sentiments": [
      "eating",
      "crying",
      "attack"
    ],
    "category": "sad",
    "url": "https://c.tenor.com/9nLqnUoXz1UAAAAC/k-on-mugi.gif"
  },
  {
    "id": "5680_K-On-0008",
    "anime": "K-On!",
    "characters": [
      "Yui Hirasawa",
      "Ui Hirasawa"
    ],
    "sentiments": [],
    "category": "happy",
    "url": "https://thumbs.gfycat.com/FrequentTintedCivet-size_restricted.gif"
  },
  {
    "id": "5680_K-On-0009",
    "anime": "K-On!",
    "characters": [
      "Yui Hirasawa"
    ],
    "sentiments": [
      "excited"
    ],
    "category": "happy",
    "url": "https://c.tenor.com/jnhPQYYKv9UAAAAC/yui-thumbsup.gif"
  },
  {
    "id": "5680_K-On-0010",
    "anime": "K-On!",
    "characters": [
      "Azusa Nakano",
      "Yui Hirasawa"
    ],
    "sentiments": [
      "eating",
      "excited"
    ],
    "category": "sleep",
    "url": "https://image.myanimelist.net/ui/shfA9_ST1EUf-WVndI_XrVg97cR4Rxx05qC6apP-tmgpiPig7fp7DEvqMsBzH5YFDw4CZh3QNEjwmozfY085w4eT1DS3Y6kb8uMecgQFwD4"
  },
  {
    "id": "6213_Toaru-Kagaku-no-Railgun-0001",
    "anime": "Toaru Kagaku no Railgun",
    "characters": [
      "Kuroko Shirai"
    ],
    "sentiments": [
      "shock"
    ],
    "category": "shock",
    "url": "https://media1.tenor.com/images/f478dc907337344dd0f371f0ededf6b5/tenor.gif?itemid=5659602"
  },
  {
    "id": "8557_Shinryaku-Ika-Musume-0001",
    "anime": "Shinryaku! Ika Musume",
    "characters": [
      "Ika Musume"
    ],
    "sentiments": [
      "crying"
    ],
    "category": "sad",
    "url": "https://i.pinimg.com/originals/d6/48/c4/d648c410878fa7cc00ab5fd8bea713b3.gif"
  },
  {
    "id": "8557_Shinryaku-Ika-Musume-0002",
    "anime": "Shinryaku! Ika Musume",
    "characters": [
      "Ika Musume",
      "Takeru Aizawa"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://i.pinimg.com/originals/5a/51/5a/5a515addc7c29b7cd803efb92d0c783b.gif"
  },
  {
    "id": "8557_Shinryaku-Ika-Musume-0003",
    "anime": "Shinryaku! Ika Musume",
    "characters": [
      "Ika Musume"
    ],
    "sentiments": [
      "fail"
    ],
    "category": "sad",
    "url": "https://24.media.tumblr.com/35fed00732070b36364ab71b48aed26a/tumblr_n3buaxzmoZ1szx1oxo1_500.gif"
  },
  {
    "id": "8557_Shinryaku-Ika-Musume-0004",
    "anime": "Shinryaku! Ika Musume",
    "characters": [
      "Ika Musume",
      "Eiko Aizawa",
      "Takeru Aizawa"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://c.tenor.com/uqWksTlWcyIAAAAC/squid-girl-ika-musume-spaghetti-squid-ink.gif"
  },
  {
    "id": "8557_Shinryaku-Ika-Musume-0005",
    "anime": "Shinryaku! Ika Musume",
    "characters": [
      "Ika Musume",
      "Eiko Aizawa",
      "Chizuru Aizawa"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://64.media.tumblr.com/d797395a70c4a668167d3887db6fb835/f8be9eb72a4f3756-6e/s640x960/cc00c8e22a41a7156401caeb5e9cb71bf5656f5f.gif"
  },
  {
    "id": "8557_Shinryaku-Ika-Musume-0006",
    "anime": "Shinryaku! Ika Musume",
    "characters": [
      "Sanae Nagatsuki",
      "Ika Musume"
    ],
    "sentiments": [
      "attack"
    ],
    "category": "angry",
    "url": "https://media.giphy.com/media/11bY8RQnSLHwc0/giphy.gif"
  },
  {
    "id": "918_Gintama-0001",
    "anime": "Gintama",
    "characters": [
      "Gintoki Sakata",
      "Kagura"
    ],
    "sentiments": [
      "eating"
    ],
    "category": "sleep",
    "url": "https://thumbs.gfycat.com/AnguishedBothBlackcrappie-small.gif"
  },
  {
    "id": "918_Gintama-0002",
    "anime": "Gintama",
    "characters": [
      "Gintoki Sakata"
    ],
    "sentiments": [
      "shock"
    ],
    "category": "shock",
    "url": "https://i.pinimg.com/originals/e1/0d/69/e10d69ea47659c9a721f4882f01d34c3.gif"
  }
];
