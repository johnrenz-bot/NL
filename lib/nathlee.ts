/**
 * Shared content for the "Meet Nath & Lee" editorial series.
 *
 * Biographical facts are drawn from the editorial sources listed in
 * EDITORIAL_REFERENCES and are deliberately limited to what those
 * articles report. No personal details are invented.
 */

export type NathLeeId = 'nath' | 'lee';
export type GalleryPerson = NathLeeId | 'both';

export interface GalleryImage {
  id: string;
  src: string;
  alt: string;
  person: GalleryPerson;
  width: number;
  height: number;
  caption: string;
}

export const GALLERY_IMAGES: GalleryImage[] = [
  {
    id: 'nathan-hero',
    src: '/images/Nathan/nathan_hero.jpg',
    alt: 'Nathan Garcia seated in a camouflage hoodie, Cebu streetwear portrait',
    person: 'nath',
    width: 1440,
    height: 1800,
    caption: 'Camouflage streetwear, warm afternoon light.',
  },
  {
    id: 'nathan-b2',
    src: '/images/Nathan/nathanb2.jpg',
    alt: 'Nathan Garcia in a camouflage set and braided hair, seated on a grey couch',
    person: 'nath',
    width: 1440,
    height: 1800,
    caption: 'Studio ease - hood up, eyes to the side.',
  },
  {
    id: 'nathan-b3',
    src: '/images/Nathan/nathanb3.jpg',
    alt: 'Nathan Garcia reclining on a couch in a matching camouflage tracksuit',
    person: 'nath',
    width: 1440,
    height: 1801,
    caption: 'Off-duty: the full camo tracksuit.',
  },
  {
    id: 'gehlee-hero',
    src: '/images/Gehlee/Gehlee_hero.jpg',
    alt: 'Gehlee Dangca at a cafe counter wearing a fuzzy blue cardigan and white skirt',
    person: 'lee',
    width: 3008,
    height: 3008,
    caption: 'Warm cafe light, soft blue knit.',
  },
  {
    id: 'gehlee-b1',
    src: '/images/Gehlee/Gehleeb1.jpg',
    alt: 'Gehlee Dangca sitting at a picnic table in a pink tee and white skirt, looking at a tablet',
    person: 'lee',
    width: 2880,
    height: 3840,
    caption: 'Riverside afternoon, pink and white.',
  },
  {
    id: 'gehlee-b2',
    src: '/images/Gehlee/Gehleeb2.jpg',
    alt: 'Close-up of Gehlee Dangca in a pink Altica tee holding a tablet by a river park',
    person: 'lee',
    width: 2880,
    height: 3840,
    caption: 'Close crop - the pink tee series.',
  },
  {
    id: 'gehlee-b3',
    src: '/images/Gehlee/Gehleeb3.jpg',
    alt: 'Gehlee Dangca in a varsity jacket and timberland boots on a city street at night',
    person: 'lee',
    width: 1226,
    height: 1532,
    caption: 'Night street editorial, varsity and timberlands.',
  },
  {
    id: 'nathan-editorial',
    src: '/images/Nathan/Nathan.png',
    alt: 'Nathan Garcia in a black graphic tee and relaxed jeans beside a cargo truck',
    person: 'nath',
    width: 1080,
    height: 1350,
    caption: 'Streetwear editorial - black tee, wide denim.',
  },
  {
    id: 'nathan-container',
    src: '/images/Nathan/nathanc1.png',
    alt: 'Nathan Garcia standing inside a shipping container in layered streetwear',
    person: 'nath',
    width: 1080,
    height: 1350,
    caption: 'Layered plaids inside the container yard.',
  },
  {
    id: 'nathan-studio',
    src: '/images/Nathan/NathanModel.png',
    alt: 'Nathan Garcia in a studio wearing a black hoodie and wide-leg trousers',
    person: 'nath',
    width: 1080,
    height: 1350,
    caption: 'Studio set - hood up, silhouette wide.',
  },
  {
    id: 'nathan-house',
    src: '/images/Nathan/nathanhouse.png',
    alt: 'Nathan Garcia in his official Pinoy Big Brother: Collab 3.0 portrait',
    person: 'nath',
    width: 736,
    height: 920,
    caption: 'Official PBB: Collab 3.0 portrait.',
  },
  {
    id: 'nathan-screen',
    src: '/images/Nathan/nathanscreen.png',
    alt: 'Nathan Garcia smiling in a Pinoy Big Brother portrait, framing his face with one hand',
    person: 'nath',
    width: 736,
    height: 920,
    caption: 'Bahay ni Kuya portrait - a playful frame.',
  },
  {
    id: 'nathan-style',
    src: '/images/Nathan/nathanstyle.jpg',
    alt: 'Nathan Garcia in a High Minds streetwear campaign against a desert backdrop',
    person: 'nath',
    width: 3072,
    height: 4096,
    caption: 'High Minds campaign - desert set.',
  },
  {
    id: 'gehlee-audition',
    src: '/images/Gehlee/GehleeAudition.png',
    alt: 'Gehlee Dangca on a pageant stage wearing a Philippines sash',
    person: 'lee',
    width: 640,
    height: 943,
    caption: 'Pageant stage - the Philippines sash.',
  },
  {
    id: 'gehlee-homecoming',
    src: '/images/Gehlee/GehleeHomecoming.png',
    alt: 'Gehlee Dangca at an airport arrival holding bouquets of flowers',
    person: 'lee',
    width: 1600,
    height: 1200,
    caption: 'Homecoming - airport flowers.',
  },
  {
    id: 'gehlee-house',
    src: '/images/Gehlee/Gehleehouse.png',
    alt: 'Gehlee Dangca in her official Pinoy Big Brother: Collab 3.0 portrait',
    person: 'lee',
    width: 736,
    height: 920,
    caption: 'Official PBB: Collab 3.0 portrait.',
  },
  {
    id: 'gehlee-group',
    src: '/images/Gehlee/GehleetheGroup.jpg',
    alt: 'Gehlee Dangca performing in a pink varsity jacket on a K-pop stage',
    person: 'lee',
    width: 1440,
    height: 1799,
    caption: 'On stage - the pink varsity era.',
  },
  {
    id: 'together-hero',
    src: '/images/NathLee/nathleehero.png',
    alt: 'Nathan Garcia and Gehlee Dangca facing each other backstage',
    person: 'both',
    width: 735,
    height: 532,
    caption: 'Backstage - the two in one frame.',
  },
  {
    id: 'together-b1',
    src: '/images/NathLee/nathleeb1.png',
    alt: 'Nathan Garcia and Gehlee Dangca side by side at a Pinoy Big Brother moment',
    person: 'both',
    width: 736,
    height: 533,
    caption: 'Side by side - the PBB pair.',
  },
  {
    id: 'together-b2',
    src: '/images/NathLee/nathleeb2.png',
    alt: 'Nathan Garcia and Gehlee Dangca sitting together at the Pinoy Big Brother house',
    person: 'both',
    width: 735,
    height: 509,
    caption: 'Bahay ni Kuya - a quiet moment.',
  },
  {
    id: 'together-b3',
    src: '/images/NathLee/nathleeb3.png',
    alt: 'Gehlee Dangca hugging a housemate while Nathan Garcia watches in the Pinoy Big Brother hallway',
    person: 'both',
    width: 736,
    height: 552,
    caption: 'Hallway hugs inside the house.',
  },
  {
    id: 'together-b4',
    src: '/images/NathLee/nathleeb4.png',
    alt: 'Nathan Garcia and Gehlee Dangca seated together with scripts in hand',
    person: 'both',
    width: 736,
    height: 736,
    caption: 'Script in hand - the two in the house.',
  },
  {
    id: 'nathan-album-carpfp',
    src: '/images/Nathan/album/carpfp.png',
    alt: 'Nathan Garcia album image: carpfp',
    person: 'nath',
    width: 720,
    height: 720,
    caption: 'Album · carpfp',
  },
  {
    id: 'nathan-album-classic',
    src: '/images/Nathan/album/classic.png',
    alt: 'Nathan Garcia album image: classic',
    person: 'nath',
    width: 654,
    height: 668,
    caption: 'Album · classic',
  },
  {
    id: 'nathan-album-eat',
    src: '/images/Nathan/album/eat.png',
    alt: 'Nathan Garcia album image: eat',
    person: 'nath',
    width: 736,
    height: 921,
    caption: 'Album · eat',
  },
  {
    id: 'nathan-album-model',
    src: '/images/Nathan/album/model.png',
    alt: 'Nathan Garcia album image: model',
    person: 'nath',
    width: 735,
    height: 918,
    caption: 'Album · model',
  },
  {
    id: 'nathan-album-model2',
    src: '/images/Nathan/album/model2.png',
    alt: 'Nathan Garcia album image: model2',
    person: 'nath',
    width: 1200,
    height: 1498,
    caption: 'Album · model2',
  },
  {
    id: 'nathan-album-modell',
    src: '/images/Nathan/album/modell.png',
    alt: 'Nathan Garcia album image: modell',
    person: 'nath',
    width: 735,
    height: 920,
    caption: 'Album · modell',
  },
  {
    id: 'nathan-album-modelv',
    src: '/images/Nathan/album/modelv.png',
    alt: 'Nathan Garcia album image: modelv',
    person: 'nath',
    width: 1200,
    height: 1499,
    caption: 'Album · modelv',
  },
  {
    id: 'nathan-album-solo',
    src: '/images/Nathan/album/solo.png',
    alt: 'Nathan Garcia album image: solo',
    person: 'nath',
    width: 1200,
    height: 1799,
    caption: 'Album · solo',
  },
  {
    id: 'nathan-album-swag',
    src: '/images/Nathan/album/swag.png',
    alt: 'Nathan Garcia album image: swag',
    person: 'nath',
    width: 654,
    height: 719,
    caption: 'Album · swag',
  },
  {
    id: 'gehlee-album-g',
    src: '/images/Gehlee/album/G.png',
    alt: 'Gehlee Dangca album image: G',
    person: 'lee',
    width: 736,
    height: 1017,
    caption: 'Album · G',
  },
  {
    id: 'gehlee-album-g2',
    src: '/images/Gehlee/album/G2.png',
    alt: 'Gehlee Dangca album image: G2',
    person: 'lee',
    width: 736,
    height: 981,
    caption: 'Album · G2',
  },
  {
    id: 'gehlee-album-g3',
    src: '/images/Gehlee/album/G3.png',
    alt: 'Gehlee Dangca album image: G3',
    person: 'lee',
    width: 736,
    height: 981,
    caption: 'Album · G3',
  },
  {
    id: 'gehlee-album-g4',
    src: '/images/Gehlee/album/G4.png',
    alt: 'Gehlee Dangca album image: G4',
    person: 'lee',
    width: 736,
    height: 981,
    caption: 'Album · G4',
  },
  {
    id: 'gehlee-album-2pic',
    src: '/images/Gehlee/album/Gehlee-2pic.png',
    alt: 'Gehlee Dangca album image: Gehlee-2pic',
    person: 'lee',
    width: 736,
    height: 981,
    caption: 'Album · Gehlee-2pic',
  },
  {
    id: 'gehlee-album-2pic1',
    src: '/images/Gehlee/album/Gehlee-2pic1.png',
    alt: 'Gehlee Dangca album image: Gehlee-2pic1',
    person: 'lee',
    width: 736,
    height: 981,
    caption: 'Album · Gehlee-2pic1',
  },
  {
    id: 'gehlee-album-2pics',
    src: '/images/Gehlee/album/Gehlee-2pics.png',
    alt: 'Gehlee Dangca album image: Gehlee-2pics',
    person: 'lee',
    width: 736,
    height: 980,
    caption: 'Album · Gehlee-2pics',
  },
  {
    id: 'gehlee-album-popidol1',
    src: '/images/Gehlee/album/PopIdol1.png',
    alt: 'Gehlee Dangca album image: PopIdol1',
    person: 'lee',
    width: 483,
    height: 680,
    caption: 'Album · PopIdol1',
  },
  {
    id: 'gehlee-album-popidol2',
    src: '/images/Gehlee/album/Popidol2.png',
    alt: 'Gehlee Dangca album image: Popidol2',
    person: 'lee',
    width: 717,
    height: 717,
    caption: 'Album · Popidol2',
  },
  {
    id: 'gehlee-album-popidol3',
    src: '/images/Gehlee/album/Popidol3.png',
    alt: 'Gehlee Dangca album image: Popidol3',
    person: 'lee',
    width: 735,
    height: 927,
    caption: 'Album · Popidol3',
  },
  {
    id: 'gehlee-album-princess',
    src: '/images/Gehlee/album/Princess.png',
    alt: 'Gehlee Dangca album image: Princess',
    person: 'lee',
    width: 736,
    height: 1104,
    caption: 'Album · Princess',
  },
  {
    id: 'gehlee-album-princess1',
    src: '/images/Gehlee/album/Princess1.png',
    alt: 'Gehlee Dangca album image: Princess1',
    person: 'lee',
    width: 736,
    height: 1104,
    caption: 'Album · Princess1',
  },
  {
    id: 'gehlee-album-princess3',
    src: '/images/Gehlee/album/Princess3.png',
    alt: 'Gehlee Dangca album image: Princess3',
    person: 'lee',
    width: 736,
    height: 1104,
    caption: 'Album · Princess3',
  },
  {
    id: 'gehlee-album-princess4',
    src: '/images/Gehlee/album/Princess4.png',
    alt: 'Gehlee Dangca album image: Princess4',
    person: 'lee',
    width: 736,
    height: 1104,
    caption: 'Album · Princess4',
  },
];

