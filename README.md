# 步步原型设计规范与索引

更新时间：2026-06-08

本仓库是步步数字课堂的全量前后端开发仓库，包含后端 API、教师端、学生端、白板端和课堂实时通信。根目录 `README.md` 是唯一文档入口；其它分散 Markdown、Word、PDF 不作为仓库文档来源。

README 的作用是记录规范、接口、路径和验证基线，不作为逐步开发任务清单。

## 1. 系统范围

| 模块 | 技术栈 | 职责 | 入口 |
| --- | --- | --- | --- |
| 后端 | FastAPI、SQLAlchemy、PostgreSQL、JWT、WebSocket | 用户、班级、题库、作业、课件、课堂会话、白板互动 | `backend/app/main.py` |
| 教师端 | React 18、Vite、Tailwind CSS、Electron | 教师工作台、课件、题库、作业、批阅、讲评、学情 | `教师端/teacher-app/src/App.jsx` |
| 学生端 | Flutter、Material 3、Web/Windows/Android | 平板主页、课本、课件、课堂互动、笔记、作业、错题本 | `学生端/bubu_student/lib/main.dart` |
| 白板端 | React 18、Vite、Electron | 大屏授课、悬浮工具、白板运行时、课堂控制、随堂练 | `白板端/bubu_whiteboard/src/App.jsx` |

## 2. 仓库结构索引

```text
.
├── README.md
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── security.py
│   │   ├── seed.py
│   │   ├── seed_questions.py
│   │   ├── routers/
│   │   ├── ws/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── data/
│   ├── scripts/
│   ├── docker-compose.yml
│   └── requirements.txt
├── 教师端/
│   └── teacher-app/
│       ├── src/
│       │   ├── pages/
│       │   ├── components/
│       │   ├── data/
│       │   ├── lib/
│       │   └── types/
│       ├── electron/
│       ├── package.json
│       └── vite.config.js
├── 学生端/
│   ├── bubu_student/
│   │   ├── lib/
│   │   │   ├── app/
│   │   │   ├── core/
│   │   │   ├── data/
│   │   │   └── features/
│   │   ├── assets/images/
│   │   ├── test/
│   │   ├── tool/
│   │   ├── tools/
│   │   ├── third_party/turnable_page/
│   │   ├── android/
│   │   ├── web/
│   │   ├── windows/
│   │   └── pubspec.yaml
│   ├── scripts/
│   ├── 学生端原型图/
│   └── 教材PDF/
├── 白板端/
│   └── bubu_whiteboard/
│       ├── src/
│       │   ├── components/
│       │   ├── runtime/
│       │   ├── data/
│       │   ├── services/
│       │   ├── contracts/
│       │   ├── hooks/
│       │   └── styles/
│       ├── electron/
│       ├── server/
│       ├── package.json
│       └── vite.config.js
└── .github/workflows/
```

## 3. 运行模式规范

| 项 | 规范 |
| --- | --- |
| 业务数据来源 | 业务数据以后端 API 和 PostgreSQL 为准。需要演示数据时写入数据库或种子脚本，不以新增前端 Mock 作为业务来源。 |
| Mock 文件口径 | 仓库中现存 `mock`、`Mock`、`whiteboardMockApi` 等文件属于历史原型或过渡实现，不作为长期业务契约。 |
| 前端请求 | 教师端、学生端、白板端统一按 API 模式组织业务读写。 |
| 后端技术栈 | 后端使用 FastAPI + Python + PostgreSQL。 |
| 白板端用户 | 白板端使用教师身份登录；学生身份不进入白板端。 |
| 云空间 | 数据域按用户私有云空间建模：每个老师、学生都有私有资源域。当前后端白板云空间接口映射到教师课件资源，尚无独立 `cloud_space` 表。 |
| PPT/课件发送 | 教师发送 PPT/课件按班级维度发送，对应课件 `class_id`、课堂会话 `class_id` 和当前页状态。 |

## 4. 后端启动索引

