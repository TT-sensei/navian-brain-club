import { DIFFICULTY_CONFIGS } from '../../core/difficulty';
import {
  COLOR_LABELS,
  createNavianImg,
  getAllNavians,
  PATTERN_LABELS,
  SHAPE_LABELS,
  SIZE_LABELS,
} from '../../data/navian-data';
import type { NavianCharacter } from '../../types';
import { spawnSparkles, TimerBag, type MinigameContext, type MinigameModule } from '../base';

interface SearchPrompt {
  promptText: string;
  test: (n: NavianCharacter) => boolean;
}

const SIMPLE_PROMPTS: readonly SearchPrompt[] = [
  { promptText: 'はねのある ナビアン', test: (n) => n.features.hasWings },
  { promptText: 'はねのない ナビアン', test: (n) => !n.features.hasWings },
  { promptText: 'ツノが 2ほんある ナビアン', test: (n) => n.features.hornCount === 2 },
  { promptText: 'ツノが 1ぽんある ナビアン', test: (n) => n.features.hornCount === 1 },
  { promptText: `${SHAPE_LABELS.round}の ナビアン`, test: (n) => n.features.shape === 'round' },
  { promptText: `${SHAPE_LABELS.triangle}の ナビアン`, test: (n) => n.features.shape === 'triangle' },
  { promptText: `${SHAPE_LABELS.star}の ナビアン`, test: (n) => n.features.shape === 'star' },
  { promptText: `${PATTERN_LABELS.stripes}の ナビアン`, test: (n) => n.features.pattern === 'stripes' },
  { promptText: `${PATTERN_LABELS.spots}の ナビアン`, test: (n) => n.features.pattern === 'spots' },
  { promptText: `${PATTERN_LABELS.star}の ナビアン`, test: (n) => n.features.pattern === 'star' },
  { promptText: `${COLOR_LABELS.red} ナビアン`, test: (n) => n.features.color === 'red' },
  { promptText: `${COLOR_LABELS.blue} ナビアン`, test: (n) => n.features.color === 'blue' },
  { promptText: `${COLOR_LABELS.green} ナビアン`, test: (n) => n.features.color === 'green' },
  { promptText: `${COLOR_LABELS.yellow} ナビアン`, test: (n) => n.features.color === 'yellow' },
  { promptText: `${COLOR_LABELS.purple} ナビアン`, test: (n) => n.features.color === 'purple' },
  { promptText: `${COLOR_LABELS.pink} ナビアン`, test: (n) => n.features.color === 'pink' },
  { promptText: `${COLOR_LABELS.white} ナビアン`, test: (n) => n.features.color === 'white' },
  { promptText: `${SHAPE_LABELS.square}の ナビアン`, test: (n) => n.features.shape === 'square' },
  { promptText: 'ツノのない ナビアン', test: (n) => n.features.hornCount === 0 },
  { promptText: `${PATTERN_LABELS.plain}の ナビアン`, test: (n) => n.features.pattern === 'plain' },
  { promptText: `${SIZE_LABELS.large} ナビアン`, test: (n) => n.features.size === 'large' },
  { promptText: `${SIZE_LABELS.small} ナビアン`, test: (n) => n.features.size === 'small' },
];

const COMPOUND_PROMPTS: readonly SearchPrompt[] = [
  {
    promptText: 'はねがあって、ツノがない ナビアン',
    test: (n) => n.features.hasWings && n.features.hornCount === 0,
  },
  {
    promptText: 'はねがあって、ほしもようの ナビアン',
    test: (n) => n.features.hasWings && n.features.pattern === 'star',
  },
  {
    promptText: 'まるい形で、はねがある ナビアン',
    test: (n) => n.features.shape === 'round' && n.features.hasWings,
  },
  {
    promptText: 'はねがなくて、みずたまもようの ナビアン',
    test: (n) => !n.features.hasWings && n.features.pattern === 'spots',
  },
  {
    promptText: 'ツノがあって、はねがある ナビアン',
    test: (n) => n.features.hornCount > 0 && n.features.hasWings,
  },
  {
    promptText: 'はねがあって、おおきい ナビアン',
    test: (n) => n.features.hasWings && n.features.size === 'large',
  },
  {
    promptText: 'しましまもようで、ツノがある ナビアン',
    test: (n) => n.features.pattern === 'stripes' && n.features.hornCount > 0,
  },
  {
    promptText: 'ピンクで、みずたまもようの ナビアン',
    test: (n) => n.features.color === 'pink' && n.features.pattern === 'spots',
  },
  {
    promptText: 'しかくい形で、ツノが 2ほんある ナビアン',
    test: (n) => n.features.shape === 'square' && n.features.hornCount === 2,
  },
  {
    promptText: 'まるい形で、ちいさい ナビアン',
    test: (n) => n.features.shape === 'round' && n.features.size === 'small',
  },
  {
    promptText: 'ピンクで、はねがない ナビアン',
    test: (n) => n.features.color === 'pink' && !n.features.hasWings,
  },
  {
    promptText: 'きいろくて、ツノがある ナビアン',
    test: (n) => n.features.color === 'yellow' && n.features.hornCount > 0,
  },
  {
    promptText: 'しろくて、はねがある ナビアン',
    test: (n) => n.features.color === 'white' && n.features.hasWings,
  },
  {
    promptText: 'まるい形で、ほしもようの ナビアン',
    test: (n) => n.features.shape === 'round' && n.features.pattern === 'star',
  },
  {
    promptText: 'さんかくの形で、ツノが 2ほんある ナビアン',
    test: (n) => n.features.shape === 'triangle' && n.features.hornCount === 2,
  },
  {
    promptText: 'あかくて、はねがある ナビアン',
    test: (n) => n.features.color === 'red' && n.features.hasWings,
  },
  {
    promptText: 'みどりで、はねがない ナビアン',
    test: (n) => n.features.color === 'green' && !n.features.hasWings,
  },
];

