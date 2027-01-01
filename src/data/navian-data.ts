import type {
  NavianAttribute,
  NavianCharacter,
  NavianColor,
  NavianPattern,
  NavianShape,
  NavianSize,
} from '../types';

/**
 * NAVIAN CHARACTER REGISTRY (完全独立アセット管理)
 * ---------------------------------------------------------
 * 正規ナビアン12系統×進化3段階（通常・エボル・ラスエボ）の36体。各属性2系統で、ぷるん系はぷるんスライム・森ぷる・サンセットぷるの3系統。
 * 画像はNAVI CHARACTERサイトの素材を同梱したもの（assets/navians/）。
 * 特徴データ（色・形・はね・ツノ・もよう）は絵の見た目に合わせて付けている。
 */
export const NAVIAN_REGISTRY: readonly NavianCharacter[] = [
  {
    id: 'hinoko-ember-newt',
    name: 'ひのこイモリ',
    attribute: 'fire',
    image: 'assets/navians/hinoko-ember-newt.webp',
    features: {
      color: 'red',
      shape: 'triangle',
      hasWings: false,
      hornCount: 0,
      pattern: 'stripes',
      size: 'small',
    },
    bio: 'しっぽの ほのおが ゆれる ひのこのナビアン。げんきいっぱい！',
  },
  {
    id: 'hinoko-ember-newt-evolved',
    name: 'ひのこイモリ・エボル',
    attribute: 'fire',
    image: 'assets/navians/hinoko-ember-newt-evolved.webp',
    features: {
      color: 'red',
      shape: 'triangle',
      hasWings: false,
      hornCount: 0,
      pattern: 'stripes',
      size: 'medium',
    },
    bio: 'ひのこイモリの しんかした すがた。せなかの トゲと ほのおが パワーアップ！',
  },
  {
    id: 'hinoko-ember-newt-lastevo',
    name: 'ひのこイモリ・ラスエボ',
    attribute: 'fire',
    image: 'assets/navians/hinoko-ember-newt-lastevo.webp',
    features: {
      color: 'red',
      shape: 'triangle',
      hasWings: false,
      hornCount: 0,
      pattern: 'stripes',
      size: 'large',
    },
    bio: 'ひのこイモリの ラスエボ。からだじゅう ほのおの たてがみで かっこいい！',
  },
  {
    id: 'purun-little-magic-slime',
    name: 'ぷるんスライム',
    attribute: 'water',
    image: 'assets/navians/purun-little-magic-slime.webp',
    features: {
      color: 'blue',
      shape: 'round',
      hasWings: false,
      hornCount: 1,
      pattern: 'spots',
      size: 'small',
    },
    bio: 'あたまの くるりんが 1ぽん。ぷるぷる まほうの スライムだよ。',
  },
  {
    id: 'purun-little-magic-slime-evolved',
    name: 'ぷるんスライム・エボル',
    attribute: 'water',
    image: 'assets/navians/purun-little-magic-slime-evolved.webp',
    features: {
      color: 'blue',
      shape: 'round',
      hasWings: true,
      hornCount: 1,
      pattern: 'spots',
      size: 'medium',
    },
    bio: 'ぷるんスライムの しんかした すがた。むらさきの はねが はえたよ！',
  },
  {
    id: 'purun-little-magic-slime-lastevo',
    name: 'ぷるんスライム・ラスエボ',
    attribute: 'water',
    image: 'assets/navians/purun-little-magic-slime-lastevo.webp',
    features: {
      color: 'blue',
      shape: 'round',
      hasWings: true,
      hornCount: 1,
      pattern: 'spots',
      size: 'large',
    },
    bio: 'ぷるんスライムの ラスエボ。ほしぞらの マントで よぞらを とぶよ。',
  },
  {
    id: 'happa-squirrel-leafy',
    name: 'はっぱリス',
    attribute: 'grass',
    image: 'assets/navians/happa-squirrel-leafy.webp',
    features: {
      color: 'green',
      shape: 'round',
      hasWings: false,
      hornCount: 0,
      pattern: 'plain',
      size: 'small',
    },
    bio: 'はっぱの ぼうしを かぶった もりのリス。どんぐりが だいすき！',
  },
  {
    id: 'happa-squirrel-leafy-evolved',
    name: 'はっぱリス・エボル',
    attribute: 'grass',
    image: 'assets/navians/happa-squirrel-leafy-evolved.webp',
    features: {
      color: 'green',
      shape: 'round',
      hasWings: false,
      hornCount: 0,
      pattern: 'plain',
      size: 'medium',
    },
    bio: 'はっぱリスの しんかした すがた。しっぽが もっと ふさふさに！',
  },
  {
    id: 'happa-squirrel-leafy-lastevo',
    name: 'はっぱリス・ラスエボ',
    attribute: 'grass',
    image: 'assets/navians/happa-squirrel-leafy-lastevo.webp',
    features: {
      color: 'green',
      shape: 'round',
      hasWings: false,
      hornCount: 0,
      pattern: 'plain',
      size: 'large',
    },
    bio: 'はっぱリスの ラスエボ。おおきな 木の てっぺんで もりを まもるよ。',
  },
  {
    id: 'lantern-firefly',
    name: 'ランタンホタル',
    attribute: 'light',
    image: 'assets/navians/lantern-firefly.webp',
    features: {
      color: 'yellow',
      shape: 'round',
      hasWings: true,
      hornCount: 2,
      pattern: 'stripes',
      size: 'small',
    },
    bio: 'おしりの ランタンが ぴかぴか。ひかる しょっかくが 2ほんあるよ。',
  },
  {
    id: 'lantern-firefly-evolved',
    name: 'ランタンホタル・エボル',
    attribute: 'light',
    image: 'assets/navians/lantern-firefly-evolved.webp',
    features: {
      color: 'yellow',
      shape: 'round',
      hasWings: true,
      hornCount: 2,
      pattern: 'stripes',
      size: 'medium',
    },
    bio: 'ランタンホタルの しんかした すがた。はねが おおきく なったよ！',
  },
  {
    id: 'lantern-firefly-lastevo',
    name: 'ランタンホタル・ラスエボ',
    attribute: 'light',
    image: 'assets/navians/lantern-firefly-lastevo.webp',
    features: {
      color: 'yellow',
      shape: 'round',
      hasWings: true,
      hornCount: 2,
      pattern: 'stripes',
      size: 'large',
    },
    bio: 'ランタンホタルの ラスエボ。りょうてに ランタンを もって よるを てらすよ。',
  },
  {
    id: 'komorin-little-night-bat',
    name: 'こもりんナイトバット',
    attribute: 'dark',
    image: 'assets/navians/komorin-little-night-bat.webp',
    features: {
      color: 'purple',
      shape: 'triangle',
      hasWings: true,
      hornCount: 2,
      pattern: 'plain',
      size: 'small',
    },
    bio: 'むらさきの はねで よるを とぶ コウモリ。おおきな みみが 2つ！',
  },
  {
    id: 'komorin-little-night-bat-evolved',
    name: 'こもりんナイトバット・エボル',
    attribute: 'dark',
    image: 'assets/navians/komorin-little-night-bat-evolved.webp',
    features: {
      color: 'purple',
      shape: 'triangle',
      hasWings: true,
      hornCount: 2,
      pattern: 'plain',
      size: 'medium',
    },
    bio: 'こもりんナイトバットの しんかした すがた。おうかんみたいな かざりが ついたよ。',
  },
  {
    id: 'komorin-little-night-bat-lastevo',
    name: 'こもりんナイトバット・ラスエボ',
    attribute: 'dark',
    image: 'assets/navians/komorin-little-night-bat-lastevo.webp',
    features: {
      color: 'purple',
      shape: 'triangle',
      hasWings: true,
      hornCount: 2,
      pattern: 'star',
      size: 'large',
    },
    bio: 'こもりんナイトバットの ラスエボ。ほしもようの はねで よぞらの おうさま！',
  },
  {
    id: 'houkiboshi',
    name: 'ホウキボシ',
    attribute: 'wind',
    image: 'assets/navians/houkiboshi.webp',
    features: {
      color: 'yellow',
      shape: 'star',
      hasWings: false,
      hornCount: 0,
      pattern: 'star',
      size: 'small',
    },
    bio: 'ほしの マークが かわいい かぜのナビアン。ながい かみが なびくよ。',
  },
  {
    id: 'houkiboshi-evolved',
    name: 'ホウキボシ・エボル',
    attribute: 'wind',
    image: 'assets/navians/houkiboshi-evolved.webp',
    features: {
      color: 'yellow',
      shape: 'star',
      hasWings: false,
      hornCount: 0,
      pattern: 'star',
      size: 'medium',
    },
    bio: 'ホウキボシの しんかした すがた。きんの かんむりが きらり！',
  },
  {
    id: 'houkiboshi-lastevo',
    name: 'ホウキボシ・ラスエボ',
    attribute: 'wind',
    image: 'assets/navians/houkiboshi-lastevo.webp',
    features: {
      color: 'yellow',
      shape: 'star',
      hasWings: false,
      hornCount: 0,
      pattern: 'star',
      size: 'large',
    },
    bio: 'ホウキボシの ラスエボ。にじいろの かみで そらを かけぬけるよ。',
  },
  {
    id: 'forest-puru',
    name: '森ぷる',
    attribute: 'grass',
    image: 'assets/navians/forest-puru.webp',
    features: {
      color: 'green',
      shape: 'round',
      hasWings: false,
      hornCount: 1,
      pattern: 'spots',
      size: 'small',
    },
    bio: 'はっぱと どんぐりを つけた もりの ぷるん。あたまの めが 1ぽん！',
  },
  {
    id: 'forest-puru-evolved',
    name: '森ぷる・エボル',
    attribute: 'grass',
    image: 'assets/navians/forest-puru-evolved.webp',
    features: {
      color: 'green',
      shape: 'round',
      hasWings: false,
      hornCount: 1,
      pattern: 'spots',
      size: 'medium',
    },
    bio: '森ぷるの しんかした すがた。どんぐりの かざりが ふえたよ。',
  },
  {
    id: 'forest-puru-lastevo',
    name: '森ぷる・ラスエボ',
    attribute: 'grass',
    image: 'assets/navians/forest-puru-lastevo.webp',
    features: {
      color: 'green',
      shape: 'round',
      hasWings: false,
      hornCount: 2,
      pattern: 'spots',
      size: 'large',
    },
    bio: '森ぷるの ラスエボ。えだの ツノが 2ほん、もりの まもりがみ！',
  },
  {
    id: 'sunset-puru',
    name: 'サンセットぷる',
    attribute: 'fire',
    image: 'assets/navians/sunset-puru.webp',
    features: {
      color: 'pink',
      shape: 'round',
      hasWings: false,
      hornCount: 1,
      pattern: 'spots',
      size: 'small',
    },
    bio: 'ゆうやけいろの ぷるん。あたまの くるりんが 1ぽん！',
  },
  {
    id: 'sunset-puru-evolved',
    name: 'サンセットぷる・エボル',
    attribute: 'fire',
    image: 'assets/navians/sunset-puru-evolved.webp',
    features: {
      color: 'pink',
      shape: 'round',
      hasWings: true,
      hornCount: 1,
      pattern: 'spots',
      size: 'medium',
    },
    bio: 'サンセットぷるの しんかした すがた。ちいさな はねが はえたよ。',
  },
  {
    id: 'sunset-puru-lastevo',
    name: 'サンセットぷる・ラスエボ',
    attribute: 'fire',
    image: 'assets/navians/sunset-puru-lastevo.webp',
    features: {
      color: 'pink',
      shape: 'round',
      hasWings: true,
      hornCount: 1,
      pattern: 'spots',
      size: 'large',
    },
    bio: 'サンセットぷるの ラスエボ。ゆうやけの そらを およぐみたい！',
  },
  {
    id: 'coral-bubble-crab',
    name: 'コーラルバブルクラブ',
    attribute: 'water',
    image: 'assets/navians/coral-bubble-crab.webp',
    features: {
      color: 'pink',
      shape: 'square',
      hasWings: false,
      hornCount: 2,
      pattern: 'spots',
      size: 'small',
    },
    bio: 'サンゴと あわを せおった カニ。おおきな ハサミが じまん！',
  },
  {
    id: 'coral-bubble-crab-evolved',
    name: 'コーラルバブルクラブ・エボル',
    attribute: 'water',
    image: 'assets/navians/coral-bubble-crab-evolved.webp',
    features: {
      color: 'pink',
      shape: 'square',
      hasWings: false,
      hornCount: 2,
      pattern: 'spots',
      size: 'medium',
    },
    bio: 'コーラルバブルクラブの しんかした すがた。サンゴの かんむりが りっぱに！',
  },
  {
    id: 'coral-bubble-crab-lastevo',
    name: 'コーラルバブルクラブ・ラスエボ',
    attribute: 'water',
    image: 'assets/navians/coral-bubble-crab-lastevo.webp',
    features: {
      color: 'pink',
      shape: 'square',
      hasWings: false,
      hornCount: 2,
      pattern: 'spots',
      size: 'large',
    },
    bio: 'コーラルバブルクラブの ラスエボ。うみの おうさまみたいな ハサミ！',
  },
  {
    id: 'rainbow-shell-snail',
    name: 'レインボーシェル・スネイル',
    attribute: 'light',
    image: 'assets/navians/rainbow-shell-snail.webp',
    features: {
      color: 'pink',
      shape: 'round',
      hasWings: false,
      hornCount: 2,
      pattern: 'spots',
      size: 'small',
    },
    bio: 'にじいろの からを せおった カタツムリ。めが 2ほん ぴょこん！',
  },
  {
    id: 'rainbow-shell-snail-evolved',
    name: 'レインボーシェル・スネイル・エボル',
    attribute: 'light',
    image: 'assets/navians/rainbow-shell-snail-evolved.webp',
    features: {
      color: 'pink',
      shape: 'round',
      hasWings: false,
      hornCount: 2,
      pattern: 'spots',
      size: 'medium',
    },
    bio: 'レインボーシェル・スネイルの しんかした すがた。からが たかく のびたよ。',
  },
  {
    id: 'rainbow-shell-snail-lastevo',
    name: 'レインボーシェル・スネイル・ラスエボ',
    attribute: 'light',
    image: 'assets/navians/rainbow-shell-snail-lastevo.webp',
    features: {
      color: 'pink',
      shape: 'round',
      hasWings: false,
      hornCount: 2,
      pattern: 'spots',
      size: 'large',
    },
    bio: 'レインボーシェル・スネイルの ラスエボ。にじの とうみたいな から！',
  },
  {
    id: 'kasaneko',
    name: 'カサネコ',
    attribute: 'dark',
    image: 'assets/navians/kasaneko.webp',
    features: {
      color: 'purple',
      shape: 'triangle',
      hasWings: false,
      hornCount: 2,
      pattern: 'plain',
      size: 'small',
    },
    bio: 'かさに かくれた よるの ネコ。みみが 2つ ぴょこん！',
  },
  {
    id: 'kasaneko-evolved',
    name: 'カサネコ・エボル',
    attribute: 'dark',
    image: 'assets/navians/kasaneko-evolved.webp',
    features: {
      color: 'purple',
      shape: 'triangle',
      hasWings: true,
      hornCount: 2,
      pattern: 'star',
      size: 'medium',
    },
    bio: 'カサネコの しんかした すがた。かさが はねみたいに ひらいたよ。',
  },
  {
    id: 'kasaneko-lastevo',
    name: 'カサネコ・ラスエボ',
    attribute: 'dark',
    image: 'assets/navians/kasaneko-lastevo.webp',
    features: {
      color: 'purple',
      shape: 'triangle',
      hasWings: true,
      hornCount: 2,
      pattern: 'plain',
      size: 'large',
    },
    bio: 'カサネコの ラスエボ。むらさきの かさで よるを とぶ！',
  },
  {
    id: 'haru-swallow',
    name: 'はるツバメ',
    attribute: 'wind',
    image: 'assets/navians/haru-swallow.webp',
    features: {
      color: 'blue',
      shape: 'triangle',
      hasWings: true,
      hornCount: 0,
      pattern: 'plain',
      size: 'small',
    },
    bio: 'あおい はねで はるの かぜに のる ツバメ。',
  },
  {
    id: 'haru-swallow-evolved',
    name: 'はるツバメ・エボル',
    attribute: 'wind',
    image: 'assets/navians/haru-swallow-evolved.webp',
    features: {
      color: 'blue',
      shape: 'triangle',
      hasWings: true,
      hornCount: 0,
      pattern: 'plain',
      size: 'medium',
    },
    bio: 'はるツバメの しんかした すがた。はねが おおきく なったよ。',
  },
  {
    id: 'haru-swallow-lastevo',
    name: 'はるツバメ・ラスエボ',
    attribute: 'wind',
    image: 'assets/navians/haru-swallow-lastevo.webp',
    features: {
      color: 'blue',
      shape: 'triangle',
      hasWings: true,
      hornCount: 0,
      pattern: 'plain',
      size: 'large',
    },
    bio: 'はるツバメの ラスエボ。ながい おで そらを きりさく！',
  },
];

