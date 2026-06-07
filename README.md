# 步步原型设计开发索引

更新时间：2026-06-07
仓库定位：步步数字课堂全量前后端开发仓库。根目录 `README.md` 是唯一保留的文档入口；其它 Markdown、Word、PDF 等分散文档已不再作为仓库文档来源，后续开发说明应优先沉淀到本文件或直接进入代码注释、接口契约和测试用例。

## 1. 一句话说明

本仓库承载一套课堂产品链路：教师端备课与作业、学生端平板学习、白板端大屏授课、后端 API 与实时课堂会话。当前项目已经具备可运行的四端基础、种子数据、作业/课堂端到端脚本，以及教师端/学生端/白板端构建能力，后续重点是把 Mock 页面逐步接入统一后端契约。

## 2. 模块总览

| 模块 | 技术栈 | 当前能力 | 入口 |
| --- | --- | --- | --- |
| 后端 | FastAPI、SQLAlchemy、PostgreSQL、JWT、WebSocket | 鉴权、用户/班级、题库、作业、提交、课件、课堂会话、白板互动 API | `backend/app/main.py` |
| 教师端 | React 18、Vite、Tailwind CSS、Electron | 首页、课件导入/编辑、作业、题库、批阅、讲评、学情等原型页面 | `教师端/teacher-app/src/App.jsx` |
| 学生端 | Flutter、Material 3、Web/Windows/Android | 平板壳、主页、学习、电子课本、课件、课堂互动、笔记、作业、错题本 | `学生端/bubu_student/lib/main.dart` |
| 白板端 | React 18、Vite、Electron | 大屏复刻态、悬浮工具、白板运行时、课堂控制、课件/课本/随堂练视图 | `白板端/bubu_whiteboard/src/App.jsx` |

## 3. 仓库结构

```text
.
├── README.md                         # 唯一项目文档入口
├── backend/                          # FastAPI 后端
│   ├── app/
│   │   ├── main.py                   # FastAPI 应用入口
│   │   ├── config.py                 # 环境配置
│   │   ├── database.py               # 数据库连接
│   │   ├── security.py               # JWT/鉴权
│   │   ├── seed.py                   # 基础账号、学校、班级种子
│   │   ├── seed_questions.py         # 题库种子
│   │   ├── routers/                  # HTTP API 路由
│   │   ├── ws/                       # 课堂 WebSocket
│   │   ├── models/                   # SQLAlchemy 实体
│   │   ├── schemas/                  # Pydantic schema
│   │   ├── services/                 # 作业批改等领域服务
│   │   └── data/                     # 题库数据
│   ├── scripts/                      # 后端 E2E 脚本
│   ├── docker-compose.yml            # 本地 PostgreSQL
│   └── requirements.txt
├── 教师端/
│   └── teacher-app/
│       ├── src/
│       │   ├── pages/                # 教师工作台页面
│       │   ├── components/           # 布局与通用组件
│       │   ├── data/                 # Mock/本地状态
│       │   ├── lib/                  # 导入、PPTX 渲染等能力
│       │   └── types/                # 前端类型说明
│       ├── electron/                 # Electron 主进程与 preload
│       ├── package.json
│       └── vite.config.js
├── 学生端/
│   ├── bubu_student/
│   │   ├── lib/
│   │   │   ├── app/                  # 应用壳、主题、设计 token
│   │   │   ├── core/                 # 平台适配与通用控件
│   │   │   ├── data/                 # Mock、模型、后端契约占位
│   │   │   └── features/             # 业务页面
│   │   ├── assets/images/            # 学生端图片与教材页面资源
│   │   ├── test/                     # Flutter 测试
│   │   ├── tool/                     # 教材导入工具
│   │   ├── tools/                    # PDF 转页工具
│   │   ├── third_party/turnable_page # 本地覆盖翻页依赖
│   │   ├── android/
│   │   ├── web/
│   │   ├── windows/
│   │   └── pubspec.yaml
│   ├── scripts/                      # 教材下载/整理脚本
│   ├── 学生端原型图/                 # 视觉参考资源
│   └── 教材PDF/                      # 教材素材资源
├── 白板端/
│   └── bubu_whiteboard/
│       ├── src/
│       │   ├── components/           # 大屏、悬浮、课堂组件
│       │   ├── runtime/              # 白板运行时层
│       │   ├── data/                 # 白板场景与运行时数据
│       │   ├── services/             # Mock API
│       │   ├── contracts/            # 视觉契约
│       │   ├── hooks/
│       │   └── styles/
│       ├── electron/                 # 桌面悬浮层
│       ├── server/                   # 转换服务
│       ├── package.json
│       └── vite.config.js
└── .github/workflows/                # 自动化流程
```