```powershell
cd backend
docker compose up -d
pip install -r requirements.txt
python -m app.seed
python -m app.seed_questions
uvicorn app.main:app --host 127.0.0.1 --port 3000
```

可选本地虚拟环境：

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

默认后端地址：

```text
http://127.0.0.1:3000
```

## 5. 后端 API 契约索引

### 5.1 Base URL

| 范围 | Base |
| --- | --- |
| 核心业务 API | `http://127.0.0.1:3000/api/v1` |
| 白板业务 API | `http://127.0.0.1:3000/api/whiteboard` |
| WebSocket | `ws://127.0.0.1:3000/ws/v1/sessions/{sessionId}` |

注意：白板 API 不挂在 `/api/v1` 下，而是挂在 `/api/whiteboard` 下。

### 5.2 Auth 与用户

| 方法 | 路径 | 说明 | 文件 |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | 注册教师或学生 | `backend/app/routers/auth.py` |
| `POST` | `/auth/login` | `{ account, password, deviceType: teacher|student }` | `backend/app/routers/auth.py` |
| `GET` | `/me` | 当前用户资料 | `backend/app/routers/users.py` |
| `GET` | `/me/classes` | 当前教师任教班级 | `backend/app/routers/users.py` |

### 5.3 Questions，教师侧

| 方法 | 路径 | 说明 | 文件 |
| --- | --- | --- | --- |
| `GET` | `/questions` | 题库列表，支持筛选 | `backend/app/routers/questions.py` |
| `GET` | `/questions/{id}` | 题目详情 | `backend/app/routers/questions.py` |

### 5.4 Homework，教师侧

| 方法 | 路径 | 说明 | 文件 |
| --- | --- | --- | --- |
| `GET` | `/homeworks?status=draft|published_reviewing|review_pending` | 作业列表 | `backend/app/routers/homeworks.py` |
| `POST` | `/homeworks` | 创建草稿 | `backend/app/routers/homeworks.py` |
| `GET` | `/homeworks/{id}` | 作业详情 | `backend/app/routers/homeworks.py` |
| `PATCH` | `/homeworks/{id}` | 更新作业 | `backend/app/routers/homeworks.py` |
| `PUT` | `/homeworks/{id}/questions?mode=replace` | 设置题目 | `backend/app/routers/homeworks.py` |
| `POST` | `/homeworks/{id}/publish` | 发布作业 | `backend/app/routers/homeworks.py` |
| `DELETE` | `/homeworks/{id}` | 删除草稿 | `backend/app/routers/homeworks.py` |
| `GET` | `/homeworks/{id}/submissions` | 提交列表 | `backend/app/routers/homeworks.py` |
| `POST` | `/homeworks/{id}/reviews/batch-auto` | 批量自动批改 | `backend/app/routers/homeworks.py` |
| `GET` | `/homeworks/{id}/error-analysis` | 错因分析 | `backend/app/routers/homeworks.py` |

### 5.5 Homework，学生侧

| 方法 | 路径 | 说明 | 文件 |
| --- | --- | --- | --- |
| `GET` | `/student/homework` | 学生作业列表 | `backend/app/routers/student.py` |
| `GET` | `/student/homework/{id}` | 作业详情 | `backend/app/routers/student.py` |
| `POST` | `/student/homework/submit` | 提交作业 | `backend/app/routers/student.py` |
| `GET` | `/student/homework/{id}/result` | 作业结果 | `backend/app/routers/student.py` |
| `GET` | `/student/wrong-book` | 错题本 | `backend/app/routers/student.py` |

### 5.6 Courseware

