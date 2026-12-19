import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { FeatureItem } from '../types/promo';
import { hexToRgba } from '../utils/media';

interface ProductShowcaseProps {
  brandName: string;
  features: FeatureItem[];
  primaryColor: string;
  accentColor: string;
  isPortrait: boolean;
}

export const ProductShowcase: React.FC<ProductShowcaseProps> = ({
  brandName,
  features,
  primaryColor,
  accentColor,
  isPortrait,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const windowSpring = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 110 },
  });

  const barHeights = [42, 65, 54, 82, 74, 95, 100];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: isPortrait ? 'column' : 'row',
        gap: isPortrait ? 28 : 42,
        width: '100%',
        alignItems: 'stretch',
      }}
    >
      {/* Left: Feature cards */}
      <div
        style={{
          flex: 1.05,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
          justifyContent: 'center',
        }}
      >
        {features.slice(0, 3).map((item, idx) => {
          const itemEnter = spring({
            frame: Math.max(0, frame - idx * 8),
            fps,
            config: { damping: 16, stiffness: 130 },
          });
          return (
            <div
              key={idx}
              style={{
                background: 'rgba(15, 23, 42, 0.72)',
                border: `1px solid ${hexToRgba(primaryColor, 0.35)}`,
                borderRadius: 20,
                padding: isPortrait ? '20px 24px' : '22px 26px',
                transform: `translateX(${(1 - itemEnter) * -36}px)`,
                opacity: itemEnter,
                boxShadow: '0 12px 30px rgba(0,0,0,0.35)',
              }}
            >
              <div
                style={{
                  display: 'inline-block',
                  fontSize: 15,
                  fontWeight: 700,
                  color: accentColor,
                  background: hexToRgba(accentColor, 0.14),
                  padding: '4px 12px',
                  borderRadius: 999,
                  marginBottom: 8,
                }}
              >
                {item.badge}
              </div>
              <div
                style={{
                  fontSize: isPortrait ? 26 : 25,
                  fontWeight: 800,
                  color: '#F8FAFC',
                  marginBottom: 6,
                }}
              >
                {item.title}
              </div>
              <div
                style={{
                  fontSize: isPortrait ? 20 : 18,
                  color: '#94A3B8',
                  lineHeight: 1.45,
                }}
              >
                {item.desc}
              </div>
            </div>
          );
        })}
      </div>

      {/* Right: Interactive-looking SaaS UI Mockup */}
      <div
        style={{
          flex: 0.95,
          background: 'rgba(15, 23, 42, 0.85)',
          border: '1px solid rgba(255,255,255,0.14)',
          borderRadius: 24,
          padding: 26,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          boxShadow: `0 24px 60px rgba(0,0,0,0.5), 0 0 40px ${hexToRgba(primaryColor, 0.18)}`,
          transform: `scale(${0.92 + windowSpring * 0.08}) translateY(${(1 - windowSpring) * 24}px)`,
          opacity: windowSpring,
          minHeight: isPortrait ? 390 : 440,
        }}
      >
        {/* Mock window header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            paddingBottom: 14,
          }}
        >
          <div style={{ display: 'flex', gap: 8 }}>
            <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#EF4444' }} />
            <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#F59E0B' }} />
            <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#10B981' }} />
          </div>
          <div style={{ fontSize: 15, color: '#94A3B8', fontWeight: 600 }}>
            {brandName} · Studio Pipeline
          </div>
        </div>

        {/* Pipeline steps */}
        <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
          {['脚本输入', '数字人驱动', '动效合成', '批量导出'].map((step, i) => {
            const active = Math.floor(frame / 22) % 4 === i;
            return (
              <div
                key={step}
                style={{
                  flex: 1,
                  minWidth: 100,
                  padding: '10px 12px',
                  borderRadius: 12,
                  textAlign: 'center',
                  fontSize: 15,
                  fontWeight: 700,
                  background: active
                    ? hexToRgba(primaryColor, 0.28)
                    : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${active ? primaryColor : 'rgba(255,255,255,0.08)'}`,
                  color: active ? '#FFFFFF' : '#94A3B8',
                }}
              >
                {step}
              </div>
            );
          })}
        </div>

        {/* Animated ROI / Conversion Chart */}
        <div
          style={{
            marginTop: 22,
            background: 'rgba(2, 6, 23, 0.55)',
            borderRadius: 16,
            padding: '18px 20px',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginBottom: 14,
              fontSize: 16,
              color: '#CBD5E1',
              fontWeight: 600,
            }}
          >
            <span>自动化投放转化趋势</span>
            <span style={{ color: accentColor }}>+248% ROI</span>
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              gap: 12,
              height: 150,
            }}
          >
            {barHeights.map((pct, idx) => {
              const barGrow = interpolate(frame, [idx * 4, idx * 4 + 28], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              return (
                <div
                  key={idx}
                  style={{
                    flex: 1,
                    height: `${pct * barGrow}%`,
                    borderRadius: '8px 8px 3px 3px',
                    background:
                      idx >= 5
                        ? `linear-gradient(180deg, ${accentColor}, ${primaryColor})`
                        : `linear-gradient(180deg, ${primaryColor}, ${hexToRgba(primaryColor, 0.35)})`,
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