## 4. 本地环境

建议版本：

| 工具 | 建议 | 说明 |
| --- | --- | --- |
| Node.js | 20+ | 当前本机用 Node 24.11.1 构建通过 |
| npm | 10+ | 当前本机用 npm 11.6.0 构建通过 |
| Python | 3.11+ | 当前本机 Python 3.14 可安装后端依赖并通过 E2E |
| Docker Desktop | 最新稳定版 | 后端 PostgreSQL 本地容器依赖 |
| Flutter | 3.41.9 或满足 `pubspec.yaml` | 学生端 Dart 约束为 `^3.11.5` |
| Java | JDK 21 | Android 构建不要用 JDK 25；Kotlin/Gradle 会解析失败 |
| Visual Studio Build Tools | 2022 + C++ 桌面构建 | 学生端 Windows 构建需要 |

重要环境提醒：

- C 盘空间不足会导致 Flutter 测试或构建卡住、编译失败。建议把 `TEMP`、`TMP`、`PUB_CACHE`、`GRADLE_USER_HOME` 指向 D 盘或项目内忽略目录。
- 学生端 Windows/Android release 在中文路径下可能出现 `app.dill` 路径转码问题。若遇到该问题，可临时创建英文路径目录联接后构建，例如把 `D:\codex_bubu_student` 指向 `D:\project\步步原型设计\学生端\bubu_student`。
- 后端 E2E 需要 Docker Desktop 引擎真正启动，仅 Windows 服务启动不等于 Linux 引擎可用。

## 5. 后端开发索引

### 5.1 启动

```powershell
cd backend
copy .env.example .env
docker compose up -d

python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

python -m app.seed
python -m app.seed_questions

uvicorn app.main:app --host 127.0.0.1 --port 3000 --reload
```

默认服务地址：

```text
http://127.0.0.1:3000
```

### 5.2 种子账号

| 角色 | 账号 | 密码 | 用途 |
| --- | --- | --- | --- |
| 教师 | `wangsy` | `bubu123` | 教师端、白板端联调 |
| 教师 | `liwq` | `bubu123` | 教师端备选账号 |
| 学生 | `stu001` | `bubu123` | 学生端主联调账号 |
| 学生 | `stu002` | `bubu123` | 班级学生样本 |
| 学生 | `stu003` | `bubu123` | 班级学生样本 |

### 5.3 API 命名空间

| 前缀 | 文件 | 用途 |
| --- | --- | --- |
| `/api/v1/health` | `backend/app/routers/health.py` | 健康检查 |
| `/api/v1/auth/*` | `backend/app/routers/auth.py` | 注册、登录 |
| `/api/v1/me*` | `backend/app/routers/users.py` | 当前用户、教师班级 |
| `/api/v1/questions*` | `backend/app/routers/questions.py` | 题库列表与详情 |
| `/api/v1/homeworks*` | `backend/app/routers/homeworks.py` | 教师作业创建、选题、发布、提交列表、错因分析 |
| `/api/v1/submissions*` | `backend/app/routers/submissions.py` | 教师批阅与评分 |
| `/api/v1/student/*` | `backend/app/routers/student.py` | 学生端课件、作业、提交、结果、错题本、课堂会话 |
| `/api/v1/coursewares*` | `backend/app/routers/coursewares.py` | 课件列表、保存、导入上传 |
| `/api/v1/class-sessions*` | `backend/app/routers/class_sessions.py` | 课堂会话启动与查询 |
| `/api/whiteboard/*` | `backend/app/routers/whiteboard.py` | 白板云空间、当前课堂、翻页、随堂练推送与进度 |
| `/ws/v1/sessions/{session_id}` | `backend/app/ws/routes.py` | 课堂实时消息 |