type PropKind =
  | 'tree'
  | 'bush'
  | 'rock'
  | 'tent'
  | 'bench'
  | 'barrel'
  | 'mushroom'
  | 'signpost'
  | 'beach_umbrella'
  | 'sandcastle'
  | 'palm_tree'
  | 'treasure_chest'
  | 'gift_box'
  | 'toy_blocks'
  | 'carousel_tent'
  | 'balloon_bunch'
  | 'campfire'
  | 'telescope'
  | 'rocket_toy'
  | 'lantern_post'
  | 'lollipop_tree'
  | 'cupcake_house'
  | 'flower_cluster'
  | 'cookie_bench';

interface HidingPose {
  /** Offset from prop's bottom-center anchor (px) */
  dx: number;
  dy: number;
  /** Initial playful peek rotation (deg) */
  tilt: number;
  /** Relative z-index offset against covering prop (-2 = behind, +2 = in front/on top) */
  zOffset: number;
}

interface PropDef {
  kind: PropKind;
  src: string;
  width: number;
  height: number;
  weight: number;
  hitRadius: number;
  noFlip?: boolean;
  poses: readonly HidingPose[];
}

interface FieldTheme {
  id: 'park' | 'beach' | 'toypark' | 'starrycamp' | 'candygarden';
  label: string;
  icon: string;
  bgSrc: string;
  bgColor: string;
  rustleMsg: string;
  propKinds: readonly PropKind[];
  isBlocked?: (nx: number, ny: number) => boolean;
}