| 方法 | 路径 | 说明 | 文件 |
| --- | --- | --- | --- |
| `GET` | `/coursewares` | 教师课件列表 | `backend/app/routers/coursewares.py` |
| `POST` | `/coursewares` | 保存 deck JSON | `backend/app/routers/coursewares.py` |
| `GET` | `/coursewares/{id}` | 教师课件详情 | `backend/app/routers/coursewares.py` |
| `PATCH` | `/coursewares/{id}` | 更新课件 | `backend/app/routers/coursewares.py` |
| `POST` | `/coursewares/import/upload` | 上传导入课件 | `backend/app/routers/coursewares.py` |
| `GET` | `/student/courseware` | 学生可见课件列表 | `backend/app/routers/student.py` |
| `GET` | `/student/courseware/current` | 学生当前课堂课件 | `backend/app/routers/student.py` |
| `GET` | `/student/courseware/{id}` | 学生课件详情 | `backend/app/routers/student.py` |

### 5.7 Whiteboard，教师 JWT

以下路径均以 `http://127.0.0.1:3000/api/whiteboard` 为 Base。

| 方法 | 路径 | 说明 | 文件 |
| --- | --- | --- | --- |
| `POST` | `/teachers/login` | 白板端教师登录，委托教师账号登录 | `backend/app/routers/whiteboard.py` |
| `GET` | `/cloud/resources` | 教师云空间课件资源，当前接口要求 `teacherId` query | `backend/app/routers/whiteboard.py` |
| `GET` | `/sessions/current` | 获取或创建当前活跃课堂 | `backend/app/routers/whiteboard.py` |
| `GET` | `/sessions/current/students` | 当前课堂学生在线状态 | `backend/app/routers/whiteboard.py` |
| `GET` | `/courseware/{id}` | 白板端读取课件 | `backend/app/routers/whiteboard.py` |
| `POST` | `/courseware/{id}/page` | 推送课件页码，广播 `page_changed` | `backend/app/routers/whiteboard.py` |
| `POST` | `/practices/live/push` | 对当前活跃课堂推送随堂练 | `backend/app/routers/whiteboard.py` |
| `POST` | `/practices/{sessionId}/push` | 推送随堂练；当前实现仍取教师活跃课堂 | `backend/app/routers/whiteboard.py` |
| `GET` | `/practices/{sessionId}/progress` | 查询随堂练提交进度（含逐生明细、正确率） | `backend/app/routers/whiteboard.py` |
| `POST` | `/practices/{sessionId}/review` | 教师人工评阅改判，体 `{ studentId, isCorrect?, score? }` | `backend/app/routers/whiteboard.py` |
| `POST` | `/practices/{sessionId}/lecture` | 进入讲解阶段并广播典型案例，体 `{ studentId?, phase }` | `backend/app/routers/whiteboard.py` |

### 5.8 Class session 与提交批阅

| 方法 | 路径 | 说明 | 文件 |
| --- | --- | --- | --- |
| `POST` | `/class-sessions/start` | 启动课堂会话 | `backend/app/routers/class_sessions.py` |
| `GET` | `/class-sessions/active` | 查询活跃课堂 | `backend/app/routers/class_sessions.py` |
| `GET` | `/submissions/{submission_id}/review` | 获取提交批阅详情 | `backend/app/routers/submissions.py` |
| `POST` | `/submissions/{submission_id}/grade` | 手动评分 | `backend/app/routers/submissions.py` |

### 5.9 WebSocket

```text
/ws/v1/sessions/{sessionId}?token=...&clientId=...
```

| 事件 | 方向 | 说明 |
| --- | --- | --- |
| `page_changed` | 服务端广播 | 白板端切换课件页后广播 |
| `practice_push` | 服务端广播 | 白板端推送随堂练后广播 |
| `pong` | 服务端返回 | 客户端发送文本 `ping` 后返回 |
| `practice_submission_graded` | 服务端广播 | 学生随堂练作答被 AI/人工批阅后广播；白板看板据此实时刷新 |
| `practice_lecture` | 服务端广播 | 教师进入讲解阶段广播，可携带典型案例 `case` |

`token` 可选；传入时后端解码 JWT，并使用 `role:sub` 作为连接标识。无 token 时使用 `clientId` 或 `anonymous`。

## 6. 数据库与数据域索引

数据库：PostgreSQL，开发环境通过 `backend/docker-compose.yml` 启动。

