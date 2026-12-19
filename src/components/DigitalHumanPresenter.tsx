import React, { useEffect, useRef } from 'react';
import {
  interpolate,
  OffthreadVideo,
  spring,
  useCurrentFrame,
  useVideoConfig,
  Video,
} from 'remotion';
import { hexToRgba, resolveMediaSrc } from '../utils/media';

interface DigitalHumanPresenterProps {
  mode: 'demo' | 'video' | 'greenscreen';
  videoSrc: string;
  position: 'bottom-right' | 'bottom-left' | 'split-right';
  primaryColor: string;
  accentColor: string;
  chromaKeySimilarity: number;
  chromaKeySmoothness: number;
  isPortrait: boolean;
}

/**
 * Built-in stylized AI Digital Human avatar for instant preview without external video assets.
 */
const DemoAvatarCanvas: React.FC<{
  primaryColor: string;
  accentColor: string;
}> = ({ primaryColor, accentColor }) => {
  const frame = useCurrentFrame();

  // Subtle breathing & head motion
  const breathY = Math.sin(frame / 18) * 3;
  const headTilt = Math.sin(frame / 26) * 1.6;
  // Deterministic lip-sync mouth opening
  const speakPhase =
    Math.abs(Math.sin(frame * 0.45)) * 0.65 +
    Math.abs(Math.cos(frame * 0.72)) * 0.35;
  const mouthHeight = 4 + speakPhase * 12;
  // Natural eye blink every ~95 frames
  const blinkCycle = frame % 95;
  const eyeScaleY = blinkCycle >= 88 && blinkCycle <= 92 ? 0.12 : 1;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        background: `linear-gradient(160deg, ${hexToRgba(primaryColor, 0.35)} 0%, #0F172A 55%, ${hexToRgba(accentColor, 0.28)} 100%)`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-end',
        overflow: 'hidden',
      }}
    >
      {/* Studio rim light ring */}
      <div
        style={{
          position: 'absolute',
          width: '86%',
          height: '86%',
          top: '7%',
          borderRadius: '50%',
          border: `2px solid ${hexToRgba(accentColor, 0.35)}`,
          boxShadow: `0 0 40px ${hexToRgba(primaryColor, 0.35)} inset`,
        }}
      />

      {/* Stylized SVG AI Human Presenter */}
      <svg
        viewBox="0 0 260 280"
        style={{
          width: '92%',
          height: '92%',
          transform: `translateY(${breathY}px)`,
        }}
      >
        <defs>
          <linearGradient id="suitGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <linearGradient id="skinGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FDE2C8" />
            <stop offset="100%" stopColor="#F3C19D" />
          </linearGradient>
        </defs>

        {/* Shoulders / Suit */}
        <path
          d="M 35 280 C 38 220, 72 198, 130 198 C 188 198, 222 220, 225 280 Z"
          fill="url(#suitGrad)"
          stroke={hexToRgba(primaryColor, 0.5)}
          strokeWidth="2"
        />
        {/* Shirt & Tie */}
        <polygon points="112,198 148,198 130,248" fill="#F8FAFC" />
        <polygon points="124,205 136,205 133,254 130,262 127,254" fill={primaryColor} />

        {/* Neck */}
        <rect x="115" y="168" width="30" height="36" rx="10" fill="#EBB893" />

        {/* Head group */}
        <g transform={`rotate(${headTilt} 130 120)`}>
          {/* Hair back */}
          <ellipse cx="130" cy="108" rx="52" ry="58" fill="#1E293B" />
          {/* Ears */}
          <ellipse cx="81" cy="122" rx="7" ry="12" fill="#EBB893" />
          <ellipse cx="179" cy="122" rx="7" ry="12" fill="#EBB893" />
          {/* Face */}
          <rect x="85" y="70" width="90" height="106" rx="44" fill="url(#skinGrad)" />
          {/* Hair top */}
          <path
            d="M 80 110 C 80 62, 180 62, 180 110 C 165 88, 145 84, 130 84 C 110 84, 94 92, 80 110 Z"
            fill="#0F172A"
          />
          {/* Eyebrows */}
          <path d="M 99 106 Q 110 101 120 106" stroke="#1E293B" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M 140 106 Q 150 101 161 106" stroke="#1E293B" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          {/* Eyes */}
          <g transform={`translate(0 ${118 * (1 - eyeScaleY)}) scale(1 ${eyeScaleY})`}>
            <ellipse cx="110" cy="118" rx="7" ry="6.5" fill="#0F172A" />
            <ellipse cx="150" cy="118" rx="7" ry="6.5" fill="#0F172A" />
            <circle cx="112" cy="116" r="2.2" fill="#FFFFFF" />
            <circle cx="152" cy="116" r="2.2" fill="#FFFFFF" />
          </g>
          {/* Nose */}
          <path d="M 130 122 L 126 135 L 133 136" stroke="#D49B78" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          {/* Animated Mouth (Lip-sync simulation) */}
          <rect
            x="116"
            y={149 - mouthHeight / 2}
            width="28"
            height={mouthHeight}
            rx={Math.min(10, mouthHeight / 2)}
            fill="#9F1239"
          />
          {mouthHeight > 8 && (
            <rect x="120" y={149 - mouthHeight / 2 + 1.5} width="20" height="3.5" rx="1.5" fill="#FFFFFF" />
          )}
        </g>
      </svg>

      {/* Top badge */}
      <div
        style={{
          position: 'absolute',
          top: 12,
          left: 12,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          background: 'rgba(15, 23, 42, 0.78)',
          border: '1px solid rgba(255,255,255,0.16)',
          borderRadius: 999,
          padding: '4px 10px',
          fontSize: 12,
          color: '#E2E8F0',
          fontWeight: 600,
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <span
          style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            backgroundColor: accentColor,
            boxShadow: `0 0 8px ${accentColor}`,
          }}
        />
        AI 数字人演示位
      </div>

      {/* Audio Equalizer Bars */}
      <div
        style={{
          position: 'absolute',
          bottom: 12,
          right: 12,
          display: 'flex',
          alignItems: 'flex-end',
          gap: 3,
          height: 20,
        }}
      >
        {[0, 1, 2, 3, 4].map((i) => {
          const h = 4 + Math.abs(Math.sin(frame * 0.35 + i * 1.1)) * 14;
          return (
            <div
              key={i}
              style={{
                width: 3.5,
                height: h,
                borderRadius: 2,
                backgroundColor: accentColor,
              }}
            />
          );
        })}
      </div>
    </div>
  );
};

