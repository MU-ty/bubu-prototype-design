# Stage G — API 驱动主链路 + 批阅细化证据摘要

时间：2026-06-03
工程：`C:\Users\Stardust\Desktop\群项目\bubu-prototype-design\白板端\bubu_whiteboard`
分支：`integration/preview`

## 依据

- `C:\Users\Stardust\Desktop\群项目\Plan\Plan_2\白板端复刻_Task.md` 的 Stage G
- `C:\Users\Stardust\Desktop\群项目\Plan\Plan_2\白板端复刻_Codex接手契约.md`
- `C:\Users\Stardust\Desktop\群项目\Plan\Plan_2\API需求\06_白板模块.md`
- `C:\Users\Stardust\Desktop\群项目\Plan\Plan_2\飞书三端MVP_20260602\白板端mvp\白板端mvp_正文带图.md`

## 本轮修改

- `src/services/whiteboardMockApi.js`
  - 增加 `sendCapture()`，截图发送回执改由 mock API 返回。
  - `pushPractice()` 建立 mock session，记录 `targetType / targetCount / targetStudentIds / receipt`。
  - `getPracticeProgress()` 按 session 轮询推进已交、已批、正确率、学生点阵和最快且正确榜。
  - `setPracticePhase()` 记录阶段；`finishExplaining()` 返回 `nextCoursewarePage` 供 UI 消费。
- `src/hooks/useWhiteboardRuntime.js`
  - 初始课件由 `whiteboardMockApi.getCourseware()` 进入状态。
  - 补 `SEND_CAPTURE_RESULT`、`PUSH_PRACTICE_RESULT` 分发，修复结果 action 未进入 reducer 的实链路 bug。
  - 增加 `PRACTICE_PROGRESS_RESULT` 与 `useEffect` 轮询，waiting / explain 阶段持续刷新回收与后台批阅状态。
  - 增加 `selectedStudentIds` 与 `TOGGLE_TARGET_STUDENT`，指定学生不再只是标签。
  - `jumpPage()`、`reviewStudent()`、`returnNextPage()`、`voiceCommand()` 均消费 mock API 返回值后更新 UI。
- `src/components/LiveWhiteboardView.jsx`
  - 随堂练推送目标显示全班 / 随机 / 指定学生；指定学生有最小名单选择 UI。
  - 回收态展示目标人数、回执成功/失败、本次名单、快速批阅、最快且正确榜。
  - 讲解态展示后台继续批阅、已批、正确率，并通过 `finishExplaining().nextCoursewarePage` 回到课件页。
  - Mock API 日志 key 改为 `index-line`，修复重复轮询文本导致 DOM code 节点残留的问题。
  - 运行态关闭按钮接入 `onClose`。
- `src/App.jsx`
  - 增加 `navigateToView()` 和 `popstate` 监听，`B02 -> LIVE` 使用 `pushState`，浏览器 Back 可回 B02。
  - 记录 `returnViewId`，运行态关闭按钮回到进入前静态页。
- `src/styles/replica.css`
  - 增加 Stage G 目标说明、指定学生选择、最快且正确榜样式。

## 验证命令

```powershell
cd C:\Users\Stardust\Desktop\群项目\bubu-prototype-design\白板端\bubu_whiteboard
npm run build
```

结果：通过，Vite `1603 modules transformed`。仍有旧 HTML 的 `<script src="./floating-ball.js">` 打包警告，非本阶段应用运行时报错。

## 真实浏览器验证

预览：`http://127.0.0.1:4193/`

已使用 Playwright 真实浏览器完成：

- `B02` 点第一个课件卡片「放映」进入 `LIVE`，URL 变为 `?view=LIVE`。
- 浏览器历史 `back()` 从 `LIVE` 回到 `B02`；DOM 断言 `hasLive=false`、`hasCloud=true`。
- 运行态关闭按钮从 `LIVE` 回到 `B02`；DOM 断言 `hasLive=false`、`hasCloud=true`。
- `LIVE` 中选择「随机 6 人」→ 推送 → 轻确认 → 等待轮询：进入回收态，显示目标 6、回执成功 5/失败 1、本次名单、已交/已批/正确率和最快且正确榜。
- 快速批阅首个学生为正确后，进入「开始讲解」：讲解态显示后台继续批阅、已批和正确率。
- 点击「回到下一个课件页」后，消费 mock `finishExplaining().nextCoursewarePage`，页码变为 `3 / 3`，API 状态为 `practice finished`。
- 点击未知语音命令：只显示“不支持的固定动作”，未执行破坏动作。
- 控制台：Playwright `browser_console_messages(level="error")` 返回 0 条错误。
- Guard：`stage_guard check` 已通过并移除 Guard 锁；报告：`C:\Users\Stardust\.gemini\antigravity\memory-store\temp\stage_guard_report_1780433351383_20260603-044911_StageGuard检查报告.md`。

## 截图证据

- `stage-g-live-entry.png`
- `stage-g-random-progress.png`
- `stage-g-explain-background-grading.png`
- `stage-g-voice-unknown.png`
- `stage-g-reg-B02.png`
- `stage-g-reg-A04.png`
- `stage-g-reg-A06.png`
- `stage-g-reg-W01A.png`
- `stage-g-reg-W01C.png`

## 静态入口回归断言

- `B02`：`hasLive=false`，`hasCloud=true`。
- `A04`：`hasLive=false`，`hasA04=true`。
- `A06`：`hasLive=false`，`hasA06=true`。
- `W01A`：`hasLive=false`，`hasW01A=true`。
- `W01C`：`hasLive=false`，`hasW01C=true`。

## 风险记录

- 当前仍为 mock API 链路，证明前端状态流和协议形状，不代表真实后端已接通。
- `随机 6 人` 使用固定 mock 切片模拟随机结果，真实服务接入时应由后端返回抽样名单。
- `指定学生` 已有最小名单选择 UI，但还不是完整班级搜索 / 分组选择器。