export function galleryImage(id: string): GalleryImage {
  const image = GALLERY_IMAGES.find((item) => item.id === id);
  if (!image) throw new Error(`Unknown gallery image: ${id}`);
  return image;
}

export interface StoryBlock {
  index: string;
  eyebrow: string;
  title: string;
  paragraphs: string[];
  imageId?: string;
  imagePosition?: string;
}

export interface ProfileFact {
  label: string;
  value: string;
}

export interface ProfileData {
  id: NathLeeId;
  route: string;
  otherRoute: string;
  otherName: string;
  name: string;
  mononym: string;
  alias: string;
  city: string;
  region: string;
  disciplines: string[];
  heroImageId: string;
  heroPosition: string;
  lead: string;
  facts: ProfileFact[];
  blocks: StoryBlock[];
  quote: { text: string; translation?: string; attribution: string };
  galleryIds: string[];
  /** Album collection shown as its own grid gallery. */
  albumIds: string[];
}

export const PROFILE_NATH: ProfileData = {
  id: 'nath',
  route: '/nathlee/nath',
  otherRoute: '/nathlee/lee',
  otherName: 'Lee',
  name: 'Nathan Garcia',
  mononym: 'NATH',
  alias: 'Hustling Swag Stunner ng Cebu',
  city: 'Liloan, Cebu',
  region: 'Hip-hop · Streetwear · Dance',
  disciplines: ['Hip-Hop', 'Dance', 'Streetwear', 'Modeling', 'Acting', 'PBB Collab 3.0'],
  heroImageId: 'nathan-hero',
  heroPosition: 'center 18%',
  lead: "Cebu's hustling swag stunner - a dancer turned streetwear model and Star Magic actor, now one of the housemates inside Pinoy Big Brother: Celebrity Collab Edition 3.0.",
  facts: [
    { label: 'Born', value: 'April 16, 2008' },
    { label: 'Hometown', value: 'Liloan, Cebu' },
    { label: 'Agency', value: 'Star Magic' },
    { label: 'Trained at', value: 'G-Force Dance Center' },
    { label: 'Runway', value: 'BENCH Fashion Week SS26' },
    { label: 'Series', value: 'PBB Collab 3.0' },
  ],
  blocks: [
    {
      index: '01',
      eyebrow: 'Origins',
      title: 'Early Life & Background',
      imageId: 'nathan-b2',
      imagePosition: 'center 30%',
      paragraphs: [
        'Nathan Garcia was born on April 16, 2008. After his parents separated, he grew up in Liloan, Cebu with his father, continuing his studies while taking on whatever work he could to help the family - fetching water, collecting recyclables, and selling food on the street.',
        'He has spoken openly inside Bahay ni Kuya about that chapter: he and his father later returned to Manila hoping to reconcile with his mother, and when his father was imprisoned, Nathan carried even more responsibility at a young age. Rather than hiding it, he brings that story into his national TV run as motivation.',
      ],
    },
    {
      index: '02',
      eyebrow: 'Movement',
      title: 'Dance & Performance Journey',
      imageId: 'nathan-b3',
      imagePosition: 'center 28%',
      paragraphs: [
        'Dancing became his way out of childhood shyness. His aunt, Clang Garcia, enrolled Nathan and two of his siblings at G-Force Dance Center in Cebu, where he trained and found the confidence he now projects on stage.',
        'He built a following on TikTok with streetwear looks and dance edits set to Filipino rap - the digital foundation that led to brand work and, eventually, television.',
      ],
    },
    {
      index: '03',
      eyebrow: 'Style',
      title: 'Fashion & Modeling',
      imageId: 'nathan-style',
      imagePosition: 'center 32%',
      paragraphs: [
        "Streetwear is his native language. Nathan has modeled for Filipino labels including DBTK, High Minds, and Prettiest, and walked BENCH Fashion Week's Spring/Summer 2026 presentation in the HUMAN x Mimaaaaaaaaw collaboration titled 'All Walks'.",
        'What began as modeling and brand collaborations on social media led to a talent manager discovering him, opening the door to acting.',
      ],
    },
    {
      index: '04',
      eyebrow: 'Screen',
      title: 'Acting & Entertainment',
      imageId: 'nathan-screen',
      imagePosition: 'center 22%',
      paragraphs: [
        "Now a Star Magic artist - ABS-CBN's talent management arm - Nathan has appeared in television dramas and is described by the agency as a rising talent with 'effortless charm and versatile potential as an artist.'",
        'His runway ease translates naturally to screen: the same confidence that carries a streetwear look carries a scene.',
      ],
    },
    {
      index: '05',
      eyebrow: 'The House',
      title: 'Pinoy Big Brother Journey',
      imageId: 'nathan-house',
      imagePosition: 'center 20%',
      paragraphs: [
        'Nathan entered the PBB house on October 24, 2026 as part of Pinoy Big Brother: Celebrity Collab Edition 3.0, the Kapuso-Kapamilya collaboration that brought 16 housemates under one roof. He was introduced as the Hustling Swag Stunner ng Cebu.',
        "Housemates and viewers have responded to his playful charm and his leadership during weekly tasks. In November he became one of the week's eviction nominees - a reminder that his run is built on both personality and grit.",
      ],
    },
  ],
  quote: {
    text: 'Marami na akong hinarap na hamon para sa aking pamilya, at ngayon mga hamon naman sa Bahay ni Kuya ang aking haharapin para sa aking mga pangarap.',
    translation:
      'I have already faced many challenges for my family, and now I will face the challenges inside Kuya\u2019s house for my dreams.',
    attribution: 'Nathan Garcia, PBB introduction video (as reported by Cebu Daily News)',
  },
  galleryIds: [
    'nathan-hero',
    'nathan-style',
    'nathan-editorial',
    'nathan-container',
    'nathan-studio',
    'nathan-b2',
    'nathan-b3',
    'nathan-house',
    'nathan-screen',
  ],
  albumIds: [
    'nathan-album-carpfp',
    'nathan-album-classic',
    'nathan-album-eat',
    'nathan-album-model',
    'nathan-album-model2',
    'nathan-album-modell',
    'nathan-album-modelv',
    'nathan-album-solo',
    'nathan-album-swag',
  ],
};

