import type { Locale } from '@/lib/i18n/types';

export const CAFE_SPOTIFY_PLAYLIST = {
  id: '5vVSfOsF8YRueAI1dOI0Lh',
  playlistUrl: 'https://open.spotify.com/playlist/5vVSfOsF8YRueAI1dOI0Lh',
  embedUrl: 'https://open.spotify.com/embed/playlist/5vVSfOsF8YRueAI1dOI0Lh?utm_source=generator&theme=0',
  embedHeight: 352,
} as const;

export const CAFE_ASSETS = {
  logo: '/images/Coffee/Logo.png',
  snowBg: '/images/Coffee/cozy_cafe_snow_bg.gif',
} as const;

export type CafeTempMood = 'hot' | 'iced';

export interface CafeMenuItem {
  id: string;
  temp: CafeTempMood;
  housePick?: boolean;
  priceLabel: string;
  accentHex: string;
  name: Record<Locale, string>;
  description: Record<Locale, string>;
  moodNote: Record<Locale, string>;
  fact: Record<Locale, string>;
}

/** Curated local café menu. */
export const CAFE_MENU_ITEMS: CafeMenuItem[] = [
  {
    id: 'seoul-vanilla-latte',
    temp: 'hot',
    housePick: true,
    priceLabel: 'Signature',
    accentHex: '#C97A42',
    name: { en: 'Cream Vanilla Latte', fil: 'Cream Vanilla Latte', ko: '크림 바닐라 라떼' },
    description: {
      en: 'Silky espresso folded with velvety steamed milk and a quiet hint of Madagascar vanilla.',
      fil: 'Malambot na espresso na hinaluan ng mainit na gatas at banayad na tamis ng vanilla.',
      ko: '부드러운 에스프레소와 따뜻한 우유, 마다가스카르 바닐라의 은은한 달콤함.',
    },
    moodNote: {
      en: 'Best for slow snowy mornings and reading notes by the window.',
      fil: 'Bagay sa mabagal na umaga habang nagbabasa ng mga sulat sa tabi ng bintana.',
      ko: '눈 오는 느린 아침, 창가에서 노트를 읽을 때 딱 좋아요.',
    },
    fact: {
      en: 'Steaming milk between 60°C and 65°C unlocks its natural sweetness without extra sugar.',
      fil: 'Ang pagpapainit ng gatas sa 60°C hanggang 65°C ay nagpapalabas ng natural nitong tamis.',
      ko: '우유를 60~65°C로 데우면 설탕 없이도 자연스러운 단맛이 살아나요.',
    },
  },
  {
    id: 'cinnamon-mocha',
    temp: 'hot',
    priceLabel: 'Warm',
    accentHex: '#7B4F32',
    name: { en: 'Cinnamon Oat Mocha', fil: 'Cinnamon Oat Mocha', ko: '시나몬 오트 모카' },
    description: {
      en: 'Dark cocoa, roasted espresso, and toasted oat milk dusted with warm cinnamon.',
      fil: 'Dark cocoa, matapang na espresso, at oat milk na may budbod ng mainit na cinnamon.',
      ko: '다크 코코아와 에스프레소, 오트 밀크에 시나몬을 살짝 얹었어요.',
    },
    moodNote: {
      en: 'Best for late-night editing sessions and writing AU drafts.',
      fil: 'Bagay sa late-night editing at pagsusulat ng mga bagong kwento.',
      ko: '밤늦게 편집하거나 AU 초안을 쓸 때 잘 어울려요.',
    },
    fact: {
      en: 'Cocoa and coffee both come from tropical plants whose seeds are roasted to develop aroma.',
      fil: 'Parehong mula sa tropikal na halaman ang cocoa at kape na iniihaw para lumabas ang bango.',
      ko: '코코아와 커피는 모두 열대 식물의 씨앗을 볶아 향을 끌어낸답니다.',
    },
  },
  {
    id: 'honey-yuzu-americano',
    temp: 'iced',
    housePick: true,
    priceLabel: 'Bright',
    accentHex: '#D48A3B',
    name: { en: 'Honey Yuzu Americano', fil: 'Honey Yuzu Americano', ko: '허니 유자 아메리카노' },
    description: {
      en: 'Chilled espresso over sparkling water with golden honey and fragrant citrus yuzu.',
      fil: 'Malamig na espresso sa sparkling water na may pulot at mabangong citrus na yuzu.',
      ko: '차가운 에스프레소에 탄산수, 꿀, 향긋한 유자를 더했어요.',
    },
    moodNote: {
      en: 'Best for bright afternoon browsing and scrolling the museum wall.',
      fil: 'Bagay sa maliwanag na hapon habang tumitingin sa gallery ng museo.',
      ko: '맑은 오후에 뮤지엄 벽을 둘러볼 때 상큼해요.',
    },
    fact: {
      en: 'Citrus notes pair naturally with lightly roasted beans, highlighting floral brightness.',
      fil: 'Bagay ang citrus sa light roast beans dahil pinalalabas nito ang preskong lasa.',
      ko: '시트러스 노트는 라이트 로스트 원두와 만나 꽃향기를 살려줘요.',
    },
  },
  {
    id: 'brown-sugar-einspanner',
    temp: 'iced',
    priceLabel: 'Café Classic',
    accentHex: '#8C5835',
    name: { en: 'Iced Einspänner', fil: 'Iced Einspänner', ko: '아이스 아인슈페너' },
    description: {
      en: 'Crisp iced Americano crowned with a thick cloud of lightly salted sweet cream.',
      fil: 'Malamig na Americano na may makapal at bahagyang maalat-matamis na cream sa ibabaw.',
      ko: '시원한 아메리카노 위에 짭짤달콤한 크림을 듬뿍 올렸어요.',
    },
    moodNote: {
      en: 'Best for a quick afternoon reset with your favorite playlist on loop.',
      fil: 'Bagay sa mabilisang pahinga habang pinakikinggan ang paborito mong playlist.',
      ko: '좋아하는 플레이리스트와 함께 오후 리셋하기 좋아요.',
    },
    fact: {
      en: 'Sipping an Einspänner without a straw lets you taste cream and coffee together.',
      fil: 'Sa Korean café culture, iniinom ito nang walang straw para malasahan nang sabay ang cream at kape.',
      ko: '빨대 없이 마시면 크림과 커피의 조화를 함께 느낄 수 있어요.',
    },
  },
  {
    id: 'matcha-cream-latte',
    temp: 'hot',
    priceLabel: 'Cozy Green',
    accentHex: '#5E8A63',
    name: { en: 'Roasted Hoji-Matcha Latte', fil: 'Roasted Hoji-Matcha Latte', ko: '호지 말차 라떼' },
    description: {
      en: 'Earthy whisked matcha softened with warm milk and toasted caramel undertones.',
      fil: 'Mabangong matcha na hinaluan ng mainit na gatas at banayad na lasang caramel.',
      ko: '고소한 말차에 따뜻한 우유와 은은한 카라멜 향을 더했어요.',
    },
    moodNote: {
      en: 'Best for calm weekends when you want warmth with gentle energy.',
      fil: 'Bagay sa tahimik na weekend kapag gusto mo ng mainit at magaan na inumin.',
      ko: '조용한 주말, 따뜻하고 부드러운 에너지가 필요할 때.',
    },
    fact: {
      en: 'Shade-grown tea leaves produce more L-theanine, giving matcha its smooth, steady calm.',
      fil: 'Ang shade-grown tea leaves ay may mas mataas na L-theanine na nagbibigay ng kalmadong pokus.',
      ko: '그늘에서 자란 찻잎은 L-테아닌이 풍부해 차분한 집중감을 줘요.',
    },
  },
  {
    id: 'cold-brew-caramel',
    temp: 'iced',
    priceLabel: 'Slow Brew',
    accentHex: '#A66336',
    name: { en: 'Sea Salt Caramel Cold Brew', fil: 'Sea Salt Caramel Cold Brew', ko: '씨솔트 카라멜 콜드브루' },
    description: {
      en: '16-hour steeped cold brew layered with silky caramel and a gentle pinch of sea salt.',
      fil: 'Cold brew na ibinabad nang 16 oras, may caramel syrup at kaunting sea salt.',
      ko: '16시간 저온 추출한 콜드브루에 카라멜과 소금 한 꼬집을 더했어요.',
    },
    moodNote: {
      en: 'Best for exploring the archive from top to bottom without rushing.',
      fil: 'Bagay sa marahang paglibot sa buong arkibo nang walang pagmamadali.',
      ko: '아카이브를 천천히 처음부터 끝까지 둘러볼 때 좋아요.',
    },
    fact: {
      en: 'Cold brewing extracts coffee slowly without heat, making the cup lower in bitterness.',
      fil: 'Ang malamig na pagbabad ay nagpapababa ng pait ng kape kaya mas swabe ito inumin.',
      ko: '찬물로 천천히 우려내 쓴맛이 적고 부드러운 맛이 나요.',
    },
  },
];

