import React from 'react';
import {
  AbsoluteFill,
  Audio,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { linearTiming, TransitionSeries } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
import { BackgroundCanvas } from '../components/BackgroundCanvas';
import { DigitalHumanPresenter } from '../components/DigitalHumanPresenter';
import { ProductShowcase } from '../components/ProductShowcase';
import { SubtitlesOverlay } from '../components/SubtitlesOverlay';
import { PromoProps } from '../types/promo';
import { hexToRgba, resolveMediaSrc } from '../utils/media';

const FONT_STACK =
  '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", system-ui, -apple-system, sans-serif';

const HookScene: React.FC<{ props: PromoProps; isPortrait: boolean }> = ({
  props,
  isPortrait,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const badgePop = spring({ frame, fps, config: { damping: 14, stiffness: 150 } });
  const titlePop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 120 },
  });
  const subPop = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 16, stiffness: 120 },
  });

  return (
    <AbsoluteFill
      style={{
        padding: isPortrait ? '110px 56px 420px' : '90px 84px 160px',
        justifyContent: 'center',
        fontFamily: FONT_STACK,
      }}
    >
      <div
        style={{
          maxWidth: isPortrait ? '100%' : props.presenterPosition === 'split-right' ? 1150 : 1320,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 22px',
            borderRadius: 999,
            background: hexToRgba(props.primaryColor, 0.18),
            border: `1px solid ${hexToRgba(props.primaryColor, 0.5)}`,
            color: '#E2E8F0',
            fontSize: isPortrait ? 24 : 22,
            fontWeight: 700,
            marginBottom: 28,
            transform: `scale(${0.85 + badgePop * 0.15})`,
            opacity: badgePop,
          }}
        >
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              backgroundColor: props.accentColor,
            }}
          />
          {props.brandName} · {props.tagline}
        </div>

        <h1
          style={{
            margin: 0,
            fontSize: isPortrait ? 78 : 88,
            lineHeight: 1.15,
            fontWeight: 900,
            color: '#FFFFFF',
            letterSpacing: '-0.02em',
            transform: `translateY(${(1 - titlePop) * 36}px)`,
            opacity: titlePop,
          }}
        >
          {props.hookTitle}
        </h1>

        <p
          style={{
            marginTop: 26,
            fontSize: isPortrait ? 36 : 36,
            lineHeight: 1.45,
            color: '#CBD5E1',
            fontWeight: 500,
            maxWidth: isPortrait ? '100%' : 1020,
            transform: `translateY(${(1 - subPop) * 28}px)`,
            opacity: subPop,
          }}
        >
          {props.hookSubtitle}
        </p>
      </div>
    </AbsoluteFill>
  );
};