const PROP_DEFS: readonly PropDef[] = [
  // Park / shared props
  {
    kind: 'bush',
    src: 'assets/props/bush.webp',
    width: 140,
    height: 140,
    weight: 5,
    hitRadius: 54,
    poses: [
      { dx: 0, dy: -78, tilt: 0, zOffset: -2 },
      { dx: -58, dy: -24, tilt: -10, zOffset: -2 },
      { dx: 58, dy: -24, tilt: 10, zOffset: -2 },
    ],
  },
  {
    kind: 'tree',
    src: 'assets/props/tree.webp',
    width: 204,
    height: 204,
    weight: 4,
    hitRadius: 68,
    poses: [
      { dx: -50, dy: -10, tilt: -10, zOffset: -2 },
      { dx: 50, dy: -10, tilt: 10, zOffset: -2 },
      { dx: 0, dy: 8, tilt: 0, zOffset: 2 },
    ],
  },
  {
    kind: 'rock',
    src: 'assets/props/rock.webp',
    width: 126,
    height: 126,
    weight: 3,
    hitRadius: 50,
    poses: [
      { dx: 0, dy: -68, tilt: 0, zOffset: -2 },
      { dx: -54, dy: -14, tilt: -9, zOffset: -2 },
      { dx: 54, dy: -14, tilt: 9, zOffset: -2 },
    ],
  },
  {
    kind: 'tent',
    src: 'assets/props/tent.webp',
    width: 176,
    height: 176,
    weight: 3,
    hitRadius: 62,
    poses: [
      { dx: -68, dy: -12, tilt: -10, zOffset: -2 },
      { dx: 68, dy: -12, tilt: 10, zOffset: -2 },
      { dx: -16, dy: -4, tilt: 0, zOffset: 2 },
    ],
  },
  {
    kind: 'bench',
    src: 'assets/props/bench.webp',
    width: 150,
    height: 150,
    weight: 2,
    hitRadius: 56,
    poses: [
      { dx: 0, dy: -36, tilt: 0, zOffset: 2 },
      { dx: -16, dy: -82, tilt: -6, zOffset: -2 },
    ],
  },
  {
    kind: 'barrel',
    src: 'assets/props/barrel.webp',
    width: 116,
    height: 116,
    weight: 3,
    hitRadius: 48,
    poses: [
      { dx: 0, dy: -82, tilt: 0, zOffset: -2 },
      { dx: 54, dy: -14, tilt: 10, zOffset: -2 },
      { dx: -54, dy: -14, tilt: -10, zOffset: -2 },
    ],
  },
  {
    kind: 'mushroom',
    src: 'assets/props/mushroom.webp',
    width: 118,
    height: 118,
    weight: 3,
    hitRadius: 48,
    poses: [
      { dx: -48, dy: -8, tilt: -10, zOffset: -2 },
      { dx: 48, dy: -8, tilt: 10, zOffset: -2 },
      { dx: 0, dy: -76, tilt: 0, zOffset: 2 },
    ],
  },
  {
    kind: 'signpost',
    src: 'assets/props/signpost.webp',
    width: 144,
    height: 144,
    weight: 2,
    hitRadius: 46,
    noFlip: true,
    poses: [
      { dx: -38, dy: -10, tilt: -10, zOffset: -2 },
      { dx: 38, dy: -10, tilt: 10, zOffset: -2 },
    ],
  },
  // Beach props
  {
    kind: 'beach_umbrella',
    src: 'assets/props/beach_umbrella.webp',
    width: 176,
    height: 176,
    weight: 5,
    hitRadius: 62,
    poses: [
      { dx: -52, dy: -8, tilt: -10, zOffset: -2 },
      { dx: 52, dy: -8, tilt: 10, zOffset: -2 },
      { dx: 0, dy: 4, tilt: 0, zOffset: 2 },
    ],
  },
  {
    kind: 'sandcastle',
    src: 'assets/props/sandcastle.webp',
    width: 158,
    height: 158,
    weight: 4,
    hitRadius: 58,
    poses: [
      { dx: -62, dy: -12, tilt: -10, zOffset: -2 },
      { dx: 62, dy: -12, tilt: 10, zOffset: -2 },
      { dx: 0, dy: -88, tilt: 0, zOffset: -2 },
    ],
  },
  {
    kind: 'palm_tree',
    src: 'assets/props/palm_tree.webp',
    width: 210,
    height: 210,
    weight: 4,
    hitRadius: 64,
    poses: [
      { dx: -44, dy: -10, tilt: -10, zOffset: -2 },
      { dx: 44, dy: -10, tilt: 10, zOffset: -2 },
      { dx: 0, dy: 6, tilt: 0, zOffset: 2 },
    ],
  },
  {
    kind: 'treasure_chest',
    src: 'assets/props/treasure_chest.webp',
    width: 136,
    height: 136,
    weight: 4,
    hitRadius: 54,
    poses: [
      { dx: 0, dy: -84, tilt: 0, zOffset: -2 },
      { dx: -58, dy: -14, tilt: -9, zOffset: -2 },
      { dx: 58, dy: -14, tilt: 9, zOffset: -2 },
    ],
  },
  // Toy Park props
  {
    kind: 'gift_box',
    src: 'assets/props/gift_box.webp',
    width: 140,
    height: 140,
    weight: 5,
    hitRadius: 54,
    poses: [
      { dx: -58, dy: -12, tilt: -10, zOffset: -2 },
      { dx: 58, dy: -12, tilt: 10, zOffset: -2 },
      { dx: 0, dy: -90, tilt: 0, zOffset: -2 },
    ],
  },
  {
    kind: 'toy_blocks',
    src: 'assets/props/toy_blocks.webp',
    width: 150,
    height: 150,
    weight: 5,
    hitRadius: 56,
    poses: [
      { dx: -62, dy: -12, tilt: -10, zOffset: -2 },
      { dx: 62, dy: -12, tilt: 10, zOffset: -2 },
      { dx: 0, dy: -88, tilt: 0, zOffset: -2 },
    ],
  },
  {
    kind: 'carousel_tent',
    src: 'assets/props/carousel_tent.webp',
    width: 184,
    height: 184,
    weight: 4,
    hitRadius: 64,
    poses: [
      { dx: -66, dy: -12, tilt: -10, zOffset: -2 },
      { dx: 66, dy: -12, tilt: 10, zOffset: -2 },
      { dx: 0, dy: -46, tilt: 0, zOffset: 2 },
    ],
  },
  {
    kind: 'balloon_bunch',
    src: 'assets/props/balloon_bunch.webp',
    width: 152,
    height: 152,
    weight: 4,
    hitRadius: 52,
    poses: [
      { dx: -44, dy: -10, tilt: -10, zOffset: -2 },
      { dx: 44, dy: -10, tilt: 10, zOffset: -2 },
    ],
  },
  // Starry Camp props
  {
    kind: 'campfire',
    src: 'assets/props/campfire.webp',
    width: 136,
    height: 136,
    weight: 4,
    hitRadius: 52,
    poses: [
      { dx: -60, dy: -12, tilt: -8, zOffset: -2 },
      { dx: 60, dy: -12, tilt: 8, zOffset: -2 },
    ],
  },
  {
    kind: 'telescope',
    src: 'assets/props/telescope.webp',
    width: 148,
    height: 148,
    weight: 4,
    hitRadius: 50,
    poses: [
      { dx: -48, dy: -10, tilt: -10, zOffset: -2 },
      { dx: 48, dy: -10, tilt: 10, zOffset: -2 },
    ],
  },
  {
    kind: 'rocket_toy',
    src: 'assets/props/rocket_toy.webp',
    width: 170,
    height: 170,
    weight: 4,
    hitRadius: 56,
    poses: [
      { dx: -52, dy: -14, tilt: -10, zOffset: -2 },
      { dx: 52, dy: -14, tilt: 10, zOffset: -2 },
    ],
  },
  {
    kind: 'lantern_post',
    src: 'assets/props/lantern_post.webp',
    width: 90,
    height: 180,
    weight: 3,
    hitRadius: 46,
    poses: [
      { dx: -42, dy: -10, tilt: -10, zOffset: -2 },
      { dx: 42, dy: -10, tilt: 10, zOffset: -2 },
    ],
  },
  // Candy Garden props
  {
    kind: 'lollipop_tree',
    src: 'assets/props/lollipop_tree.webp',
    width: 184,
    height: 184,
    weight: 5,
    hitRadius: 60,
    poses: [
      { dx: -46, dy: -10, tilt: -10, zOffset: -2 },
      { dx: 46, dy: -10, tilt: 10, zOffset: -2 },
      { dx: 0, dy: 6, tilt: 0, zOffset: 2 },
    ],
  },
  {
    kind: 'cupcake_house',
    src: 'assets/props/cupcake_house.webp',
    width: 178,
    height: 178,
    weight: 4,
    hitRadius: 62,
    poses: [
      { dx: -64, dy: -12, tilt: -10, zOffset: -2 },
      { dx: 64, dy: -12, tilt: 10, zOffset: -2 },
      { dx: 0, dy: -40, tilt: 0, zOffset: 2 },
    ],
  },
  {
    kind: 'flower_cluster',
    src: 'assets/props/flower_cluster.webp',
    width: 146,
    height: 146,
    weight: 5,
    hitRadius: 54,
    poses: [
      { dx: 0, dy: -78, tilt: 0, zOffset: -2 },
      { dx: -58, dy: -20, tilt: -10, zOffset: -2 },
      { dx: 58, dy: -20, tilt: 10, zOffset: -2 },
    ],
  },
  {
    kind: 'cookie_bench',
    src: 'assets/props/cookie_bench.webp',
    width: 152,
    height: 152,
    weight: 3,
    hitRadius: 56,
    poses: [
      { dx: 0, dy: -36, tilt: 0, zOffset: 2 },
      { dx: -20, dy: -82, tilt: -6, zOffset: -2 },
    ],
  },
];

const PROP_MAP = new Map<PropKind, PropDef>(PROP_DEFS.map((p) => [p.kind, p]));