/** Curated subset of existing GALLERY_IMAGES ids from lib/nathlee.ts. */
export const CAFE_MUSEUM_IMAGE_IDS = [
  'together-hero', 'gehlee-hero', 'together-b2', 'nathan-hero',
  'together-b1', 'gehlee-b1', 'together-b4', 'nathan-editorial',
  'gehlee-b3', 'nathan-b2', 'gehlee-homecoming', 'together-b3',
  'nathan-style', 'gehlee-group', 'nathan-screen', 'gehlee-house',
  'nathan-house', 'gehlee-b2',
] as const;

export type CafeNoteMood = 'warm' | 'appreciation' | 'thought' | 'cheer';
export const CAFE_NOTE_MOODS: readonly CafeNoteMood[] = ['warm', 'appreciation', 'thought', 'cheer'] as const;
export interface CafeNote {
  id: string;
  message: string;
  authorName: string;
  authorUid: string;
  mood: CafeNoteMood;
  createdAt: string;
}

/* -------------------- Mood Selector -------------------- */
export type CafeMoodKey = 'sleepy' | 'happy' | 'romantic' | 'chill' | 'busy' | 'dreamy' | 'sad';

export interface CafeMoodOption {
  key: CafeMoodKey;
  emoji: string;
  accent: string;
  label: Record<Locale, string>;
  message: Record<Locale, string>;
  drink: string;
}

