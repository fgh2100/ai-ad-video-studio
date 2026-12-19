import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { CalculateMetadataFunction } from 'remotion';
import { LaoTanAdProps, LaoTanScene } from '../types/laotanAd';
import { hexToRgba, resolveMediaSrc } from '../utils/media';

const FONT_FAMILY =
  '"Noto Sans CJK SC", "Noto Sans SC", "Microsoft YaHei", "PingFang SC", "Hiragino Sans GB", -apple-system, BlinkMacSystemFont, sans-serif';

export const calculateLaoTanAdMetadata: CalculateMetadataFunction<LaoTanAdProps> = ({
  props,
}) => {
  const fps = 30;
  const totalSec = Math.max(
    3,
    (props.scenes || []).reduce((acc, s) => acc + Math.max(1.5, Number(s.durationSec) || 4), 0)
  );
  return {
    durationInFrames: Math.ceil(totalSec * fps),
    fps,
  };
};

function isVideoAsset(src: string, explicitType?: 'auto' | 'video' | 'image'): boolean {
  if (explicitType === 'video') return true;
  if (explicitType === 'image') return false;
  const clean = src.split('?')[0].toLowerCase();
  return clean.endsWith('.mp4') || clean.endsWith('.webm') || clean.endsWith('.mov');
}

