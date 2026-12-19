import React, { useEffect, useRef } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { BackgroundCanvas } from '../components/BackgroundCanvas';
import { DigitalHumanPresenter } from '../components/DigitalHumanPresenter';
import { hexToRgba } from '../utils/media';

export const GreenScreenDemoSchema = z.object({
  brandName: z.string(),
  headline: z.string(),
  presenterVideoSrc: z.string(),
  chromaKeySimilarity: z.number().min(0.05).max(0.6),
  chromaKeySmoothness: z.number().min(0.01).max(0.3),
  primaryColor: z.string(),
  accentColor: z.string(),
});

export type GreenScreenDemoProps = z.infer<typeof GreenScreenDemoSchema>;

export const defaultGreenScreenProps: GreenScreenDemoProps = {
  brandName: 'NexusAI 智创',
  headline: '绿幕数字人实时抠像合成测试',
  presenterVideoSrc: '',
  chromaKeySimilarity: 0.28,
  chromaKeySmoothness: 0.08,
  primaryColor: '#3B82F6',
  accentColor: '#10B981',
};

/**
 * Synthetic green-screen silhouette + chroma-key test canvas when no external MP4 is attached yet.
 */
const SyntheticGreenScreenTest: React.FC<{
  similarity: number;
  smoothness: number;
  primaryColor: string;
}> = ({ similarity, smoothness, primaryColor }) => {
  const frame = useCurrentFrame();
  const sourceCanvasRef = useRef<HTMLCanvasElement>(null);
  const outputCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const srcCanvas = sourceCanvasRef.current;
    const outCanvas = outputCanvasRef.current;
    if (!srcCanvas || !outCanvas) return;

    const sCtx = srcCanvas.getContext('2d');
    const oCtx = outCanvas.getContext('2d', { willReadFrequently: true });
    if (!sCtx || !oCtx) return;

    const w = srcCanvas.width;
    const h = srcCanvas.height;

    // 1. Draw synthetic green-screen source frame
    sCtx.fillStyle = '#00FF00';
    sCtx.fillRect(0, 0, w, h);

    const bob = Math.sin(frame / 14) * 5;
    // Suit
    sCtx.fillStyle = '#1E293B';
    sCtx.beginPath();
    sCtx.ellipse(w / 2, h + 10 + bob, 145, 130, 0, Math.PI, 0);
    sCtx.fill();

    // Tie
    sCtx.fillStyle = primaryColor;
    sCtx.beginPath();
    sCtx.moveTo(w / 2 - 12, h - 105 + bob);
    sCtx.lineTo(w / 2 + 12, h - 105 + bob);
    sCtx.lineTo(w / 2 + 6, h - 20 + bob);
    sCtx.lineTo(w / 2 - 6, h - 20 + bob);
    sCtx.closePath();
    sCtx.fill();

    // Head
    sCtx.fillStyle = '#F3C19D';
    sCtx.beginPath();
    sCtx.arc(w / 2, h - 185 + bob, 64, 0, Math.PI * 2);
    sCtx.fill();

    // Hair
    sCtx.fillStyle = '#0F172A';
    sCtx.beginPath();
    sCtx.arc(w / 2, h - 198 + bob, 65, Math.PI, 0);
    sCtx.fill();

    // Eyes
    sCtx.fillStyle = '#0F172A';
    sCtx.beginPath();
    sCtx.arc(w / 2 - 22, h - 188 + bob, 6, 0, Math.PI * 2);
    sCtx.arc(w / 2 + 22, h - 188 + bob, 6, 0, Math.PI * 2);
    sCtx.fill();

    // Animated talking mouth
    const mouthH = 4 + Math.abs(Math.sin(frame * 0.45)) * 12;
    sCtx.fillStyle = '#9F1239';
    sCtx.fillRect(w / 2 - 16, h - 154 + bob - mouthH / 2, 32, mouthH);

    // 2. Apply chroma-keying onto output canvas
    const imgData = sCtx.getImageData(0, 0, w, h);
    const data = imgData.data;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i] / 255;
      const g = data[i + 1] / 255;
      const b = data[i + 2] / 255;
      const dist = Math.sqrt(r * r * 0.6 + (g - 1) * (g - 1) * 0.8 + b * b * 0.6);
      const greenDom = g - Math.max(r, b);

      if (greenDom > 0.08 && dist < similarity + smoothness) {
        const alpha = Math.max(
          0,
          Math.min(1, (dist - similarity) / Math.max(0.001, smoothness))
        );
        data[i + 3] = Math.round(data[i + 3] * alpha);
      }
    }
    oCtx.putImageData(imgData, 0, 0);
  }, [frame, similarity, smoothness, primaryColor]);

  return (
    <div style={{ display: 'flex', gap: 36, alignItems: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ color: '#94A3B8', fontSize: 18, marginBottom: 12, fontWeight: 700 }}>
          原始绿幕素材（示例）
        </div>
        <canvas
          ref={sourceCanvasRef}
          width={360}
          height={360}
          style={{
            borderRadius: 20,
            border: '2px solid rgba(255,255,255,0.16)',
          }}
        />
      </div>
      <div style={{ fontSize: 40, color: '#38BDF8', fontWeight: 900 }}>→</div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ color: '#10B981', fontSize: 18, marginBottom: 12, fontWeight: 700 }}>
          实时抠像透明叠加效果
        </div>
        <div
          style={{
            borderRadius: 20,
            border: `2px solid ${hexToRgba(primaryColor, 0.6)}`,
            background:
              'linear-gradient(135deg, rgba(59,130,246,0.22), rgba(16,185,129,0.22))',
            overflow: 'hidden',
          }}
        >
          <canvas ref={outputCanvasRef} width={360} height={360} />
        </div>
      </div>
    </div>
  );
};

