# WSF → Codex 交接：白板端「静态壳 → 真实功能」

> 写给 Codex。WSF（Windsurf/Cascade）已完成白板端**全部静态 UI 的 1:1 复刻**并推送到 `integration/preview`。
> **你的任务：把这些"壳子"接成真的**——补真实数据 / 交互 / 运行时，整合进教师端实际产品。
> 静态界面是**视觉真值**，接功能时保持像素一致，**请勿重做或覆盖**。
>
> ⚠️ **本文档已于 2026-06-04 重写**，作废旧版「让 Codex 重做 A01-A07 / W01」的全部指示——那些静态屏 WSF 已经做完了。

---

## 0. 现状（关键变更，先读这条）
- 旧交接说"剩余静态屏交给 Codex 做" → **已失效**。WSF 自己把 A01–A07 + W01A/B/C 全做完并推送。
- 现在：**所有静态界面已交付**（B 系列 11 屏 + A04 + A01–A07 + W01A/B/B2/C），逐张对锚点核对、`npm run build` 通过。
- **你要做的是把壳变真**：功能 / 数据 / 交互 / 集成。静态视觉别动，照着它接功能。
- 远程：分支 `integration/preview`，commit `feat(白板端): 悬浮球A01-A07展开态 + W01A/B/B2/C 互动语音四屏静态复刻`。

---

## ⭐ 0.5 终态目标 & 集成约定（最高优先级，先读再动手）

**终态 = 视觉 100% 等于 WSF 的精美静态屏（逐屏对锚点像素一致）＋ 功能齐全可用（不是空壳）。二者缺一不可，这是甲方红线。**

### 现状风险（必须避免）
现在事实上有"两个白板"：
- ① **WSF 精美静态组件**（`BallScenario` / `W01View` / B 系列）：漂亮，但无状态、是死的。
- ② **`LiveWhiteboardView` 运行态**（`useWhiteboardRuntime` 状态机 + `whiteboardMockApi`）：能跑，但 `wb-live-*` 是**另起的朴素视觉**，和我们的屏长得不一样。

⚠️ **若继续在 `wb-live-*` 上长第二套视觉，最终产品会"能用但不精美"，我们那套精美静态屏全部白做——这是红线，禁止。** 近期新增的 `wb-live-*` 样式（截图卡/投放靶/选区菜单/主页网格等）就是这条危险路线的开端，需立刻纠偏。

### 唯一架构：展示 / 容器分离（presentational + container）
**UI 只有一套来源 = WSF 精美组件；功能通过 props 注入，不准另画视觉。**
- **① 精美组件 props 化**：把 `BallScenario` / `W01View` / B 系列里写死的数据抽成 props（`data` + `onXxx` 回调），**视觉零改动**，只把内容参数化。每个 `?view=` 仍能用 mock props 独立预览对锚点。
- **② 两个驱动、同一套漂亮组件**：
  - 静态预览：`?view=` 喂 **mock props**（保留逐屏锚点回归能力）。
  - 运行态：把 `useWhiteboardRuntime` 的真实 `state` / `dispatch` 喂给**同样的漂亮组件**（而不是 `wb-live-*` 那套）。
- **③ `wb-live-*` 降级为"纯交互态"**：只允许承载拖拽 / hover / 过渡 / 定位等**不改变外观**的交互层；现有朴素卡片 / AI 球 / 简易数轴等"第二套长相"逐步替换为复用 WSF 组件。
- **④ `replica.css` 单一真值**：我方静态类是基准；新增只能是交互态，**不得是"第二种长相"**。

### 怎么"保证"（靠机制，不靠自觉）
1. **像素回归门槛**：每接好一个功能态，在运行态下对 `.wb-screen` 截图**必须 = 对应锚点**（即我们的静态屏）。对不上 = 没做完，不予验收。
2. **组件契约**：每个漂亮组件用 `src/types/*.d.ts` 定义 props 接口，Codex 照接。
3. 不确定的取舍留 `// TODO` + 对话说明，**绝不自行改视觉**。

> 一句话给 Codex：**视觉来自我们、功能来自你、用 props 缝合、截图回锚点验收。**

---

## 1. 工程位置 / 运行 / 验证

- 工程根：`c:\Users\Stardust\Desktop\群项目\bubu-prototype-design\白板端\bubu_whiteboard`
- 技术栈：React 18 + Vite 5 + lucide-react（图标）。当前为纯静态复刻 + mock，**无真实后端**——这正是你要补的部分。
- **验证（必须 build+preview，不要用 dev，dev 有缓存白屏问题）**：
  1. `npm run build`
  2. `npm run preview`（默认 4173；用户机上之前跑在 4190，以 vite 实际打印端口为准）
  3. 浏览器/截图打开 `http://localhost:<port>/?view=A01` 等
- 路由权威：`src/App.jsx` 的 `VIEWS` 表，`?view=<id>` 直达。接功能后**保持每个 view 仍能独立预览**，方便对锚点回归。

---

## 2. 已交付清单（静态复刻完成 · 勿重做 / 勿覆盖 / 视觉是真值）

