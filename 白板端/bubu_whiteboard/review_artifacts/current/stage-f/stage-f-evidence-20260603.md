# Stage F 动态交互第一阶段证据摘要（2026-06-03）

## 范围

- 新增 `?view=LIVE` 运行态入口，保留原 21 个静态复刻 `?view=` 入口。
- 从 `B02 云空间` 第一张课件「放映」按钮可跳转到 `LIVE`。
- 首批运行态覆盖：页码/页面管理、浮球工具选择、截图发送轻确认、随堂练推送与回收、批阅后讲解、语音普通命令/轻确认/强确认、高风险取消不执行。
- 本阶段为前端 mock 链路，不代表真实后端已经接通。

## 修改文件

- `src/App.jsx`：新增 `LIVE` 视图；`B02` 放映按钮跳转运行态。
- `src/components/CloudSpacePopover.jsx`：新增 `onOpenCourseware` 回调。
- `src/components/LiveWhiteboardView.jsx`：新增运行态页面。
- `src/data/whiteboardRuntime.js`：新增运行态 mock 数据。
- `src/hooks/useWhiteboardRuntime.js`：新增运行态 reducer / 状态机。
- `src/services/whiteboardMockApi.js`：新增 mock API adapter。
- `src/styles/replica.css`：追加独立 `wb-live-*` 样式，并按 1180×664 复刻舞台做尺寸校准。
- `Plan/Plan_2/白板端复刻_Codex接手契约.md`：更新 W01 不再是占位、静态 Guard 通过、动态接手范围。
- `Plan/Plan_2/白板端复刻_Task.md`：追加 Stage F。

## 构建验证

命令：`npm run build`

结果：通过。

关键输出：

- `vite v5.4.21 building for production...`
- `✓ 1603 modules transformed.`
- `✓ built in 2.40s`

已知旧提示仍存在，未阻塞：

- `<script src="./floating-ball.js"> in "/same-screen.html" can't be bundled without type="module" attribute`
- `<script src="./floating-ball.js"> in "/desktop.html" can't be bundled without type="module" attribute`
- `<script src="./floating-ball.js"> in "/demo.html" can't be bundled without type="module" attribute`

## 生产预览

命令：`npm run preview -- --host 127.0.0.1 --port 4192`

进程：PID `36140`

入口：`http://127.0.0.1:4192/?view=LIVE`

## 浏览器验收

使用 Playwright 浏览器插件真实点击，验证：

- `?view=LIVE` 可打开运行态。
- 底部「下一页」可切换页码和主画面。
- 随堂练「推送题目给全班」弹轻确认，确认后进入回收态。
- 回收态「开始讲解」进入讲解态。
- 语音「清空当前页」弹强确认，取消后不执行破坏动作。
- `?view=B02` 第一张课件「放映」可跳转到 `?view=LIVE`。
- 静态入口抽样回归：`B02`、`A04`、`W01C` 均可正常打开。

控制台：仅见 favicon 404 旧资源请求；未见应用运行时报错。

## 截图证据

目录：`C:\Users\Stardust\Desktop\群项目\bubu-prototype-design\白板端\bubu_whiteboard\review_artifacts\current\stage-f\`

- `stage-f-live-initial.png`
- `stage-f-live-push-confirm.png`
- `stage-f-live-waiting.png`
- `stage-f-live-strong-confirm.png`
- `stage-f-live-strong-confirm-fit.png`：修正运行态适配 1180×664 复刻舞台后的强确认截图。

## 子代理复核输入

- explorer `019e8999-872e-7811-8720-6138beb7c6b5`：建议静态 `?view=` 与动态运行态隔离，新增运行态容器，保留 B 系/A04 不回归。
- explorer `019e8999-c6d8-7bb1-ae03-357cbfa576bd`：建议首批主链路为打开课件 → 播放/翻页 → 推送随堂练 → 回收/批阅 → 讲解 → 回到下一页，语音作为固定动作触发层。

## 遗留风险

- 真实后端未接通，当前为 mock API adapter。
- Electron 桌面悬浮层尚未在本阶段冒烟。
- W01A/B/C 的终图仍可能变化，后续需要按未固化锚点更新。
- `bubu_whiteboard/` 仍是未跟踪新工程目录，提交前必须整体核对，且只能推送非主分支。

## Guard 第一次未通过后的补充证据

Guard 第一次检查指出两项证据不足：

1. 缺少浮球展开 → 选择截图 → 发送全班轻确认 → 成功/失败/重试的真实浏览器点击记录。
2. 缺少 `A06` 静态入口抽样回归证据。

已补测：

- `?view=LIVE` 点击 `.wb-live-ball-core` 展开浮球。
- 点击 `.wb-live-ball-ring button:has-text("截屏")` 选择截图工具；修复了选择工具后展开环遮挡发送区的问题，当前选择工具后会收起展开环。
- 点击 `.wb-live-drop-targets button:has-text("发送区")` 成功弹出「发送截图给全班？」轻确认。
- 点击确认发送后显示 `3 人失败 · 重试发送`，继续点击 `.wb-live-retry` 完成失败回执重试链路。
- 打开 `http://127.0.0.1:4192/?view=A06`，确认 A06 静态入口可打开。

新增截图：

- `stage-f-live-capture-send-confirm.png`
- `stage-f-live-capture-retry.png`
- `stage-f-regression-A06.png`

新增修复：

- `src/hooks/useWhiteboardRuntime.js`：`SELECT_TOOL` 后将 `ballOpen` 设为 `false`，避免浮球展开环拦截后续操作目标。