当前后端启动时通过 `Base.metadata.create_all(bind=engine)` 创建表；仓库目前没有独立迁移目录。

| 表/实体 | 用途 | 文件 |
| --- | --- | --- |
| `schools` | 学校 | `backend/app/models/entities.py` |
| `users` | 教师、学生账号 | `backend/app/models/entities.py` |
| `classes` | 班级 | `backend/app/models/entities.py` |
| `teacher_class_subjects` | 教师任教班级和学科 | `backend/app/models/entities.py` |
| `student_enrollments` | 学生入班关系 | `backend/app/models/entities.py` |
| `questions` | 题库 | `backend/app/models/entities.py` |
| `homeworks` | 作业 | `backend/app/models/entities.py` |
| `homework_questions` | 作业题目 | `backend/app/models/entities.py` |
| `homework_submissions` | 作业提交 | `backend/app/models/entities.py` |
| `submission_answers` | 作答明细 | `backend/app/models/entities.py` |
| `wrong_book_items` | 错题本 | `backend/app/models/entities.py` |
| `coursewares` | 课件主表，含教师、班级、deck JSON | `backend/app/models/entities.py` |
| `courseware_pages` | 课件页 | `backend/app/models/entities.py` |
| `courseware_media` | 课件媒体 | `backend/app/models/entities.py` |
| `class_sessions` | 课堂会话 | `backend/app/models/entities.py` |
| `practice_sessions` | 随堂练会话 | `backend/app/models/entities.py` |
| `practice_submissions` | 随堂练提交 | `backend/app/models/entities.py` |

种子入口：

```powershell
cd backend
python -m app.seed
python -m app.seed_questions
```

种子账号：

| 角色 | 账号 | 密码 |
| --- | --- | --- |
| 教师 | `wangsy` | `bubu123` |
| 教师 | `liwq` | `bubu123` |
| 学生 | `stu001` | `bubu123` |
| 学生 | `stu002` | `bubu123` |
| 学生 | `stu003` | `bubu123` |

## 7. 教师端索引与规范

### 7.1 路由与部署

| 项 | 现状/规范 | 文件 |
| --- | --- | --- |
| 路由模式 | 使用 `HashRouter`，路径形态为 `#/home` | `教师端/teacher-app/src/main.jsx` |
| Vite base | Web 模式为 `/bubu-prototype-design/`；Electron 模式为 `./` | `教师端/teacher-app/vite.config.js` |
| GitHub Pages 子路径 | 静态资源路径受 Vite base 影响 | `教师端/teacher-app/vite.config.js` |
| 401 跳转 | 路由跳转目标应兼容 Hash 模式，例如 `#/login` | 教师端 API 层规范 |

### 7.2 API 层命名规范

| 规范项 | 路径/键名 |
| --- | --- |
| 统一 HTTP client | `教师端/teacher-app/src/lib/api.js` |
| JWT 存储 | 真后端客户端使用 `localStorage['bubu:teacher-token']`（定义于 `src/lib/api.js`，`src/lib/auth.jsx` 复用其 `getToken/setToken`） |
| 作业业务封装 | `教师端/teacher-app/src/lib/homeworkApi.js` |
| 课件业务封装 | `教师端/teacher-app/src/lib/coursewareApi.js` |
| 题库业务封装 | `教师端/teacher-app/src/lib/questionBankApi.js` |
| 鉴权上下文 | `AuthContext` |
| 路由保护 | `RequireAuth` 包裹 Layout 路由 |

当前仓库已确认 `HashRouter` 和 Vite base；上述 API 封装文件名属于接口层规范命名，当前检出代码中尚未全部存在。

### 7.3 当前代码入口