export const PROFILE_LEE: ProfileData = {
  id: 'lee',
  route: '/nathlee/lee',
  otherRoute: '/nathlee/nath',
  otherName: 'Nath',
  name: 'Gehlee Dangca',
  mononym: 'LEE',
  alias: 'Darling K-pop Idol ng Las Pi\u00f1as',
  city: 'Las Pi\u00f1as City',
  region: 'K-pop · Performance · Editorial',
  disciplines: ['K-Pop', 'Vocals', 'Performance', 'Modeling', 'Pageantry', 'PBB Collab 3.0'],
  heroImageId: 'gehlee-hero',
  heroPosition: 'center 30%',
  lead: "Las Pi\u00f1as' darling K-pop idol - a pageant-trained performer who went from local runways to Universe Ticket, eight-member UNIS, and a 2026 solo homecoming, now inside Pinoy Big Brother: Celebrity Collab Edition 3.0.",
  facts: [
    { label: 'Born', value: 'August 19, 2007' },
    { label: 'Hometown', value: 'Las Pi\u00f1as City' },
    { label: 'Group', value: 'UNIS (2024\u20132026)' },
    { label: 'Debut single', value: '"Closer" (2026)' },
    { label: 'Label', value: 'Universal Records PH' },
    { label: 'Series', value: 'PBB Collab 3.0' },
  ],
  blocks: [
    {
      index: '01',
      eyebrow: 'Origins',
      title: 'Early Life & Background',
      imageId: 'gehlee-b1',
      imagePosition: 'center 35%',
      paragraphs: [
        'Gehlee Gimena Dangca was born on August 19, 2007 and grew up in Las Pi\u00f1as. Friends and fans know her as Cherry or Gehl; her pageant days earned her the nickname Princess.',
        'She studied at San Beda College Alabang and St. Paul College Pasig, and grew up in a close family with two brothers, Third and Galvin. She has described a shy childhood and credits voice lessons and pageantry with giving her the confidence to perform.',
      ],
    },
    {
      index: '02',
      eyebrow: 'Poise',
      title: 'Beauty Pageant & Modeling Journey',
      imageId: 'gehlee-audition',
      imagePosition: 'center 30%',
      paragraphs: [
        'Gehlee entered pageantry and fashion modeling at 12, building the poise that would later make survival-show stages feel familiar. She modeled for local skincare, apparel, fashion, and flower brands, and took ambassadorial roles for several organizations.',
        'When she auditioned for a K-pop reality show, she framed it as a different stage for the same skill set: "It\'s new now because instead of a pageant, it\'s an audition... I\'ve got a lot of courage in me."',
      ],
    },
    {
      index: '03',
      eyebrow: 'The Audition',
      title: 'Universe Ticket',
      imageId: 'gehlee-b2',
      imagePosition: 'center 30%',
      paragraphs: [
        "Universe Ticket premiered on SBS on November 18, 2023 with 82 contestants from around the world competing for a spot in an eight-member group. The show's PRISM pyramid system ranked contestants from M to P; Gehlee climbed from R to S and secured her place in the final line-up.",
        'She was only the second Filipina confirmed for the group, after Elisia Parmisano. In her introduction video she drew the Philippine flag and said she was proud to represent the country.',
      ],
    },
    {
      index: '04',
      eyebrow: 'The Group',
      title: 'UNIS & K-pop Career',
      imageId: 'gehlee-group',
      imagePosition: 'center 22%',
      paragraphs: [
        'UNIS debuted on March 27, 2024 with the mini album We UNIS. Their catalog includes "Superwoman," "Curious," and "Swicy," and their fans are known as EverAfter.',
        'The group built a notable following in the Philippines, visiting for a 2025 fan sign tour and fan con, and headlined Otaku Pop Fes 2026 at Okada Manila in April. UNIS disbanded on September 26, 2026; Gehlee thanked fans on Weverse.',
      ],
    },
    {
      index: '05',
      eyebrow: 'Homecoming',
      title: 'Solo Career & Philippine Entertainment',
      imageId: 'gehlee-homecoming',
      imagePosition: 'center 35%',
      paragraphs: [
        'She returned to the Philippines in September 2026 to pursue a solo career and continue her studies, signing with Universal Records Philippines, with GLXY Talent Management and Star Horizon TV Production overseeing her Philippine activities.',
        'Her first solo single, "Closer," arrived in October 2026 - a track about new romance, the excitement and nervousness of wanting to be closer to someone.',
      ],
    },
    {
      index: '06',
      eyebrow: 'The House',
      title: 'Pinoy Big Brother Journey',
      imageId: 'gehlee-house',
      imagePosition: 'center 18%',
      paragraphs: [
        'She entered Pinoy Big Brother: Celebrity Collab Edition 3.0 as "Ang Darling K-pop Idol ng Las Pi\u00f1as," trading arena stages for the intimacy of Bahay ni Kuya.',
        'During a task where housemates shared a special item from home, she chose her mother\u2019s jewelry set and spoke about the woman who accompanied her through auditions and took her daily calls from Korea: "It felt like a breath of fresh air. It felt like home."',
      ],
    },
  ],
  quote: {
    text: "I'm gonna maximize my time here and make sure her efforts to bring me here pay off.",
    attribution: 'Gehlee Dangca on her mother, Pinoy Big Brother (as reported by GMA News)',
  },
  galleryIds: [
    'gehlee-hero',
    'gehlee-group',
    'gehlee-audition',
    'gehlee-homecoming',
    'gehlee-b1',
    'gehlee-b2',
    'gehlee-b3',
    'gehlee-house',
  ],
  albumIds: [
    'gehlee-album-g',
    'gehlee-album-g2',
    'gehlee-album-g3',
    'gehlee-album-g4',
    'gehlee-album-2pic',
    'gehlee-album-2pic1',
    'gehlee-album-2pics',
    'gehlee-album-popidol1',
    'gehlee-album-popidol2',
    'gehlee-album-popidol3',
    'gehlee-album-princess',
    'gehlee-album-princess1',
    'gehlee-album-princess3',
    'gehlee-album-princess4',
  ],
};

