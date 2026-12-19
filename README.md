# Remotion 商业宣传 & 数字人合成工作台

这是一个可直接运行、支持实时可视化改词改色、同时兼容 **16:9 横屏** 与 **9:16 竖屏** 的 Remotion 商业宣传片模板项目，并内置了**数字人画中画/绿幕实时抠像**能力。

## 1. 启动全中文可视化编辑器（推荐）

```bash
npm run studio:cn
```

启动后访问 `http://localhost:3200`，即可进入全中文工作台：
* 顶部一键切换模板（16:9 横屏宣传片 / 9:16 竖屏短视频 / 绿幕抠像测试）
* 左侧全中文表单改品牌名、卖点、配色、字幕、上传本地数字人 MP4 与背景音乐
* 右侧实时预览，右上角点击 **“渲染导出 MP4 成片”** 即可生成并下载视频。

如需使用 Remotion 原版英文 Studio，可运行：

```bash
npm run studio
```

## 2. 如何接入真实数字人视频？

1. 用数字人工具（如即梦、可灵、HeyGen、火山引擎、硅基流动或本地 MuseTalk 等）生成口播视频（MP4）。
2. 将视频放入 `public/assets/` 目录，例如 `public/assets/avatar.mp4` 或绿幕版 `public/assets/avatar-green.mp4`。
3. 在 Studio 右侧参数面板或 `src/types/promo.ts` 中修改：
   * 普通背景数字人：`presenterMode = "video"`，`presenterVideoSrc = "assets/avatar.mp4"`
   * 绿幕数字人：`presenterMode = "greenscreen"`，`presenterVideoSrc = "assets/avatar-green.mp4"`，并微调 `chromaKeySimilarity`（抠像容差）与 `chromaKeySmoothness`（边缘平滑）。
4. 如需配背景音乐，把音频放到 `public/assets/bgm.mp3`，设置 `bgmSrc = "assets/bgm.mp3"`。

## 3. 一键导出 MP4 成片

```bash
# 导出 16:9 横屏宣传片
npm run render:landscape

# 导出 9:16 竖屏宣传片
npm run render:portrait
```

导出的视频会保存在 `out/` 目录中。

## 4. 商业授权提醒

* 个人开发者及 3 人及以内的公司/团队：可免费用于商业项目。
* 4 人及以上的营利性公司：商用需前往 Remotion 官网购买 Company License。