| 路径 | 用途 |
| --- | --- |
| `src/App.jsx` | 路由表 |
| `src/pages/Home.jsx` | 教师首页 |
| `src/pages/Courseware.jsx` | 课件入口 |
| `src/pages/CoursewareImport.jsx` | 课件导入 |
| `src/pages/CoursewareEditor.jsx` | 课件编辑 |
| `src/pages/Homework*.jsx` | 作业相关页面 |
| `src/pages/HomeworkSelect.jsx` | 作业选题 |
| `src/pages/HomeworkReview.jsx` | 作业批阅 |
| `src/pages/QuestionBank.jsx` | 题库 |
| `src/pages/Analytics.jsx` | 学情分析 |
| `src/pages/ErrorAnalysis.jsx` | 错因分析 |
| `src/pages/LectureGen.jsx` | 讲评生成 |
| `src/lib/importEngine.js` | 课件导入引擎 |
| `src/lib/pptxRender/` | PPTX 渲染 |
| `electron/main.js` | Electron 主进程 |
| `electron/preload.cjs` | 桌面桥接 |

### 7.4 命令索引

```powershell
cd 教师端\teacher-app
npm install
npm run dev
npm run build
npm run electron:smoke
```

## 8. 学生端索引与规范

学生端是 Flutter 应用，不是 React 应用，路径为：

```text
学生端/bubu_student/
```

### 8.1 API 模式规范

| 项 | 路径/说明 |
| --- | --- |
| HTTP 客户端归属 | `学生端/bubu_student/lib/core/api/` |
| 作业数据聚合 | `学生端/bubu_student/lib/data/learning_store.dart` |
| 白板课堂信号 | `学生端/bubu_student/lib/data/whiteboard_signal_bridge.dart` |
| 学生端接口契约占位 | `学生端/bubu_student/lib/data/student_backend_contract.dart` |
| 学生课件 API | `/api/v1/student/courseware/*` |
| 作业结果 | 使用后端 `/student/homework/{id}/result` 数据结构 |
| 课堂翻页 | 通过 WebSocket `page_changed` 同步 |

当前仓库仍存在 `mock_data.dart`、`mock_quiz_data.dart` 等历史原型数据文件；这些文件不作为 API 模式业务契约。

### 8.2 调试页面索引

学生端支持通过 `?page=` 直达部分页面。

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

### 8.3 代码入口

| 路径 | 用途 |
| --- | --- |
| `lib/main.dart` | 应用入口、调试路由 |
| `lib/app/app_shell.dart` | 应用壳 |
| `lib/app/tokens.dart` | 设计 token |
| `lib/app/theme.dart` | Material 主题 |
| `lib/core/widgets/tablet_frame.dart` | 平板外框 |
| `lib/features/home/` | 首页 |
| `lib/features/study/` | 学习页 |
| `lib/features/textbook/` | 电子课本 |
| `lib/features/courseware/` | 课件 |
| `lib/features/classroom/` | 课堂互动 |
| `lib/features/notes/` | 笔记 |
| `lib/features/homework/` | 作业、结果、错题本 |
| `lib/features/_shared/handwriting/` | 手写画布 |
| `test/` | Flutter 测试 |

### 8.4 命令索引

```powershell
cd 学生端\bubu_student
flutter pub get
flutter run -d web-server --web-port 8765
flutter analyze
flutter test
flutter build web --release
flutter build windows --release
flutter build apk --release
```

Web 开发常见环境点：`8765` 端口若被旧 Flutter 进程占用，需要结束旧进程并硬刷新浏览器。

Android 构建 Java 版本口径：

```powershell
$env:JAVA_HOME = 'C:\Program Files\Eclipse Adoptium\jdk-21.0.8.9-hotspot'
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
```

## 9. 白板端索引与规范

### 9.1 身份与数据

| 项 | 规范 |
| --- | --- |
| 登录身份 | 白板端使用教师表登录 |
| 注册 | 白板端不开放注册入口 |
| 学生访问 | 学生身份不进入白板端 |
| 云空间 | 教师 JWT 下读取教师资源 |
| 课堂发送 | 课件/PPT 按班级发送，依赖当前课堂会话 |

### 9.2 访问入口