export const CAFE_MOODS: CafeMoodOption[] = [
  { key: 'sleepy', emoji: '☁️', accent: '#C9B8D9', label: { en: 'Sleepy', fil: 'Antok', ko: '졸려요' },
    message: { en: 'Soft morning energy. Let this cup wake you up gently.', fil: 'Banayad na umaga. Hayaan mong gisingin ka ng tasa na ito nang dahan-dahan.', ko: '포근한 아침 에너지. 이 한 잔이 살며시 깨워줄게요.' },
    drink: 'Cream Vanilla Latte' },
  { key: 'happy', emoji: '🌸', accent: '#F2B8C6', label: { en: 'Happy', fil: 'Masaya', ko: '행복해요' },
    message: { en: 'Your smile fits this café perfectly. Celebrate the little wins!', fil: 'Bagay na bagay ang ngiti mo sa café na ito. I-celebrate ang maliliit na panalo!', ko: '당신의 미소가 이 카페와 딱 어울려요. 작은 기쁨을 축하해요!' },
    drink: 'Strawberry Cream Latte' },
  { key: 'romantic', emoji: '💗', accent: '#E8A4B8', label: { en: 'Romantic', fil: 'Romantiko', ko: '설레요' },
    message: { en: 'Something sweet is in the air. This one feels like a love song.', fil: 'May matamis sa hangin. Parang love song ang inumin na ito.', ko: '달콤한 기운이 가득해요. 사랑 노래 같은 한 잔.' },
    drink: 'Rose Strawberry Milk' },
  { key: 'chill', emoji: '☕', accent: '#D5A477', label: { en: 'Chill', fil: 'Chill', ko: '여유로워요' },
    message: { en: 'No rush, no noise. Just you, a cozy seat, and a good brew.', fil: 'Walang pagmamadali. Ikaw, comfy na upuan, at masarap na kape.', ko: '서두르지 않아도 돼요. 편한 자리와 좋은 커피면 충분해요.' },
    drink: 'Iced Einspänner' },
  { key: 'busy', emoji: '📚', accent: '#A8C4A0', label: { en: 'Busy', fil: 'Abala', ko: '바빠요' },
    message: { en: 'You are doing great. Fuel up and take it one step at a time.', fil: 'Ang galing mo. Mag-refuel ka at isa-isang hakbang lang.', ko: '정말 잘하고 있어요. 한 모금 마시고 한 걸음씩 가요.' },
    drink: 'Sea Salt Caramel Cold Brew' },
  { key: 'dreamy', emoji: '✨', accent: '#DCC9A8', label: { en: 'Dreamy', fil: 'Nananaginip', ko: '몽글몽글' },
    message: { en: 'Let your mind wander somewhere soft and beautiful.', fil: 'Hayaan mong lumipad ang isip mo sa malambot at magandang lugar.', ko: '마음이 포근하고 아름다운 곳으로 흘러가게 두세요.' },
    drink: 'Honey Yuzu Americano' },
  { key: 'sad', emoji: '🌧️', accent: '#9FB3C8', label: { en: 'A Little Sad', fil: 'Medyo Malungkot', ko: '조금 슬퍼요' },
    message: { en: 'It is okay to feel this way. Here is a warm cup and a quiet corner for you.', fil: 'Okay lang na maramdaman mo yan. Heto ang mainit na tasa at tahimik na sulok para sa iyo.', ko: '그래도 괜찮아요. 따뜻한 한 잔과 조용한 구석을 준비했어요.' },
    drink: 'Cinnamon Oat Mocha' },
];