### 5.4 关键业务流

作业流：

1. 教师登录：`POST /api/v1/auth/login`
2. 教师取题：`GET /api/v1/questions`
3. 教师建作业：`POST /api/v1/homeworks`
4. 教师选题：`PUT /api/v1/homeworks/{homework_id}/questions?mode=replace`
5. 教师发布：`POST /api/v1/homeworks/{homework_id}/publish`
6. 学生查作业：`GET /api/v1/student/homework`
7. 学生提交：`POST /api/v1/student/homework/submit`
8. 教师查提交：`GET /api/v1/homeworks/{homework_id}/submissions`
9. 学生查结果：`GET /api/v1/student/homework/{homework_id}/result`

课堂/白板流：

1. 教师登录
2. 教师保存课件：`POST /api/v1/coursewares`
3. 白板获取当前课堂：`GET /api/whiteboard/sessions/current`
4. 白板推送课件页：`POST /api/whiteboard/courseware/{courseware_id}/page`
5. 白板推送随堂练：`POST /api/whiteboard/practices/live/push`
6. 学生查当前课堂：`GET /api/v1/student/classroom/session`
7. 学生提交随堂练：`POST /api/v1/student/classroom/practice/submit`
8. 教师查进度：`GET /api/whiteboard/practices/{session_id}/progress`

### 5.5 后端验证

```powershell
cd backend
python -m compileall -q app scripts
python scripts\test_homework_flow.py
python scripts\test_classroom_flow.py
```

`test_homework_flow.py` 和 `test_classroom_flow.py` 要求本地 API 已在 `127.0.0.1:3000` 运行，且数据库已经完成种子数据初始化。

## 6. 教师端开发索引

### 6.1 启动与构建

```powershell
cd 教师端\teacher-app
npm install
npm run dev
```

默认开发地址：

```text
http://127.0.0.1:5173/bubu-prototype-design/#/home
```

常用命令：

```powershell
npm run build
npm run preview
npm run electron
npm run electron:smoke
npm run electron:pack
```

### 6.2 页面索引

| 文件 | 页面/能力 |
| --- | --- |
| `src/pages/Home.jsx` | 教师首页 |
| `src/pages/Courseware.jsx` | 课件入口 |
| `src/pages/CoursewareImport.jsx` | 课件导入 |
| `src/pages/CoursewareEditor.jsx` | 课件编辑 |
| `src/pages/Homework*.jsx` | 作业主页、分层、布局、待发布等 |
| `src/pages/HomeworkSelect.jsx` | 作业选题 |
| `src/pages/HomeworkReview.jsx` | 作业批阅 |
| `src/pages/QuestionBank.jsx` | 题库 |
| `src/pages/Analytics.jsx` | 学情分析 |
| `src/pages/ErrorAnalysis.jsx` | 错因分析 |
| `src/pages/LectureGen.jsx` | 讲评生成 |
| `src/pages/KnowledgeGraph.jsx` | 知识图谱 |
| `src/pages/PptxPoc.jsx` | PPTX 渲染验证 |

### 6.3 组件与数据入口

| 路径 | 用途 |
| --- | --- |
| `src/components/Layout.jsx` | 页面外壳 |
| `src/components/Sidebar.jsx` | 侧边导航 |
| `src/components/TopBar.jsx` | 顶部栏 |
| `src/components/StepBar.jsx` | 流程步骤 |
| `src/components/QuestionCart.jsx` | 题目篮 |
| `src/data/` | 本地 Mock、班级、题库、作业状态 |
| `src/lib/importEngine.js` | 课件导入统一入口 |
| `src/lib/pptxRender/` | PPTX 转换后的渲染模型 |
| `electron/main.js` | Electron 主进程 |
| `electron/preload.cjs` | 桌面桥接 |

### 6.4 接后端优先级