| URL | 用途 |
| --- | --- |
| `http://127.0.0.1:5180/` | 默认入口 |
| `http://127.0.0.1:5180/?demo=latest&runtime=1` | 推荐演示入口 |
| `http://127.0.0.1:5180/?view=B01` | 指定复刻视图 |
| `http://127.0.0.1:5180/?view=W01P&runtime=1` | 指定运行态白板视图 |

### 9.3 代码入口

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
| `src/services/whiteboardMockApi.js` | 历史 Mock API 文件，不作为长期契约 |
| `electron/main.cjs` | Electron 主进程 |
| `server/convert-server.mjs` | 转换服务 |

### 9.4 命令索引

```powershell
cd 白板端\bubu_whiteboard
npm install
npm run dev
npm run build
npm run desktop
```

白板端目前没有独立自动化测试脚本；构建基线为 `npm run build`。

## 10. 跨端契约索引

| 契约 | 后端端点 | 相关前端 |
| --- | --- | --- |
| 教师登录 | `POST /api/v1/auth/login` | 教师端、白板端 |
| 学生登录 | `POST /api/v1/auth/login` | 学生端 |
| 教师班级 | `GET /api/v1/me/classes` | 教师端 |
| 学生班级 | `GET /api/v1/student/me` | 学生端 |
| 题库 | `GET /api/v1/questions` | 教师端 |
| 作业创建 | `POST /api/v1/homeworks` | 教师端 |
| 作业发布 | `POST /api/v1/homeworks/{id}/publish` | 教师端 |
| 学生作业列表 | `GET /api/v1/student/homework` | 学生端 |
| 学生提交作业 | `POST /api/v1/student/homework/submit` | 学生端 |
| 作业结果 | `GET /api/v1/student/homework/{id}/result` | 学生端 |
| 课件保存 | `POST /api/v1/coursewares` | 教师端 |
| 学生课件 | `GET /api/v1/student/courseware/*` | 学生端 |
| 白板云空间 | `GET /api/whiteboard/cloud/resources` | 白板端 |
| 当前课堂 | `GET /api/whiteboard/sessions/current` | 白板端 |
| 课堂学生 | `GET /api/whiteboard/sessions/current/students` | 白板端 |
| 白板翻页 | `POST /api/whiteboard/courseware/{id}/page` | 白板端、学生端 WS |
| 随堂练推送 | `POST /api/whiteboard/practices/live/push` | 白板端、学生端 WS |
| 随堂练提交 | `POST /api/v1/student/classroom/practice/submit` | 学生端 |
| 随堂练进度 | `GET /api/whiteboard/practices/{sessionId}/progress` | 白板端 |
| 课堂实时通信 | `/ws/v1/sessions/{sessionId}` | 白板端、学生端 |

## 11. 验证基线

最近一次真后端联调验证（2026-06-08，真实栈 + 真 Gemini）：

| 范围 | 命令/动作 | 结果 |
| --- | --- | --- |
| 后端 | `python scripts\test_classroom_flow.py` | CLASSROOM E2E PASS（`grader=gemini`，10 分 / 正确率 100%，含推送→学生提交→AI 批→看板→人工改判→讲解） |
| 后端 | `python scripts\test_homework_flow.py` | E2E PASS（发布→学生提交→Gemini 批 reviewed→教师看提交→学生结果） |
| 教师端 | `npm run build` | 通过（含 `HomeworkLive.jsx` 真后端作业控制台） |
| 白板端 | `npm run build` | 通过（默认视图 `?view=LIVE` = `LiveCloudView` 真后端） |
| 学生端 | `flutter analyze` | 通过，0 error / 0 warning |
| 学生端 | `flutter build web --no-tree-shake-icons` | 通过（含 `live_classroom_page` / `live_homework_page`，Wasm dry-run 亦通过） |

环境：Flutter 3.41.9 / Dart 3.11.5；`backend/.env` 配置真实 Gemini key（否则自动回退 MockGrader）；Postgres 已在 `:5432`；DB 已 `python -m app.seed`。

历史完整验证结果：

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

环境风险索引：

