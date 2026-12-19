import { z } from 'zod';

export const SubtitleItemSchema = z.object({
  startSec: z.number().min(0),
  endSec: z.number().min(0),
  text: z.string(),
});

export const AvatarCardItemSchema = z.object({
  badge: z.string().default('01'),
  title: z.string(),
  subtitle: z.string().optional(),
});

export const ChecklistItemSchema = z.object({
  step: z.string(),
  title: z.string(),
  desc: z.string().optional(),
  checked: z.boolean().default(true),
});

export const FeatureCardSchema = z.object({
  num: z.string(),
  icon: z.string().default('✦'),
  title: z.string(),
  desc: z.string().optional(),
});

export const CompareRowSchema = z.object({
  label: z.string(),
  tag: z.string().optional(),
  valueText: z.string(),
  percent: z.number().min(5).max(100),
  highlight: z.boolean().default(false),
});

export const SceneSchema = z.object({
  id: z.string().optional(),
  type: z.enum([
    'avatar-card',
    'big-hook',
    'checklist-ring',
    'showcase-menu',
    'product-demo',
    'feature-grid',
    'compare-bar',
  ]),
  durationSec: z.number().min(1.5).max(120).default(5),
  narration: z.string().optional(),

  // Common headers
  topBadge: z.string().optional(),
  title: z.string().optional(),
  subtitle: z.string().optional(),
  footerCta: z.string().optional(),

  // Media (supports public/assets/... or http(s) URL)
  mediaSrc: z.string().optional(),
  mediaType: z.enum(['auto', 'video', 'image']).default('auto'),
  mediaMuted: z.boolean().default(true),
  mediaTag: z.string().optional(),

  // Scene-specific payloads
  cards: z.array(AvatarCardItemSchema).optional(),
  ringPercent: z.number().min(0).max(100).optional(),
  ringCaption: z.string().optional(),
  checklist: z.array(ChecklistItemSchema).optional(),
  menuItems: z.array(z.string()).optional(),
  terminalLine: z.string().optional(),
  features: z.array(FeatureCardSchema).optional(),
  compareBadge: z.string().optional(),
  compareRows: z.array(CompareRowSchema).optional(),
  compareSummary: z.string().optional(),
});

export const LaoTanAdSchema = z.object({
  brandBadge: z.string().default('固定数字人带货工坊'),
  bgColor: z.string().default('#FAF9F5'),
  accentColor: z.string().default('#6C5CE7'),
  accentColor2: z.string().default('#4F46E5'),
  textColor: z.string().default('#18181B'),

  // Default fixed avatar asset used when avatar-card scene omits mediaSrc
  defaultAvatarSrc: z.string().optional(),
  defaultAvatarType: z.enum(['auto', 'video', 'image']).default('auto'),

  // Audio tracks
  voiceoverSrc: z.string().optional(),
  bgmSrc: z.string().optional(),
  bgmVolume: z.number().min(0).max(1).default(0.14),

  // Scenes & global timeline subtitles
  scenes: z.array(SceneSchema).min(1),
  subtitles: z.array(SubtitleItemSchema).default([]),
});

export type LaoTanScene = z.infer<typeof SceneSchema>;
export type LaoTanAdProps = z.infer<typeof LaoTanAdSchema>;
export type SubtitleItem = z.infer<typeof SubtitleItemSchema>;

