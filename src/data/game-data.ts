import type { DifficultyLevel, GameCategory, GameId, GameMeta } from '../types';

export interface CategoryMeta {
  id: GameCategory;
  enTitle: string;
  jaTitle: string;
  tagline: string;
  accent: string;
  bgGradient: string;
  mascots: [string, string];
}

export const CATEGORIES: readonly CategoryMeta[] = [
  {
    id: 'memory',
    enTitle: 'MEMORY',
    jaTitle: 'きおく',
    tagline: 'みて おぼえて 再現しよう！',
    accent: '#FF6B4A',
    bgGradient: 'linear-gradient(145deg, #FFF3EE 0%, #FFD6C7 100%)',
    mascots: ['hinoko-ember-newt', 'purun-little-magic-slime'],
  },
  {
    id: 'pattern',
    enTitle: 'PATTERN',
    jaTitle: 'パターン',
    tagline: 'きまり・ルールを みつけよう！',
    accent: '#27A857',
    bgGradient: 'linear-gradient(145deg, #F0FFF4 0%, #C9F4D5 100%)',
    mascots: ['lantern-firefly', 'happa-squirrel-leafy'],
  },
  {
    id: 'find',
    enTitle: 'FIND',
    jaTitle: 'かんさつ',
    tagline: 'ちがい・へんかを さがそう！',
    accent: '#2B8AE8',
    bgGradient: 'linear-gradient(145deg, #EEF7FF 0%, #C7E4FF 100%)',
    mascots: ['komorin-little-night-bat', 'houkiboshi'],
  },
];

export const GAMES: readonly GameMeta[] = [
  {
    id: 'line-up',
    code: 'MEMORY 01',
    category: 'memory',
    title: 'ナビアンならべ',
    subtitle: 'でてきた じゅんばんを おぼえよう',
    description: 'ナビアンが 1たいずつ でてくるよ。おなじ じゅんばんで タップしてね！',
    iconNavianId: 'hinoko-ember-newt',
    accentColor: '#FF6B4A',
  },
  {
    id: 'hide-and-seek',
    code: 'MEMORY 02',
    category: 'memory',
    title: 'ナビアンのかくれんぼ',
    subtitle: 'かくれた なかまを みつけよう',
    description: 'さいしょに いた ナビアンを おぼえて、いなくなった なかまを えらぼう！',
    iconNavianId: 'purun-little-magic-slime',
    accentColor: '#FF8C42',
  },
  {
    id: 'position-grid',
    code: 'MEMORY 03',
    category: 'memory',
    title: 'ナビアンのいちどり',
    subtitle: 'いた ばしょを おぼえて もどそう',
    description: 'マスに ならんだ ナビアンの ばしょを おぼえて、タップで もとの マスに ならべよう！',
    iconNavianId: 'happa-squirrel-leafy',
    accentColor: '#F06595',
  },
  {
    id: 'silhouette',
    code: 'MEMORY 04',
    category: 'memory',
    title: 'ナビアンシルエット',
    subtitle: 'くろい かげから だれか あてよう',
    description: 'ナビアンの シルエットを よく みて、ただしい なかまを えらぼう！',
    iconNavianId: 'komorin-little-night-bat-lastevo',
    accentColor: '#845EF7',
  },
  {
    id: 'rhythm-step',
    code: 'MEMORY 05',
    category: 'memory',
    title: 'ナビアンステップ',
    subtitle: 'リズムに あわせて ステップを まねっこ！',
    description: 'おてほんの リズムと ステップを おぼえて、おなじ じゅんばんで タップしよう！',
    iconNavianId: 'houkiboshi-evolved',
    accentColor: '#FA5252',
  },
  {
    id: 'next-navian',
    code: 'PATTERN 01',
    category: 'pattern',
    title: 'つぎのナビアン',
    subtitle: 'きまりを みつけて つぎを よそう',
    description: 'ならびかたの ルールに きづいて、「？」にはいる ナビアンを えらぼう！',
    iconNavianId: 'lantern-firefly',
    accentColor: '#27A857',
  },
  {
    id: 'odd-one-out',
    code: 'PATTERN 02',
    category: 'pattern',
    title: 'ちがうナビアン',
    subtitle: 'なかまはずれは どの子かな？',
    description: 'みんなと ルールがちがう 1たいの ナビアンを みつけて タップしよう！',
    iconNavianId: 'happa-squirrel-leafy-evolved',
    accentColor: '#1F9D8B',
  },
  {
    id: 'podium-logic',
    code: 'PATTERN 03',
    category: 'pattern',
    title: 'だれがいちばん？',
    subtitle: 'ヒントを せいりして ひょうしょうだいに のせよう',
    description: 'かけっこの ヒントを よんで、1い・2い・3い…の ひょうしょうだいに ナビアンを ならべよう！',
    iconNavianId: 'hinoko-ember-newt-lastevo',
    accentColor: '#E69500',
  },
  {
    id: 'changed',
    code: 'FIND 01',
    category: 'find',
    title: 'どこがかわった？',
    subtitle: 'かわった ばしょを みつけよう',
    description: 'まえの ばめんを よくみて、かわった ナビアンを タップしよう！',
    iconNavianId: 'komorin-little-night-bat',
    accentColor: '#2B8AE8',
  },
  {
    id: 'search',
    code: 'FIND 03',
    category: 'find',
    title: 'ナビアンをさがせ',
    subtitle: '5つの フィールドに かくれた子を さがそう',
    description: '5つの ひろい フィールドを ドラッグして、かくれた ナビアンから おだいに あう子を みつけよう！',
    iconNavianId: 'houkiboshi',
    accentColor: '#7A56E1',
  },
  {
    id: 'transform',
    code: 'FIND 04',
    category: 'find',
    title: 'へんしんナビアン',
    subtitle: 'いっしゅんで かわった ぶぶんを あてよう',
    description: 'ナビアンが へんしん！ はねが はえた？ いろが かわった？ まえの すがたと くらべて あてよう！',
    iconNavianId: 'purun-little-magic-slime-evolved',
    accentColor: '#AE3EC9',
  },
];