1. 新建统一 API client，先接鉴权、班级、题库、作业。
2. 把 `src/data/homeworkStore.js` 与 `src/data/*Mock*` 中的作业和题库数据替换为 API 数据。
3. 课件导入先保留本地解析，再把保存结果落到 `POST /api/v1/coursewares`。
4. 作业发布后使用后端 `publish`，不要只改本地状态。
5. 批阅页对齐 `submissions` 与 `reviews` 接口。

## 7. 学生端开发索引

### 7.1 启动

```powershell
cd 学生端\bubu_student
flutter pub get
flutter run -d web-server --web-port 8765
```

默认访问：

```text
http://127.0.0.1:8765
```

其它运行方式：

```powershell
flutter run -d windows
flutter run -d <device-id>
```

### 7.2 调试页面参数

学生端支持通过 `?page=` 直达页面，便于截图、路由测试和页面验收。

| 参数 | 页面 |
| --- | --- |
| `homework` | 作业 Tab |
| `list` | 待完成作业列表 |
| `list-submitted` | 已提交作业列表 |
| `history` | 作业历史 |
| `answer` | 作答页 |
| `answer-photo` | 拍照上传页 |
| `answer-record` | 录音作答页 |
| `wrongbook` | 错题本 |
| `wrongdetail` | 错题详情 |
| `wrong-similar` | 同类题 |
| `result` | 作业结果 |
| `classroom` | 课堂互动 |
| `lecture` | 课堂讲解 |
| `courseware-direct` | 课件页 |
| `textbook` | 电子课本书架 |
| `textbook-class` | 上课同步课本 |
| `notes` | 笔记总览 |
| `notes-subject` | 学科笔记 |
| `notes-edit` | 笔记编辑 |
| `study` | 学习 Tab |

示例：

```text
http://127.0.0.1:8765/?page=notes-edit
```

### 7.3 代码索引

| 路径 | 用途 |
| --- | --- |
| `lib/main.dart` | 应用入口、调试路由 |
| `lib/app/app_shell.dart` | 底部 Tab 应用壳 |
| `lib/app/tokens.dart` | 颜色、圆角、阴影、间距 token |
| `lib/app/theme.dart` | Material 主题 |
| `lib/core/widgets/tablet_frame.dart` | Web/Windows 平板外框 |
| `lib/data/student_backend_contract.dart` | 学生端后端契约占位，后续接 API 先看这里 |
| `lib/data/learning_store.dart` | 当前作业/学习 Mock 状态 |
| `lib/data/whiteboard_signal_bridge.dart` | 白板课堂信号桥 |
| `lib/features/home/` | 学生主页 |
| `lib/features/study/` | 学习页 |
| `lib/features/textbook/` | 电子课本 |
| `lib/features/courseware/` | 课件 |
| `lib/features/classroom/` | 课堂互动与讲解 |
| `lib/features/notes/` | 课堂笔记 |
| `lib/features/homework/` | 作业、结果、错题本 |
| `lib/features/_shared/handwriting/` | 手写画布 |
| `assets/images/textbook_covers/` | 教材封面 |
| `assets/images/textbook_pages/` | 教材页面 |
| `tool/import_textbooks.py` | 教材导入 |
| `tools/pdf_to_pages.py` | PDF 转图片页 |
| `test/` | Flutter 页面/路由测试 |

### 7.4 测试与构建

```powershell
cd 学生端\bubu_student
flutter analyze
flutter test
flutter build web --release
flutter build windows --release
flutter build apk --release
```

本地覆盖依赖测试：

```powershell
cd 学生端\bubu_student\third_party\turnable_page
flutter test
```

Android 构建建议显式使用 JDK 21：

```powershell
$env:JAVA_HOME = 'C:\Program Files\Eclipse Adoptium\jdk-21.0.8.9-hotspot'
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
flutter build apk --release
```

若 C 盘空间不足，可把缓存放到项目盘：

```powershell
$env:TEMP = "$PWD\.codex-run-logs\tmp"
$env:TMP = "$PWD\.codex-run-logs\tmp"
$env:PUB_CACHE = "$PWD\.codex-run-logs\pub-cache"
$env:GRADLE_USER_HOME = "$PWD\.codex-run-logs\gradle-home"
```

## 8. 白板端开发索引

