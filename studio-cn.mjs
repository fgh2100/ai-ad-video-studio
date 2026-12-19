import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3200);
const PUBLIC_DIR = path.join(__dirname, 'public');
const ASSETS_DIR = path.join(PUBLIC_DIR, 'assets');
const OUT_DIR = path.join(__dirname, 'out');
const DATA_DIR = path.join(__dirname, 'data');
const PROFILES_FILE = path.join(DATA_DIR, 'profiles.json');
const WEB_INDEX = path.join(__dirname, 'src', 'web', 'index.html');
const WEB_AD_API = path.join(__dirname, 'src', 'web', 'ad-api.html');
const WEB_ENTRY = path.join(__dirname, 'src', 'web', 'main.tsx');
const GEM_PROMPT_FILE = path.join(__dirname, 'GEMINI_DIGITAL_HUMAN_GEM_PROMPT.md');

fs.mkdirSync(ASSETS_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

const CURATED_VOICES = [
  { id: 'zh-CN-XiaoxiaoNeural', label: '晓晓（中文女声 · 亲切带货首选）' },
  { id: 'zh-CN-XiaoyiNeural', label: '晓伊（中文女声 · 活泼种草）' },
  { id: 'zh-CN-YunxiNeural', label: '云希（中文男声 · 科技/测评老谭风）' },
  { id: 'zh-CN-YunjianNeural', label: '云健（中文男声 · 干练硬核广告）' },
  { id: 'zh-CN-YunyangNeural', label: '云扬（中文男声 · 专业讲解）' },
  { id: 'zh-TW-HsiaoChenNeural', label: '晓臻（台湾女声 · 温柔自然）' },
  { id: 'en-US-JennyNeural', label: 'Jenny（美式女声 · 海外带货）' },
  { id: 'en-US-AriaNeural', label: 'Aria（美式女声 · 活力信息流）' },
  { id: 'en-US-GuyNeural', label: 'Guy（美式男声 · 产品测评）' },
];

function loadProfiles() {
  const fallback = [
    {
      id: 'default',
      name: '主推带货主播',
      voice: 'zh-CN-XiaoxiaoNeural',
      rate: '+5%',
      brandBadge: '秋冬爆款选品实验室',
      accentColor: '#6C5CE7',
      avatarSrc: '',
      bgmSrc: '',
    },
  ];
  try {
    if (!fs.existsSync(PROFILES_FILE)) {
      fs.writeFileSync(PROFILES_FILE, JSON.stringify(fallback, null, 2), 'utf8');
      return fallback;
    }
    const parsed = JSON.parse(fs.readFileSync(PROFILES_FILE, 'utf8'));
    return Array.isArray(parsed) && parsed.length ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function saveProfileRecord(profile) {
  const list = loadProfiles();
  const id = String(profile.id || 'default').trim() || 'default';
  const next = {
    id,
    name: String(profile.name || '默认主播').trim(),
    voice: String(profile.voice || 'zh-CN-XiaoxiaoNeural').trim(),
    rate: String(profile.rate || '+5%').trim(),
    brandBadge: String(profile.brandBadge || '').trim(),
    accentColor: String(profile.accentColor || '#6C5CE7').trim(),
    avatarSrc: String(profile.avatarSrc || '').trim(),
    bgmSrc: String(profile.bgmSrc || '').trim(),
    updatedAt: new Date().toISOString(),
  };
  const idx = list.findIndex((p) => p.id === id);
  if (idx >= 0) list[idx] = next;
  else list.push(next);
  fs.writeFileSync(PROFILES_FILE, JSON.stringify(list, null, 2), 'utf8');
  return next;
}

const SAMPLE_AD_PAYLOAD = {
  ratio: '9:16',
  profileId: 'default',
  autoTts: true,
  brandBadge: '秋冬爆款选品实验室',
  scenes: [
    {
      type: 'avatar-card',
      topBadge: '实测推荐',
      narration: '秋冬给妈妈挑帽子，显脸小又保暖，这顶紫色立体花朵针织盆帽真的闭眼入。',
      cards: [
        { badge: '01 · 显脸小版型', title: '加宽帽檐修饰脸型', subtitle: '不压发型不勒头' },
        { badge: '02 · 护耳保暖', title: '双层细密针织锁温', subtitle: '秋冬防风又显气色' },
      ],
    },
    {
      type: 'big-hook',
      topBadge: '避坑提醒',
      title: '普通针织帽 又勒头又显老气',
      subtitle: '选错帽型和配色，再贵的羽绒服也穿不出气质',
      narration: '普通针织帽戴半小时就起球勒头，还特别显老气。',
    },
    {
      type: 'checklist-ring',
      topBadge: '质检实测清单',
      title: '4 项秋冬选帽硬标准',
      subtitle: '每一顶出厂前均经手工定型与弹性抽检',
      ringPercent: 98,
      ringCaption: '好评率 98%',
      narration: '这顶藕紫拼深紫针织盆帽，从面料、花朵工艺到弹性头围全都实测过关。',
      checklist: [
        { step: '01', title: '藕紫拼深紫立体花朵', desc: '显白提气色，不挑肤色', checked: true },
        { step: '02', title: '加厚双层护耳帽身', desc: '寒风天出门也能暖呼呼', checked: true },
        { step: '03', title: '高弹针织不勒额头', desc: '54-60cm 头围轻松驾驭', checked: true },
        { step: '04', title: '可折叠随手装包', desc: '拿出来一抖立刻恢复挺括', checked: true },
      ],
    },
    {
      type: 'compare-bar',
      topBadge: '保暖实测对比',
      title: '同样寒风出门，体感差距一目了然',
      compareBadge: '锁温提升 3×',
      narration: '实测保暖锁温时长比普通单层帽高出三倍，戴一整天依然轻盈透气。',
      compareRows: [
        { label: '本款双层针织盆帽', tag: '推荐', valueText: '防风锁温 95%', percent: 94, highlight: true },
        { label: '普通单层薄毛线帽', valueText: '易透风 32%', percent: 34, highlight: false },
      ],
      compareSummary: '加厚细密织法叠加加宽护耳檐，保暖又显脸小',
    },
    {
      type: 'feature-grid',
      topBadge: '核心卖点总览',
      title: '一顶搞定整个秋冬穿搭',
      subtitle: '买菜散步、旅游拍照、走亲访友都能搭',
      narration: '立体手工花朵、防风护耳、高弹不压头，送妈妈送婆婆都体面。',
      features: [
        { num: '01', icon: '✿', title: '立体手工花', desc: '饱满不塌陷' },
        { num: '02', icon: '✦', title: '显白藕紫色', desc: '衬托好气色' },
        { num: '03', icon: '♨', title: '双层锁温暖', desc: '护耳不漏风' },
        { num: '04', icon: '◎', title: '显脸小帽檐', desc: '自然修饰脸型' },
        { num: '05', icon: '〰', title: '高弹不勒头', desc: '久戴无压痕' },
        { num: '06', icon: '✓', title: '折叠不变形', desc: '出行好收纳' },
      ],
      footerCta: '点击下方链接 · 秋冬限时特惠',
    },
    {
      type: 'avatar-card',
      topBadge: '限时福利',
      narration: '趁现在秋冬专场有活动，赶紧给妈妈带两顶换着戴，点击下方链接直接抢！',
      cards: [
        { badge: '限时活动', title: '拍两顶立减更划算', subtitle: '支持 7 天无理由试戴' },
        { badge: '立即下单', title: '点击下方链接领取', subtitle: '点赞 · 收藏不迷路' },
      ],
    },
  ],
};

const RENDER_JOBS = new Map();

function buildFallbackSubtitles(scenes) {
  let cursor = 0;
  const subtitles = [];
  const nextScenes = scenes.map((sc) => {
    const dur = Math.max(1.5, Number(sc.durationSec) || 4);
    const narration = (sc.narration || '').trim();
    if (narration) {
      subtitles.push({
        startSec: Number(cursor.toFixed(2)),
        endSec: Number((cursor + dur - 0.15).toFixed(2)),
        text: narration,
      });
    }
    cursor += dur;
    return { ...sc, durationSec: dur };
  });
  return { scenes: nextScenes, subtitles, totalDurationSec: Number(cursor.toFixed(2)) };
}

async function executeAdVideoJob(job, payload) {
  try {
    const profiles = loadProfiles();
    const profile =
      profiles.find((p) => p.id === (payload.profileId || 'default')) || profiles[0] || {};

    const ratio = payload.ratio === '16:9' ? '16:9' : '9:16';
    const compositionId = ratio === '16:9' ? 'LaoTanAd-Landscape' : 'LaoTanAd-Portrait';
    const voice = payload.voice || profile.voice || 'zh-CN-XiaoxiaoNeural';
    const rate = payload.rate || profile.rate || '+5%';
    const autoTts = payload.autoTts !== false;

    let scenes = Array.isArray(payload.scenes) && payload.scenes.length
      ? payload.scenes.map((s, idx) => ({ id: s.id || `s${idx + 1}`, ...s }))
      : SAMPLE_AD_PAYLOAD.scenes;

    let voiceoverSrc = payload.voiceoverSrc || '';
    let subtitles = Array.isArray(payload.subtitles) ? payload.subtitles : [];
    let totalDurationSec = 0;

    if (autoTts && !voiceoverSrc) {
      job.status = 'tts';
      job.message = `正在调用免费 Edge-TTS（${voice}）合成固定音色配音并自动对齐字幕...`;
      const voiceFile = `ad-voice-${job.id}.mp3`;
      const voiceOutPath = path.join(ASSETS_DIR, voiceFile);
      try {
        const rawTts = await runTtsScript({
          mode: 'scenes',
          voice,
          rate,
          scenes,
          output: voiceOutPath,
        });
        const ttsRes = JSON.parse(rawTts);
        if (ttsRes.ok && Array.isArray(ttsRes.sceneDurationsSec)) {
          scenes = scenes.map((sc, i) => ({
            ...sc,
            durationSec: ttsRes.sceneDurationsSec[i] || sc.durationSec || 4,
          }));
          subtitles = ttsRes.subtitles || [];
          voiceoverSrc = `assets/${voiceFile}`;
          totalDurationSec = ttsRes.totalDurationSec || 0;
        }
      } catch (ttsErr) {
        job.ttsWarning = ttsErr instanceof Error ? ttsErr.message : String(ttsErr);
        const fb = buildFallbackSubtitles(scenes);
        scenes = fb.scenes;
        subtitles = fb.subtitles;
        totalDurationSec = fb.totalDurationSec;
      }
    } else if (!subtitles.length) {
      const fb = buildFallbackSubtitles(scenes);
      scenes = fb.scenes;
      subtitles = fb.subtitles;
      totalDurationSec = fb.totalDurationSec;
    } else {
      totalDurationSec = Number(
        scenes.reduce((acc, s) => acc + Math.max(1.5, Number(s.durationSec) || 4), 0).toFixed(2)
      );
    }

    const props = {
      brandBadge: payload.brandBadge ?? profile.brandBadge ?? '固定数字人带货工坊',
      bgColor: payload.bgColor || '#FAF9F5',
      accentColor: payload.accentColor || profile.accentColor || '#6C5CE7',
      accentColor2: payload.accentColor2 || '#4F46E5',
      textColor: payload.textColor || '#18181B',
      defaultAvatarSrc: payload.defaultAvatarSrc ?? profile.avatarSrc ?? '',
      defaultAvatarType: payload.defaultAvatarType || 'auto',
      voiceoverSrc,
      bgmSrc: payload.bgmSrc ?? profile.bgmSrc ?? '',
      bgmVolume: payload.bgmVolume ?? 0.14,
      scenes,
      subtitles,
    };

    job.status = 'rendering';
    job.message = `正在通过 Remotion 渲染 ${ratio} 成片（预计总时长 ${totalDurationSec}s）...`;

    const fileName = `ad-${ratio.replace(':', 'x')}-${job.id}.mp4`;
    const outputPath = path.join(OUT_DIR, fileName);
    const propsPath = path.join(OUT_DIR, `.ad-props-${job.id}.json`);
    fs.writeFileSync(propsPath, JSON.stringify(props, null, 2), 'utf8');

    await runRemotionRender(compositionId, outputPath, propsPath);

    try {
      fs.unlinkSync(propsPath);
    } catch {
      // ignore
    }

    const sizeBytes = fs.statSync(outputPath).size;
    const sizeText =
      sizeBytes > 1024 * 1024
        ? `${(sizeBytes / (1024 * 1024)).toFixed(2)} MB`
        : `${Math.round(sizeBytes / 1024)} KB`;

    job.status = 'done';
    job.message = job.ttsWarning
      ? `渲染完成（注：Edge-TTS 暂不可达已降级无声字幕：${job.ttsWarning}）`
      : '配音、字幕与成片已全部渲染完成';
    job.fileName = fileName;
    job.outputPath = outputPath;
    job.downloadUrl = `/out/${encodeURIComponent(fileName)}`;
    job.sizeBytes = sizeBytes;
    job.sizeText = sizeText;
    job.totalDurationSec = totalDurationSec;
    job.voice = voice;
    job.finishedAt = new Date().toISOString();
    return job;
  } catch (err) {
    job.status = 'error';
    job.error = err instanceof Error ? err.message : String(err);
    job.message = '渲染失败';
    job.finishedAt = new Date().toISOString();
    return job;
  }
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

let bundleCode = '';

async function buildFrontend() {
  const result = await esbuild.build({
    entryPoints: [WEB_ENTRY],
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    target: ['es2020'],
    define: {
      'process.env.NODE_ENV': '"development"',
    },
    loader: {
      '.tsx': 'tsx',
      '.ts': 'ts',
    },
  });
  bundleCode = result.outputFiles[0].text;
}

function serveFileWithRange(req, res, filePath) {
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }

  const stat = fs.statSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const range = req.headers.range;

  if (range) {
    const match = /bytes=(\d+)-(\d*)/.exec(range);
    if (match) {
      const start = parseInt(match[1], 10);
      const end = match[2] ? parseInt(match[2], 10) : stat.size - 1;
      if (start >= stat.size || end >= stat.size) {
        res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
        res.end();
        return;
      }
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Content-Type': contentType,
      });
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }
  }

  res.writeHead(200, {
    'Content-Length': stat.size,
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
  });
  fs.createReadStream(filePath).pipe(res);
}

function readBodyBuffer(req, maxBytes = 300 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('文件体积超过限制（300MB）'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function runTtsScript(cfg) {
  return new Promise((resolve, reject) => {
    const venvPython = path.join(
      __dirname,
      '.venv',
      process.platform === 'win32' ? 'Scripts' : 'bin',
      process.platform === 'win32' ? 'python.exe' : 'python'
    );
    const pythonExe = fs.existsSync(venvPython) ? venvPython : 'python';
    const scriptPath = path.join(__dirname, 'scripts', 'tts.py');
    const tmpCfgPath = path.join(OUT_DIR, `.tts-input-${Date.now()}.json`);
    fs.writeFileSync(tmpCfgPath, JSON.stringify(cfg, null, 2), 'utf8');

    const child = spawn(pythonExe, [scriptPath, '--input', tmpCfgPath], {
      cwd: __dirname,
    });

    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => {
      stdout += d.toString();
    });
    child.stderr.on('data', (d) => {
      stderr += d.toString();
    });
    child.on('close', (code) => {
      try {
        fs.unlinkSync(tmpCfgPath);
      } catch {
        // ignore cleanup error
      }
      if (code === 0) {
        resolve(stdout.trim());
      } else {
        reject(new Error(stderr || stdout || `TTS exit code ${code}`));
      }
    });
    child.on('error', reject);
  });
}

function runRemotionRender(compositionId, outputPath, propsPath) {
  return new Promise((resolve, reject) => {
    const remotionBin = path.join(
      __dirname,
      'node_modules',
      '.bin',
      process.platform === 'win32' ? 'remotion.cmd' : 'remotion'
    );
    const args = [
      'render',
      'src/index.ts',
      compositionId,
      outputPath,
      `--props=${propsPath}`,
    ];
    const child = spawn(remotionBin, args, {
      cwd: __dirname,
      shell: process.platform === 'win32',
    });

    let stderr = '';
    let stdout = '';
    child.stdout.on('data', (d) => {
      stdout += d.toString();
    });
    child.stderr.on('data', (d) => {
      stderr += d.toString();
    });
    child.on('close', (code) => {
      if (code === 0) {
        resolve(stdout);
      } else {
        reject(new Error(stderr || stdout || `Remotion exit code ${code}`));
      }
    });
    child.on('error', reject);
  });
}

await buildFrontend();

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  try {
    const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
    const pathname = decodeURIComponent(reqUrl.pathname);

    if (req.method === 'GET' && pathname === '/') {
      const html = fs.readFileSync(WEB_INDEX, 'utf8');
      res.writeHead(200, { 'Content-Type': MIME_TYPES['.html'] });
      res.end(html);
      return;
    }

    if (req.method === 'GET' && pathname === '/ad-api') {
      const html = fs.readFileSync(WEB_AD_API, 'utf8');
      res.writeHead(200, { 'Content-Type': MIME_TYPES['.html'] });
      res.end(html);
      return;
    }

    if (req.method === 'GET' && pathname === '/api/voices') {
      res.writeHead(200, { 'Content-Type': MIME_TYPES['.json'] });
      res.end(JSON.stringify({ ok: true, voices: CURATED_VOICES }));
      return;
    }

    if (req.method === 'GET' && pathname === '/api/profiles') {
      res.writeHead(200, { 'Content-Type': MIME_TYPES['.json'] });
      res.end(JSON.stringify({ ok: true, profiles: loadProfiles() }));
      return;
    }

    if (req.method === 'POST' && pathname === '/api/profiles') {
      const buf = await readBodyBuffer(req, 1024 * 1024);
      const body = JSON.parse(buf.toString('utf8'));
      const saved = saveProfileRecord(body);
      res.writeHead(200, { 'Content-Type': MIME_TYPES['.json'] });
      res.end(JSON.stringify({ ok: true, profile: saved }));
      return;
    }

    if (req.method === 'GET' && pathname === '/api/ad-video/sample') {
      res.writeHead(200, { 'Content-Type': MIME_TYPES['.json'] });
      res.end(JSON.stringify(SAMPLE_AD_PAYLOAD));
      return;
    }

    if (req.method === 'GET' && pathname === '/api/gem-prompt') {
      const prompt = fs.existsSync(GEM_PROMPT_FILE)
        ? fs.readFileSync(GEM_PROMPT_FILE, 'utf8')
        : '';
      res.writeHead(200, { 'Content-Type': MIME_TYPES['.json'] });
      res.end(JSON.stringify({ ok: true, prompt }));
      return;
    }

    if (req.method === 'GET' && pathname === '/api/jobs') {
      const jobs = Array.from(RENDER_JOBS.values()).sort((a, b) =>
        (b.createdAt || '').localeCompare(a.createdAt || '')
      );
      res.writeHead(200, { 'Content-Type': MIME_TYPES['.json'] });
      res.end(JSON.stringify({ ok: true, jobs }));
      return;
    }

    if (req.method === 'GET' && pathname.startsWith('/api/jobs/')) {
      const id = pathname.slice('/api/jobs/'.length);
      const job = RENDER_JOBS.get(id);
      if (!job) {
        res.writeHead(404, { 'Content-Type': MIME_TYPES['.json'] });
        res.end(JSON.stringify({ ok: false, error: '任务不存在' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME_TYPES['.json'] });
      res.end(JSON.stringify({ ok: true, job }));
      return;
    }

    if (req.method === 'POST' && pathname === '/api/ad-video/render') {
      const buf = await readBodyBuffer(req, 5 * 1024 * 1024);
      const body = JSON.parse(buf.toString('utf8'));
      const jobId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const job = {
        id: jobId,
        ratio: body.ratio === '16:9' ? '16:9' : '9:16',
        profileId: body.profileId || 'default',
        status: 'queued',
        message: '任务已入队',
        createdAt: new Date().toISOString(),
      };
      RENDER_JOBS.set(jobId, job);

      if (body.async === true) {
        void executeAdVideoJob(job, body);
        res.writeHead(202, { 'Content-Type': MIME_TYPES['.json'] });
        res.end(
          JSON.stringify({
            ok: true,
            jobId,
            statusUrl: `/api/jobs/${jobId}`,
            job,
          })
        );
        return;
      }

      const doneJob = await executeAdVideoJob(job, body);
      res.writeHead(doneJob.status === 'done' ? 200 : 500, {
        'Content-Type': MIME_TYPES['.json'],
      });
      res.end(
        JSON.stringify({
          ok: doneJob.status === 'done',
          jobId,
          ...doneJob,
        })
      );
      return;
    }

    if (req.method === 'GET' && pathname === '/bundle.js') {
      res.writeHead(200, { 'Content-Type': MIME_TYPES['.js'] });
      res.end(bundleCode);
      return;
    }

    if (req.method === 'POST' && pathname === '/api/upload') {
      const rawName = reqUrl.searchParams.get('filename') || 'upload.bin';
      const safeName = `${Date.now()}-${path.basename(rawName).replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const buf = await readBodyBuffer(req);
      const targetPath = path.join(ASSETS_DIR, safeName);
      fs.writeFileSync(targetPath, buf);
      res.writeHead(200, { 'Content-Type': MIME_TYPES['.json'] });
      res.end(JSON.stringify({ ok: true, path: `assets/${safeName}` }));
      return;
    }

    if (req.method === 'POST' && pathname === '/api/tts') {
      const buf = await readBodyBuffer(req, 1024 * 1024);
      const body = JSON.parse(buf.toString('utf8'));
      const fileName = `voiceover-${Date.now()}.mp3`;
      const outputPath = path.join(ASSETS_DIR, fileName);

      const rawStdout = await runTtsScript({
        mode: body.mode === 'subtitles' ? 'subtitles' : 'text',
        voice: body.voice || 'zh-CN-YunxiNeural',
        rate: body.rate || '+0%',
        text: body.text || '',
        subtitles: Array.isArray(body.subtitles) ? body.subtitles : [],
        output: outputPath,
      });

      let parsed = {};
      try {
        parsed = JSON.parse(rawStdout);
      } catch {
        parsed = {};
      }

      res.writeHead(200, { 'Content-Type': MIME_TYPES['.json'] });
      res.end(
        JSON.stringify({
          ok: true,
          path: `assets/${fileName}`,
          url: `/assets/${fileName}`,
          totalDurationSec: parsed.totalDurationSec,
          alignedSubtitles: parsed.alignedSubtitles,
        })
      );
      return;
    }

    if (req.method === 'POST' && pathname === '/api/render') {
      const buf = await readBodyBuffer(req, 5 * 1024 * 1024);
      const body = JSON.parse(buf.toString('utf8'));
      const allowedIds = new Set([
        'CommercialPromo-Landscape',
        'CommercialPromo-Portrait',
        'DigitalHuman-GreenScreen',
        'LaoTanAd-Portrait',
        'LaoTanAd-Landscape',
      ]);
      if (!allowedIds.has(body.compositionId)) {
        res.writeHead(400, { 'Content-Type': MIME_TYPES['.json'] });
        res.end(JSON.stringify({ ok: false, error: '未知模板 ID' }));
        return;
      }

      const fileName = `${body.compositionId}-${Date.now()}.mp4`;
      const outputPath = path.join(OUT_DIR, fileName);
      const propsPath = path.join(OUT_DIR, '.render-props.json');
      fs.writeFileSync(propsPath, JSON.stringify(body.props, null, 2), 'utf8');

      await runRemotionRender(body.compositionId, outputPath, propsPath);

      const sizeBytes = fs.statSync(outputPath).size;
      const sizeText =
        sizeBytes > 1024 * 1024
          ? `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`
          : `${Math.round(sizeBytes / 1024)} KB`;

      res.writeHead(200, { 'Content-Type': MIME_TYPES['.json'] });
      res.end(
        JSON.stringify({
          ok: true,
          fileName,
          sizeText,
          downloadUrl: `/out/${encodeURIComponent(fileName)}`,
        })
      );
      return;
    }

    if (req.method === 'GET' && pathname.startsWith('/out/')) {
      const rel = pathname.slice('/out/'.length);
      const resolved = path.resolve(OUT_DIR, rel);
      if (!resolved.startsWith(OUT_DIR + path.sep)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      serveFileWithRange(req, res, resolved);
      return;
    }

    // Serve public/ files (matches Remotion staticFile() -> /assets/...)
    const publicRel = pathname.replace(/^\/+/, '');
    const publicTarget = path.resolve(PUBLIC_DIR, publicRel);
    if (publicTarget.startsWith(PUBLIC_DIR + path.sep)) {
      serveFileWithRange(req, res, publicTarget);
      return;
    }

    res.writeHead(404);
    res.end('Not Found');
  } catch (err) {
    res.writeHead(500, { 'Content-Type': MIME_TYPES['.json'] });
    res.end(
      JSON.stringify({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      })
    );
  }
});

server.listen(PORT, () => {
  console.log(`Chinese Remotion Studio ready: http://localhost:${PORT}`);
  console.log(`Ad Video API Console ready : http://localhost:${PORT}/ad-api`);
});
