#!/usr/bin/env node
/**
 * 根据 public/data/activities.json 重新生成 1200×630 的 OG 分享图。
 * 优先使用本机或 CI 环境里的 Chrome/Chromium 无头截图；找不到浏览器时保留现有 og.png 并退出 0。
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ICON_PATH = 'M120,56a32,32,0,1,1,32,32A32,32,0,0,1,120,56Zm103.28,74.08a8,8,0,0,0-10.6-4c-.25.12-26.71,10.72-72.18-20.19-52.29-35.54-88-7.77-89.51-6.57a8,8,0,1,0,10,12.48c.26-.21,25.12-19.5,64.07,3.27-4.25,13.35-12.76,31.82-25.25,47-18.56,22.48-41.11,32.56-67,30A8,8,0,0,0,31.2,208a92.29,92.29,0,0,0,9.34.47c27.38,0,52-12.38,71.63-36.18.57-.69,1.14-1.4,1.69-2.1C133.31,175.29,168,190.3,168,232a8,8,0,0,0,16,0c0-24.65-10.08-45.35-29.15-59.86a104.29,104.29,0,0,0-31.31-15.81A169.31,169.31,0,0,0,139,124c26.14,16.09,46.84,20,60.69,20,12.18,0,19.06-3,19.67-3.28A8,8,0,0,0,223.28,130.08Z'

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean)

const chrome = CHROME_CANDIDATES.find((p) => fs.existsSync(p))
if (!chrome) {
  console.warn('[og] 未找到 Chrome/Chromium，跳过 OG 图生成（保留现有 public/og.png）')
  process.exit(0)
}

const dataPath = path.join(ROOT, 'public/data/activities.json')
if (!fs.existsSync(dataPath)) {
  console.warn('[og] 未找到 activities.json，跳过 OG 图生成')
  process.exit(0)
}

const acts = JSON.parse(fs.readFileSync(dataPath, 'utf8'))
const totalKm = Math.round(acts.reduce((s, a) => s + (a.distanceKm || 0), 0)).toLocaleString('en-US')
const totalRuns = acts.length
const cities = new Set(acts.map((a) => a.city).filter(Boolean)).size

const fontFile = (rel) => fs.readFileSync(path.join(ROOT, rel)).toString('base64')
const dinBold = fontFile('src/assets/fonts/dinish/DINish-Bold.woff2')
const dinReg = fontFile('src/assets/fonts/dinish/DINish-Regular.woff2')
const oppo400 = fontFile('src/assets/fonts/oppo/files/oppo-subset-400.woff2')
const oppo600 = fontFile('src/assets/fonts/oppo/files/oppo-subset-600.woff2')

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<style>
  @font-face { font-family: 'DINish'; font-weight: 400; src: url('data:font/woff2;base64,${dinReg}') format('woff2'); }
  @font-face { font-family: 'DINish'; font-weight: 700; src: url('data:font/woff2;base64,${dinBold}') format('woff2'); }
  @font-face { font-family: 'OPPO Sans'; font-weight: 400; src: url('data:font/woff2;base64,${oppo400}') format('woff2'); }
  @font-face { font-family: 'OPPO Sans'; font-weight: 600; src: url('data:font/woff2;base64,${oppo600}') format('woff2'); }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1200px; height: 630px; overflow: hidden;
    background: #090a0c; color: #f4f4f5;
    font-family: 'OPPO Sans', -apple-system, 'PingFang SC', sans-serif;
    position: relative;
    display: flex; flex-direction: column; justify-content: space-between;
    padding: 58px 68px 54px;
  }
  .glow {
    position: absolute; right: -120px; top: -140px; width: 620px; height: 620px;
    background: radial-gradient(circle, rgba(255, 94, 14, 0.16) 0%, rgba(255, 94, 14, 0.04) 45%, transparent 72%);
    pointer-events: none;
  }
  .grid-bg {
    position: absolute; inset: 0;
    background-image: linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px);
    background-size: 48px 48px;
    mask-image: radial-gradient(ellipse at 75% 30%, black 10%, transparent 72%);
    pointer-events: none;
  }
  .num { font-family: 'DINish', monospace; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; }
  .top { display: flex; align-items: center; justify-content: space-between; position: relative; z-index: 2; }
  .brand { display: flex; align-items: center; gap: 16px; }
  .brand-name { font-size: 30px; font-weight: 700; letter-spacing: 0.02em; color: #f4f4f5; }
  .pill {
    font-size: 16px; font-weight: 600; color: #ff5e0e;
    border: 1px solid rgba(255,94,14,0.35); background: rgba(255,94,14,0.1);
    padding: 8px 18px; border-radius: 999px; letter-spacing: 0.04em;
  }
  .hero { position: relative; z-index: 2; margin-top: 8px; }
  h1 { font-size: 66px; font-weight: 600; letter-spacing: -0.02em; line-height: 1.12; color: #f4f4f5; }
  .sub { margin-top: 18px; font-size: 24px; color: #8b92a0; line-height: 1.5; }
  .cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; position: relative; z-index: 2; }
  .card { background: #111318; border: 1px solid #232730; border-radius: 18px; padding: 24px 28px; }
  .label { font-size: 15px; color: #8b92a0; letter-spacing: 0.06em; text-transform: uppercase; }
  .val { margin-top: 10px; font-size: 46px; font-weight: 700; color: #f4f4f5; line-height: 1; }
  .unit { font-size: 20px; font-weight: 400; color: #8b92a0; margin-left: 6px; }
  .val.accent { color: #ff5e0e; }
  .foot {
    display: flex; align-items: center; justify-content: space-between;
    border-top: 1px solid #232730; padding-top: 20px;
    font-size: 16px; color: #808898; letter-spacing: 0.08em;
    position: relative; z-index: 2;
  }
</style>
</head>
<body>
  <div class="glow"></div>
  <div class="grid-bg"></div>
  <div class="top">
    <div class="brand">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="16 16 224 232" width="44" height="44" fill="#FF5500"><path d="${ICON_PATH}"/></svg>
      <span class="num brand-name">RUNLOG</span>
    </div>
    <div class="num pill">run.atgavin.com</div>
  </div>
  <div class="hero">
    <h1>Gavin 的跑步日志</h1>
    <p class="sub">同步 Garmin 真实跑步数据 · 跑量热力图 · 城市轨迹 · 心率与配速分析</p>
  </div>
  <div class="cards">
    <div class="card">
      <div class="label">TOTAL DISTANCE</div>
      <div class="num val accent">${totalKm}<span class="unit">km</span></div>
    </div>
    <div class="card">
      <div class="label">ACTIVITIES</div>
      <div class="num val">${totalRuns}<span class="unit">次</span></div>
    </div>
    <div class="card">
      <div class="label">CITIES EXPLORED</div>
      <div class="num val">${cities}<span class="unit">座城市</span></div>
    </div>
  </div>
  <div class="foot num">
    <span>BUILT BY GAVIN</span>
    <span>KEEP RUNNING</span>
  </div>
</body>
</html>`

const tmpHtml = path.join(os.tmpdir(), 'runlog-og.html')
const outPng = path.join(ROOT, 'public/og.png')
fs.writeFileSync(tmpHtml, html)

try {
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--window-size=1200,630',
    '--force-device-scale-factor=1',
    '--virtual-time-budget=1500',
    ...(process.platform === 'linux' ? ['--no-sandbox', '--disable-dev-shm-usage'] : []),
    `--screenshot=${outPng}`,
    `file://${tmpHtml}`,
  ]
  execFileSync(chrome, args, { stdio: 'pipe' })
  console.log(`[og] 已生成 public/og.png（${totalKm} km · ${totalRuns} 次 · ${cities} 城）`)
} catch (err) {
  console.warn('[og] 生成失败，保留现有 public/og.png：', err?.message || err)
} finally {
  fs.rmSync(tmpHtml, { force: true })
}
