import { z } from 'zod';

export const SubtitleItemSchema = z.object({
  startSec: z.number(),
  endSec: z.number(),
  text: z.string(),
  highlight: z.string().optional(),
});

export const FeatureItemSchema = z.object({
  badge: z.string(),
  title: z.string(),
  desc: z.string(),
});

export const MetricItemSchema = z.object({
  label: z.string(),
  value: z.number(),
  suffix: z.string(),
});

export const PromoSchema = z.object({
  brandName: z.string(),
  tagline: z.string(),
  hookTitle: z.string(),
  hookSubtitle: z.string(),
  primaryColor: z.string(),
  accentColor: z.string(),
  bgColor: z.string(),
  presenterMode: z.enum(['demo', 'video', 'greenscreen']),
  presenterVideoSrc: z.string(),
  presenterPosition: z.enum(['bottom-right', 'bottom-left', 'split-right']),
  chromaKeySimilarity: z.number().min(0.05).max(0.6),
  chromaKeySmoothness: z.number().min(0.01).max(0.3),
  features: z.array(FeatureItemSchema),
  metrics: z.array(MetricItemSchema),
  ctaTitle: z.string(),
  ctaSubtitle: z.string(),
  ctaButtonText: z.string(),
  voiceoverSrc: z.string(),
  voiceoverVolume: z.number().min(0).max(1.5),
  bgmSrc: z.string(),
  bgmVolume: z.number().min(0).max(1),
  subtitles: z.array(SubtitleItemSchema),
});

export type PromoProps = z.infer<typeof PromoSchema>;
export type SubtitleItem = z.infer<typeof SubtitleItemSchema>;
export type FeatureItem = z.infer<typeof FeatureItemSchema>;
export type MetricItem = z.infer<typeof MetricItemSchema>;

export const defaultPromoProps: PromoProps = {
  brandName: 'NexusAI 智创',
  tagline: '新一代数字人商业视频引擎',
  hookTitle: '传统拍片太贵、太慢？',
  hookSubtitle: '数字人口播 × 代码动效合成，3 分钟生成商业级宣传片',
  primaryColor: '#3B82F6',
  accentColor: '#10B981',
  bgColor: '#060A17',
  presenterMode: 'demo',
  presenterVideoSrc: '',
  presenterPosition: 'bottom-right',
  chromaKeySimilarity: 0.28,
  chromaKeySmoothness: 0.08,
  features: [
    {
      badge: '01 · 数字人出镜',
      title: '自然口播 + 绿幕实时抠像',
      desc: '无缝接入 HeyGen、即梦、可灵等数字人素材，自动融合品牌背景',
    },
    {
      badge: '02 · 数据驱动',
      title: '文案与产品卖点一键批量替换',
      desc: '同一套模板自动生成横屏官网版与竖屏短视频投流版',
    },
    {
      badge: '03 · 电影级动效',
      title: '动态字幕、图表与 UI 特写自动卡点',
      desc: '告别手动拉时间轴，代码精确控制每一帧转场与节奏',
    },
  ],
  metrics: [
    { label: '视频制作效率提升', value: 10, suffix: 'x' },
    { label: '单条成片成本降低', value: 85, suffix: '%' },
    { label: '全天候自动化输出', value: 24, suffix: 'h' },
  ],
  ctaTitle: '立即开启你的智能营销视频管线',
  ctaSubtitle: '支持私有化定制 · 批量投流 · 多语言出海版本一键生成',
  ctaButtonText: '扫码预约产品演示 →',
  voiceoverSrc: '',
  voiceoverVolume: 1,
  bgmSrc: '',
  bgmVolume: 0.22,
  subtitles: [
    {
      startSec: 0.2,
      endSec: 2.9,
      text: '还在高价找外包拍商业宣传片吗？',
      highlight: '商业宣传片',
    },
    {
      startSec: 3.1,
      endSec: 6.9,
      text: '数字人口播加代码动效，一键合成大片。',
      highlight: '数字人口播',
    },
    {
      startSec: 7.2,
      endSec: 10.8,
      text: '制作效率提升十倍，成本直降八成五。',
      highlight: '效率提升十倍',
    },
    {
      startSec: 11.1,
      endSec: 14.5,
      text: '立即联系我们，开启全天候自动出片！',
      highlight: '全天候自动出片',
    },
  ],
};