| 视图 `?view=` | 组件(mode) | 文件 | 说明 |
|---|---|---|---|
| A01 | `BallScenario mode=pen` | BallScenario.jsx + BallRadial.jsx | 笔·二三环(笔种/颜色/粗细/取色器/调色盘) |
| A02 | `BallScenario mode=eraser` | 同上 | 板擦·擦除尺寸/撤销恢复/只读说明/移项擦除演示 |
| A03 | `BallScenario mode=capture` | 同上 | 截屏·截图卡 + 三向投放靶 + 发送状态条 + 图例 |
| A04 | `BallScenario mode=subject` | 同上 | 学科工具·深色工具窗 4×2 + 函数图（更早已验收） |
| A05 | `BallScenario mode=select` | 同上 | 选择·选区框+手柄 + 双行菜单 + 只读说明 |
| A06 | `BallScenario mode=more` | 同上 | 更多·设置说明/确认胶囊/长按胶囊 + 函数图 |
| A07 | `BallScenario mode=undo` | 同上 | 撤销·toast + 幽灵标注 + 恢复面板 + 边界说明 |
| W01A | `W01View mode=waiting` | W01View.jsx + BubuShell.jsx | 随堂练推送后·等待统计回收看板 |
| W01B | `W01View mode=explain` | 同上 | 自动批阅后·讲评白板(正确率环/最快又对榜/错因分布) |
| W01B2 | `W01View mode=case` | 同上 | 学生案例选取页(筛选+卡片网格+案例预览) |
| W01C | `W01View mode=voice` | 同上 + StagePlayer.jsx | 语音助手·Apple 边缘柔光形态 |
| B 系列 11 屏 | `B00xx` 等 | 见 App.jsx VIEWS | 更早已逐张验收 |

> 锚点（视觉真值唯一权威）：`Plan\Plan_2\白板端UI概念图_新版锚点\`
> - A0x：子目录 `已确认样式锚点_可拖动边栏`（A01-A07 各有 `W00A0x_...png`）
> - W01：子目录 `未固化_随堂练语音助手_暂存`（`W01A_v3_...` / `W01B_v3_...` / `W01C_v3_...`），W01B2 案例选取页对应 W01B_v3 配套概念图

---

## 3. 代码架构地图（接功能前必懂）

### 3.1 组件
- **`BubuShell.jsx`**：W01 系列共享外壳——深色侧栏导航（主页/云空间/电子课本/投屏/账号/组件/白板/分屏/更多/下课）+ 童趣装饰（彩带、铅笔、波浪、笔筒、花朵）。`className` 透传，`bubu-shell--explain/--case` 等变体。
- **`StagePlayer.jsx`**：授课页底图（顶栏面包屑 + slide：例1/解/数轴/解集/思路 + 底部工具栏 + 常驻球 + 分页器）。`chrome` 控制是否出底栏/常驻球/边栏：**A0x 用 `chrome={false}`** 得干净画布；W01C 复用它当语音助手基座（隐藏 `.wb-thought`/`.wb-board-tools`）。
- **`BallRadial.jsx`**：悬浮球中心盘 + **同心弧**（笔二/三环、学科弧、板擦弧…）。**几何见 §4**。`activeId` 决定哪个扇区高亮 + 二三环以哪个角度为中心扇出（`fan()`）。`expanded` 现写死为展开——**接交互时改成由一环点击驱动**。
- **`BallScenario.jsx`**：A01-A07 七个 mode 的**独立面板**(`ScenarioPanel`，深色工具窗/投放靶/toast/说明胶囊/函数图等) + 组装 `<StagePlayer chrome={false}><BallRadial/><ScenarioPanel/></StagePlayer>`。
- **`W01View.jsx`**：W01A/B/B2/C 四态。内含并导出复用件：`RankMedal`（金银铜绶带奖牌+数字徽章）、`DivisionFigure`（小数除法竖式，mini/annotated）、`CaseCard`（学生作答卡）。
- **复用件**：`FuncGraph`（y=2x+1 函数图，A04/A06）、`RankMedal`（W01A/B）、`DivisionFigure`（W01B2）。
- `components/InteractionPlaceholder.jsx`：W01 旧占位，**已被 W01View 取代，可删**。

### 3.2 数据 / 运行时 / 契约（你接真实数据的入口）
- `src/data/whiteboardModel.js`：悬浮球环数据（`ballRingItems`/`ballPenTypes`/`ballPenColors`/`ballStrokes`/`ballSubjects` + 二三环数据）。
- `src/data/whiteboardRuntime.js` + `src/hooks/useWhiteboardRuntime.js`：运行时骨架。
- `src/services/whiteboardMockApi.js`：**当前 mock 数据源 → 替换为真实接口**。
- `src/types/whiteboard{InClass,Playback,Practice,VoiceAgent}.d.ts`：**数据结构契约起点**，接功能按它对齐/扩展。
- 样式：`src/styles/replica.css`（A0x 从 `/* Stage C：悬浮球 7 态 */` 区块；W01 各有 `W01A/W01B/W01B2/W01C` 区块）。

---

## 4. 悬浮球几何约定（接交互必读，别破坏）

- `polar(angle, r)`：12 点 = 0°，**顺时针**，返回像素偏移。
- **一环 7 点 51.4° 均分**：笔 26 / 板擦 77 / 截屏 129 / 更多 180 / 学科 231 / 撤销 283 / 选择 334。
- `fan(centerAngle, n, step)`：二/三环以**被点击一环项的角度**为中心向盘外扇出（不是写死坐标）。
- `capsuleArc(rIn,rOut,a0,a1)` 画环形胶囊弧；`sepLine`/`midpoints` 画项间分隔。
- 半径：中心 disc 248、内环 `RADIUS=88`、笔二环 `R2=157`、三环 `R3=206`、学科弧 168–238、按钮 203。
- scenario 盘 `.wb-radial--scenario` `scale(.76)`（用户拍板要小，**别放大**）。
- **高亮/选中框收进弧环内不外溢**（用户专门挑过，接交互时保持）。

---

## 5. 你的任务：把"壳"接成真的（逐模块）

> 原则：**视觉保持现状**（像素对锚点），下面是要补的**真实行为 / 数据 / 状态**。不确定的留 `// TODO` + 对话说明。

