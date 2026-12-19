import React, { useRef, useState } from 'react';
import { Player } from '@remotion/player';
import { CommercialPromo } from '../compositions/CommercialPromo';
import {
  defaultGreenScreenProps,
  GreenScreenDemo,
  GreenScreenDemoProps,
} from '../compositions/GreenScreenDemo';
import { defaultPromoProps, PromoProps } from '../types/promo';

type TemplateId =
  | 'CommercialPromo-Landscape'
  | 'CommercialPromo-Portrait'
  | 'DigitalHuman-GreenScreen';

type ConfigTab = 'brand' | 'digital-human' | 'features' | 'subtitles';

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: '#0F172A',
  border: '1px solid rgba(148, 163, 184, 0.24)',
  borderRadius: 10,
  padding: '9px 12px',
  color: '#F8FAFC',
  fontSize: 13,
  outline: 'none',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 12,
  fontWeight: 600,
  color: '#94A3B8',
  marginBottom: 6,
};

const cardStyle: React.CSSProperties = {
  background: 'rgba(15, 23, 42, 0.72)',
  border: '1px solid rgba(148, 163, 184, 0.16)',
  borderRadius: 12,
  padding: 14,
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
};

export const App: React.FC = () => {
  const [templateId, setTemplateId] = useState<TemplateId>('CommercialPromo-Landscape');
  const [activeTab, setActiveTab] = useState<ConfigTab>('brand');
  const [promoProps, setPromoProps] = useState<PromoProps>(defaultPromoProps);
  const [greenProps, setGreenProps] = useState<GreenScreenDemoProps>(defaultGreenScreenProps);

  const audioPreviewRef = useRef<HTMLAudioElement>(null);
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [ttsVoice, setTtsVoice] = useState('zh-CN-YunxiNeural');
  const [ttsRate, setTtsRate] = useState('+10%');
  const [ttsCustomText, setTtsCustomText] = useState(
    '还在高价找外包拍商业宣传片吗？数字人口播加代码动效，三分钟一键生成商业级宣传大片！'
  );
  const [ttsGenerating, setTtsGenerating] = useState(false);
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [renderResult, setRenderResult] = useState<{
    ok: boolean;
    message: string;
    downloadUrl?: string;
    fileName?: string;
  } | null>(null);

  const isGreenTemplate = templateId === 'DigitalHuman-GreenScreen';
  const isPortrait = templateId === 'CommercialPromo-Portrait';

  const compWidth = isPortrait ? 1080 : 1920;
  const compHeight = isPortrait ? 1920 : 1080;
  const durationInFrames = isGreenTemplate ? 150 : 450;

  const updatePromo = <K extends keyof PromoProps>(key: K, value: PromoProps[K]) => {
    setPromoProps((prev) => ({ ...prev, [key]: value }));
  };

  const handleUploadAsset = async (
    file: File,
    kind: 'video' | 'greenscreen' | 'bgm' | 'voiceover'
  ) => {
    setUploadingTarget(kind);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const res = await fetch(
        `/api/upload?filename=${encodeURIComponent(file.name)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: arrayBuffer,
        }
      );
      const data = await res.json();
      if (!res.ok || !data.path) {
        throw new Error(data.error || '上传失败');
      }
      if (kind === 'bgm') {
        updatePromo('bgmSrc', data.path);
      } else if (kind === 'voiceover') {
        updatePromo('voiceoverSrc', data.path);
      } else if (isGreenTemplate) {
        setGreenProps((prev) => ({ ...prev, presenterVideoSrc: data.path }));
      } else {
        setPromoProps((prev) => ({
          ...prev,
          presenterMode: kind === 'greenscreen' ? 'greenscreen' : 'video',
          presenterVideoSrc: data.path,
        }));
      }
    } catch (err) {
      alert(`上传失败：${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleGenerateTts = async (mode: 'subtitles' | 'text') => {
    if (audioPreviewRef.current) {
      audioPreviewRef.current.pause();
    }
    setTtsGenerating(true);
    setTtsNotice(null);
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          voice: ttsVoice,
          rate: ttsRate,
          text: ttsCustomText,
          subtitles: promoProps.subtitles,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || '语音合成失败');
      }
      setPromoProps((prev) => ({
        ...prev,
        voiceoverSrc: data.path,
        subtitles:
          mode === 'subtitles' && Array.isArray(data.alignedSubtitles)
            ? data.alignedSubtitles
            : prev.subtitles,
      }));
      const durTip =
        typeof data.totalDurationSec === 'number'
          ? data.totalDurationSec > 15
            ? `（总长 ${data.totalDurationSec} 秒，超过当前 15 秒视频，建议调快语速或精简文字）`
            : `（总长 ${data.totalDurationSec} 秒，已自动消除句间重叠并对齐字幕）`
          : '';
      setTtsNotice(
        mode === 'subtitles'
          ? `已按动态字幕生成无重叠配音${durTip}`
          : `配音生成成功，已挂载到视频人声轨${durTip}`
      );
    } catch (err) {
      setTtsNotice(
        `生成失败：${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      setTtsGenerating(false);
    }
  };

  const handleRenderMp4 = async () => {
    setRendering(true);
    setRenderResult(null);
    try {
      const payload = {
        compositionId: templateId,
        props: isGreenTemplate ? greenProps : promoProps,
      };
      const res = await fetch('/api/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || '渲染失败');
      }
      setRenderResult({
        ok: true,
        message: `导出成功！文件大小：${data.sizeText}`,
        downloadUrl: data.downloadUrl,
        fileName: data.fileName,
      });
    } catch (err) {
      setRenderResult({
        ok: false,
        message: `导出失败：${err instanceof Error ? err.message : String(err)}`,
      });
    } finally {
      setRendering(false);
    }
  };

  const handleReset = () => {
    setPromoProps(defaultPromoProps);
    setGreenProps(defaultGreenScreenProps);
    setRenderResult(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      {/* Top Toolbar */}
      <header
        style={{
          height: 60,
          padding: '0 20px',
          background: '#0B1120',
          borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              background: 'linear-gradient(135deg, #3B82F6, #10B981)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 900,
              fontSize: 16,
            }}
          >
            智
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 800 }}>智创商业视频工作台</div>
            <div style={{ fontSize: 11, color: '#64748B' }}>
              Remotion 中文可视化编辑器 · 支持数字人合成与一键导出
            </div>
          </div>
        </div>

        {/* Template Switcher */}
        <div
          style={{
            display: 'flex',
            background: '#0F172A',
            padding: 4,
            borderRadius: 10,
            border: '1px solid rgba(148, 163, 184, 0.16)',
            gap: 4,
          }}
        >
          {(
            [
              { id: 'CommercialPromo-Landscape', label: '16:9 横屏宣传片' },
              { id: 'CommercialPromo-Portrait', label: '9:16 竖屏短视频' },
              { id: 'DigitalHuman-GreenScreen', label: '绿幕抠像测试' },
            ] as const
          ).map((item) => {
            const active = templateId === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTemplateId(item.id);
                  setRenderResult(null);
                }}
                style={{
                  border: 'none',
                  borderRadius: 7,
                  padding: '6px 14px',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: active ? '#2563EB' : 'transparent',
                  color: active ? '#FFFFFF' : '#94A3B8',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            onClick={handleReset}
            style={{
              background: 'rgba(148, 163, 184, 0.12)',
              border: '1px solid rgba(148, 163, 184, 0.24)',
              color: '#CBD5E1',
              borderRadius: 9,
              padding: '8px 14px',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            恢复默认示例
          </button>
          <button
            onClick={handleRenderMp4}
            disabled={rendering}
            style={{
              background: rendering
                ? '#334155'
                : 'linear-gradient(90deg, #2563EB, #10B981)',
              border: 'none',
              color: '#FFFFFF',
              borderRadius: 9,
              padding: '8px 18px',
              fontSize: 13,
              fontWeight: 700,
              cursor: rendering ? 'wait' : 'pointer',
            }}
          >
            {rendering ? '正在渲染导出 MP4...' : '渲染导出 MP4 成片'}
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        {/* Left: Chinese Config Panel */}
        <aside
          style={{
            width: 450,
            background: '#0B1120',
            borderRight: '1px solid rgba(148, 163, 184, 0.16)',
            display: 'flex',
            flexDirection: 'column',
            flexShrink: 0,
          }}
        >
          {!isGreenTemplate && (
            <div
              style={{
                display: 'flex',
                borderBottom: '1px solid rgba(148, 163, 184, 0.14)',
                padding: '10px 14px 0',
                gap: 6,
              }}
            >
              {(
                [
                  { id: 'brand', label: '品牌与文案' },
                  { id: 'digital-human', label: '数字人与音频' },
                  { id: 'features', label: '卖点与数据' },
                  { id: 'subtitles', label: '动态字幕' },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    style={{
                      flex: 1,
                      padding: '9px 6px',
                      border: 'none',
                      borderBottom: active
                        ? '2px solid #3B82F6'
                        : '2px solid transparent',
                      background: 'transparent',
                      color: active ? '#FFFFFF' : '#94A3B8',
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}

          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            {isGreenTemplate ? (
              <div style={cardStyle}>
                <div style={{ fontSize: 14, fontWeight: 800, color: '#E2E8F0' }}>
                  绿幕抠像参数设置
                </div>
                <div>
                  <label style={labelStyle}>品牌名称</label>
                  <input
                    style={inputStyle}
                    value={greenProps.brandName}
                    onChange={(e) =>
                      setGreenProps((p) => ({ ...p, brandName: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label style={labelStyle}>页面标题</label>
                  <input
                    style={inputStyle}
                    value={greenProps.headline}
                    onChange={(e) =>
                      setGreenProps((p) => ({ ...p, headline: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label style={labelStyle}>上传绿幕数字人视频（MP4）</label>
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadAsset(f, 'greenscreen');
                    }}
                    style={{ fontSize: 12, color: '#CBD5E1' }}
                  />
                  {greenProps.presenterVideoSrc && (
                    <div style={{ fontSize: 12, color: '#10B981', marginTop: 6 }}>
                      当前素材：{greenProps.presenterVideoSrc}
                    </div>
                  )}
                </div>
                <div>
                  <label style={labelStyle}>
                    绿幕色度容差（当前：{greenProps.chromaKeySimilarity.toFixed(2)}）
                  </label>
                  <input
                    type="range"
                    min={0.05}
                    max={0.6}
                    step={0.01}
                    value={greenProps.chromaKeySimilarity}
                    onChange={(e) =>
                      setGreenProps((p) => ({
                        ...p,
                        chromaKeySimilarity: parseFloat(e.target.value),
                      }))
                    }
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label style={labelStyle}>
                    边缘羽化平滑度（当前：{greenProps.chromaKeySmoothness.toFixed(2)}）
                  </label>
                  <input
                    type="range"
                    min={0.01}
                    max={0.3}
                    step={0.01}
                    value={greenProps.chromaKeySmoothness}
                    onChange={(e) =>
                      setGreenProps((p) => ({
                        ...p,
                        chromaKeySmoothness: parseFloat(e.target.value),
                      }))
                    }
                    style={{ width: '100%' }}
                  />
                </div>
              </div>
            ) : (
              <>
                {activeTab === 'brand' && (
                  <>
                    <div style={cardStyle}>
                      <div style={{ fontSize: 14, fontWeight: 800 }}>品牌与开场画面</div>
                      <div>
                        <label style={labelStyle}>品牌名称</label>
                        <input
                          style={inputStyle}
                          value={promoProps.brandName}
                          onChange={(e) => updatePromo('brandName', e.target.value)}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>品牌标语（副标题）</label>
                        <input
                          style={inputStyle}
                          value={promoProps.tagline}
                          onChange={(e) => updatePromo('tagline', e.target.value)}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>开场主标题（痛点吸引）</label>
                        <input
                          style={inputStyle}
                          value={promoProps.hookTitle}
                          onChange={(e) => updatePromo('hookTitle', e.target.value)}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>开场说明文案</label>
                        <textarea
                          rows={2}
                          style={inputStyle}
                          value={promoProps.hookSubtitle}
                          onChange={(e) => updatePromo('hookSubtitle', e.target.value)}
                        />
                      </div>
                    </div>

                    <div style={cardStyle}>
                      <div style={{ fontSize: 14, fontWeight: 800 }}>主题配色</div>
                      <div style={{ display: 'flex', gap: 12 }}>
                        <div style={{ flex: 1 }}>
                          <label style={labelStyle}>品牌主色</label>
                          <input
                            type="color"
                            value={promoProps.primaryColor}
                            onChange={(e) => updatePromo('primaryColor', e.target.value)}
                            style={{ width: '100%', height: 38, borderRadius: 8, border: 'none', cursor: 'pointer' }}
                          />
                        </div>
                        <div style={{ flex: 1 }}>
                          <label style={labelStyle}>高亮强调色</label>
                          <input
                            type="color"
                            value={promoProps.accentColor}
                            onChange={(e) => updatePromo('accentColor', e.target.value)}
                            style={{ width: '100%', height: 38, borderRadius: 8, border: 'none', cursor: 'pointer' }}
                          />
                        </div>
                        <div style={{ flex: 1 }}>
                          <label style={labelStyle}>背景底色</label>
                          <input
                            type="color"
                            value={promoProps.bgColor}
                            onChange={(e) => updatePromo('bgColor', e.target.value)}
                            style={{ width: '100%', height: 38, borderRadius: 8, border: 'none', cursor: 'pointer' }}
                          />
                        </div>
                      </div>
                    </div>

                    <div style={cardStyle}>
                      <div style={{ fontSize: 14, fontWeight: 800 }}>结尾行动号召（CTA）</div>
                      <div>
                        <label style={labelStyle}>结尾大标题</label>
                        <input
                          style={inputStyle}
                          value={promoProps.ctaTitle}
                          onChange={(e) => updatePromo('ctaTitle', e.target.value)}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>结尾补充说明</label>
                        <input
                          style={inputStyle}
                          value={promoProps.ctaSubtitle}
                          onChange={(e) => updatePromo('ctaSubtitle', e.target.value)}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>行动按钮文案</label>
                        <input
                          style={inputStyle}
                          value={promoProps.ctaButtonText}
                          onChange={(e) => updatePromo('ctaButtonText', e.target.value)}
                        />
                      </div>
                    </div>
                  </>
                )}

                {activeTab === 'digital-human' && (
                  <>
                    <div style={cardStyle}>
                      <div style={{ fontSize: 14, fontWeight: 800 }}>数字人出镜设置</div>
                      <div>
                        <label style={labelStyle}>数字人模式</label>
                        <select
                          style={inputStyle}
                          value={promoProps.presenterMode}
                          onChange={(e) =>
                            updatePromo(
                              'presenterMode',
                              e.target.value as PromoProps['presenterMode']
                            )
                          }
                        >
                          <option value="demo">内置 AI 演示数字人（零素材开箱即用）</option>
                          <option value="video">使用外部普通数字人视频（MP4）</option>
                          <option value="greenscreen">使用绿幕数字人视频（自动透明抠像）</option>
                        </select>
                      </div>

                      <div>
                        <label style={labelStyle}>画面摆放位置（横屏模式生效）</label>
                        <select
                          style={inputStyle}
                          value={promoProps.presenterPosition}
                          onChange={(e) =>
                            updatePromo(
                              'presenterPosition',
                              e.target.value as PromoProps['presenterPosition']
                            )
                          }
                        >
                          <option value="bottom-right">右下角画中画悬浮</option>
                          <option value="bottom-left">左下角画中画悬浮</option>
                          <option value="split-right">右侧半屏主持人位</option>
                        </select>
                      </div>

                      <div>
                        <label style={labelStyle}>
                          上传数字人视频（支持普通 MP4 或绿幕 MP4）
                        </label>
                        <input
                          type="file"
                          accept="video/mp4,video/webm"
                          disabled={uploadingTarget !== null}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              handleUploadAsset(
                                f,
                                promoProps.presenterMode === 'greenscreen'
                                  ? 'greenscreen'
                                  : 'video'
                              );
                            }
                          }}
                          style={{ fontSize: 12, color: '#CBD5E1' }}
                        />
                        {uploadingTarget && (
                          <div style={{ fontSize: 12, color: '#38BDF8', marginTop: 6 }}>
                            正在上传素材...
                          </div>
                        )}
                      </div>

                      <div>
                        <label style={labelStyle}>或手动填写素材路径（相对 public/）</label>
                        <input
                          style={inputStyle}
                          placeholder="例如：assets/avatar.mp4"
                          value={promoProps.presenterVideoSrc}
                          onChange={(e) => updatePromo('presenterVideoSrc', e.target.value)}
                        />
                      </div>

                      {promoProps.presenterMode === 'greenscreen' && (
                        <>
                          <div>
                            <label style={labelStyle}>
                              绿幕色度容差：{promoProps.chromaKeySimilarity.toFixed(2)}
                            </label>
                            <input
                              type="range"
                              min={0.05}
                              max={0.6}
                              step={0.01}
                              value={promoProps.chromaKeySimilarity}
                              onChange={(e) =>
                                updatePromo('chromaKeySimilarity', parseFloat(e.target.value))
                              }
                              style={{ width: '100%' }}
                            />
                          </div>
                          <div>
                            <label style={labelStyle}>
                              边缘羽化平滑度：{promoProps.chromaKeySmoothness.toFixed(2)}
                            </label>
                            <input
                              type="range"
                              min={0.01}
                              max={0.3}
                              step={0.01}
                              value={promoProps.chromaKeySmoothness}
                              onChange={(e) =>
                                updatePromo('chromaKeySmoothness', parseFloat(e.target.value))
                              }
                              style={{ width: '100%' }}
                            />
                          </div>
                        </>
                      )}
                    </div>

                    <div style={cardStyle}>
                      <div style={{ fontSize: 14, fontWeight: 800 }}>
                        AI 文字转语音（免费内置配音）
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <div style={{ flex: 1.5 }}>
                          <label style={labelStyle}>选择音色</label>
                          <select
                            style={inputStyle}
                            value={ttsVoice}
                            onChange={(e) => setTtsVoice(e.target.value)}
                          >
                            <option value="zh-CN-YunxiNeural">沉稳男声（云希 · 商业推荐）</option>
                            <option value="zh-CN-YunjianNeural">激情男声（云健 · 广告促销）</option>
                            <option value="zh-CN-XiaoxiaoNeural">亲和女声（晓晓 · 温暖解说）</option>
                            <option value="zh-CN-XiaoyiNeural">活力女声（晓伊 · 短视频）</option>
                            <option value="zh-HK-HiuGaaiNeural">粤语女声（晓佳）</option>
                            <option value="en-US-AndrewNeural">英文商务男声（Andrew）</option>
                          </select>
                        </div>
                        <div style={{ flex: 0.9 }}>
                          <label style={labelStyle}>语速</label>
                          <select
                            style={inputStyle}
                            value={ttsRate}
                            onChange={(e) => setTtsRate(e.target.value)}
                          >
                            <option value="-20%">慢速 (-20%)</option>
                            <option value="-10%">稍慢 (-10%)</option>
                            <option value="+0%">标准 (0%)</option>
                            <option value="+10%">稍快 (+10%)</option>
                            <option value="+20%">较快 (+20%)</option>
                            <option value="+30%">快速 (+30%)</option>
                          </select>
                        </div>
                      </div>

                      <button
                        onClick={() => handleGenerateTts('subtitles')}
                        disabled={ttsGenerating}
                        style={{
                          background: ttsGenerating
                            ? '#334155'
                            : 'linear-gradient(90deg, #2563EB, #06B6D4)',
                          border: 'none',
                          borderRadius: 9,
                          color: '#FFFFFF',
                          padding: '9px 12px',
                          fontSize: 13,
                          fontWeight: 700,
                          cursor: ttsGenerating ? 'wait' : 'pointer',
                        }}
                      >
                        {ttsGenerating
                          ? '正在合成配音...'
                          : '按「动态字幕」时间轴一键生成配音'}
                      </button>

                      <div>
                        <label style={labelStyle}>或输入自定义配音文案</label>
                        <textarea
                          rows={3}
                          style={inputStyle}
                          value={ttsCustomText}
                          onChange={(e) => setTtsCustomText(e.target.value)}
                          placeholder="输入你想让 AI 朗读的宣传台词..."
                        />
                      </div>

                      <button
                        onClick={() => handleGenerateTts('text')}
                        disabled={ttsGenerating}
                        style={{
                          background: 'rgba(59, 130, 246, 0.2)',
                          border: '1px solid rgba(59, 130, 246, 0.5)',
                          borderRadius: 9,
                          color: '#93C5FD',
                          padding: '8px 12px',
                          fontSize: 13,
                          fontWeight: 700,
                          cursor: ttsGenerating ? 'wait' : 'pointer',
                        }}
                      >
                        用上方自定义文案生成配音
                      </button>

                      {ttsNotice && (
                        <div
                          style={{
                            fontSize: 12,
                            color: ttsNotice.startsWith('生成失败') ? '#FCA5A5' : '#6EE7B7',
                            background: 'rgba(2, 6, 23, 0.55)',
                            padding: '8px 10px',
                            borderRadius: 8,
                          }}
                        >
                          {ttsNotice}
                        </div>
                      )}

                      {promoProps.voiceoverSrc && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <label style={labelStyle}>试听当前配音（{promoProps.voiceoverSrc}）</label>
                          <audio
                            ref={audioPreviewRef}
                            controls
                            src={`/${promoProps.voiceoverSrc.replace(/^\/+/, '')}`}
                            style={{ width: '100%', height: 34 }}
                          />
                        </div>
                      )}

                      <div>
                        <label style={labelStyle}>或手动上传本地配音（MP3 / WAV）</label>
                        <input
                          type="file"
                          accept="audio/*"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadAsset(f, 'voiceover');
                          }}
                          style={{ fontSize: 12, color: '#CBD5E1' }}
                        />
                      </div>

                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        <div style={{ flex: 1 }}>
                          <label style={labelStyle}>
                            人声音量：{Math.round((promoProps.voiceoverVolume ?? 1) * 100)}%
                          </label>
                          <input
                            type="range"
                            min={0}
                            max={1.5}
                            step={0.05}
                            value={promoProps.voiceoverVolume ?? 1}
                            onChange={(e) =>
                              updatePromo('voiceoverVolume', parseFloat(e.target.value))
                            }
                            style={{ width: '100%' }}
                          />
                        </div>
                        {promoProps.voiceoverSrc && (
                          <button
                            onClick={() => updatePromo('voiceoverSrc', '')}
                            style={{
                              background: 'rgba(239, 68, 68, 0.16)',
                              border: 'none',
                              color: '#FCA5A5',
                              borderRadius: 7,
                              padding: '7px 10px',
                              fontSize: 12,
                              cursor: 'pointer',
                              marginTop: 14,
                            }}
                          >
                            清除配音
                          </button>
                        )}
                      </div>
                    </div>

                    <div style={cardStyle}>
                      <div style={{ fontSize: 14, fontWeight: 800 }}>背景音乐（BGM）</div>
                      <div>
                        <label style={labelStyle}>上传背景音乐（MP3 / WAV）</label>
                        <input
                          type="file"
                          accept="audio/*"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadAsset(f, 'bgm');
                          }}
                          style={{ fontSize: 12, color: '#CBD5E1' }}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>音频路径（留空则静音）</label>
                        <input
                          style={inputStyle}
                          placeholder="例如：assets/bgm.mp3"
                          value={promoProps.bgmSrc}
                          onChange={(e) => updatePromo('bgmSrc', e.target.value)}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>
                          背景音乐音量（建议 15%~30%，避免盖过人声）：
                          {Math.round((promoProps.bgmVolume ?? 0.22) * 100)}%
                        </label>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.02}
                          value={promoProps.bgmVolume ?? 0.22}
                          onChange={(e) =>
                            updatePromo('bgmVolume', parseFloat(e.target.value))
                          }
                          style={{ width: '100%' }}
                        />
                      </div>
                    </div>
                  </>
                )}

                {activeTab === 'features' && (
                  <>
                    <div style={cardStyle}>
                      <div style={{ fontSize: 14, fontWeight: 800 }}>核心卖点卡片（3 条）</div>
                      {promoProps.features.map((feat, idx) => (
                        <div
                          key={idx}
                          style={{
                            padding: 10,
                            borderRadius: 10,
                            background: 'rgba(2, 6, 23, 0.5)',
                            border: '1px solid rgba(148, 163, 184, 0.12)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                          }}
                        >
                          <input
                            style={inputStyle}
                            value={feat.badge}
                            placeholder="标签"
                            onChange={(e) => {
                              const next = [...promoProps.features];
                              next[idx] = { ...feat, badge: e.target.value };
                              updatePromo('features', next);
                            }}
                          />
                          <input
                            style={inputStyle}
                            value={feat.title}
                            placeholder="卖点标题"
                            onChange={(e) => {
                              const next = [...promoProps.features];
                              next[idx] = { ...feat, title: e.target.value };
                              updatePromo('features', next);
                            }}
                          />
                          <input
                            style={inputStyle}
                            value={feat.desc}
                            placeholder="卖点描述"
                            onChange={(e) => {
                              const next = [...promoProps.features];
                              next[idx] = { ...feat, desc: e.target.value };
                              updatePromo('features', next);
                            }}
                          />
                        </div>
                      ))}
                    </div>

                    <div style={cardStyle}>
                      <div style={{ fontSize: 14, fontWeight: 800 }}>实测增长数据（3 组）</div>
                      {promoProps.metrics.map((m, idx) => (
                        <div key={idx} style={{ display: 'flex', gap: 8 }}>
                          <input
                            style={{ ...inputStyle, flex: 2 }}
                            value={m.label}
                            placeholder="指标名称"
                            onChange={(e) => {
                              const next = [...promoProps.metrics];
                              next[idx] = { ...m, label: e.target.value };
                              updatePromo('metrics', next);
                            }}
                          />
                          <input
                            type="number"
                            style={{ ...inputStyle, flex: 0.9 }}
                            value={m.value}
                            onChange={(e) => {
                              const next = [...promoProps.metrics];
                              next[idx] = {
                                ...m,
                                value: Number(e.target.value) || 0,
                              };
                              updatePromo('metrics', next);
                            }}
                          />
                          <input
                            style={{ ...inputStyle, flex: 0.6 }}
                            value={m.suffix}
                            placeholder="单位"
                            onChange={(e) => {
                              const next = [...promoProps.metrics];
                              next[idx] = { ...m, suffix: e.target.value };
                              updatePromo('metrics', next);
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {activeTab === 'subtitles' && (
                  <div style={cardStyle}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div style={{ fontSize: 14, fontWeight: 800 }}>时间轴动态字幕</div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          onClick={() => handleGenerateTts('subtitles')}
                          disabled={ttsGenerating}
                          style={{
                            background: ttsGenerating ? '#334155' : '#10B981',
                            border: 'none',
                            borderRadius: 7,
                            color: '#FFF',
                            padding: '5px 10px',
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: ttsGenerating ? 'wait' : 'pointer',
                          }}
                        >
                          {ttsGenerating ? '合成中...' : '一键转语音'}
                        </button>
                        <button
                          onClick={() =>
                            updatePromo('subtitles', [
                              ...promoProps.subtitles,
                              {
                                startSec: 12,
                                endSec: 14.5,
                                text: '新字幕内容示例',
                                highlight: '示例',
                              },
                            ])
                          }
                          style={{
                            background: '#2563EB',
                            border: 'none',
                            borderRadius: 7,
                            color: '#FFF',
                            padding: '5px 10px',
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          + 添加字幕
                        </button>
                      </div>
                    </div>
                    {ttsNotice && (
                      <div
                        style={{
                          fontSize: 12,
                          color: ttsNotice.startsWith('生成失败') ? '#FCA5A5' : '#6EE7B7',
                          background: 'rgba(2, 6, 23, 0.55)',
                          padding: '8px 10px',
                          borderRadius: 8,
                        }}
                      >
                        {ttsNotice}
                      </div>
                    )}

                    {promoProps.subtitles.map((sub, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: 10,
                          borderRadius: 10,
                          background: 'rgba(2, 6, 23, 0.5)',
                          border: '1px solid rgba(148, 163, 184, 0.12)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                        }}
                      >
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <input
                            type="number"
                            step={0.1}
                            style={inputStyle}
                            value={sub.startSec}
                            onChange={(e) => {
                              const next = [...promoProps.subtitles];
                              next[idx] = {
                                ...sub,
                                startSec: parseFloat(e.target.value) || 0,
                              };
                              updatePromo('subtitles', next);
                            }}
                          />
                          <span style={{ color: '#64748B', fontSize: 12 }}>到</span>
                          <input
                            type="number"
                            step={0.1}
                            style={inputStyle}
                            value={sub.endSec}
                            onChange={(e) => {
                              const next = [...promoProps.subtitles];
                              next[idx] = {
                                ...sub,
                                endSec: parseFloat(e.target.value) || 0,
                              };
                              updatePromo('subtitles', next);
                            }}
                          />
                          <button
                            onClick={() =>
                              updatePromo(
                                'subtitles',
                                promoProps.subtitles.filter((_, i) => i !== idx)
                              )
                            }
                            style={{
                              background: 'rgba(239, 68, 68, 0.16)',
                              border: 'none',
                              color: '#FCA5A5',
                              borderRadius: 7,
                              padding: '7px 10px',
                              fontSize: 12,
                              cursor: 'pointer',
                              flexShrink: 0,
                            }}
                          >
                            删除
                          </button>
                        </div>
                        <input
                          style={inputStyle}
                          value={sub.text}
                          placeholder="字幕内容"
                          onChange={(e) => {
                            const next = [...promoProps.subtitles];
                            next[idx] = { ...sub, text: e.target.value };
                            updatePromo('subtitles', next);
                          }}
                        />
                        <input
                          style={inputStyle}
                          value={sub.highlight || ''}
                          placeholder="高亮关键词（选填）"
                          onChange={(e) => {
                            const next = [...promoProps.subtitles];
                            next[idx] = { ...sub, highlight: e.target.value };
                            updatePromo('subtitles', next);
                          }}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </aside>

        {/* Right: Live Player Preview */}
        <main
          onPointerDown={() => {
            if (audioPreviewRef.current && !audioPreviewRef.current.paused) {
              audioPreviewRef.current.pause();
            }
          }}
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            background: '#050811',
            minWidth: 0,
          }}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              maxWidth: isPortrait ? 430 : 1080,
              maxHeight: isPortrait ? '78vh' : '74vh',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 16,
              overflow: 'hidden',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              boxShadow: '0 24px 70px rgba(0, 0, 0, 0.65)',
              background: '#000',
            }}
          >
            {isGreenTemplate ? (
              <Player
                component={GreenScreenDemo}
                inputProps={greenProps}
                durationInFrames={durationInFrames}
                compositionWidth={compWidth}
                compositionHeight={compHeight}
                fps={30}
                controls
                loop
                style={{ width: '100%', height: '100%' }}
              />
            ) : (
              <Player
                component={CommercialPromo}
                inputProps={promoProps}
                durationInFrames={durationInFrames}
                compositionWidth={compWidth}
                compositionHeight={compHeight}
                fps={30}
                controls
                loop
                style={{ width: '100%', height: '100%' }}
              />
            )}
          </div>

          <div
            style={{
              marginTop: 14,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              maxWidth: 1080,
              fontSize: 13,
              color: '#94A3B8',
            }}
          >
            <div>
              分辨率：<strong style={{ color: '#E2E8F0' }}>{compWidth}×{compHeight}</strong> · 帧率：
              <strong style={{ color: '#E2E8F0' }}>30 fps</strong> · 时长：
              <strong style={{ color: '#E2E8F0' }}>{durationInFrames / 30} 秒</strong>
            </div>

            {renderResult && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '6px 14px',
                  borderRadius: 9,
                  background: renderResult.ok
                    ? 'rgba(16, 185, 129, 0.16)'
                    : 'rgba(239, 68, 68, 0.16)',
                  color: renderResult.ok ? '#6EE7B7' : '#FCA5A5',
                  border: `1px solid ${
                    renderResult.ok ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)'
                  }`,
                }}
              >
                <span>{renderResult.message}</span>
                {renderResult.ok && renderResult.downloadUrl && (
                  <a
                    href={renderResult.downloadUrl}
                    download={renderResult.fileName}
                    style={{
                      color: '#FFFFFF',
                      background: '#10B981',
                      padding: '4px 10px',
                      borderRadius: 6,
                      textDecoration: 'none',
                      fontWeight: 700,
                      fontSize: 12,
                    }}
                  >
                    下载 MP4
                  </a>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};