const MediaFrame: React.FC<{
  src?: string;
  mediaType?: 'auto' | 'video' | 'image';
  muted?: boolean;
  placeholderTitle: string;
  placeholderHint: string;
  accentColor: string;
  darkBg?: boolean;
  tag?: string;
}> = ({
  src,
  mediaType = 'auto',
  muted = true,
  placeholderTitle,
  placeholderHint,
  accentColor,
  darkBg = false,
  tag,
}) => {
  const frame = useCurrentFrame();
  const resolved = resolveMediaSrc(src);
  const kenBurns = interpolate(frame, [0, 180], [1, 1.045], {
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        borderRadius: 28,
        overflow: 'hidden',
        background: darkBg
          ? 'linear-gradient(145deg, #111217 0%, #1c1e26 100%)'
          : `linear-gradient(135deg, ${hexToRgba(accentColor, 0.14)} 0%, #ede9fe 50%, #f5f3ff 100%)`,
        boxShadow: '0 22px 54px rgba(15, 23, 42, 0.12)',
        border: darkBg
          ? '1px solid rgba(255,255,255,0.1)'
          : '1px solid rgba(15,23,42,0.06)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {resolved ? (
        isVideoAsset(resolved, mediaType) ? (
          <OffthreadVideo
            src={resolved}
            muted={muted}
            style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 18%' }}
          />
        ) : (
          <Img
            src={resolved}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center 18%',
              transform: `scale(${kenBurns})`,
            }}
          />
        )
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: 36,
            gap: 14,
          }}
        >
          <div
            style={{
              width: 88,
              height: 88,
              borderRadius: '50%',
              background: `linear-gradient(135deg, ${accentColor}, #4f46e5)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontSize: 38,
              boxShadow: `0 12px 28px ${hexToRgba(accentColor, 0.35)}`,
            }}
          >
            🎬
          </div>
          <div
            style={{
              fontSize: 30,
              fontWeight: 800,
              color: darkBg ? '#f8fafc' : '#18181b',
            }}
          >
            {placeholderTitle}
          </div>
          <div
            style={{
              fontSize: 20,
              color: darkBg ? '#94a3b8' : '#52525b',
              maxWidth: 460,
              lineHeight: 1.5,
            }}
          >
            {placeholderHint}
          </div>
        </div>
      )}

      {tag ? (
        <div
          style={{
            position: 'absolute',
            right: 20,
            bottom: 20,
            padding: '8px 18px',
            borderRadius: 999,
            background: 'rgba(15, 23, 42, 0.78)',
            color: '#f8fafc',
            fontSize: 20,
            fontWeight: 600,
            letterSpacing: 0.4,
            backdropFilter: 'blur(8px)',
          }}
        >
          {tag}
        </div>
      ) : null}
    </div>
  );
};

/* ---------- 1. Avatar Card Scene (数字人窗口 + 右侧/底部要点卡) ---------- */
const AvatarCardScene: React.FC<{
  scene: LaoTanScene;
  props: LaoTanAdProps;
  isPortrait: boolean;
}> = ({ scene, props, isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 110 } });
  const cards = scene.cards?.length
    ? scene.cards
    : [
        { badge: '01 · 固定数字人', title: scene.title || '真人质感口播出镜', subtitle: scene.subtitle || '上传你的固定数字人视频或定妆照' },
        { badge: '02 · 一键换文案', title: '自动配音与字幕对齐', subtitle: '支持 9:16 竖屏与 16:9 横屏' },
      ];

  const avatarSrc = scene.mediaSrc || props.defaultAvatarSrc;
  const avatarType = scene.mediaSrc ? scene.mediaType : props.defaultAvatarType;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: isPortrait ? 'column' : 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: isPortrait ? 32 : 40,
        padding: isPortrait ? '110px 56px 210px' : '90px 110px 150px',
        boxSizing: 'border-box',
        transform: `translateY(${interpolate(enter, [0, 1], [28, 0])}px)`,
        opacity: enter,
      }}
    >
      <div
        style={{
          flex: isPortrait ? '1.35' : '1.45',
          width: '100%',
          height: isPortrait ? '100%' : '100%',
          minHeight: isPortrait ? 760 : 580,
        }}
      >
        <MediaFrame
          src={avatarSrc}
          mediaType={avatarType}
          muted={scene.mediaMuted}
          accentColor={props.accentColor}
          placeholderTitle="固定数字人出镜窗口"
          placeholderHint="上传 Gemini 网页版生成的固定数字人视频 (.mp4) 或高清定妆照即可自动填充"
          tag={scene.mediaTag || scene.topBadge}
        />
      </div>

      <div
        style={{
          flex: isPortrait ? '0.85' : '0.85',
          width: '100%',
          background: '#FFFFFF',
          borderRadius: 28,
          padding: isPortrait ? '32px 32px' : '40px 36px',
          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.08)',
          border: '1px solid rgba(15, 23, 42, 0.06)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: isPortrait ? 24 : 30,
          boxSizing: 'border-box',
        }}
      >
        {cards.map((card, i) => {
          const itemIn = spring({
            frame: Math.max(0, frame - 6 - i * 8),
            fps,
            config: { damping: 16, stiffness: 120 },
          });
          return (
            <div
              key={i}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                paddingBottom: i < cards.length - 1 ? 22 : 0,
                borderBottom:
                  i < cards.length - 1 ? '1px solid rgba(15,23,42,0.08)' : 'none',
                opacity: itemIn,
                transform: `translateX(${interpolate(itemIn, [0, 1], [18, 0])}px)`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background:
                      i === 0
                        ? hexToRgba(props.accentColor, 0.14)
                        : `linear-gradient(135deg, ${props.accentColor}, ${props.accentColor2})`,
                    color: i === 0 ? props.accentColor : '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 22,
                    fontWeight: 800,
                    flexShrink: 0,
                  }}
                >
                  {i === 0 ? '✦' : '⚡'}
                </div>
                <span
                  style={{
                    fontSize: isPortrait ? 24 : 22,
                    fontWeight: 700,
                    color: props.accentColor,
                  }}
                >
                  {card.badge}
                </span>
              </div>
              <div
                style={{
                  fontSize: isPortrait ? 38 : 34,
                  fontWeight: 900,
                  color: props.textColor,
                  lineHeight: 1.25,
                }}
              >
                {card.title}
              </div>
              {card.subtitle ? (
                <div
                  style={{
                    fontSize: isPortrait ? 24 : 21,
                    color: '#52525b',
                    lineHeight: 1.45,
                  }}
                >
                  {card.subtitle}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ---------- 2. Big Hook Scene (大字金句过场页) ---------- */
const BigHookScene: React.FC<{
  scene: LaoTanScene;
  props: LaoTanAdProps;
  isPortrait: boolean;
}> = ({ scene, props, isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 125 } });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isPortrait ? '120px 64px 220px' : '100px 140px 160px',
        boxSizing: 'border-box',
        textAlign: 'center',
      }}
    >
      {scene.topBadge ? (
        <div
          style={{
            marginBottom: 42,
            padding: '10px 24px',
            borderRadius: 999,
            background: hexToRgba(props.accentColor, 0.1),
            color: props.accentColor,
            fontSize: isPortrait ? 26 : 24,
            fontWeight: 700,
            opacity: pop,
          }}
        >
          ✦ {scene.topBadge}
        </div>
      ) : null}

      <div
        style={{
          fontSize: isPortrait ? 82 : 92,
          fontWeight: 900,
          color: props.textColor,
          lineHeight: 1.22,
          letterSpacing: -1,
          transform: `scale(${interpolate(pop, [0, 1], [0.92, 1])})`,
          opacity: pop,
          maxWidth: isPortrait ? 920 : 1520,
        }}
      >
        {scene.title || scene.narration || '一句话直击痛点'}
      </div>

      {scene.subtitle ? (
        <div
          style={{
            marginTop: 34,
            fontSize: isPortrait ? 34 : 32,
            fontWeight: 500,
            color: '#52525b',
            lineHeight: 1.5,
            maxWidth: isPortrait ? 860 : 1200,
            opacity: interpolate(frame, [8, 22], [0, 1], { extrapolateRight: 'clamp' }),
          }}
        >
          {scene.subtitle}
        </div>
      ) : null}
    </div>
  );
};

/* ---------- 3. Checklist Ring Scene (圆环进度 + 勾选清单) ---------- */
const ChecklistRingScene: React.FC<{
  scene: LaoTanScene;
  props: LaoTanAdProps;
  isPortrait: boolean;
}> = ({ scene, props, isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progressAnim = spring({ frame, fps, config: { damping: 18, stiffness: 80 } });
  const targetPct = scene.ringPercent ?? 95;
  const currentPct = Math.round(targetPct * progressAnim);
  const radius = isPortrait ? 92 : 96;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - (targetPct / 100) * progressAnim);
  const items = scene.checklist || [];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: isPortrait ? 'column' : 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: isPortrait ? 40 : 64,
        padding: isPortrait ? '110px 56px 210px' : '90px 120px 150px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          flex: isPortrait ? '0 0 auto' : '0.85',
          width: isPortrait ? '100%' : undefined,
          display: 'flex',
          flexDirection: isPortrait ? 'row' : 'column',
          alignItems: isPortrait ? 'center' : 'flex-start',
          justifyContent: isPortrait ? 'space-between' : 'center',
          gap: 24,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 22, fontWeight: 700, color: props.accentColor }}>
            {scene.topBadge || props.brandBadge}
          </div>
          <div
            style={{
              fontSize: isPortrait ? 48 : 54,
              fontWeight: 900,
              color: props.textColor,
              lineHeight: 1.2,
            }}
          >
            {scene.title || '实测核心清单'}
          </div>
          {scene.subtitle ? (
            <div style={{ fontSize: 24, color: '#52525b', lineHeight: 1.4 }}>
              {scene.subtitle}
            </div>
          ) : null}
        </div>

        <div style={{ position: 'relative', width: 220, height: 220, flexShrink: 0 }}>
          <svg width="220" height="220" viewBox="0 0 220 220">
            <circle
              cx="110"
              cy="110"
              r={radius}
              fill="none"
              stroke="rgba(15,23,42,0.08)"
              strokeWidth="16"
            />
            <circle
              cx="110"
              cy="110"
              r={radius}
              fill="none"
              stroke={props.accentColor}
              strokeWidth="16"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              transform="rotate(-90 110 110)"
            />
          </svg>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div style={{ fontSize: 48, fontWeight: 900, color: props.textColor }}>
              {currentPct}%
            </div>
            <div style={{ fontSize: 20, color: '#52525b', fontWeight: 600 }}>
              {scene.ringCaption || '实测通过'}
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          flex: '1.15',
          width: '100%',
          background: '#FFFFFF',
          borderRadius: 28,
          padding: isPortrait ? '28px 30px' : '32px 36px',
          boxShadow: '0 20px 54px rgba(15, 23, 42, 0.08)',
          border: '1px solid rgba(15, 23, 42, 0.06)',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
          boxSizing: 'border-box',
        }}
      >
        {items.map((item, idx) => {
          const itemIn = spring({
            frame: Math.max(0, frame - idx * 8),
            fps,
            config: { damping: 16, stiffness: 120 },
          });
          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 18,
                padding: '18px 22px',
                borderRadius: 18,
                background: item.checked ? '#F8F7FF' : '#F8FAFC',
                border: item.checked
                  ? `1px solid ${hexToRgba(props.accentColor, 0.25)}`
                  : '1px solid rgba(15,23,42,0.06)',
                opacity: itemIn,
                transform: `translateY(${interpolate(itemIn, [0, 1], [16, 0])}px)`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: '#FFFFFF',
                    border: '1px solid rgba(15,23,42,0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 20,
                    fontWeight: 800,
                    color: props.accentColor,
                  }}
                >
                  {item.step}
                </div>
                <div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: props.textColor }}>
                    {item.title}
                  </div>
                  {item.desc ? (
                    <div style={{ fontSize: 20, color: '#52525b', marginTop: 4 }}>
                      {item.desc}
                    </div>
                  ) : null}
                </div>
              </div>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: '50%',
                  background: item.checked ? props.accentColor : 'transparent',
                  border: item.checked ? 'none' : '2px solid #cbd5e1',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 24,
                  fontWeight: 900,
                  flexShrink: 0,
                }}
              >
                {item.checked ? '✓' : ''}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ---------- 4. Showcase Menu Scene (4项联动高亮菜单 + 配图/打字机) ---------- */
const ShowcaseMenuScene: React.FC<{
  scene: LaoTanScene;
  props: LaoTanAdProps;
  isPortrait: boolean;
}> = ({ scene, props, isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const menuItems = scene.menuItems?.length
    ? scene.menuItems
    : ['显脸小立体版型', '加厚双层护耳保暖', '高弹针织不勒头', '多场景秋冬百搭'];
  const totalFrames = Math.max(30, Math.round(scene.durationSec * fps));
  const activeIdx = Math.min(
    menuItems.length - 1,
    Math.floor((frame / totalFrames) * menuItems.length)
  );
  const terminal = scene.terminalLine || `> 正在展示：${menuItems[activeIdx]}`;
  const typedLen = Math.min(terminal.length, Math.floor((frame % 60) * 1.4) + 6);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: isPortrait ? 'column' : 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: isPortrait ? 32 : 48,
        padding: isPortrait ? '110px 56px 210px' : '90px 110px 150px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          flex: isPortrait ? '0 0 auto' : '0.8',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div
          style={{
            fontSize: isPortrait ? 36 : 34,
            fontWeight: 900,
            color: props.textColor,
            marginBottom: 8,
          }}
        >
          {scene.title || '一顶帽子解决 4 大穿搭场景'}
        </div>
        {menuItems.map((label, idx) => {
          const isActive = idx === activeIdx;
          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: isPortrait ? '20px 26px' : '22px 28px',
                borderRadius: 18,
                background: isActive
                  ? `linear-gradient(135deg, ${props.accentColor}, ${props.accentColor2})`
                  : '#FFFFFF',
                color: isActive ? '#FFFFFF' : '#52525b',
                fontSize: isPortrait ? 28 : 26,
                fontWeight: isActive ? 800 : 600,
                boxShadow: isActive
                  ? `0 14px 30px ${hexToRgba(props.accentColor, 0.3)}`
                  : '0 6px 18px rgba(15,23,42,0.05)',
                border: isActive ? 'none' : '1px solid rgba(15,23,42,0.06)',
              }}
            >
              <span>
                0{idx + 1} &nbsp; {label}
              </span>
              {isActive ? <span>→</span> : null}
            </div>
          );
        })}
      </div>

      <div
        style={{
          flex: '1.2',
          width: '100%',
          height: isPortrait ? '100%' : '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
        }}
      >
        <div style={{ flex: 1, minHeight: isPortrait ? 520 : 420 }}>
          <MediaFrame
            src={scene.mediaSrc || props.defaultAvatarSrc}
            mediaType={scene.mediaType}
            muted={scene.mediaMuted}
            accentColor={props.accentColor}
            placeholderTitle="场景展示画面"
            placeholderHint="上传商品场景图或 Gemini 网页版生成的带货视频片段"
            tag={scene.mediaTag || `示例 0${activeIdx + 1}`}
          />
        </div>
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: 20,
            padding: '22px 26px',
            boxShadow: '0 10px 28px rgba(15,23,42,0.06)',
            border: '1px solid rgba(15,23,42,0.07)',
          }}
        >
          <div style={{ fontSize: 28, fontWeight: 800, color: props.textColor }}>
            {scene.subtitle || menuItems[activeIdx]}
          </div>
          <div
            style={{
              marginTop: 10,
              fontFamily: 'Consolas, monospace',
              fontSize: 22,
              color: props.accentColor,
              background: '#F8F7FF',
              padding: '10px 16px',
              borderRadius: 12,
            }}
          >
            {terminal.slice(0, typedLen)}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------- 5. Product Demo Scene (深色圆角视频/实拍嵌框) ---------- */
const ProductDemoScene: React.FC<{
  scene: LaoTanScene;
  props: LaoTanAdProps;
  isPortrait: boolean;
}> = ({ scene, props, isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 110 } });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 24,
        padding: isPortrait ? '110px 52px 210px' : '84px 140px 150px',
        boxSizing: 'border-box',
        transform: `scale(${interpolate(enter, [0, 1], [0.95, 1])})`,
        opacity: enter,
      }}
    >
      {scene.title ? (
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 24, fontWeight: 700, color: props.accentColor }}>
            {scene.topBadge || '实拍演示'}
          </div>
          <div style={{ fontSize: isPortrait ? 46 : 44, fontWeight: 900, color: props.textColor, marginTop: 6 }}>
            {scene.title}
          </div>
        </div>
      ) : null}

      <div style={{ flex: 1, width: '100%', minHeight: isPortrait ? 900 : 620 }}>
        <MediaFrame
          src={scene.mediaSrc}
          mediaType={scene.mediaType}
          muted={scene.mediaMuted}
          accentColor={props.accentColor}
          darkBg
          placeholderTitle="商品实拍 / AI 视频演示框"
          placeholderHint="放入 Gemini 网页版生成的帽子带货视频或本地实拍素材 (.mp4 / .jpg)"
          tag={scene.mediaTag || '实拍 · 上身展示'}
        />
      </div>
    </div>
  );
};

/* ---------- 6. Feature Grid Scene (6宫格核心卖点卡) ---------- */
const FeatureGridScene: React.FC<{
  scene: LaoTanScene;
  props: LaoTanAdProps;
  isPortrait: boolean;
}> = ({ scene, props, isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const features = (scene.features || []).slice(0, 6);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isPortrait ? '110px 52px 210px' : '86px 120px 150px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          width: '100%',
          background: '#FFFFFF',
          borderRadius: 32,
          padding: isPortrait ? '42px 32px' : '48px 54px',
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.08)',
          border: '1px solid rgba(15, 23, 42, 0.06)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: isPortrait ? 32 : 34,
          boxSizing: 'border-box',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 22, fontWeight: 700, color: props.accentColor }}>
            {scene.topBadge || props.brandBadge}
          </div>
          <div
            style={{
              fontSize: isPortrait ? 52 : 56,
              fontWeight: 900,
              color: props.textColor,
              marginTop: 8,
            }}
          >
            {scene.title || '6 大核心卖点一览'}
          </div>
          {scene.subtitle ? (
            <div style={{ fontSize: 24, color: '#52525b', marginTop: 10 }}>
              {scene.subtitle}
            </div>
          ) : null}
        </div>

        <div
          style={{
            width: '100%',
            display: 'grid',
            gridTemplateColumns: isPortrait ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)',
            gap: isPortrait ? 20 : 24,
          }}
        >
          {features.map((f, idx) => {
            const cardIn = spring({
              frame: Math.max(0, frame - idx * 5),
              fps,
              config: { damping: 16, stiffness: 120 },
            });
            return (
              <div
                key={idx}
                style={{
                  background: '#FAF9FF',
                  borderRadius: 20,
                  padding: isPortrait ? '26px 20px' : '26px 22px',
                  border: `1px solid ${hexToRgba(props.accentColor, 0.14)}`,
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 8,
                  opacity: cardIn,
                  transform: `translateY(${interpolate(cardIn, [0, 1], [18, 0])}px)`,
                }}
              >
                <div style={{ fontSize: 22, color: props.accentColor, fontWeight: 800 }}>
                  {f.icon} {f.num}
                </div>
                <div style={{ fontSize: isPortrait ? 30 : 28, fontWeight: 900, color: props.textColor }}>
                  {f.title}
                </div>
                {f.desc ? (
                  <div style={{ fontSize: 20, color: '#52525b' }}>{f.desc}</div>
                ) : null}
              </div>
            );
          })}
        </div>

        {scene.footerCta ? (
          <div
            style={{
              padding: '16px 38px',
              borderRadius: 999,
              background: `linear-gradient(135deg, ${props.accentColor}, ${props.accentColor2})`,
              color: '#FFFFFF',
              fontSize: isPortrait ? 28 : 26,
              fontWeight: 800,
              boxShadow: `0 14px 32px ${hexToRgba(props.accentColor, 0.34)}`,
            }}
          >
            ✦ {scene.footerCta}
          </div>
        ) : null}
      </div>
    </div>
  );
};

/* ---------- 7. Compare Bar Scene (动态柱状对比图) ---------- */
const CompareBarScene: React.FC<{
  scene: LaoTanScene;
  props: LaoTanAdProps;
  isPortrait: boolean;
}> = ({ scene, props, isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const barAnim = spring({ frame: Math.max(0, frame - 6), fps, config: { damping: 16, stiffness: 75 } });
  const rows = scene.compareRows?.length
    ? scene.compareRows
    : [
        { label: '本款推荐方案', tag: '推荐', valueText: '提升 3×', percent: 94, highlight: true },
        { label: '传统普通款', valueText: '基准 1×', percent: 30, highlight: false },
      ];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isPortrait ? '110px 52px 210px' : '90px 140px 150px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          width: '100%',
          background: '#FFFFFF',
          borderRadius: 32,
          padding: isPortrait ? '44px 34px' : '52px 58px',
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.08)',
          border: '1px solid rgba(15, 23, 42, 0.06)',
          display: 'flex',
          flexDirection: 'column',
          gap: 36,
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 20,
          }}
        >
          <div>
            <div style={{ fontSize: 22, color: '#71717a', fontWeight: 700 }}>
              {scene.topBadge || props.brandBadge}
            </div>
            <div
              style={{
                fontSize: isPortrait ? 44 : 48,
                fontWeight: 900,
                color: props.textColor,
                marginTop: 8,
                lineHeight: 1.25,
              }}
            >
              {scene.title || '实测效果对比一目了然'}
            </div>
          </div>

          {scene.compareBadge ? (
            <div
              style={{
                padding: '12px 24px',
                borderRadius: 18,
                background: `linear-gradient(135deg, ${props.accentColor}, ${props.accentColor2})`,
                color: '#FFFFFF',
                fontSize: isPortrait ? 30 : 32,
                fontWeight: 900,
                flexShrink: 0,
                boxShadow: `0 12px 28px ${hexToRgba(props.accentColor, 0.3)}`,
              }}
            >
              {scene.compareBadge}
            </div>
          ) : null}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
          {rows.map((row, idx) => {
            const widthPct = Math.max(8, row.percent * barAnim);
            return (
              <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span
                      style={{
                        fontSize: isPortrait ? 30 : 28,
                        fontWeight: 800,
                        color: row.highlight ? props.textColor : '#52525b',
                      }}
                    >
                      {row.label}
                    </span>
                    {row.tag ? (
                      <span
                        style={{
                          padding: '4px 12px',
                          borderRadius: 8,
                          background: hexToRgba(props.accentColor, 0.12),
                          color: props.accentColor,
                          fontSize: 18,
                          fontWeight: 700,
                        }}
                      >
                        {row.tag}
                      </span>
                    ) : null}
                  </div>
                  <span
                    style={{
                      fontSize: isPortrait ? 34 : 32,
                      fontWeight: 900,
                      color: row.highlight ? props.accentColor : '#52525b',
                    }}
                  >
                    {row.valueText}
                  </span>
                </div>
                <div
                  style={{
                    width: '100%',
                    height: 36,
                    borderRadius: 12,
                    background: '#F1F5F9',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${widthPct}%`,
                      height: '100%',
                      borderRadius: 12,
                      background: row.highlight
                        ? `linear-gradient(90deg, ${props.accentColor}, ${props.accentColor2})`
                        : '#334155',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {scene.compareSummary ? (
          <div
            style={{
              paddingTop: 22,
              borderTop: '1px solid rgba(15,23,42,0.08)',
              fontSize: isPortrait ? 28 : 26,
              fontWeight: 700,
              color: '#3f3f46',
              borderLeft: `5px solid ${props.accentColor}`,
              paddingLeft: 18,
            }}
          >
            {scene.compareSummary}
          </div>
        ) : null}
      </div>
    </div>
  );
};