/* -------------------- Random Coffee Generator -------------------- */
export interface CafeDrink {
  id: string;
  name: string;
  emoji: string;
  color: string;
  description: Record<Locale, string>;
  note: Record<Locale, string>;
}

export const CAFE_DRINKS: CafeDrink[] = [
  { id: 'vanilla-latte', name: 'Vanilla Latte', emoji: '🍦', color: '#E8D2BA',
    description: { en: 'Smooth, creamy, and comforting with a sweet vanilla kiss.', fil: 'Smooth, creamy, at comforting na may tamis ng vanilla.', ko: '부드럽고 크리미하게, 바닐라의 달콤한 키스.' },
    note: { en: 'A classic hug in a cup.', fil: 'Parang yakap sa isang tasa.', ko: '한 잔에 담긴 포근한 포옹.' } },
  { id: 'strawberry-matcha', name: 'Strawberry Matcha', emoji: '🍓', color: '#C9D9B0',
    description: { en: 'Earthy matcha meets sweet strawberry for a pretty pink-green sip.', fil: 'Matcha at strawberry na pang-instagram ang ganda.', ko: '말차와 딸기가 만난 예쁜 핑크-그린 한 잔.' },
    note: { en: 'Too pretty not to smile.', fil: 'Ang ganda, mapapangiti ka.', ko: '너무 예뻐서 미소가 나와요.' } },
  { id: 'caramel-macchiato', name: 'Caramel Macchiato', emoji: '🍯', color: '#D9B07A',
    description: { en: 'Layered espresso with buttery caramel and cloud-like foam.', fil: 'Layered espresso na may buttery caramel at mala-ulap na foam.', ko: '버터리 카라멜과 구름 같은 폼이 층층이.' },
    note: { en: 'Sweet layers, just like a good day.', fil: 'Matamis na layers, parang magandang araw.', ko: '좋은 하루처럼 달콤한 레이어.' } },
  { id: 'iced-mocha', name: 'Iced Mocha', emoji: '🧊', color: '#A07A5E',
    description: { en: 'Chilled chocolate and espresso, bold but sweet.', fil: 'Malamig na tsokolate at espresso, matapang pero matamis.', ko: '시원한 초콜릿과 에스프레소, 진하지만 달콤해요.' },
    note: { en: 'Cool down and power up.', fil: 'Lumamig at mag-power up.', ko: '시원하게, 힘내게.' } },
  { id: 'honey-milk-tea', name: 'Honey Milk Tea', emoji: '🍵', color: '#E7CFA6',
    description: { en: 'Silky milk tea sweetened with golden honey.', fil: 'Malambot na milk tea na may gintong pulot.', ko: '황금빛 꿀로 달콤하게 만든 실키 밀크티.' },
    note: { en: 'Soft, sweet, and soothing.', fil: 'Malambot, matamis, at nakaka-relax.', ko: '부드럽고 달콤하고 편안해요.' } },
  { id: 'brown-sugar-latte', name: 'Brown Sugar Latte', emoji: '🤎', color: '#C89B6D',
    description: { en: 'Toasty brown sugar swirls melting into creamy milk.', fil: 'Brown sugar na natutunaw sa creamy na gatas.', ko: '크리미한 우유에 녹아드는 토스티 브라운 슈가.' },
    note: { en: 'A little sweetness goes a long way.', fil: 'Konting tamis, malaking saya.', ko: '작은 달콤함이 큰 힘이 돼요.' } },
  { id: 'strawberry-cream', name: 'Strawberry Cream Latte', emoji: '🌷', color: '#F0C9D2',
    description: { en: 'Dreamy strawberry milk topped with velvety cream.', fil: 'Pangarap na strawberry milk na may velvet cream.', ko: '벨벳 크림을 올린 꿈같은 딸기 밀크.' },
    note: { en: 'Pink, pretty, and perfectly you.', fil: 'Pink, pretty, at bagay sa iyo.', ko: '핑크하고 예쁘고, 딱 당신다워요.' } },
  { id: 'rose-milk', name: 'Rose Strawberry Milk', emoji: '🌹', color: '#EBCFD6',
    description: { en: 'Floral rose and sweet strawberry in a blush-pink milk.', fil: 'Rosas at strawberry sa blush-pink na gatas.', ko: '장미와 딸기가 어우러진 블러시 핑크 밀크.' },
    note: { en: 'A love letter in a glass.', fil: 'Love letter sa isang baso.', ko: '유리잔에 담긴 러브레터.' } },
];