export const ATTR_LABELS: Record<NavianAttribute, { label: string; color: string; bg: string }> = {
  fire: { label: 'ほのお', color: '#EF553F', bg: '#FFE2D8' },
  water: { label: 'みず', color: '#3999E8', bg: '#D9F0FF' },
  grass: { label: 'くさ', color: '#48A85B', bg: '#DCF7DF' },
  light: { label: 'ひかり', color: '#E5B83E', bg: '#FFF2C2' },
  dark: { label: 'やみ', color: '#493568', bg: '#EFE0FF' },
  wind: { label: 'かぜ', color: '#7A8699', bg: '#FFFFFF' },
};

export const COLOR_LABELS: Record<NavianColor, string> = {
  red: 'あかい',
  blue: 'あおい',
  green: 'みどりの',
  yellow: 'きいろい',
  purple: 'むらさきの',
  pink: 'ピンクの',
};

export const SHAPE_LABELS: Record<NavianShape, string> = {
  round: 'まるい形',
  square: 'しかくい形',
  triangle: 'さんかくの形',
  star: 'ほしの形',
};

export const PATTERN_LABELS: Record<NavianPattern, string> = {
  plain: 'もようなし',
  stripes: 'しましまもよう',
  spots: 'みずたまもよう',
  star: 'ほしもよう',
};