/* ---------- Bottom Synced Subtitles (老谭同款底部居中无底框粗黑字幕) ---------- */
const CleanSubtitles: React.FC<{
  props: LaoTanAdProps;
  isPortrait: boolean;
}> = ({ props, isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;

  const active = (props.subtitles || []).find(
    (s) => sec >= s.startSec && sec <= s.endSec
  );
  if (!active || !active.text.trim()) return null;

  return (
    <div
      style={{
        position: 'absolute',
        left: isPortrait ? 48 : 120,
        right: isPortrait ? 48 : 120,
        bottom: isPortrait ? 72 : 44,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          fontSize: isPortrait ? 40 : 38,
          fontWeight: 800,
          color: props.textColor,
          textAlign: 'center',
          lineHeight: 1.38,
          padding: '6px 18px',
          borderRadius: 12,
          background: 'rgba(250, 249, 245, 0.86)',
          boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)',
        }}
      >
        {active.text}
      </div>
    </div>
  );
};

/* ---------- Main Composition ---------- */
export const LaoTanAd: React.FC<LaoTanAdProps> = (props) => {
  const { width, height, fps } = useVideoConfig();
  const isPortrait = height > width;
  const voiceSrc = resolveMediaSrc(props.voiceoverSrc);
  const bgmSrc = resolveMediaSrc(props.bgmSrc);

  let cursorFrames = 0;
  const scheduled = (props.scenes || []).map((scene, idx) => {
    const durationInFrames = Math.max(30, Math.round((scene.durationSec || 4) * fps));
    const from = cursorFrames;
    cursorFrames += durationInFrames;
    return { scene, idx, from, durationInFrames };
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: props.bgColor || '#FAF9F5',
        fontFamily: FONT_FAMILY,
        color: props.textColor || '#18181B',
      }}
    >
      {/* Subtle top-left brand badge */}
      {props.brandBadge ? (
        <div
          style={{
            position: 'absolute',
            top: isPortrait ? 42 : 30,
            left: isPortrait ? 48 : 56,
            fontSize: 22,
            fontWeight: 700,
            color: '#71717a',
            letterSpacing: 0.4,
            zIndex: 10,
          }}
        >
          ✦ {props.brandBadge}
        </div>
      ) : null}

      {/* Render Scenes */}
      {scheduled.map(({ scene, idx, from, durationInFrames }) => (
        <Sequence key={scene.id || idx} from={from} durationInFrames={durationInFrames}>
          {scene.type === 'avatar-card' && (
            <AvatarCardScene scene={scene} props={props} isPortrait={isPortrait} />
          )}
          {scene.type === 'big-hook' && (
            <BigHookScene scene={scene} props={props} isPortrait={isPortrait} />
          )}
          {scene.type === 'checklist-ring' && (
            <ChecklistRingScene scene={scene} props={props} isPortrait={isPortrait} />
          )}
          {scene.type === 'showcase-menu' && (
            <ShowcaseMenuScene scene={scene} props={props} isPortrait={isPortrait} />
          )}
          {scene.type === 'product-demo' && (
            <ProductDemoScene scene={scene} props={props} isPortrait={isPortrait} />
          )}
          {scene.type === 'feature-grid' && (
            <FeatureGridScene scene={scene} props={props} isPortrait={isPortrait} />
          )}
          {scene.type === 'compare-bar' && (
            <CompareBarScene scene={scene} props={props} isPortrait={isPortrait} />
          )}
        </Sequence>
      ))}

      {/* Bottom Synced Subtitles */}
      <CleanSubtitles props={props} isPortrait={isPortrait} />

      {/* Audio Tracks */}
      {voiceSrc ? <Audio src={voiceSrc} volume={1} /> : null}
      {bgmSrc ? <Audio src={bgmSrc} volume={props.bgmVolume ?? 0.14} loop /> : null}
    </AbsoluteFill>
  );
};