/**
 * Real-time Canvas Chroma-Key Green Screen Remover for external MP4 digital human videos.
 */
const GreenScreenVideo: React.FC<{
  src: string;
  similarity: number;
  smoothness: number;
}> = ({ src, similarity, smoothness }) => {
  const frame = useCurrentFrame();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    if (video.readyState < 2 || video.videoWidth === 0) return;

    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;

    // Target pure chroma green in normalized [0..1] RGB space
    const keyR = 0.0;
    const keyG = 1.0;
    const keyB = 0.0;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i] / 255;
      const g = data[i + 1] / 255;
      const b = data[i + 2] / 255;

      // Color distance in green-dominant space
      const dist = Math.sqrt(
        (r - keyR) * (r - keyR) * 0.6 +
          (g - keyG) * (g - keyG) * 0.8 +
          (b - keyB) * (b - keyB) * 0.6
      );

      // Strong green dominance check to protect skin tones
      const greenDominance = g - Math.max(r, b);

      if (greenDominance > 0.08 && dist < similarity + smoothness) {
        const alphaFactor = Math.max(
          0,
          Math.min(1, (dist - similarity) / Math.max(0.001, smoothness))
        );
        data[i + 3] = Math.round(data[i + 3] * alphaFactor);
        // Gentle green spill suppression on semi-transparent edges
        if (alphaFactor < 1) {
          data[i + 1] = Math.min(data[i + 1], Math.max(data[i], data[i + 2]));
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }, [frame, similarity, smoothness]);

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Video
        ref={videoRef}
        src={src}
        crossOrigin="anonymous"
        style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          opacity: 0,
          pointerEvents: 'none',
        }}
      />
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
        }}
      />
    </div>
  );
};

export const DigitalHumanPresenter: React.FC<DigitalHumanPresenterProps> = ({
  mode,
  videoSrc,
  position,
  primaryColor,
  accentColor,
  chromaKeySimilarity,
  chromaKeySmoothness,
  isPortrait,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const resolvedSrc = resolveMediaSrc(videoSrc);

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 120 },
  });

  const isGreen = mode === 'greenscreen' && Boolean(resolvedSrc);
  const isExternalVideo = mode === 'video' && Boolean(resolvedSrc);

  // Responsive card dimensions
  const cardWidth = isPortrait
    ? 310
    : position === 'split-right'
      ? 420
      : 320;
  const cardHeight = isPortrait
    ? 310
    : position === 'split-right'
      ? 560
      : 320;

  const posStyle: React.CSSProperties = isPortrait
    ? {
        right: 48,
        bottom: 48,
      }
    : position === 'bottom-left'
      ? {
          left: 64,
          bottom: 48,
        }
      : position === 'split-right'
        ? {
            right: 64,
            top: '50%',
            transform: `translateY(-50%) scale(${0.92 + enter * 0.08})`,
          }
        : {
            right: 64,
            bottom: 48,
          };

  return (
    <div
      style={{
        position: 'absolute',
        width: cardWidth,
        height: cardHeight,
        zIndex: 35,
        borderRadius: isGreen ? 0 : 28,
        overflow: 'hidden',
        border: isGreen ? 'none' : `2px solid ${hexToRgba(primaryColor, 0.65)}`,
        boxShadow: isGreen
          ? 'none'
          : `0 22px 55px rgba(0, 0, 0, 0.55), 0 0 30px ${hexToRgba(primaryColor, 0.25)}`,
        opacity: interpolate(enter, [0, 1], [0, 1]),
        transform:
          position === 'split-right' && !isPortrait
            ? posStyle.transform
            : `translateY(${(1 - enter) * 32}px) scale(${0.94 + enter * 0.06})`,
        ...posStyle,
      }}
    >
      {isGreen && resolvedSrc ? (
        <GreenScreenVideo
          src={resolvedSrc}
          similarity={chromaKeySimilarity}
          smoothness={chromaKeySmoothness}
        />
      ) : isExternalVideo && resolvedSrc ? (
        <OffthreadVideo
          src={resolvedSrc}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : (
        <DemoAvatarCanvas primaryColor={primaryColor} accentColor={accentColor} />
      )}
    </div>
  );
};
