import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { hexToRgba } from '../utils/media';

interface BackgroundCanvasProps {
  bgColor: string;
  primaryColor: string;
  accentColor: string;
}

export const BackgroundCanvas: React.FC<BackgroundCanvasProps> = ({
  bgColor,
  primaryColor,
  accentColor,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const driftX = interpolate(Math.sin(frame / 65), [-1, 1], [-80, 80]);
  const driftY = interpolate(Math.cos(frame / 75), [-1, 1], [-60, 60]);
  const gridOffset = (frame * 0.6) % 64;

  return (
    <AbsoluteFill style={{ backgroundColor: bgColor, overflow: 'hidden' }}>
      {/* Ambient radial glow 1 */}
      <div
        style={{
          position: 'absolute',
          width: width * 0.7,
          height: width * 0.7,
          borderRadius: '50%',
          left: -width * 0.15 + driftX,
          top: -height * 0.2 + driftY,
          background: `radial-gradient(circle, ${hexToRgba(primaryColor, 0.28)} 0%, transparent 68%)`,
          filter: 'blur(40px)',
        }}
      />

      {/* Ambient radial glow 2 */}
      <div
        style={{
          position: 'absolute',
          width: width * 0.65,
          height: width * 0.65,
          borderRadius: '50%',
          right: -width * 0.18 - driftX * 0.7,
          bottom: -height * 0.22 - driftY * 0.7,
          background: `radial-gradient(circle, ${hexToRgba(accentColor, 0.22)} 0%, transparent 70%)`,
          filter: 'blur(48px)',
        }}
      />

      {/* Subtle moving tech grid */}
      <div
        style={{
          position: 'absolute',
          inset: -64,
          backgroundImage: `
            linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)
          `,
          backgroundSize: '64px 64px',
          transform: `translate(${gridOffset}px, ${gridOffset * 0.5}px)`,
        }}
      />

      {/* Vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at center, transparent 45%, rgba(0,0,0,0.55) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};
