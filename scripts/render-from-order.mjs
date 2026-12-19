import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ASSETS_DIR = path.join(ROOT, 'public', 'assets');
const OUT_DIR = path.join(ROOT, 'out');
const PROFILES_FILE = path.join(ROOT, 'data', 'profiles.json');

fs.mkdirSync(ASSETS_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const orderFile = process.argv[2]
  ? path.resolve(ROOT, process.argv[2])
  : path.join(ROOT, 'video-orders', 'latest-order.json');

if (!fs.existsSync(orderFile)) {
  console.error(`Order file not found: ${orderFile}`);
  process.exit(1);
}

const order = JSON.parse(fs.readFileSync(orderFile, 'utf8'));
const profiles = fs.existsSync(PROFILES_FILE)
  ? JSON.parse(fs.readFileSync(PROFILES_FILE, 'utf8'))
  : [];

const lang = order.lang === 'en' ? 'en' : 'zh';
const profileId = order.profileId || (lang === 'en' ? 'overseas' : 'default');
const profile =
  profiles.find((p) => p.id === profileId) ||
  profiles[0] || {
    voice: lang === 'en' ? 'en-US-JennyNeural' : 'zh-CN-XiaoxiaoNeural',
    rate: '+5%',
    brandBadge: lang === 'en' ? 'Top Pick Review' : '精选好物实测',
    accentColor: '#6C5CE7',
    avatarSrc: 'assets/fixed-anchor.jpg',
    bgmSrc: '',
  };

const ratio = order.ratio === '16:9' ? '16:9' : '9:16';
const compositionId = ratio === '16:9' ? 'LaoTanAd-Landscape' : 'LaoTanAd-Portrait';
const voice = order.voice || profile.voice || (lang === 'en' ? 'en-US-JennyNeural' : 'zh-CN-XiaoxiaoNeural');
const rate = order.rate || profile.rate || '+5%';

let scenes = (order.scenes || []).map((s, idx) => ({ id: s.id || `s${idx + 1}`, ...s }));
if (!scenes.length) {
  console.error('Order has no scenes.');
  process.exit(1);
}

// 1. Generate voiceover & synced subtitles with free Edge-TTS
const voiceFileName = 'cloud-order-voice.mp3';
const voiceOutPath = path.join(ASSETS_DIR, voiceFileName);
const ttsInputPath = path.join(OUT_DIR, '.cloud-tts-input.json');
fs.writeFileSync(
  ttsInputPath,
  JSON.stringify(
    {
      mode: 'scenes',
      voice,
      rate,
      scenes,
      output: voiceOutPath,
    },
    null,
    2
  ),
  'utf8'
);

const venvPython = path.join(
  ROOT,
  '.venv',
  process.platform === 'win32' ? 'Scripts' : 'bin',
  process.platform === 'win32' ? 'python.exe' : 'python'
);
const pythonBin = fs.existsSync(venvPython)
  ? venvPython
  : process.platform === 'win32'
  ? 'python'
  : 'python3';

console.log(`[1/2] Generating fixed-voice TTS (${voice})...`);
const ttsProc = spawnSync(pythonBin, [path.join(ROOT, 'scripts', 'tts.py'), '--input', ttsInputPath], {
  cwd: ROOT,
  encoding: 'utf8',
});

let subtitles = [];
let voiceoverSrc = '';

if (ttsProc.status === 0 && ttsProc.stdout.trim()) {
  const ttsRes = JSON.parse(ttsProc.stdout.trim());
  scenes = scenes.map((sc, i) => ({
    ...sc,
    durationSec: ttsRes.sceneDurationsSec?.[i] || sc.durationSec || 4,
  }));
  subtitles = ttsRes.subtitles || [];
  voiceoverSrc = `assets/${voiceFileName}`;
  console.log(`TTS OK: ${ttsRes.totalDurationSec}s, ${subtitles.length} subtitle lines.`);
} else {
  console.warn('TTS failed, falling back to silent timed subtitles:', ttsProc.stderr || ttsProc.stdout);
  let cursor = 0;
  scenes = scenes.map((sc) => {
    const dur = Math.max(1.5, Number(sc.durationSec) || 4);
    if ((sc.narration || '').trim()) {
      subtitles.push({ startSec: cursor, endSec: cursor + dur - 0.15, text: sc.narration.trim() });
    }
    cursor += dur;
    return { ...sc, durationSec: dur };
  });
}

const props = {
  brandBadge: order.brandBadge ?? profile.brandBadge ?? 'Top Pick Review',
  bgColor: order.bgColor || '#FAF9F5',
  accentColor: order.accentColor || profile.accentColor || '#6C5CE7',
  accentColor2: order.accentColor2 || '#4F46E5',
  textColor: order.textColor || '#18181B',
  defaultAvatarSrc: order.defaultAvatarSrc || profile.avatarSrc || 'assets/fixed-anchor.jpg',
  defaultAvatarType: order.defaultAvatarType || 'auto',
  voiceoverSrc,
  bgmSrc: order.bgmSrc ?? profile.bgmSrc ?? '',
  bgmVolume: order.bgmVolume ?? 0.14,
  scenes,
  subtitles,
};

const propsPath = path.join(OUT_DIR, '.cloud-render-props.json');
const outMp4 = path.join(OUT_DIR, 'latest-ad-video.mp4');
fs.writeFileSync(propsPath, JSON.stringify(props, null, 2), 'utf8');

console.log(`[2/2] Rendering ${compositionId} -> ${outMp4}...`);
const remotionBin = path.join(
  ROOT,
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'remotion.cmd' : 'remotion'
);
const renderProc = spawnSync(
  remotionBin,
  ['render', 'src/index.ts', compositionId, outMp4, `--props=${propsPath}`],
  {
    cwd: ROOT,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  }
);

if (renderProc.status !== 0) {
  console.error('Remotion render failed.');
  process.exit(renderProc.status || 1);
}

console.log(`Done! Output saved to: ${outMp4}`);