export const defaultLaoTanAdProps: LaoTanAdProps = {
  brandBadge: '秋冬爆款选品实验室',
  bgColor: '#FAF9F5',
  accentColor: '#6C5CE7',
  accentColor2: '#4F46E5',
  textColor: '#18181B',
  defaultAvatarSrc: '',
  defaultAvatarType: 'auto',
  voiceoverSrc: '',
  bgmSrc: '',
  bgmVolume: 0.14,
  scenes: [
    {
      id: 's1',
      type: 'avatar-card',
      durationSec: 4.5,
      narration: '秋冬给妈妈挑帽子，显脸小又保暖，这顶紫色立体花朵针织盆帽真的闭眼入。',
      topBadge: '实测推荐',
      mediaType: 'auto',
      mediaMuted: true,
      cards: [
        { badge: '01 · 显脸小版型', title: '加宽帽檐修饰脸型', subtitle: '不压发型不勒头' },
        { badge: '02 · 护耳保暖', title: '双层细密针织锁温', subtitle: '秋冬防风又显气色' },
      ],
    },
    {
      id: 's2',
      type: 'big-hook',
      durationSec: 3.5,
      narration: '普通针织帽戴半小时就起球勒头，还特别显老气。',
      topBadge: '避坑痛点对比',
      title: '普通针织帽 又勒头又显老气',
      subtitle: '选错帽型和配色，再贵的羽绒服也穿不出气质',
      mediaType: 'auto',
      mediaMuted: true,
    },
    {
      id: 's3',
      type: 'checklist-ring',
      durationSec: 4.5,
      narration: '这顶藕紫拼深紫针织盆帽，从面料、花朵工艺到弹性头围全都实测过关。',
      topBadge: '质检实测清单',
      title: '4 项秋冬选帽硬标准',
      subtitle: '每一顶出厂前均经手工定型与弹性抽检',
      ringPercent: 98,
      ringCaption: '好评率 98%',
      checklist: [
        { step: '01', title: '藕紫拼深紫立体花朵', desc: '显白提气色，不挑肤色', checked: true },
        { step: '02', title: '加厚双层护耳帽身', desc: '寒风天出门也能暖呼呼', checked: true },
        { step: '03', title: '高弹针织不勒额头', desc: '54-60cm 头围轻松驾驭', checked: true },
        { step: '04', title: '可折叠随手装包', desc: '拿出来一抖立刻恢复挺括', checked: true },
      ],
      mediaType: 'auto',
      mediaMuted: true,
    },
    {
      id: 's4',
      type: 'compare-bar',
      durationSec: 4.5,
      narration: '实测保暖锁温时长比普通单层帽高出三倍，戴一整天依然轻盈透气。',
      topBadge: '保暖实测对比',
      title: '同样零下寒风出门，体感差距一目了然',
      compareBadge: '锁温提升 3×',
      compareRows: [
        { label: '本款双层针织盆帽', tag: '推荐', valueText: '防风锁温 95%', percent: 94, highlight: true },
        { label: '普通单层薄毛线帽', valueText: '易透风 32%', percent: 34, highlight: false },
      ],
      compareSummary: '加厚细密织法叠加加宽护耳檐，保暖又显脸小',
      mediaType: 'auto',
      mediaMuted: true,
    },
    {
      id: 's5',
      type: 'feature-grid',
      durationSec: 4.5,
      narration: '立体手工花朵、防风护耳、高弹不压头、多场景百搭，送妈妈送婆婆都体面。',
      topBadge: '核心卖点总览',
      title: '一顶搞定整个秋冬穿搭',
      subtitle: '买菜散步、旅游拍照、走亲访友都能搭',
      features: [
        { num: '01', icon: '✿', title: '立体手工花', desc: '饱满不塌陷' },
        { num: '02', icon: '✦', title: '显白藕紫色', desc: '衬托好气色' },
        { num: '03', icon: '♨', title: '双层锁温暖', desc: '护耳不漏风' },
        { num: '04', icon: '◎', title: '显脸小帽檐', desc: '自然修饰脸型' },
        { num: '05', icon: '〰', title: '高弹不勒头', desc: '久戴无压痕' },
        { num: '06', icon: '✓', title: '折叠不变形', desc: '出行好收纳' },
      ],
      footerCta: '点击下方小黄车 · 秋冬限时特惠',
      mediaType: 'auto',
      mediaMuted: true,
    },
    {
      id: 's6',
      type: 'avatar-card',
      durationSec: 4,
      narration: '趁现在秋冬专场有活动，赶紧给妈妈带两顶换着戴，点击下方链接直接抢！',
      topBadge: '限时福利',
      mediaType: 'auto',
      mediaMuted: true,
      cards: [
        { badge: '限时活动', title: '拍两顶立减更划算', subtitle: '支持 7 天无理由试戴' },
        { badge: '立即下单', title: '点击下方链接领取', subtitle: '点赞 · 收藏不迷路' },
      ],
    },
  ],
  subtitles: [
    { startSec: 0, endSec: 4.5, text: '秋冬给妈妈挑帽子，显脸小又保暖，这顶紫色立体花朵针织盆帽真的闭眼入。' },
    { startSec: 4.5, endSec: 8, text: '普通针织帽戴半小时就起球勒头，还特别显老气。' },
    { startSec: 8, endSec: 12.5, text: '这顶藕紫拼深紫针织盆帽，从面料、花朵工艺到弹性头围全都实测过关。' },
    { startSec: 12.5, endSec: 17, text: '实测保暖锁温时长比普通单层帽高出三倍，戴一整天依然轻盈透气。' },
    { startSec: 17, endSec: 21.5, text: '立体手工花朵、防风护耳、高弹不压头，送妈妈送婆婆都体面。' },
    { startSec: 21.5, endSec: 25.5, text: '趁现在秋冬专场有活动，点击下方链接直接抢！' },
  ],
};