const FIELD_THEMES: readonly FieldTheme[] = [
  {
    id: 'park',
    label: '森のこうえん',
    icon: '🌳',
    bgSrc: 'assets/backgrounds/search_field.webp',
    bgColor: '#9AD86A',
    rustleMsg: 'ガサゴソ… ここには かくれて いないみたい！',
    propKinds: ['bush', 'tree', 'rock', 'tent', 'bench', 'barrel', 'mushroom', 'signpost'],
    isBlocked: (nx, ny) => {
      // Pond in search_field.webp occupies roughly x in [0.72, 0.99], y in [0.32, 0.62]
      const dx = (nx - 0.86) / 0.16;
      const dy = (ny - 0.47) / 0.16;
      return dx * dx + dy * dy < 1;
    },
  },
  {
    id: 'beach',
    label: 'うみべのビーチ',
    icon: '🏖️',
    bgSrc: 'assets/backgrounds/search_beach.webp',
    bgColor: '#F3D28F',
    rustleMsg: 'ザザーン… ここには かくれて いないみたい！',
    propKinds: [
      'beach_umbrella',
      'sandcastle',
      'palm_tree',
      'treasure_chest',
      'rock',
      'barrel',
      'signpost',
      'bench',
    ],
    isBlocked: (nx, ny) => {
      // Ocean surf along top-right shoreline
      return ny < 0.15 + Math.max(0, nx - 0.22) * 0.16;
    },
  },
  {
    id: 'toypark',
    label: 'おもちゃゆうえんち',
    icon: '🎡',
    bgSrc: 'assets/backgrounds/search_toypark.webp',
    bgColor: '#F7EBD5',
    rustleMsg: 'カタカタ… ここには かくれて いないみたい！',
    propKinds: [
      'gift_box',
      'toy_blocks',
      'carousel_tent',
      'balloon_bunch',
      'bench',
      'signpost',
      'bush',
    ],
  },
  {
    id: 'starrycamp',
    label: 'ほしぞらキャンプ',
    icon: '✨',
    bgSrc: 'assets/backgrounds/search_starrycamp.webp',
    bgColor: '#2B4C59',
    rustleMsg: 'キラキラ… ここには かくれて いないみたい！',
    propKinds: [
      'campfire',
      'telescope',
      'rocket_toy',
      'lantern_post',
      'tent',
      'tree',
      'rock',
      'mushroom',
      'barrel',
    ],
  },
  {
    id: 'candygarden',
    label: 'おかしのおはなばたけ',
    icon: '🍭',
    bgSrc: 'assets/backgrounds/search_candygarden.webp',
    bgColor: '#B8E986',
    rustleMsg: 'ふわっ… ここには かくれて いないみたい！',
    propKinds: [
      'lollipop_tree',
      'cupcake_house',
      'flower_cluster',
      'cookie_bench',
      'mushroom',
      'bush',
      'signpost',
    ],
  },
];

const preloadedFieldImages: HTMLImageElement[] = [];

export function preloadSearchFieldAssets(): void {
  if (preloadedFieldImages.length > 0) return;
  for (const theme of FIELD_THEMES) {
    const bg = new Image();
    bg.decoding = 'sync';
    bg.src = theme.bgSrc;
    preloadedFieldImages.push(bg);
  }
  for (const def of PROP_DEFS) {
    const img = new Image();
    img.decoding = 'sync';
    img.src = def.src;
    preloadedFieldImages.push(img);
  }
}

interface PlacedProp {
  id: number;
  def: PropDef;
  x: number;
  y: number;
  scale: number;
  flipX: boolean;
  el: HTMLElement;
}

interface PlacedNavian {
  navian: NavianCharacter;
  isTarget: boolean;
  found: boolean;
  x: number;
  y: number;
  size: number;
  baseZ: number;
  el: HTMLElement;
  minimapDot: HTMLElement;
}

const DRAG_THRESHOLD_PX = 10;

/**
 * FIND 03: ナビアンをさがせ (search)
 * Expansive, pannable 2D themed fields (5 patterns) packed with interactive scenery props.
 */