export const SIZE_LABELS: Record<NavianSize, string> = {
  small: 'ちいさい',
  medium: 'ちゅうくらい',
  large: 'おおきい',
};

const navianMap = new Map<string, NavianCharacter>(
  NAVIAN_REGISTRY.map((n) => [n.id, n]),
);

export function getAllNavians(): readonly NavianCharacter[] {
  return NAVIAN_REGISTRY;
}

export function getNavianById(id: string): NavianCharacter {
  return navianMap.get(id) ?? NAVIAN_REGISTRY[0];
}

/** 進化の段階: 0=しんかまえ, 1=エボル, 2=ラスエボ */
export type EvolutionStage = 0 | 1 | 2;

export const STAGE_LABELS: Record<EvolutionStage, string> = {
  0: 'しんかまえ',
  1: 'エボル',
  2: 'ラスエボ',
};

export function getEvolutionStage(n: NavianCharacter): EvolutionStage {
  if (n.id.endsWith('-lastevo')) return 2;
  if (n.id.endsWith('-evolved')) return 1;
  return 0;
}

/** 同じ系統（進化ファミリー）のID。接尾辞を外したもの */
export function getFamilyId(n: NavianCharacter): string {
  return n.id.replace(/-(evolved|lastevo)$/, '');
}

export function getEvolutionFamily(n: NavianCharacter): NavianCharacter[] {
  const fam = getFamilyId(n);
  return NAVIAN_REGISTRY.filter((x) => getFamilyId(x) === fam).sort(
    (a, b) => getEvolutionStage(a) - getEvolutionStage(b),
  );
}