### 5.1 悬浮球 A01-A07
- **一环点击 → 真展开**：现在 `expanded` 写死，改成点一环项才展开对应二/三环（`activeId` 驱动已就绪，接状态即可）。
- **A01 笔**：选笔种/颜色/粗细/取色器/调色盘 → 真实改当前画笔并作用到白板书写。
- **A02 板擦**：真实擦除**上层批注层**（课件/课本/投屏底层只读）；大小滑杆生效；撤销/恢复擦除接栈。
- **A03 截屏**：真截当前白板 → 拖到删除/保存本地/发送全班靶位真执行；发送结果（38 成功/4 失败/可重试）接真实在线学生回执。
- **A04 学科工具**：点工具真插入数轴/方格纸/分数条/单位换算等到白板。
- **A05 选择**：真实选区（矩形/自由/智能补齐）；菜单动作（板书工整化/内容整理/重点提取/生成练习/生成提问/降低难度/错别字修正/朗读 + 数学快捷）接真实能力；"回到手动范围"撤销智能补齐。
- **A06 更多**：语音助手 / 设置(布局=交换/替换) / 随机点名 真实入口；二三环(布局/调整大小/重置)；**轻确认/强确认真实拦截**（影响全班→轻确认；下课/清屏/结束投屏→强确认）。
- **A07 撤销**：接**真实撤销栈**；"发送全班 / 投屏切换 / 下课"不进入撤销栈的边界真实生效；恢复面板可恢复上一笔。

### 5.2 W01A 回收看板（随堂练推送后等待统计）
- 接真实"随堂练已推送" → 学生陆续提交 → 进度环 + 状态明细（做对/做错/未交/待批，含人工待批）**实时回收更新**；最快榜随提交动态变化；异常学生处理；"开始讲解"→ 进入 W01B。

### 5.3 W01B 讲评（自动批阅后）
- 接真实批阅结果：正确率环、最快又对榜（头像/用时/名次奖牌）、错因分布 tags（点击下钻该错因案例）、"进入学生案例选取页"→ W01B2、"结束讲解"。

### 5.4 W01B2 学生案例选取
- 接真实学生作答集合：按错因 / 最快又对榜 / 全部 / 随机 筛选 → 卡片网格（含 AI 批阅状态/异常）→ 选中预览（批阅结果 + 红色批注 + 讲评提示）→ "带回讲评区" / "投屏此案例" / 上一份下一份 / 加入对比 真实执行。

### 5.5 W01C 语音助手（边缘柔光）
- 接真实 ASR + 指令解析：普通指令（翻页/换笔/撤销/打开课本）直执行；影响全班的（推送/锁屏/截图发图）走轻确认条；"正在听"实时态。

### 5.6 集成
- 把上述接进**教师端实际产品**，并与你已有的 `codex/stage8-courseware-editor`（课件编辑器收口）、`codex/pptx-native-editing-c`（PPTX 原生解析预览）打通——白板/悬浮球/随堂练讲评要能落到真实课件与课堂数据上。

---

## 6. 红线（接功能时务必遵守）
1. **静态视觉 = 真值**：接功能时保持像素一致，别"顺手重排/改样式"。要改视觉先对锚点 + 问用户。
2. 改 `StagePlayer` / `replica.css` / `BallRadial` 等**共用件前，回归所有受影响 `?view=`**（A01-A07、W01x、B 系列、LIVE）。
3. 不确定的取舍 **留 `// TODO` 注释 + 对话说明**，验收时定，别自行臆测。
4. 数据结构以 `types/*.d.ts` 为契约起点，扩展要兼容现有静态渲染。

---

## 7. 现状速查
- 远程：`integration/preview` 已含本次全部静态成果（含本交接文档与 `Task_悬浮球与W01重做.md`）。
- mock：`services/whiteboardMockApi.js`；运行时：`hooks/useWhiteboardRuntime.js` + `data/whiteboardRuntime.js`。
- 完成一块就 build + 截图自检对锚点，别一次堆完再看。有疑问以锚点 + 问用户为准。