### 8.1 启动与构建

```powershell
cd 白板端\bubu_whiteboard
npm install
npm run dev
```

默认开发地址：

```text
http://127.0.0.1:5180/
```

常用命令：

```powershell
npm run build
npm run preview
npm run desktop
npm run convert
```

### 8.2 访问入口

| URL | 用途 |
| --- | --- |
| `http://127.0.0.1:5180/` | 默认入口 |
| `http://127.0.0.1:5180/?demo=latest&runtime=1` | 推荐演示入口 |
| `http://127.0.0.1:5180/?view=B01` | 指定复刻视图 |
| `http://127.0.0.1:5180/?view=W01P&runtime=1` | 指定运行态白板视图 |

### 8.3 代码索引

| 路径 | 用途 |
| --- | --- |
| `src/App.jsx` | 视图切换与主入口 |
| `src/main.jsx` | Web 入口 |
| `src/desktop.jsx` | 桌面悬浮入口 |
| `src/components/BubuShell.jsx` | 白板整体外壳 |
| `src/components/FloatingBall.jsx` | 悬浮球 |
| `src/components/FloatingStrip.jsx` | 悬浮工具条 |
| `src/components/WhiteboardView.jsx` | 白板视图 |
| `src/components/LiveWhiteboardView.jsx` | 运行态白板 |
| `src/components/ClassControlPopover.jsx` | 课堂控制 |
| `src/components/TextbookPopover.jsx` | 电子课本 |
| `src/components/StagePlayer.jsx` | 舞台/课件播放 |
| `src/runtime/WhiteboardRuntimeContainer.jsx` | 白板运行时容器 |
| `src/runtime/RuntimeInkLayer.jsx` | 墨迹层 |
| `src/runtime/RuntimeSelectionLayer.jsx` | 选择层 |
| `src/runtime/RuntimeCaptureLayer.jsx` | 截图层 |
| `src/data/whiteboardModel.js` | 场景模型 |
| `src/data/whiteboardRuntime.js` | 运行时数据 |
| `src/services/whiteboardMockApi.js` | 白板 Mock API |
| `src/styles/replica.css` | 复刻样式 |
| `electron/main.cjs` | 桌面悬浮层主进程 |
| `server/convert-server.mjs` | 转换服务 |

### 8.4 接后端优先级

1. 用 `/api/whiteboard/sessions/current` 替换当前课堂 Mock。
2. 用 `/api/whiteboard/cloud/resources` 替换云空间资源列表。
3. 用 `/api/whiteboard/courseware/{courseware_id}/page` 做翻页推送。
4. 用 `/api/whiteboard/practices/live/push` 做随堂练推送。
5. 用 `/api/whiteboard/practices/{session_id}/progress` 做提交进度。
6. 课堂实时变化通过 `/ws/v1/sessions/{session_id}` 统一广播到学生端。

白板端目前没有单独自动化测试脚本；最低检查是 `npm run build`。桌面悬浮层会常驻托盘，不建议直接作为无人值守测试入口。

## 9. 跨端联调路线

### 9.1 第一阶段：统一登录和身份

- 教师端、白板端使用 `deviceType=teacher` 登录。
- 学生端使用 `deviceType=student` 登录。
- 前端统一保存 `accessToken`，所有业务请求带 `Authorization: Bearer <token>`。
- 教师端从 `/api/v1/me/classes` 获取任教班级。
- 学生端从 `/api/v1/student/me` 获取班级归属。

### 9.2 第二阶段：作业闭环

- 教师端题库页接 `/api/v1/questions`。
- 教师端创建作业接 `/api/v1/homeworks`。
- 教师端选题接 `/api/v1/homeworks/{homework_id}/questions`。
- 教师端发布接 `/api/v1/homeworks/{homework_id}/publish`。
- 学生端作业列表接 `/api/v1/student/homework`。
- 学生端提交接 `/api/v1/student/homework/submit`。
- 教师端批阅接 `/api/v1/submissions/{submission_id}/review` 和 `/grade`。
- 错题本接 `/api/v1/student/wrong-book`。

### 9.3 第三阶段：课件和课堂