| 风险 | 说明 |
| --- | --- |
| C 盘空间 | 空间过低会影响 Flutter、Pub、Gradle 临时缓存 |
| JDK 25 | Android Gradle/Kotlin 当前不兼容 JDK 25 版本解析 |
| 中文路径 | 学生端 release 构建可能出现 `app.dill` 路径转码 |
| Docker Desktop | Docker 服务启动不等于 Linux 引擎就绪 |

## 12. 文件与文档策略

| 项 | 规范 |
| --- | --- |
| 文档入口 | 只保留根 `README.md` |
| 分散文档 | 不新增 `.md`、`.docx`、`.doc`、`.pdf` 作为仓库开发说明 |
| 依赖目录 | 不提交 `node_modules/`、`.venv/`、`.dart_tool/` |
| 构建产物 | 不提交 `build/`、`dist/`、`release/`、`output/` |
| 本地文件 | 不提交日志、临时缓存、Codex worktree、本地 `.env` |

提交前检查：

```powershell
git status --short
git diff --check
```

## 13. 实时三闭环联调指南（真后端 + Gemini AI 批阅）

本章是接手人做端到端联调的入口。三大闭环（课件、随堂练、作业）已对接真后端并以真后端为各端默认/主路径；旧 mock 原型态并存仅作设计参考。

### 13.1 AI 批阅服务

| 项 | 说明 |
| --- | --- |
| 可插拔批阅 | `backend/app/services/grading.py`，`GeminiGrader` + `MockGrader` 两种实现 |
| 自动回退 | `backend/.env` 配 `gemini_api_key` 走真 Gemini；否则 `config.py` 的 `ai_grading_enabled=False`，自动回退 `MockGrader` |
| 随堂练批阅 | `backend/app/services/ai_grading.py` 的 `grade_practice_submission`，识别手写图片 + 文字作答 |
| 作业批阅 | `backend/app/services/homework_grading.py`，逐题批改并汇总总分 |
| 媒体上传 | `POST /api/v1/student/media/upload`（multipart `file`，`purpose=practice_answer`），返回 `/storage/...` 路径，再写入提交 `mediaUrls` |

`backend/.env` 关键项（参考 `backend/.env.example`）：

```env
GEMINI_API_KEY=               # 留空则用 MockGrader
GEMINI_MODEL=gemini-3.5-flash
GEMINI_THINKING_LEVEL=high
GEMINI_MEDIA_RESOLUTION=media_resolution_high
GEMINI_BASE_URL=https://generativelanguage.googleapis.com/v1beta
```

### 13.2 随堂练学生侧端点（补充 5.5/5.7）

| 方法 | 路径 | 说明 | 文件 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/student/classroom/session` | 学生查询当前活跃课堂 | `backend/app/routers/student.py` |
| `POST` | `/api/v1/student/classroom/practice/submit` | 提交随堂练作答并触发 AI 批阅，体 `{ practiceSessionId, answers, mediaUrls }` | `backend/app/routers/student.py` |
| `POST` | `/api/v1/student/media/upload` | 上传手写/拍照图片 | `backend/app/routers/student.py` |

### 13.3 三端真后端入口（联调直达）

| 端 | 入口 | 真后端组件/文件 | API 客户端 | Token key |
| --- | --- | --- | --- | --- |
| 教师端 | 登录后侧栏「作业(真后端)」= `#/homework-live` | `src/pages/HomeworkLive.jsx`；课件上传走 `CoursewareEditor.jsx` | `src/lib/api.js`（`src/lib/auth.jsx` 复用） | `bubu:teacher-token` |
| 白板端 | `?view=LIVE`（默认）课件云空间；`?view=LIVEP` 随堂练看板 | `src/components/LiveCloudView.jsx`、`src/components/LivePracticeBoard.jsx` | `src/services/whiteboardApi.js` | `bubu:wb-token` |
| 学生端 | `?page=live` 随堂练；`?page=live-hw` 作业 | `lib/features/classroom/live_classroom_page.dart`、`lib/features/homework/live_homework_page.dart` | `lib/data/api/api_client.dart`、`lib/data/api/session_socket.dart` | 内存态（登录返回） |