export const PROFILES: ProfileData[] = [PROFILE_NATH, PROFILE_LEE];

export interface Reference {
  id: string;
  publication: string;
  title: string;
  date: string;
  url: string;
  people: NathLeeId[];
}

export const EDITORIAL_REFERENCES: Reference[] = [
  {
    id: 'cdn-nathan',
    publication: 'Cebu Daily News (Inquirer)',
    title: "Who is Nathan Garcia, Cebu's 'Hustling Swag Stunner' in 'PBB Collab 3.0'?",
    date: 'October 25, 2026',
    url: 'https://cebudailynews.inquirer.net/778828/who-is-nathan-garcia-cebus-hustling-swag-stunner-in-pbb-collab-3-0',
    people: ['nath'],
  },
  {
    id: 'gma-nathan',
    publication: 'GMA Entertainment',
    title: "Get to know Nathan Garcia of 'PBB Collab 3.0'",
    date: 'November 29, 2026',
    url: 'https://www.gmanetwork.com/entertainment/photos/get-to-know-nathan-garcia-of-pbb-collab-30/28535/387591/',
    people: ['nath'],
  },
  {
    id: 'abs-nathan',
    publication: 'ABS-CBN Entertainment',
    title: "Who is Nathan Garcia, one of this week's PBB eviction nominees?",
    date: 'November 10, 2026',
    url: 'https://www.abs-cbn.com/entertainment/showbiz/movies-series/2026/11/10/who-is-nathan-garcia-one-of-this-week-s-pbb-eviction-nominees-1302',
    people: ['nath'],
  },
  {
    id: 'preview-nathan',
    publication: 'Preview Philippines',
    title: "Who Is Nathan Garcia? 5 Things About the 'Hustling Swag Stunner' of PBB",
    date: 'December 9, 2026',
    url: 'https://www.preview.ph/culture/entertainment/nathan-garcia-facts-a8071-20261209-bsc',
    people: ['nath'],
  },
  {
    id: 'gma-gehlee',
    publication: 'GMA News Online',
    title: "'PBB Collab 3.0': Meet Gehlee Dangca, 'Ang Darling K-Pop Idol ng Las Pi\u00f1as'",
    date: 'November 6, 2026',
    url: 'https://www.gmanetwork.com/news/showbiz/chikaminute/1008258/pbb-collab-3-0-meet-gehlee-dangca-ang-darling-k-pop-idol-ng-las-pi-as/story/',
    people: ['lee'],
  },
  {
    id: 'abs-gehlee',
    publication: 'ABS-CBN Entertainment',
    title: 'Gehlee Dangca returns to Philippines to launch solo career after UNIS',
    date: 'September 26, 2026',
    url: 'https://www.abs-cbn.com/entertainment/showbiz/music/2026/9/26/gehlee-dangca-returns-to-philippines-to-launch-solo-career-after-unis-2336',
    people: ['lee'],
  },
  {
    id: 'pep-gehlee',
    publication: 'PEP.ph',
    title: 'Meet Gehlee Dangca, the Pink Princess of K-pop girl group Unis',
    date: 'January 26, 2024',
    url: 'https://www.pep.ph/peptionary/178425/gehlee-dangca-a5157-20240126',
    people: ['lee'],
  },
  {
    id: 'pep-spotlight',
    publication: 'PEP Spotlight',
    title: 'Gehlee Dangca interview feature (video)',
    date: '2024',
    url: 'https://www.pep.ph/videos/video/k15SqcRGFXN80aM613A',
    people: ['lee'],
  },
];

export interface ArtistAccount {
  person: NathLeeId;
  platform: string;
  handle: string;
  url: string;
  note: string;
}

export const ARTIST_ACCOUNTS: ArtistAccount[] = [
  {
    person: 'nath',
    platform: 'Instagram',
    handle: '@nathan_garciiiaaa',
    url: 'https://www.instagram.com/nathan_garciiiaaa/',
    note: 'Handle credited in GMA Entertainment coverage, November 2026.',
  },
  {
    person: 'lee',
    platform: 'Instagram',
    handle: '@gehlee_dangca',
    url: 'https://www.instagram.com/gehlee_dangca/',
    note: 'Handle credited in GMA News coverage, November 2026.',
  },
];