/* -------------------- Daily Quotes -------------------- */
export const CAFE_QUOTES: Array<Record<Locale, string>> = [
  { en: 'Take your time. You are exactly where you need to be.', fil: 'Dahan-dahan lang. Nasa tamang lugar ka.', ko: '천천히 가도 괜찮아요. 지금 있는 곳이 딱 맞는 곳이에요.' },
  { en: 'A little coffee, a little peace, and a softer day.', fil: 'Konting kape, konting kapayapaan, at mas magaan na araw.', ko: '커피 한 잔, 평화 한 스푼, 조금 더 부드러운 하루.' },
  { en: 'You deserve a moment to breathe.', fil: 'Deserve mong huminga at magpahinga.', ko: '당신은 잠시 쉬어갈 자격이 있어요.' },
  { en: 'Some stories are better shared over coffee.', fil: 'May mga kwentong mas masarap ibahagi kasama ng kape.', ko: '어떤 이야기는 커피와 함께할 때 더 좋아요.' },
  { en: 'Small breaks make big days kinder.', fil: 'Ang maliliit na pahinga ay nagpapagaan ng malaking araw.', ko: '작은 휴식이 긴 하루를 다정하게 만들어요.' },
  { en: 'Be gentle with yourself today.', fil: 'Maging mabait ka sa sarili mo ngayong araw.', ko: '오늘은 스스로에게 다정해져요.' },
  { en: 'Good things brew slowly.', fil: 'Ang magagandang bagay ay dahan-dahang nabubuo.', ko: '좋은 일은 천천히 우려져요.' },
  { en: 'This is your sign to sip and smile.', fil: 'Sign mo na ito para humigop at ngumiti.', ko: '한 모금 마시고 웃으라는 신호예요.' },
];