export const GreenScreenDemo: React.FC<GreenScreenDemoProps> = (props) => {
  const { width, height } = useVideoConfig();
  const isPortrait = height > width;

  return (
    <AbsoluteFill
      style={{
        fontFamily:
          '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif',
      }}
    >
      <BackgroundCanvas
        bgColor="#060A17"
        primaryColor={props.primaryColor}
        accentColor={props.accentColor}
      />

      <AbsoluteFill
        style={{
          padding: 72,
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            fontSize: 20,
            fontWeight: 700,
            color: props.accentColor,
            marginBottom: 10,
          }}
        >
          {props.brandName} · CHROMA KEY PIPELINE
        </div>
        <h1
          style={{
            margin: 0,
            fontSize: 54,
            fontWeight: 900,
            color: '#FFFFFF',
            marginBottom: 20,
          }}
        >
          {props.headline}
        </h1>
        <p
          style={{
            fontSize: 24,
            color: '#CBD5E1',
            maxWidth: 880,
            lineHeight: 1.5,
            marginBottom: 40,
          }}
        >
          将绿幕数字人视频放到 <code>public/assets/</code> 目录，并在右侧面板填入{' '}
          <code>presenterVideoSrc</code>（如 <code>assets/avatar-green.mp4</code>
          ），即可实时调整抠像阈值与边缘平滑度。
        </p>

        {props.presenterVideoSrc.trim() ? (
          <DigitalHumanPresenter
            mode="greenscreen"
            videoSrc={props.presenterVideoSrc}
            position="split-right"
            primaryColor={props.primaryColor}
            accentColor={props.accentColor}
            chromaKeySimilarity={props.chromaKeySimilarity}
            chromaKeySmoothness={props.chromaKeySmoothness}
            isPortrait={isPortrait}
          />
        ) : (
          <SyntheticGreenScreenTest
            similarity={props.chromaKeySimilarity}
            smoothness={props.chromaKeySmoothness}
            primaryColor={props.primaryColor}
          />
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
