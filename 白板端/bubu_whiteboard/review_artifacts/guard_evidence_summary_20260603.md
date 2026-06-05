# 白板端 A 系与 W01 至臻复刻证据摘要（2026-06-03）

## 执行范围

- 阶段：白板端A系与W01至臻复刻
- 分支：`integration/preview`
- 工程：`C:\Users\Stardust\Desktop\群项目\bubu-prototype-design\白板端\bubu_whiteboard`
- 权威依据：
  - `Plan/Plan_2/飞书三端MVP_20260602`
  - `Plan/Plan_2/白板端UI概念图_新版锚点/已确认样式锚点_可拖动边栏`
  - `Plan/Plan_2/白板端UI概念图_新版锚点/未固化_随堂练语音助手_暂存`
  - `bubu-prototype-design/白板端/WSF_交接_悬浮球展开态复刻_给Codex.md`

## 子代理与主线复核

- A 系审查子代理指出：A01 半成品，A02/A03/A05/A06/A07 缺同心弧分支与场景结构；数轴过长；多余装饰水印不在锚点图中。
- W01 审查子代理指出：`InteractionPlaceholder.jsx` 原实现仍是占位，缺 W01A 回收看板、W01B 讲解收口、W01C 右缘柔光确认态。
- 主线已按上述缺口落地实现，并通过生产预览截图人工复核。

## 源码落地

- `src/components/StagePlayer.jsx`
  - `chrome=false` 时添加 `wb-stage--clean`，只在 A 系干净画布缩短数轴，降低 B 系回归风险。
- `src/data/whiteboardModel.js`
  - A01：补激光笔、黑色、自定义色、取色器、调色盘。
  - A02：补 6 项橡皮擦模式：整笔擦、局部擦、仅擦批注层、框选清除、按颜色擦除、清空当前页。
  - A03：补选择区域、截取全屏。
  - A05：补矩形选择、自由选择、智能补齐。
  - A06：补布局、调整大小、重置。
- `src/components/BallRadial.jsx`
  - 新增 `secondary` 分支，根据 `activeId` 渲染 A02/A03/A05/A06 的二环或外环。
  - A01 三环扩大并支持 active 激光笔、自定义色、取色器、调色盘等特殊点。
- `src/components/BallScenario.jsx`
  - A01：补右上圆形发光笔预览，含蓝色波浪笔迹。
  - A02：补右侧尺寸卡、撤销/恢复擦除、底部深色只读提示、画布“移项”擦除粒子。
  - A03：补深色标题条截图卡、三向圆形吸附靶、虚线连接、状态条、右侧三张图例。
  - A05：补真实虚线选区框、控制点、识别标签、双行工具条、右下只读说明。
  - A06：补右侧语音/设置/随机点名、右上语音提示、底部三条确认说明、右下函数图。
  - A07：补左上深色撤销 toast、幽灵虚线痕迹、恢复面板、右下撤销边界说明。
  - 移除了 A03/A07 等锚点中没有的水印装饰。
  - Guard 第一次检查指出的 4 个严格规格漏项已补：
    - A02 右上提示改为“橡皮大小 40px · 清空当前页需确认”。
    - A03 三个吸附靶补“拖至删除区 / 拖至保存区 / 拖至发送区”和“吸附高亮”，状态条改为“39 人已收到 · 3 人失败 · 可重试”。
    - A05 双行工具条改为板书工整化、内容整理、重点提取、生成提问、降低难度、错别字修正、朗读、删除，以及数轴解释、步骤提取、同类题、生成练习、方程变式、错因标签。
    - A06 底部三条深色说明胶囊改为“交换 / 替换不允许任意乱改”“影响全班轻确认”“下课 / 清屏 / 结束投屏强确认”。
- `src/components/InteractionPlaceholder.jsx`
  - 从“等终图替换”占位改为 W01A/B/C 完整静态壳。
  - W01A：左题面卡、倒计时、点阵、四态统计、作答分布、榜单、实时作答和异常提示。
  - W01B：讲解画布、正确率、反馈计数、榜单、错因标签、典型答案/错答对比、案例选取/匿名对比、同步讲解、回到下一个课件页。
  - W01C：右缘柔光、语音波形、识别文本、规则卡、取消/确认推送、状态反馈。
- `src/styles/replica.css`
  - 补 A01-A07 和 W01A/B/C 的视觉样式。
  - 二次修复 A05 只读说明卡出屏。
  - 多轮修复 W01A/B 右侧常驻悬浮球遮挡和底部操作条被挤出。
  - 修复 W01C 旧语音样式残留导致的识别文本重叠。

## 生产预览与截图证据

- 构建命令：`npm run build`
- 结果：通过，Vite `1599 modules transformed`，仅有既有 HTML 非 module 脚本打包提示。
- 预览命令：`npm run preview -- --host 127.0.0.1 --port 4190`
- 截图方式：Edge headless 1920x1080。
- 最终截图目录：
  - `review_artifacts/current/A01-current.png`
  - `review_artifacts/current/A02-current.png`
  - `review_artifacts/current/A03-current.png`
  - `review_artifacts/current/A04-current.png`
  - `review_artifacts/current/A05-current.png`
  - `review_artifacts/current/A06-current.png`
  - `review_artifacts/current/A07-current.png`
  - `review_artifacts/current/W01A-current.png`
  - `review_artifacts/current/W01B-current.png`
  - `review_artifacts/current/W01C-current.png`
- 局部放大 atlas：
  - 参考图 atlas：`review_artifacts/*_atlas.jpg`
  - 当前效果 atlas：`review_artifacts/current/final_atlas/*-final-atlas.jpg`

## 人工视觉复核记录

- A01：看到 5 个笔种，激光笔 active；三环含黑色、自定义、取色、调色盘；右上发光预览圈与蓝色波浪笔迹存在。
- A02：看到右侧 6 项擦除弧，清空当前页为红色；右侧 40px 尺寸卡、撤销/恢复擦除、底部深色只读说明、画布擦除粒子存在。
- A03：看到截屏二环、深色来源标题条截图卡、删除/保存/发送全班三向圆形靶、虚线连接、绿色发送状态条和右侧吸附图例。
- A04：作为 WSF 黄金样板保留，未重做；构建和截图未发现因共用 CSS 破坏。
- A05：看到左侧 3 项选择弧、智能补齐 active、虚线选区框与 8 个控制点、双行工具条；右下只读说明卡已从出屏状态修复到屏内。
- A06：看到更多 active、外弧布局/调整大小/重置、右侧语音助手/设置/随机点名、右上长按控制笔提示、底部三条确认说明和右下函数图。
- A07：看到左上深色撤销 toast、画布幽灵虚线痕迹、右侧恢复面板和右下边界说明。
- W01A：看到随堂练回收看板、倒计时、学生点阵、四态统计、作答分布、榜单、查看实时作答与异常提示；右侧常驻悬浮球未遮挡面板主体。
- W01B：看到讲解白板端、正确率、反馈计数、榜单、错因标签、同步讲解按钮和回到下一个课件页按钮；底部同步按钮已从被挤出状态修复为可见。
- W01C：看到右缘柔光、语音助手卡、波形、识别文本、规则说明、轻确认、取消/确认按钮和状态反馈；旧样式导致的识别文本重叠已处理。

## 尚未纳入本阶段完成定义的事项

- 本阶段只做静态壳至臻复刻；真实交互、接口、三端链路、后端联调仍属于下一阶段。
- W01A/B/C 来源图在未固化目录，后续终图变化时仍需复核。
- 本轮未提交、未推送；推送仍限定 `integration/preview`，不得推 `main`。