export const searchGame: MinigameModule = {
  id: 'search',
  mount(ctx: MinigameContext) {
    preloadSearchFieldAssets();

    const timers = new TimerBag();
    const cfg = DIFFICULTY_CONFIGS[ctx.difficulty].search;
    const allNavians = getAllNavians();

    // Shuffle all 5 field themes so every round explores a different world
    const themeQueue = ctx.rng.shuffle(FIELD_THEMES);

    let round = 0;
    let lastPromptText = '';
    let correctCount = 0;
    let streak = 0;
    let maxStreak = 0;
    let cleanupRound: (() => void) | null = null;

    const pickWeightedProp = (themeProps: readonly PropDef[]): PropDef => {
      let totalWeight = 0;
      for (const p of themeProps) totalWeight += p.weight;
      let r = ctx.rng.next() * totalWeight;
      for (const p of themeProps) {
        r -= p.weight;
        if (r <= 0) return p;
      }
      return themeProps[0];
    };

    const generatePropPositions = (
      count: number,
      fieldW: number,
      fieldH: number,
      theme: FieldTheme,
    ): Array<{ x: number; y: number }> => {
      const marginX = 110;
      const marginTop = 165;
      const marginBottom = 92;
      const usableW = fieldW - marginX * 2;
      const usableH = fieldH - marginTop - marginBottom;

      const aspect = usableW / usableH;
      const cols = Math.max(4, Math.round(Math.sqrt(count * aspect)));
      const rows = Math.max(3, Math.ceil(count / cols));
      const cellW = usableW / cols;
      const cellH = usableH / rows;

      const isBlocked = theme.isBlocked ?? (() => false);
      const candidates: Array<{ x: number; y: number }> = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const jitterX = (ctx.rng.next() - 0.5) * cellW * 0.54;
          const jitterY = (ctx.rng.next() - 0.5) * cellH * 0.54;
          const x = Math.round(marginX + (c + 0.5) * cellW + jitterX);
          const y = Math.round(marginTop + (r + 0.5) * cellH + jitterY);
          if (!isBlocked(x / fieldW, y / fieldH)) {
            candidates.push({ x, y });
          }
        }
      }

      const shuffled = ctx.rng.shuffle(candidates);
      const selected = shuffled.slice(0, Math.min(count, shuffled.length));

      // Top up if blocked zones left fewer than requested
      let guard = 0;
      while (selected.length < count && guard < 160) {
        guard += 1;
        const x = Math.round(marginX + ctx.rng.next() * usableW);
        const y = Math.round(marginTop + ctx.rng.next() * usableH);
        if (isBlocked(x / fieldW, y / fieldH)) continue;
        const tooClose = selected.some((p) => Math.hypot(p.x - x, p.y - y) < 120);
        if (!tooClose) selected.push({ x, y });
      }

      return selected;
    };

    const startRound = () => {
      if (timers.isDestroyed()) return;
      if (cleanupRound) {
        cleanupRound();
        cleanupRound = null;
      }

      round += 1;
      ctx.onProgress(round, ctx.totalRounds);

      const theme = themeQueue[(round - 1) % themeQueue.length];
      const themeProps = theme.propKinds
        .map((k) => PROP_MAP.get(k))
        .filter((p): p is PropDef => Boolean(p));

      // Choose a prompt that has at least minTargets matching Navians
      const basePool = cfg.compound && round % 2 === 0 ? COMPOUND_PROMPTS : SIMPLE_PROMPTS;
      const validPool = basePool.filter((p) => allNavians.filter(p.test).length >= 2);
      const freshPool = validPool.filter((p) => p.promptText !== lastPromptText);
      const prompt = ctx.rng.pick(
        freshPool.length > 0 ? freshPool : validPool.length > 0 ? validPool : SIMPLE_PROMPTS,
      );
      lastPromptText = prompt.promptText;

      const allMatches = allNavians.filter(prompt.test);
      const allOthers = allNavians.filter((n) => !prompt.test(n));

      const desiredTargets = ctx.rng.int(cfg.minTargets, cfg.maxTargets);
      const targetMatchCount = Math.min(allMatches.length, Math.max(2, desiredTargets));
      const chosenMatches = ctx.rng.sample(allMatches, targetMatchCount);
      const chosenOthers = ctx.rng.sample(
        allOthers,
        Math.min(allOthers.length, cfg.totalCount - chosenMatches.length),
      );
      const board = ctx.rng.shuffle([...chosenMatches, ...chosenOthers]);
      board.forEach((n) => ctx.onNavianSeen(n.id));

      const targetIds = new Set(chosenMatches.map((n) => n.id));
      const foundIds = new Set<string>();
      let hadMistake = false;
      let locked = false;

      const fieldW = cfg.fieldWidth;
      const fieldH = cfg.fieldHeight;

      // Build DOM
      ctx.container.innerHTML = '';
      const root = document.createElement('div');
      root.className = 'mg-layout mg-search';

      // Top compact prompt & found-counter bar
      const header = document.createElement('div');
      header.className = 'search-header-bar';

      const promptBox = document.createElement('div');
      promptBox.className = 'search-prompt-box';
      const promptMain = document.createElement('div');
      promptMain.className = 'search-prompt-main';
      promptMain.textContent = `${prompt.promptText}を ${targetIds.size}たい さがそう！`;
      promptBox.appendChild(promptMain);

      const counterBox = document.createElement('div');
      counterBox.className = 'search-counter-box';
      const counterLabel = document.createElement('span');
      counterLabel.className = 'search-counter-text';
      counterLabel.textContent = `みつけた 0 / ${targetIds.size}`;
      const pipsWrap = document.createElement('div');
      pipsWrap.className = 'search-counter-pips';
      const pipEls: HTMLElement[] = [];
      for (let i = 0; i < targetIds.size; i++) {
        const pip = document.createElement('span');
        pip.className = 'search-pip';
        pip.textContent = '★';
        pipsWrap.appendChild(pip);
        pipEls.push(pip);
      }
      counterBox.append(counterLabel, pipsWrap);

      header.append(promptBox, counterBox);
      root.appendChild(header);

      // Interactive pannable field viewport
      const viewport = document.createElement('div');
      viewport.className = `search-viewport theme-${theme.id}`;
      viewport.style.background = theme.bgColor;

      const world = document.createElement('div');
      world.className = 'search-world';
      world.style.width = `${fieldW}px`;
      world.style.height = `${fieldH}px`;

      const bgImg = document.createElement('img');
      bgImg.src = theme.bgSrc;
      bgImg.alt = '';
      bgImg.draggable = false;
      bgImg.decoding = 'sync';
      bgImg.className = 'search-field-bg';
      world.appendChild(bgImg);

      // Place scenery props across the expansive field
      const propCoords = generatePropPositions(cfg.propCount, fieldW, fieldH, theme);
      const placedProps: PlacedProp[] = [];

      propCoords.forEach((pt, idx) => {
        // Ensure every themed prop type appears at least once before weighted random picks
        const def =
          idx < themeProps.length ? themeProps[idx] : pickWeightedProp(themeProps);
        const scale = 0.9 + ctx.rng.next() * 0.2;
        const flipX = !def.noFlip && ctx.rng.next() < 0.5;
        const propEl = document.createElement('div');
        propEl.className = `search-prop prop-${def.kind}`;
        propEl.style.left = `${pt.x}px`;
        propEl.style.top = `${pt.y}px`;
        propEl.style.width = `${Math.round(def.width * scale)}px`;
        propEl.style.height = `${Math.round(def.height * scale)}px`;
        propEl.style.zIndex = String(Math.round(pt.y));

        const img = document.createElement('img');
        img.src = def.src;
        img.alt = '';
        img.draggable = false;
        img.decoding = 'sync';
        img.className = 'search-prop-img';
        if (flipX) {
          img.style.transform = 'scaleX(-1)';
        }
        propEl.appendChild(img);
        world.appendChild(propEl);

        placedProps.push({
          id: idx,
          def,
          x: pt.x,
          y: pt.y,
          scale,
          flipX,
          el: propEl,
        });
      });

      // Spread hiding spots across quadrants so targets aren't clustered in one corner
      const byQuadrant: PlacedProp[][] = [[], [], [], []];
      for (const prop of placedProps) {
        const qx = prop.x < fieldW / 2 ? 0 : 1;
        const qy = prop.y < fieldH / 2 ? 0 : 2;
        byQuadrant[qx + qy].push(prop);
      }
      const stratifiedProps: PlacedProp[] = [];
      const shuffledQuads = byQuadrant.map((q) => ctx.rng.shuffle(q));
      const quadOrder = ctx.rng.shuffle([0, 1, 2, 3]);
      let addedAny = true;
      while (addedAny) {
        addedAny = false;
        for (const qIdx of quadOrder) {
          const nextProp = shuffledQuads[qIdx].pop();
          if (nextProp) {
            stratifiedProps.push(nextProp);
            addedAny = true;
          }
        }
      }

      // Build Mini-Map overlay
      const minimap = document.createElement('div');
      minimap.className = 'search-minimap';
      const minimapBg = document.createElement('img');
      minimapBg.src = theme.bgSrc;
      minimapBg.alt = '';
      minimapBg.draggable = false;
      minimapBg.decoding = 'sync';
      minimapBg.className = 'search-minimap-bg';
      minimap.appendChild(minimapBg);

      for (const prop of placedProps) {
        const dot = document.createElement('span');
        dot.className = 'search-minimap-prop';
        dot.style.left = `${(prop.x / fieldW) * 100}%`;
        dot.style.top = `${(prop.y / fieldH) * 100}%`;
        minimap.appendChild(dot);
      }

      const minimapView = document.createElement('div');
      minimapView.className = 'search-minimap-view';
      minimap.appendChild(minimapView);

      // Field Theme Badge (top-left inside viewport)
      const themePill = document.createElement('div');
      themePill.className = 'search-theme-pill';
      themePill.textContent = `${theme.icon} ${theme.label}`;
      viewport.appendChild(themePill);

      // Place Navians hiding behind/around props (targets first using stratified props)
      const orderedBoard = [
        ...board.filter((n) => targetIds.has(n.id)),
        ...board.filter((n) => !targetIds.has(n.id)),
      ];
      const placedNavians: PlacedNavian[] = [];

      orderedBoard.forEach((navian, i) => {
        const hostProp = stratifiedProps[i % stratifiedProps.length];
        const pose = ctx.rng.pick(hostProp.def.poses);
        const flipSign = hostProp.flipX ? -1 : 1;

        const baseSize =
          navian.features.size === 'large'
            ? 108
            : navian.features.size === 'small'
              ? 68
              : 88;

        const nx = Math.max(
          64,
          Math.min(fieldW - 64, Math.round(hostProp.x + pose.dx * hostProp.scale * flipSign)),
        );
        const ny = Math.max(
          96,
          Math.min(fieldH - 36, Math.round(hostProp.y + pose.dy * hostProp.scale)),
        );
        const baseZ = Math.round(hostProp.y) + pose.zOffset;

        const navEl = document.createElement('div');
        navEl.className = 'search-navian';
        navEl.style.left = `${nx}px`;
        navEl.style.top = `${ny}px`;
        navEl.style.width = `${baseSize}px`;
        navEl.style.height = `${baseSize}px`;
        navEl.style.zIndex = String(baseZ);
        navEl.style.setProperty('--peek-tilt', `${pose.tilt * flipSign}deg`);
        navEl.style.setProperty('--bob-delay', `${(ctx.rng.next() * 2.4).toFixed(2)}s`);

        const img = createNavianImg(navian, { className: 'search-navian-img' });
        navEl.appendChild(img);

        const checkBadge = document.createElement('span');
        checkBadge.className = 'search-found-badge';
        checkBadge.textContent = '✓';
        navEl.appendChild(checkBadge);

        world.appendChild(navEl);

        const mDot = document.createElement('span');
        mDot.className = 'search-minimap-found';
        mDot.style.left = `${(nx / fieldW) * 100}%`;
        mDot.style.top = `${(ny / fieldH) * 100}%`;
        mDot.textContent = '★';
        minimap.appendChild(mDot);

        placedNavians.push({
          navian,
          isTarget: targetIds.has(navian.id),
          found: false,
          x: nx,
          y: ny,
          size: baseSize,
          baseZ,
          el: navEl,
          minimapDot: mDot,
        });
      });

      viewport.appendChild(world);

      // Zoom toggle button (top-right inside viewport)
      const zoomBtn = document.createElement('button');
      zoomBtn.type = 'button';
      zoomBtn.className = 'search-zoom-btn';
      zoomBtn.textContent = '🔍 ひろくみる';
      viewport.appendChild(zoomBtn);

      // Drag hint pill (bottom-left, fades after first pan)
      const dragHint = document.createElement('div');
      dragHint.className = 'search-drag-hint';
      dragHint.textContent = '👆 ドラッグして ひろい フィールドを さがそう！';
      viewport.appendChild(dragHint);

      // Floating feedback pill (bottom-center inside viewport)
      const feedbackEl = document.createElement('div');
      feedbackEl.className = 'search-feedback-toast';
      viewport.appendChild(feedbackEl);

      viewport.appendChild(minimap);
      root.appendChild(viewport);
      ctx.container.appendChild(root);

      // Camera & Panning State
      let zoom = 1;
      let camX = 0;
      let camY = 0;
      let velX = 0;
      let velY = 0;
      let rafId: number | null = null;
      let hasDraggedOnce = false;
      let feedbackTimerId = -1;

      const showFeedback = (text: string, kind: 'good' | 'try' | 'info', durationMs = 2000) => {
        if (feedbackTimerId !== -1) {
          timers.clear(feedbackTimerId);
          feedbackTimerId = -1;
        }
        feedbackEl.textContent = text;
        feedbackEl.className = `search-feedback-toast is-visible is-${kind}`;
        if (durationMs > 0) {
          feedbackTimerId = timers.setTimeout(() => {
            feedbackEl.classList.remove('is-visible');
          }, durationMs);
        }
      };

      const getMinZoom = (): number => {
        const vw = Math.max(1, viewport.clientWidth);
        const vh = Math.max(1, viewport.clientHeight);
        // Wide view zooms out to ~0.72 or fits whole field if viewport is large
        return Math.min(0.92, Math.max(0.58, Math.max(vw / fieldW, vh / fieldH)));
      };

      const clampCamera = () => {
        const vw = Math.max(1, viewport.clientWidth);
        const vh = Math.max(1, viewport.clientHeight);
        const scaledW = fieldW * zoom;
        const scaledH = fieldH * zoom;

        if (scaledW <= vw) {
          camX = -(vw - scaledW) / (2 * zoom);
        } else {
          const maxX = fieldW - vw / zoom;
          camX = Math.max(0, Math.min(maxX, camX));
        }

        if (scaledH <= vh) {
          camY = -(vh - scaledH) / (2 * zoom);
        } else {
          const maxY = fieldH - vh / zoom;
          camY = Math.max(0, Math.min(maxY, camY));
        }
      };

      const applyCamera = () => {
        clampCamera();
        const tx = -camX * zoom;
        const ty = -camY * zoom;
        world.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${zoom})`;

        // Update mini-map viewport rectangle
        const vw = Math.max(1, viewport.clientWidth);
        const vh = Math.max(1, viewport.clientHeight);
        const viewW = Math.min(1, vw / zoom / fieldW);
        const viewH = Math.min(1, vh / zoom / fieldH);
        const viewL = Math.max(0, Math.min(1 - viewW, camX / fieldW));
        const viewT = Math.max(0, Math.min(1 - viewH, camY / fieldH));
        minimapView.style.left = `${(viewL * 100).toFixed(2)}%`;
        minimapView.style.top = `${(viewT * 100).toFixed(2)}%`;
        minimapView.style.width = `${(viewW * 100).toFixed(2)}%`;
        minimapView.style.height = `${(viewH * 100).toFixed(2)}%`;
      };

      const centerCamera = () => {
        const vw = Math.max(1, viewport.clientWidth);
        const vh = Math.max(1, viewport.clientHeight);
        camX = (fieldW - vw / zoom) / 2;
        camY = (fieldH - vh / zoom) / 2;
        applyCamera();
      };

      const stopInertia = () => {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        velX = 0;
        velY = 0;
      };

      const startInertia = () => {
        if (Math.hypot(velX, velY) < 0.8) {
          stopInertia();
          return;
        }
        const step = () => {
          camX += velX;
          camY += velY;
          velX *= 0.88;
          velY *= 0.88;
          applyCamera();
          if (Math.hypot(velX, velY) > 0.35) {
            rafId = requestAnimationFrame(step);
          } else {
            rafId = null;
          }
        };
        rafId = requestAnimationFrame(step);
      };

      // Handle tapping in world coordinates
      const handleWorldTap = (wx: number, wy: number) => {
        if (locked) return;

        // 1. Check Navians first (generous kid-friendly hit radius around visible center)
        let hitNavian: PlacedNavian | null = null;
        let bestDist = Infinity;

        for (const item of placedNavians) {
          if (item.found) continue;
          const centerY = item.y - item.size * 0.48;
          const dist = Math.hypot(wx - item.x, wy - centerY);
          const hitRadius = item.size * 0.56;
          if (dist <= hitRadius && dist < bestDist) {
            bestDist = dist;
            hitNavian = item;
          }
        }

        if (hitNavian) {
          if (hitNavian.isTarget) {
            hitNavian.found = true;
            foundIds.add(hitNavian.navian.id);
            hitNavian.el.style.zIndex = String(4000 + foundIds.size);
            hitNavian.el.classList.add('is-found');
            hitNavian.minimapDot.classList.add('is-shown');
            ctx.playSfx('tap', foundIds.size);
            spawnSparkles(hitNavian.el, 12);

            const foundCount = foundIds.size;
            const left = targetIds.size - foundCount;
            counterLabel.textContent = `みつけた ${foundCount} / ${targetIds.size}`;
            if (pipEls[foundCount - 1]) {
              pipEls[foundCount - 1].classList.add('is-lit');
            }

            if (left === 0) {
              locked = true;
              const perfect = !hadMistake;
              if (perfect) {
                correctCount += 1;
                streak += 1;
                maxStreak = Math.max(maxStreak, streak);
              } else {
                streak = 0;
              }
              ctx.onAnswer(perfect);
              ctx.playSfx('correct');
              showFeedback(
                perfect
                  ? 'パーフェクト！ ぜんぶ みつけたね！'
                  : 'ぜんぶ みつけたよ！ よく がんばったね！',
                'good',
                0,
              );

              timers.setTimeout(() => {
                if (round >= ctx.totalRounds) {
                  ctx.onComplete({
                    correctCount,
                    totalQuestions: ctx.totalRounds,
                    maxStreak,
                  });
                } else {
                  startRound();
                }
              }, 1350);
            } else {
              showFeedback(
                `みつけた！ ${hitNavian.navian.name}！（あと ${left}たい）`,
                'good',
                1900,
              );
            }
          } else {
            hadMistake = true;
            ctx.playSfx('wrong');
            hitNavian.el.classList.remove('is-wrong-shake');
            void hitNavian.el.offsetWidth;
            hitNavian.el.classList.add('is-wrong-shake');
            showFeedback('おしい！ おだいの とくちょうを もういちど みてね', 'try', 2100);
          }
          return;
        }

        // 2. Check empty props for playful rustle (no mistake penalty!)
        let hitProp: PlacedProp | null = null;
        let bestPropDist = Infinity;
        for (const prop of placedProps) {
          const propCenterY = prop.y - (prop.def.height * prop.scale) * 0.45;
          const dist = Math.hypot(wx - prop.x, wy - propCenterY);
          const radius = prop.def.hitRadius * prop.scale;
          if (dist <= radius && dist < bestPropDist) {
            bestPropDist = dist;
            hitProp = prop;
          }
        }

        if (hitProp) {
          ctx.playSfx('pop', -2);
          hitProp.el.classList.remove('is-rustle');
          void hitProp.el.offsetWidth;
          hitProp.el.classList.add('is-rustle');
          showFeedback(theme.rustleMsg, 'info', 1400);
        }
      };

      // Pointer drag & tap handling on viewport
      let activePointerId: number | null = null;
      let startClientX = 0;
      let startClientY = 0;
      let lastClientX = 0;
      let lastClientY = 0;
      let totalDragDist = 0;
      let isDragging = false;

      const onPointerDown = (e: PointerEvent) => {
        // Ignore clicks on overlay controls (zoom button, minimap)
        const target = e.target as HTMLElement | null;
        if (target?.closest('.search-zoom-btn, .search-minimap')) return;
        if (activePointerId !== null) return;

        stopInertia();
        activePointerId = e.pointerId;
        startClientX = e.clientX;
        startClientY = e.clientY;
        lastClientX = e.clientX;
        lastClientY = e.clientY;
        totalDragDist = 0;
        isDragging = false;

        try {
          viewport.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture failures on synthetic events
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        if (e.pointerId !== activePointerId) return;
        const dx = e.clientX - lastClientX;
        const dy = e.clientY - lastClientY;
        lastClientX = e.clientX;
        lastClientY = e.clientY;

        totalDragDist += Math.hypot(dx, dy);
        if (!isDragging && totalDragDist >= DRAG_THRESHOLD_PX) {
          isDragging = true;
          viewport.classList.add('is-dragging');
          if (!hasDraggedOnce) {
            hasDraggedOnce = true;
            dragHint.classList.add('is-hidden');
          }
        }

        if (isDragging) {
          camX -= dx / zoom;
          camY -= dy / zoom;
          velX = (-dx / zoom) * 0.72;
          velY = (-dy / zoom) * 0.72;
          applyCamera();
        }
      };

      const onPointerUpOrCancel = (e: PointerEvent) => {
        if (e.pointerId !== activePointerId) return;
        activePointerId = null;
        viewport.classList.remove('is-dragging');

        try {
          if (viewport.hasPointerCapture(e.pointerId)) {
            viewport.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore release failures
        }

        if (e.type === 'pointerup' && !isDragging) {
          const rect = viewport.getBoundingClientRect();
          const localX = startClientX - rect.left;
          const localY = startClientY - rect.top;
          const wx = camX + localX / zoom;
          const wy = camY + localY / zoom;
          handleWorldTap(wx, wy);
        } else if (isDragging) {
          startInertia();
        }
        isDragging = false;
      };

      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        stopInertia();
        camX += e.deltaX / zoom;
        camY += e.deltaY / zoom;
        if (!hasDraggedOnce) {
          hasDraggedOnce = true;
          dragHint.classList.add('is-hidden');
        }
        applyCamera();
      };

      // Mini-map click/drag to jump camera
      let minimapDragging = false;
      const panFromMinimap = (e: PointerEvent) => {
        const rect = minimap.getBoundingClientRect();
        const rx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const ry = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
        const vw = Math.max(1, viewport.clientWidth);
        const vh = Math.max(1, viewport.clientHeight);
        stopInertia();
        camX = rx * fieldW - vw / (2 * zoom);
        camY = ry * fieldH - vh / (2 * zoom);
        if (!hasDraggedOnce) {
          hasDraggedOnce = true;
          dragHint.classList.add('is-hidden');
        }
        applyCamera();
      };

      const onMinimapDown = (e: PointerEvent) => {
        e.stopPropagation();
        minimapDragging = true;
        try {
          minimap.setPointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
        panFromMinimap(e);
      };

      const onMinimapMove = (e: PointerEvent) => {
        if (!minimapDragging) return;
        e.stopPropagation();
        panFromMinimap(e);
      };

      const onMinimapUp = (e: PointerEvent) => {
        if (!minimapDragging) return;
        e.stopPropagation();
        minimapDragging = false;
      };

      // Zoom toggle button
      let isWideZoom = false;
      const onZoomClick = () => {
        stopInertia();
        const vw = Math.max(1, viewport.clientWidth);
        const vh = Math.max(1, viewport.clientHeight);
        const centerWx = camX + vw / (2 * zoom);
        const centerWy = camY + vh / (2 * zoom);

        isWideZoom = !isWideZoom;
        zoom = isWideZoom ? getMinZoom() : 1;
        zoomBtn.textContent = isWideZoom ? '🔍 ちかくでみる' : '🔍 ひろくみる';
        ctx.playSfx('tick');

        camX = centerWx - vw / (2 * zoom);
        camY = centerWy - vh / (2 * zoom);
        applyCamera();
      };

      viewport.addEventListener('pointerdown', onPointerDown);
      viewport.addEventListener('pointermove', onPointerMove);
      viewport.addEventListener('pointerup', onPointerUpOrCancel);
      viewport.addEventListener('pointercancel', onPointerUpOrCancel);
      viewport.addEventListener('wheel', onWheel, { passive: false });

      minimap.addEventListener('pointerdown', onMinimapDown);
      minimap.addEventListener('pointermove', onMinimapMove);
      minimap.addEventListener('pointerup', onMinimapUp);
      minimap.addEventListener('pointercancel', onMinimapUp);

      zoomBtn.addEventListener('click', onZoomClick);

      const onResize = () => {
        if (isWideZoom) {
          zoom = getMinZoom();
        }
        applyCamera();
      };
      window.addEventListener('resize', onResize);

      // Center field on initial frame once layout has measured
      const initRaf = requestAnimationFrame(() => {
        centerCamera();
      });

      cleanupRound = () => {
        cancelAnimationFrame(initRaf);
        stopInertia();
        viewport.removeEventListener('pointerdown', onPointerDown);
        viewport.removeEventListener('pointermove', onPointerMove);
        viewport.removeEventListener('pointerup', onPointerUpOrCancel);
        viewport.removeEventListener('pointercancel', onPointerUpOrCancel);
        viewport.removeEventListener('wheel', onWheel);
        minimap.removeEventListener('pointerdown', onMinimapDown);
        minimap.removeEventListener('pointermove', onMinimapMove);
        minimap.removeEventListener('pointerup', onMinimapUp);
        minimap.removeEventListener('pointercancel', onMinimapUp);
        zoomBtn.removeEventListener('click', onZoomClick);
        window.removeEventListener('resize', onResize);
      };
    };

    startRound();

    return {
      destroy() {
        if (cleanupRound) {
          cleanupRound();
          cleanupRound = null;
        }
        timers.destroy();
      },
    };
  },
};
