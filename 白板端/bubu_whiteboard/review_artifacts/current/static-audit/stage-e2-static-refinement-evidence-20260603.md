# Stage E2 — A/W 静态至臻补缝证据摘要

时间：2026-06-03
工程：`C:\Users\Stardust\Desktop\群项目\bubu-prototype-design\白板端\bubu_whiteboard`
分支：`integration/preview`

## 依据

- WSF 新接力对话 `2a83700f-4f48-42ac-938b-7447c1de4cd8`
- `C:\Users\Stardust\Desktop\群项目\bubu-prototype-design\白板端\WSF_交接_悬浮球展开态复刻_给Codex.md`
- `C:\Users\Stardust\Desktop\群项目\Plan\Plan_2\白板端UI概念图_新版锚点\已确认样式锚点_可拖动边栏`
- `C:\Users\Stardust\Desktop\群项目\Plan\Plan_2\白板端UI概念图_新版锚点\未固化_随堂练语音助手_暂存`
- `C:\Users\Stardust\Desktop\群项目\Plan\Plan_2\飞书三端MVP_20260602\白板端mvp\白板端mvp_正文带图.md`

## 子代理只读找茬结论吸收

- A 系重点缺口：A05 选区范围与工具条文案、A06 设置外环方向、A01 预览圈、A03 状态人数、A07 恢复面板/边界卡。
- W01 重点缺口：W01A/B/C 已非空占位，但 W01A/B 的产品口径和 v3 锚点结构仍需二次贴近；LIVE 样式未直接污染静态入口。

## 本轮修改

- `src/components/BallScenario.jsx`
  - A01 右上笔预览圈去掉冗余说明文案，减小视觉体量。
  - A03 发送状态改为 `38 人已收到 · 4 人失败 · 可重试`。
  - A03 截图卡标题从 `来源：课件 · 第 12 页 · 09:54` 改为 `来源：课件 · 09:54`，贴近锚点标题口径。
  - A05 工具条文案改为通用 8 项 + 数学快捷 6 项，贴合 WSF 交接。
  - A07 恢复面板标题改为 `可恢复：蓝色数轴标注`，补 `x ≥ -1` 语义。
  - W01A 改为选择题卡，补公开大屏安全提示；统计口径改为 `34/27/11/2`。
  - W01B 正确率改为 `76%`，反馈数改为 `举手 5 / 疑惑 9 / 懂了 31`。
- `src/components/InteractionPlaceholder.jsx`
  - W01C 从重型语音后台卡片改为锚点式右缘轻浮层：顶部听写卡、两条规则提示、底部轻确认条与顶部状态胶囊分离。
  - W01C 保留飞书现行语义：普通指令立即执行，影响全班推题/锁屏/发截图需轻确认，点按 / 长按互斥。
- `src/components/BallRadial.jsx`
  - A06 设置外环从底部更多扇区改到右侧设置方向。
- `src/data/whiteboardModel.js`
  - A06 设置外环 `布局 / 调整大小 / 重置` 角度改为右侧展开。
- `src/styles/replica.css`
  - A03 三向投放靶从实心红/蓝/绿圆改为锚点式浅底、虚线描边、内发光和颜色区分，吸附感更接近样板。
  - A05 选区框调整为覆盖数轴与解集，A05 盘心右移避免压选区。
  - A01 预览圈减小并弱化文字。
  - W01A 选择题选项卡与安全提示样式。
  - W01C 重写右缘柔光、彩色边缘 rail、顶部听写卡、规则提示与底部确认条，显式 reset 旧 `.wb-voice-confirm` 绝对定位残留，避免文字被挤出屏外。
  - A02 橡皮操作按钮改为竖向面板层级。
  - A07 边界说明改为右下卡片感。

## 验证命令

```powershell
cd C:\Users\Stardust\Desktop\群项目\bubu-prototype-design\白板端\bubu_whiteboard
npm run build
```

结果：通过，Vite `1603 modules transformed`。仍有旧 HTML 的 `<script src="./floating-ball.js">` 打包警告，非本阶段应用运行时报错。

## 浏览器证据

预览：`http://127.0.0.1:4193/?view=<viewId>`

关键截图：

- A 系基线：`whiteboard-static-audit-A01.png` ~ `whiteboard-static-audit-A07.png`
- A 系锚点对照：`comparisons/A01-anchor-vs-current.png` ~ `comparisons/A07-anchor-vs-current.png`
- A 系修复后：`whiteboard-static-fix-A01.png`、`whiteboard-static-final-A02.png`、`whiteboard-static-fix-A03.png`、`whiteboard-static-final-A03.png`、`whiteboard-static-fix-A05.png`、`whiteboard-static-after-A06.png`、`whiteboard-static-final-A07.png`
- W01 v3 对照：`comparisons/W01A-v3-anchor-vs-current.png`、`comparisons/W01B-v3-anchor-vs-current.png`、`comparisons/W01C-v3-anchor-vs-current.png`
- W01 修复后：`whiteboard-static-after-W01A.png`、`whiteboard-static-after-W01B.png`、`whiteboard-static-final-W01C.png`
- 静态回归：`whiteboard-static-reg-B02.png`、`whiteboard-static-reg-B03.png`、`whiteboard-static-reg-B08.png`、`whiteboard-static-reg-A04.png`、`whiteboard-static-reg-W01C.png`

控制台：Playwright `browser_console_messages(level="error")` 返回 0 条错误。

Guard：第二次 `stage_guard check` 已通过并移除 Guard 锁；报告：`C:\Users\Stardust\.gemini\antigravity\memory-store\temp\stage_guard_report_1780431420270_20260603-041700_StageGuard检查报告.md`。

## 仍需注意

- W01A/B/C 锚点仍为未固化目录；本轮按 v3 进一步贴近，但终图变化后仍需复核。
- 背景照片质感与锚点截图存在全局差异，本轮未重做全局底图质感，重点修结构、文案、层级和遮挡。
- `白板端/bubu_whiteboard/` 仍是未跟踪目录，最终提交前必须整体纳入并核对。