/* -------------------- Audio Tracks / Playlist -------------------- */
export interface CafeTrack {
  id: string;
  title: string;
  artist: string;
  /** Local file from public/music/ (e.g. "/music/my-song.mp3") or a full https URL. */
  file: string;
  mood?: string;
}

/**
 * Café playlist config.
 * To add your own music:
 * 1. Drop MP3 files into: public/music/
 * 2. Add an entry here, e.g. { id: "my-song", title: "My Song", artist: "Artist", file: "/music/my-song.mp3" }
 */
export const CAFE_PLAYLIST: CafeTrack[] = [
  { id: 'good-night', title: 'Good Night', artist: 'FASSounds', file: 'https://cdn.pixabay.com/audio/2022/05/27/audio_1808fbf07a.mp3', mood: 'Lofi' },
  { id: 'lofi-study', title: 'Lofi Study', artist: 'FASSounds', file: 'https://cdn.pixabay.com/audio/2022/05/16/audio_1333613ea1.mp3', mood: 'Study' },
  { id: 'coffee-chill', title: 'Coffee Chill Out', artist: 'RomanBelov', file: 'https://cdn.pixabay.com/audio/2024/12/02/audio_2c5c8f1a99.mp3', mood: 'Chill' },
  { id: 'sweet-cafe', title: 'Sweet Cafe', artist: 'Radio Night', file: 'https://cdn.pixabay.com/audio/2024/09/10/audio_3c8e9c5b5a.mp3', mood: 'Sweet' },
];

/** Back-compat alias used by the player. */
export const CAFE_TRACKS: CafeTrack[] = CAFE_PLAYLIST;

/* -------------------- Timer Presets -------------------- */
export const CAFE_TIMER_PRESETS = [
  { id: 'quick', minutes: 5, label: { en: '5-min Coffee Break', fil: '5-min Coffee Break', ko: '5분 커피 브레이크' } },
  { id: 'relax', minutes: 10, label: { en: '10-min Relax', fil: '10-min Relax', ko: '10분 휴식' } },
  { id: 'study', minutes: 15, label: { en: '15-min Study Break', fil: '15-min Study Break', ko: '15분 공부 휴식' } },
] as const;

/* -------------------- Seasonal -------------------- */
export type CafeSeason = 'spring' | 'summer' | 'autumn' | 'winter';
export function getCafeSeason(date = new Date()): CafeSeason {
  const m = date.getMonth(); // 0-based
  if (m >= 2 && m <= 4) return 'spring';
  if (m >= 5 && m <= 7) return 'summer';
  if (m >= 8 && m <= 10) return 'autumn';
  return 'winter';
}
export const SEASON_META: Record<CafeSeason, { label: Record<Locale, string>; icon: string; accent: string }> = {
  spring: { label: { en: 'Spring Blossom', fil: 'Spring Blossom', ko: '봄꽃 시즌' }, icon: '🌸', accent: '#E8B7C8' },
  summer: { label: { en: 'Summer Breeze', fil: 'Summer Breeze', ko: '여름 바람' }, icon: '🍊', accent: '#F2C98A' },
  autumn: { label: { en: 'Autumn Warmth', fil: 'Autumn Warmth', ko: '가을 온기' }, icon: '🍂', accent: '#D5A477' },
  winter: { label: { en: 'Winter Cozy', fil: 'Winter Cozy', ko: '겨울 포근함' }, icon: '❄️', accent: '#C9D7E5' },
};