export function getFamilies(): NavianCharacter[][] {
  const seen = new Set<string>();
  const out: NavianCharacter[][] = [];
  for (const n of NAVIAN_REGISTRY) {
    const fam = getFamilyId(n);
    if (!seen.has(fam)) {
      seen.add(fam);
      out.push(getEvolutionFamily(n));
    }
  }
  return out;
}

export function createNavianImg(
  navian: NavianCharacter,
  opts?: {
    silhouette?: boolean;
    className?: string;
    alt?: string;
    sizeScale?: number;
  },
): HTMLImageElement {
  const img = document.createElement('img');
  img.src = opts?.silhouette && navian.silhouette ? navian.silhouette : navian.image;
  img.alt = opts?.alt ?? navian.name;
  img.draggable = false;
  img.decoding = 'sync';
  img.className = `navian-sprite ${opts?.silhouette ? 'is-silhouette' : ''} ${opts?.className ?? ''}`.trim();
  if (opts?.sizeScale && opts.sizeScale !== 1) {
    img.style.setProperty('--navian-scale', String(opts.sizeScale));
  }
  return img;
}

const preloadedImages: HTMLImageElement[] = [];

export function preloadNavianImages(): void {
  if (preloadedImages.length > 0) return;
  for (const n of NAVIAN_REGISTRY) {
    const img = new Image();
    img.src = n.image;
    preloadedImages.push(img);
  }
}
