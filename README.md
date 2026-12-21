# RUNLOG · Gavin 的跑步日志

极客全 Bento Grid 风格的 Garmin 跑步数据公开展示站。纯静态、明暗双主题、赛道橙强调色。
线上地址：https://run.atgavin.com/

- **技术栈**：Vite + React 18 + TypeScript + Tailwind CSS v4 + MapLibre GL JS + Recharts
- **字体**：中文 `OPPO Sans 4.0`（按页面字符集生成的精选 WOFF2 子集，`npm run fonts:subset` 重新生成），数字 `DINish`（https://fonts.playbeing.com/dinish/ ，自托管 WOFF2）
- **数据源**：Garmin Connect Personal API 自动同步（或手动导入 `.fit` / `.gpx` / `.csv`、内置模拟数据）
- **部署**：Cloudflare Workers Static Assets（官方 `cf` CLI，绑定 `run.atgavin.com`）

## 快速开始

```bash
npm install
npm run dev          # 本地开发（cf dev）
npm run build        # 生产构建 -> .cloudflare/output/v1/
npm run deploy       # 构建并部署到 Cloudflare
```

## 导入你的 Garmin 真实数据

### 方式一：Garmin Personal API（推荐，一键同步）

1. 登录 Garmin Connect 网页端，在 [Personal API Key](https://connect.garmin.com/app/settings/personalApiToken) 页面生成 Key（只显示一次，注意保存）。
2. 配置 Key（推荐环境变量或密钥文件，避免写进命令历史）：

```bash
# 环境变量
export GARMIN_PERSONAL_API_KEY='your-key'

# 或密钥文件（权限设为 600）
mkdir -p ~/.config/garmin
echo 'your-key' > ~/.config/garmin/connect-personal-api-key
chmod 600 ~/.config/garmin/connect-personal-api-key
```

3. 运行同步：

```bash
npm run sync:garmin                 # 同步全部跑步活动（增量）
npm run sync:garmin -- --since 2026-01-01   # 只同步指定日期之后
npm run sync:garmin -- --force      # 强制重新下载并覆盖已有记录
```

> 账号区域：国际版默认使用 `personal.connectapi.garmin.com`；中国大陆版账号请设置 `GARMIN_REGION=cn`（自动使用 `personal.connectapi.garmin.cn`），GitHub Actions 工作流已默认配置 `GARMIN_REGION=cn`。

脚本会换取 24 小时 access token，分页拉取跑步活动，逐条下载原始 FIT（ZIP）并解析 GPS 轨迹、每公里分段、心率区间与城市，输出到 `public/data/activities.json`。首次同步会自动移除内置 mock 数据，之后按活动 ID 增量更新，并自带限流重试与请求间隔。

### 方式二：手动导入导出文件

1. 从 Garmin Connect 导出活动文件：
   - 单次活动页面 → 齿轮 → **导出 FIT / GPX / 导出 CSV**
   - 或在 Garmin Connect 中导出全部活动 CSV
2. 把导出的 `.fit` / `.gpx` / `.csv` 文件放入 `data/raw/`
3. 运行：

```bash
npm run sync:data
```

脚本会解析文件、抽稀 GPS 轨迹、计算每公里分段配速与心率区间，并合并输出到
`public/data/activities.json`（按日期 + 距离去重，不会覆盖已有记录）。

> 说明：CSV 仅包含汇总指标（无 GPS 轨迹和分段）；FIT / GPX 包含完整轨迹与分段数据。
> 如想重新生成示例数据：`npm run mock:data`

## 自动同步与部署（GitHub Actions）

仓库内置 `.github/workflows/sync-and-deploy.yml`：

- 推送到 `main`、每天北京时间 06:00 定时、或手动触发时运行
- 读取仓库 Secret `GARMIN_PERSONAL_API_KEY`（中国大陆区 Key，工作流默认 `GARMIN_REGION=cn`）同步最新跑步数据
- 构建前自动根据最新数据重新生成 `public/og.png` 与 `public/sitemap.xml` 的 `<lastmod>`
- 执行 `npm run build` 并通过 `cf deploy --prebuilt` 自动部署到 Cloudflare（`run.atgavin.com`），部署后向 Bing IndexNow 推送更新
- 同步失败时仅输出 warning，仍使用仓库已有数据继续构建部署

在 GitHub 仓库的 **Settings → Secrets and variables → Actions** 中添加 `GARMIN_PERSONAL_API_KEY`、`CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID` 即可。

## 页面模块（Bento Grid）

- **Hero 里程卡**：累计跑量、同比变化、近 8 周周跑量柱状图、核心指标
- **全局轨迹地图**：MapLibre + CartoDB 底图（随主题切换），城市下拉切换
- **年度热力图**：GitHub 风格打卡热力图（移动端自动分段，无需横向滚动）+ 本月/月均统计
- **最近一次跑步**：迷你轨迹 + 核心指标
- **个人纪录 PR**：最快 1K / 5K / 10K、半马、全马、最长单次、最长连续打卡
- **跑量趋势**：按月 / 按周柱状图
- **配速 & 心率趋势**：双轴折线面积图
- **心率区间分布**：Z1–Z5 分布 + 平均步频 / 心率
- **跑步日志**：搜索、距离筛选、排序、加载更多
- **单次详情抽屉**：GPS 轨迹、完整指标、每公里分段配速、心率 & 海拔剖面、备注

## 目录结构

```
runner-log/
├── data/raw/                 # 放置 Garmin 导出文件
├── public/data/activities.json
├── scripts/
│   ├── generate-mock.mjs          # 生成高仿真示例数据
│   ├── generate-og.mjs            # 根据最新数据生成 OG 分享图
│   ├── update-sitemap-lastmod.mjs # 构建时刷新 sitemap lastmod
│   ├── subset-oppo-font.py        # 生成 OPPO Sans 字体子集
│   ├── import-garmin.mjs          # Garmin .fit/.gpx/.csv 手动导入脚本
│   ├── sync-garmin-api.mjs        # Garmin Personal API 自动同步脚本
│   └── garmin-common.mjs          # FIT 解析 / 抽稀 / 分段 / 城市识别公共工具
└── src/
    ├── components/bento/     # Bento 卡片
    ├── components/drawer/    # 单次详情抽屉
    ├── components/common/    # 迷你轨迹 SVG、单次地图
    ├── hooks/                # useTheme / useActivities
    ├── utils/                # 格式化 & 统计聚合
    └── types/activity.ts     # 数据模型
```

## 自定义

- **强调色 / 主题变量**：`src/index.css` 顶部 `:root` 与 `.dark` 中的 CSS 变量
- **站点标题 / 昵称**：`index.html` 与 `src/components/layout/Header.tsx`


## Cloudflare 部署（run.atgavin.com）

项目使用 Cloudflare 官方 CLI `cf` 构建与部署（Cloudflare Vite 插件 + Workers Static Assets），绑定自定义域名 `run.atgavin.com`：

```bash
npm run dev      # cf dev，本地开发
npm run build    # tsc -b && cf build，产物写入 .cloudflare/output/v1/
npm run deploy   # 构建 + cf deploy --prebuilt
```

- 配置文件：`cloudflare.config.ts`（Worker 名 `runner-log`、静态资源 + `404-page`、自定义域名 `run.atgavin.com`、observability）
- Vite 插件：`vite.config.ts` 中的 `cloudflare()`（来自 `@cloudflare/vite-plugin`）
- GitHub Actions 在同步 Garmin 数据并构建后自动执行 `cf deploy --prebuilt`，需要仓库 Secrets：`CLOUDFLARE_API_TOKEN`（Workers Scripts Write + Workers Routes Write）、`CLOUDFLARE_ACCOUNT_ID`
- 线上地址：https://run.atgavin.com/


### 环境变量

- `GARMIN_PERSONAL_API_KEY`：Garmin Personal API Key（GitHub Secret）
- `GARMIN_REGION=cn`：使用中国区端点
- `GARMIN_MAX_HR`（可选）：手动覆盖个人最大心率；默认优先读取 Garmin 账号的 `GET /biometric-service/heartRateZones/v2` 配置。`HR_RESERVE` 方法按 Garmin GRC 推荐的 59/74/84/88/95% 储备心率计算 Z1–Z5 边界（低于 Z1 下界不计入），其他方法使用 API 返回的 floors；失败时回退历史活动最高心率（兜底 185）
- 手动修复历史数据：在 Actions 页面运行 **Sync Garmin & Deploy** 时勾选 `force`，会重新下载全部活动的 FIT 文件并重算心率区间、分段爬升等字段
- 修改 Garmin 心率区间/最大心率后，需要触发一次 `force` 同步，才能按新配置重算全部历史活动的心率区间