### 13.4 联调步骤（端到端）

1. 起后端：按第 4 章起 Postgres、`python -m app.seed`、`uvicorn app.main:app --port 3000`。
2. 后端冒烟：`python scripts\test_classroom_flow.py` 与 `python scripts\test_homework_flow.py`，应分别打印 `CLASSROOM E2E PASS` / `E2E PASS`。
3. 课件闭环：教师端 `CoursewareEditor` 保存课件 → 白板端 `?view=LIVE` 教师登录 → 云空间列表打开课件放映；翻页经 WS `page_changed` 同步到学生端。
4. 随堂练闭环：白板端 `?view=LIVEP` 推送随堂练 → 学生端 `?page=live` 作答提交（手写图 → `/media/upload` → AI 识别）→ 后端 AI 批阅 → 白板看板经 WS `practice_submission_graded` 实时刷新 → 教师可 `review` 改判、`lecture` 进入讲解。
5. 作业闭环：教师端 `#/homework-live` 选题→发布（自动为全班建作答）→ 学生端 `?page=live-hw` 作答提交 → AI 批阅；教师「AI 批阅全部」`reviews/batch-auto`、查看错因分析；学生查看批阅结果。

启动地址（端口非固定，vite 被占用会自增；如需固定在各自 `vite.config.js` 配 `server.port`）：

```powershell
# 后端
cd backend; uvicorn app.main:app --host 127.0.0.1 --port 3000
# 教师端（web base 为 /bubu-prototype-design/）
cd 教师端\teacher-app; npm run dev
# 白板端
cd 白板端\bubu_whiteboard; npm run dev
# 学生端（真机/模拟器需指定后端 IP）
cd 学生端\bubu_student; flutter run --dart-define=API_BASE=http://<本机IP>:3000
```

### 13.5 ⚠️ 需要人工验证 / 继续开发的前端（务必关注）

以下均已通过编译与构建，但**尚未在浏览器/真机对真后端做完整点击联调**，接手人需逐项实测：

| 端/项 | 现状 | 待验证 / 待开发 |
| --- | --- | --- |
| 学生端 `?page=live` 随堂练 | `flutter build web` 通过、`analyze` 0 错 | 真机/浏览器全流程：接收 `practice_push` 实时显示、手写 `capture→/media/upload→AI 识别`、提交后结果展示；`session_socket.dart` 重连/心跳在弱网下需实测 |
| 学生端 `?page=live-hw` 作业 | 同上 | 选择/填空/手写各题型作答、提交、AI 批阅结果回显需真机点测 |
| 教师端 `#/homework-live` | `npm run build` 通过、`listClasses` 路径已修 | 登录后选题/发布/提交看板/「AI 批阅全部」/错因分析需浏览器点测 |
| 白板端 `?view=LIVE` / `?view=LIVEP` | `npm run build` 通过 | 课件放映+翻页 WS 广播、随堂练推送+实时看板+review/lecture 需浏览器点测；WS 房间键=课堂会话 id |
| 学生端 `lib/data/student_backend_contract.dart` | 旧契约占位，路径缺 `/v1`（如 `/api/student/...`） | live 页实际用 `api_client.dart`（路径正确）；若后续复用该契约文件须先校正为 `/api/v1/...` |
| 教师端原 `Homework.jsx` 等 | 仍为 mock 原型态 | 未接后端，真后端并行入口为 `HomeworkLive.jsx`；如需统一须迁移 |
| 白板 `useWhiteboardRuntime.js` | mock 设计复刻态（有意保留） | 非未完成的真后端路径，默认入口已是 `LiveCloudView`；除非要让运行时态也接后端，否则无需改 |

环境/联调风险：`config.py` 的 `cors_origins` 已含 `*`，跨端口可访问；`backend/.env` 不入库，接手人需自备 Gemini key 才能跑真 AI（否则为 MockGrader）。