export const DIFFICULTY_INFO: Record<
  DifficultyLevel,
  { label: string; jaLabel: string; stars: number; desc: string; color: string }
> = {
  BEGINNER: {
    label: 'BEGINNER',
    jaLabel: 'しょきゅう',
    stars: 1,
    desc: 'すくない かずで ゆっくり チャレンジ！',
    color: '#27A857',
  },
  NORMAL: {
    label: 'NORMAL',
    jaLabel: 'ちゅうきゅう',
    stars: 2,
    desc: 'ちょうどいい バランスで あそべるよ！',
    color: '#2B8AE8',
  },
  ADVANCED: {
    label: 'ADVANCED',
    jaLabel: 'じょうきゅう',
    stars: 3,
    desc: 'かずが ふえて ひらめき力アップ！',
    color: '#F08C00',
  },
  MASTER: {
    label: 'MASTER',
    jaLabel: 'ちょうきゅう',
    stars: 4,
    desc: 'きおく・かんさつマスターに いどもう！',
    color: '#D6336C',
  },
};

export interface BadgeDef {
  id: string;
  title: string;
  desc: string;
  icon: string;
}

export const BADGE_DEFS: readonly BadgeDef[] = [
  { id: 'first-play', title: 'クラブにゅうかい', desc: 'はじめて ミニゲームを クリアした', icon: '🌟' },
  { id: 'perfect-round', title: 'パーフェクト', desc: 'ぜんもん せいかいで クリアした', icon: '👑' },
  { id: 'streak-5', title: 'れんぞく5せいこう', desc: '5もん れんぞく せいかい！', icon: '🔥' },
  { id: 'streak-10', title: 'ひらめきマスター', desc: '10もん れんぞく せいかい！', icon: '⚡' },
  { id: 'zukan-half', title: 'ナビアンはかせ(初)', desc: '36たいの ナビアンと であった', icon: '📖' },
  { id: 'zukan-all', title: 'ナビアンコンプリート', desc: 'ぜんぶの ナビアンと であった！', icon: '🏆' },
  { id: 'daily-clear', title: 'きょうのチャレンジャー', desc: '今日のチャレンジを クリアした', icon: '📅' },
  { id: 'points-500', title: 'ポイントコレクター', desc: 'クラブポイントを 500pt ためた', icon: '💎' },
];

export function getGameMeta(id: GameId): GameMeta {
  return GAMES.find((g) => g.id === id) ?? GAMES[0];
}

export function getGamesByCategory(category: GameCategory): GameMeta[] {
  return GAMES.filter((g) => g.category === category);
}
