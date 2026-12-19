import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SubtitleItem } from '../types/promo';
import { hexToRgba } from '../utils/media';

interface SubtitlesOverlayProps {
  subtitles: SubtitleItem[];
  accentColor: string;
  isPortrait: boolean;
  avoidBottomRight?: boolean;
}

export const SubtitlesOverlay: React.FC<SubtitlesOverlayProps> = ({
  subtitles,
  accentColor,
  isPortrait,
  avoidBottomRight = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTime = frame / fps;

  const active = subtitles.find(
    (s) => currentTime >= s.startSec && currentTime <= s.endSec
  );

  if (!active) return null;

  const localFrame = Math.max(0, Math.round((currentTime - active.startSec) * fps));
  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 16, stiffness: 220 },
  });

  const renderText = () => {
    if (!active.highlight || !active.text.includes(active.highlight)) {
      return <span>{active.text}</span>;
    }
    const parts = active.text.split(active.highlight);
    return (
      <>
        {parts.map((part, idx) => (
          <React.Fragment key={idx}>
            <span>{part}</span>
            {idx < parts.length - 1 && (
              <span
                style={{
                  color: accentColor,
                  fontWeight: 800,
                  textShadow: `0 0 18px ${hexToRgba(accentColor, 0.55)}`,
                }}
              >
                {active.highlight}
              </span>
            )}
          </React.Fragment>
        ))}
      </>
    );
  };

  return (
    <div
      style={{
        position: 'absolute',
        left: isPortrait ? 48 : 72,
        right: isPortrait ? 48 : avoidBottomRight ? 420 : 72,
        bottom: isPortrait ? 390 : 48,
        display: 'flex',
        justifyContent: isPortrait ? 'center' : 'flex-start',
        pointerEvents: 'none',
        zIndex: 40,
      }}
    >
      <div
        style={{
          background: 'rgba(8, 12, 24, 0.78)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(255,255,255,0.14)',
          borderRadius: 16,
          padding: isPortrait ? '16px 26px' : '14px 24px',
          color: '#F8FAFC',
          fontSize: isPortrait ? 34 : 30,
          lineHeight: 1.4,
          fontWeight: 600,
          fontFamily:
            '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif',
          textAlign: isPortrait ? 'center' : 'left',
          boxShadow: '0 14px 36px rgba(0,0,0,0.45)',
          transform: `translateY(${(1 - pop) * 14}px) scale(${0.96 + pop * 0.04})`,
          opacity: pop,
          maxWidth: isPortrait ? '100%' : 980,
        }}
      >
        {renderText()}
      </div>
    </div>
  );
};