const SolutionScene: React.FC<{ props: PromoProps; isPortrait: boolean }> = ({
  props,
  isPortrait,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const headerSpring = spring({ frame, fps, config: { damping: 16, stiffness: 130 } });

  return (
    <AbsoluteFill
      style={{
        padding: isPortrait ? '84px 48px 420px' : '64px 72px 150px',
        justifyContent: 'center',
        fontFamily: FONT_STACK,
      }}
    >
      <div
        style={{
          marginBottom: isPortrait ? 28 : 34,
          transform: `translateY(${(1 - headerSpring) * 20}px)`,
          opacity: headerSpring,
        }}
      >
        <div
          style={{
            fontSize: isPortrait ? 22 : 20,
            fontWeight: 700,
            color: props.accentColor,
            letterSpacing: '0.08em',
            marginBottom: 8,
          }}
        >
          CORE WORKFLOW · 核心能力演示
        </div>
        <div
          style={{
            fontSize: isPortrait ? 46 : 48,
            fontWeight: 900,
            color: '#FFFFFF',
          }}
        >
          {props.brandName} 如何帮你高效获客
        </div>
      </div>

      <div
        style={{
          paddingRight: !isPortrait && props.presenterPosition === 'split-right' ? 440 : 0,
        }}
      >
        <ProductShowcase
          brandName={props.brandName}
          features={props.features}
          primaryColor={props.primaryColor}
          accentColor={props.accentColor}
          isPortrait={isPortrait}
        />
      </div>
    </AbsoluteFill>
  );
};

const MetricsScene: React.FC<{ props: PromoProps; isPortrait: boolean }> = ({
  props,
  isPortrait,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const titlePop = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });

  return (
    <AbsoluteFill
      style={{
        padding: isPortrait ? '100px 52px 420px' : '76px 84px 160px',
        justifyContent: 'center',
        fontFamily: FONT_STACK,
      }}
    >
      <div
        style={{
          marginBottom: isPortrait ? 40 : 48,
          opacity: titlePop,
          transform: `translateY(${(1 - titlePop) * 24}px)`,
        }}
      >
        <div
          style={{
            fontSize: 20,
            fontWeight: 700,
            color: props.accentColor,
            letterSpacing: '0.08em',
            marginBottom: 10,
          }}
        >
          PROVEN RESULTS · 实测增长数据
        </div>
        <div
          style={{
            fontSize: isPortrait ? 48 : 54,
            fontWeight: 900,
            color: '#FFFFFF',
          }}
        >
          可量化的商业传播效果
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: isPortrait ? 'column' : 'row',
          gap: isPortrait ? 24 : 32,
          paddingRight: !isPortrait && props.presenterPosition === 'split-right' ? 440 : 0,
        }}
      >
        {props.metrics.slice(0, 3).map((metric, idx) => {
          const cardPop = spring({
            frame: Math.max(0, frame - idx * 8),
            fps,
            config: { damping: 15, stiffness: 120 },
          });
          const countProgress = interpolate(frame, [idx * 6, idx * 6 + 42], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const currentNumber = Math.round(metric.value * countProgress);

          return (
            <div
              key={idx}
              style={{
                flex: 1,
                background: 'rgba(15, 23, 42, 0.78)',
                border: `1px solid ${hexToRgba(props.primaryColor, 0.42)}`,
                borderRadius: 24,
                padding: isPortrait ? '28px 30px' : '38px 34px',
                transform: `translateY(${(1 - cardPop) * 32}px) scale(${0.95 + cardPop * 0.05})`,
                opacity: cardPop,
                boxShadow: `0 20px 44px rgba(0,0,0,0.42)`,
              }}
            >
              <div
                style={{
                  fontSize: isPortrait ? 76 : 86,
                  fontWeight: 900,
                  lineHeight: 1.05,
                  background: `linear-gradient(135deg, #FFFFFF 20%, ${props.accentColor} 100%)`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  marginBottom: 14,
                }}
              >
                {currentNumber}
                {metric.suffix}
              </div>
              <div
                style={{
                  fontSize: isPortrait ? 26 : 24,
                  fontWeight: 700,
                  color: '#E2E8F0',
                }}
              >
                {metric.label}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const CtaScene: React.FC<{ props: PromoProps; isPortrait: boolean }> = ({
  props,
  isPortrait,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardSpring = spring({ frame, fps, config: { damping: 15, stiffness: 120 } });
  const pulse = 1 + Math.sin(frame / 10) * 0.025;

  return (
    <AbsoluteFill
      style={{
        padding: isPortrait ? '110px 48px 420px' : '84px 84px 160px',
        justifyContent: 'center',
        alignItems: isPortrait ? 'center' : 'flex-start',
        fontFamily: FONT_STACK,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: isPortrait ? '100%' : 1120,
          background: `linear-gradient(135deg, ${hexToRgba(props.primaryColor, 0.25)} 0%, rgba(15, 23, 42, 0.9) 100%)`,
          border: `1.5px solid ${hexToRgba(props.accentColor, 0.5)}`,
          borderRadius: 32,
          padding: isPortrait ? '44px 34px' : '54px 60px',
          boxShadow: `0 28px 70px rgba(0,0,0,0.55)`,
          transform: `scale(${0.92 + cardSpring * 0.08})`,
          opacity: cardSpring,
          textAlign: isPortrait ? 'center' : 'left',
        }}
      >
        <div
          style={{
            fontSize: 22,
            fontWeight: 700,
            color: props.accentColor,
            marginBottom: 14,
          }}
        >
          {props.brandName}
        </div>
        <h2
          style={{
            margin: 0,
            fontSize: isPortrait ? 50 : 58,
            fontWeight: 900,
            color: '#FFFFFF',
            lineHeight: 1.2,
          }}
        >
          {props.ctaTitle}
        </h2>
        <p
          style={{
            marginTop: 18,
            marginBottom: 34,
            fontSize: isPortrait ? 26 : 26,
            color: '#CBD5E1',
            lineHeight: 1.45,
          }}
        >
          {props.ctaSubtitle}
        </p>

        <div
          style={{
            display: 'inline-block',
            padding: '18px 38px',
            borderRadius: 999,
            background: `linear-gradient(90deg, ${props.primaryColor}, ${props.accentColor})`,
            color: '#FFFFFF',
            fontSize: isPortrait ? 28 : 28,
            fontWeight: 800,
            transform: `scale(${pulse})`,
            boxShadow: `0 12px 32px ${hexToRgba(props.primaryColor, 0.45)}`,
          }}
        >
          {props.ctaButtonText}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const CommercialPromo: React.FC<PromoProps> = (props) => {
  const { width, height } = useVideoConfig();
  const isPortrait = height > width;
  const resolvedVoiceover = resolveMediaSrc(props.voiceoverSrc);
  const resolvedBgm = resolveMediaSrc(props.bgmSrc);

  return (
    <AbsoluteFill>
      <BackgroundCanvas
        bgColor={props.bgColor}
        primaryColor={props.primaryColor}
        accentColor={props.accentColor}
      />

      {/* Top brand watermark */}
      <div
        style={{
          position: 'absolute',
          top: isPortrait ? 40 : 32,
          left: isPortrait ? 48 : 72,
          right: isPortrait ? 48 : 72,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          zIndex: 30,
          fontFamily: FONT_STACK,
        }}
      >
        <div
          style={{
            fontSize: 20,
            fontWeight: 800,
            color: 'rgba(248, 250, 252, 0.88)',
            letterSpacing: '0.03em',
          }}
        >
          {props.brandName}
        </div>
        <div
          style={{
            fontSize: 15,
            fontWeight: 600,
            color: 'rgba(148, 163, 184, 0.9)',
            background: 'rgba(15, 23, 42, 0.6)',
            padding: '6px 14px',
            borderRadius: 999,
            border: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          {isPortrait ? '9:16 短视频投流版' : '16:9 商业官网版'}
        </div>
      </div>

      {/* Main 4-scene commercial flow (total = 450 frames = 15s @ 30fps) */}
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={105}>
          <HookScene props={props} isPortrait={isPortrait} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence durationInFrames={150}>
          <SolutionScene props={props} isPortrait={isPortrait} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: 'from-right' })}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence durationInFrames={120}>
          <MetricsScene props={props} isPortrait={isPortrait} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence durationInFrames={120}>
          <CtaScene props={props} isPortrait={isPortrait} />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      {/* Persistent Digital Human Presenter */}
      <DigitalHumanPresenter
        mode={props.presenterMode}
        videoSrc={props.presenterVideoSrc}
        position={props.presenterPosition}
        primaryColor={props.primaryColor}
        accentColor={props.accentColor}
        chromaKeySimilarity={props.chromaKeySimilarity}
        chromaKeySmoothness={props.chromaKeySmoothness}
        isPortrait={isPortrait}
      />

      {/* Dynamic Highlighted Subtitles */}
      <SubtitlesOverlay
        subtitles={props.subtitles}
        accentColor={props.accentColor}
        isPortrait={isPortrait}
        avoidBottomRight={props.presenterPosition !== 'bottom-left'}
      />

      {/* Voiceover Track (AI TTS / Narrator) */}
      {resolvedVoiceover && (
        <Audio src={resolvedVoiceover} volume={props.voiceoverVolume ?? 1} />
      )}

      {/* Optional Background Music */}
      {resolvedBgm && (
        <Audio src={resolvedBgm} volume={props.bgmVolume ?? 0.22} />
      )}
    </AbsoluteFill>
  );
};