- 教师端课件保存接 `/api/v1/coursewares`。
- 白板端云空间读取同一课件资源。
- 白板端翻页推送更新 `ClassSession.current_page` 并广播 WebSocket。
- 学生端课堂页监听课堂状态与实时消息。
- 随堂练由白板端推送，学生端提交，教师/白板端看进度。

### 9.4 第四阶段：去 Mock 化

优先处理这些 Mock 边界：

| 端 | 位置 | 替换方向 |
| --- | --- | --- |
| 教师端 | `src/data/` | API client + 后端状态 |
| 教师端 | 作业、题库、课件页面 | 分批接真实接口 |
| 学生端 | `lib/data/student_backend_contract.dart` | 固化学生端 API 契约 |
| 学生端 | `lib/data/learning_store.dart` | 接作业、错题、课堂接口 |
| 白板端 | `src/services/whiteboardMockApi.js` | 接 `/api/whiteboard/*` |
| 白板端/学生端 | WebSocket 信号 | 接 `/ws/v1/sessions/{session_id}` |

## 10. 当前验证基线

最近一次完整验证结果：

| 范围 | 命令/动作 | 结果 |
| --- | --- | --- |
| 后端 | `python -m compileall -q app scripts` | 通过 |
| 后端 | `python scripts\test_homework_flow.py` | 通过 |
| 后端 | `python scripts\test_classroom_flow.py` | 通过 |
| 教师端 | `npm run build` | 通过，有大包体积警告 |
| 教师端 | `npm run electron:smoke` | 通过 |
| 学生端 | `flutter analyze` | 通过 |
| 学生端 | `flutter test` | 通过 |
| 学生端第三方翻页包 | `flutter test` | 通过 |
| 学生端 | `flutter build web --release` | 通过 |
| 学生端 | `flutter build windows --release` | 通过 |
| 学生端 | `flutter build apk --release` | 通过 |
| 白板端 | `npm run build` | 通过，有大包体积警告和非 module script 提示 |

已知环境风险：

- C 盘剩余空间过低会影响 Flutter 和 Pub 缓存。
- JDK 25 会导致 Android Gradle/Kotlin 构建解析版本失败，使用 JDK 21。
- 学生端 release 构建在中文路径下可能失败，必要时使用英文路径联接。
- Docker Desktop 最终状态查询曾出现无响应；后端 E2E 已通过，但本地容器状态仍应在继续开发前确认。

## 11. 提交与文件策略

### 11.1 文档策略

- 根 `README.md` 是唯一长期文档。
- 不再新增分散的 `.md`、`.docx`、`.doc`、`.pdf` 作为开发说明。
- 需要说明接口、流程、测试方法时，优先更新本 README。
- 需要解释代码局部复杂逻辑时，写在对应代码旁边的简短注释中。
- 外部调研、方案稿、会议纪要等不进入仓库，改走产品/知识库/网盘。

### 11.2 不提交内容

- `node_modules/`
- `.venv/`
- `.dart_tool/`
- `build/`
- `dist/`
- `release/`
- `output/`
- 运行日志、临时缓存、Codex worktree
- 本地 `.env`

### 11.3 提交前检查

```powershell
git status --short
git diff --check
```

建议按影响范围提交，例如：

```text
Consolidate project documentation index
Connect teacher homework flow to backend
Implement student classroom session API
```

## 12. 后续开发优先级

1. 建立三端统一 API client 与错误处理。
2. 接通教师端登录、班级、题库、作业发布。
3. 接通学生端登录、作业列表、作答提交、结果页、错题本。
4. 接通课件保存、白板云空间、白板翻页推送。
5. 接通课堂 WebSocket，让白板端和学生端共享课堂状态。
6. 把白板端 `npm run build` 之外的自动化冒烟检查补起来。
7. 给教师端和白板端做大包拆分，降低构建警告。
8. 把学生端中文路径构建问题固化为脚本或 CI 英文工作目录。
9. 增加后端 pytest 或基于 TestClient 的接口测试，降低只依赖 E2E 脚本的风险。
10. 将大体积素材迁移到 Git LFS 或外部制品存储，只在仓库保留索引和稳定代码。
