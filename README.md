# 步步原型设计

这是步步数字课堂的全量原型与联调仓库，包含后端 API、教师端、学生端、白板端，以及围绕课堂互动、课件、作业、电子课本和白板智能笔沉淀的设计资料。当前仓库已经从单纯原型图归档，进入可运行前后端开发准备阶段。

## 项目定位

本仓库用于承载一套完整的课堂产品链路：

- 教师端：备课、课件导入与编辑、互动配置、作业布置、批阅、讲评、学情分析。
- 学生端：平板学习主页、电子课本、课堂互动、课件查看、课堂笔记、作业与错题本。
- 白板端：大屏授课、悬浮工具、课件播放、电子课本、课堂控制、随堂练与语音/案例讲解。
- 后端：用户、班级、课件、题库、作业、提交、白板课堂会话、WebSocket 实时通信。

后续全量开发应把后端 API 作为跨端契约，把三端前端作为独立应用推进；如果暂时使用 Mock 数据，也要保证字段结构和后端接口语义一致。

## 仓库结构

```text
.
├── backend/                      # FastAPI + PostgreSQL 后端
│   ├── app/                      # API、模型、鉴权、数据种子、WebSocket
│   ├── scripts/                  # 端到端联调脚本
│   ├── docker-compose.yml        # 本地 PostgreSQL
│   └── requirements.txt
├── 教师端/
│   ├── teacher-app/              # React + Vite + Electron 教师端
│   ├── 原型图归档/               # 教师端视觉与交互参考
│   └── output/                   # 生成的教师端概念图/原型输出
├── 学生端/
│   ├── bubu_student/             # Flutter 学生平板应用
│   ├── 学生端原型图/             # 学生端视觉参考
│   ├── 教材PDF/                  # 教材资料
│   └── scripts/                  # 教材下载/整理脚本
├── 白板端/
│   ├── bubu_whiteboard/          # React + Vite + Electron 白板端
│   ├── output/                   # 白板端原型输出与历史归档
│   └── *.md                      # 白板智能笔、课件播放器、演示方案等设计文档
└── .github/                      # 仓库自动化配置
```

## 当前实现状态

| 模块 | 当前状态 | 关键入口 |
| --- | --- | --- |
| 后端 | 已有基础业务 API、鉴权、种子数据、作业/课堂 E2E 脚本 | `backend/app/main.py` |
| 教师端 | 已有可运行 React/Electron 原型，覆盖课件、作业、题库、学情等页面 | `教师端/teacher-app/src/App.jsx` |
| 学生端 | 已有 Flutter 平板壳、主页、学习、电子课本、课件、课堂互动、笔记、作业/错题本等页面 | `学生端/bubu_student/lib/main.dart` |
| 白板端 | 已有大屏复刻态、悬浮球/条、白板运行时、课件/课本/课堂控制/随堂练视图 | `白板端/bubu_whiteboard/src/App.jsx` |
| 设计资料 | 已归档三端原型图、课堂互动概念图、白板智能笔方案、教材资料 | `教师端/原型图归档/`、`学生端/学生端原型图/`、`白板端/output/` |

## 技术栈

- 后端：FastAPI、SQLAlchemy、PostgreSQL、JWT、WebSocket。
- 教师端：React 18、Vite、React Router、Tailwind CSS、Electron、lucide-react、PPT/PDF 导入相关库。
- 学生端：Flutter、Material 3、横屏平板外框、Web/Windows/Android 预览能力。
- 白板端：React 18、Vite、Electron、白板运行时、悬浮组件、教材资源渲染。

## 本地环境

建议准备：

- Node.js 20+
- Python 3.11+
- Docker Desktop
- Flutter SDK，Dart 版本需满足 `学生端/bubu_student/pubspec.yaml` 中的约束
- Git

## 启动后端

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

默认 API 地址：

```text
http://127.0.0.1:3000
```

主要命名空间：

- `/api/v1/*`：教师端/学生端核心业务。
- `/api/whiteboard/*`：白板端课堂控制与互动。
- `/ws/v1/sessions/{session_id}`：课堂会话实时通信。
- `/storage/*`：本地上传文件静态访问。

种子账号：

| 角色 | 账号 | 密码 |
| --- | --- | --- |
| 教师 | `wangsy` | `bubu123` |
| 教师 | `liwq` | `bubu123` |
| 学生 | `stu001` | `bubu123` |
| 学生 | `stu002` | `bubu123` |
| 学生 | `stu003` | `bubu123` |

## 启动教师端

```powershell
cd 教师端\teacher-app
npm install
npm run dev
```

默认访问：

```text
http://127.0.0.1:5173/bubu-prototype-design/#/home
```

常用命令：

```powershell
npm run build
npm run electron
npm run electron:smoke
```

教师端当前重点目录：

- `src/pages/`：主页、课件、作业、题库、批阅、讲评、学情等页面。
- `src/components/`：布局、侧栏、顶部栏、步骤条、题目篮等通用组件。
- `src/data/`：本地 Mock 与作业状态存储。
- `src/lib/importEngine.js`：课件导入逻辑。
- `src/lib/pptxRender/`：PPTX 渲染模型与预览。
- `electron/`：桌面版主进程与预加载脚本。

## 启动学生端

```powershell
cd 学生端\bubu_student
flutter pub get
flutter run -d web-server --web-port 8765
```

默认访问：

```text
http://127.0.0.1:8765
```

也可以运行桌面或平板设备：

```powershell
flutter run -d windows
flutter run -d <device-id>
```

学生端支持通过 URL 参数直达调试页面，例如：

```text
http://127.0.0.1:8765/?page=homework
http://127.0.0.1:8765/?page=courseware-direct
http://127.0.0.1:8765/?page=notes-edit
```

学生端当前重点目录：

- `lib/app/`：应用壳、主题、设计 token。
- `lib/core/`：平板外框、底部导航、状态组件、平台适配。
- `lib/data/`：学习数据、题目/作业模型、后端契约占位。
- `lib/features/`：课堂、课件、主页、作业、笔记、学习、电子课本。
- `assets/images/`：学生端通用图片、教材封面、教材页面。
- `test/`：页面与路由调试测试。

## 启动白板端

```powershell
cd 白板端\bubu_whiteboard
npm install
npm run dev
```

默认访问：

```text
http://127.0.0.1:5180/
```

推荐演示入口：

```text
http://127.0.0.1:5180/?demo=latest&runtime=1
```

指定复刻视图：

```text
http://127.0.0.1:5180/?view=B01
http://127.0.0.1:5180/?view=W01P&runtime=1
```

桌面悬浮层：

```powershell
npm run desktop
```

白板端当前重点目录：

- `src/App.jsx`：复刻态/运行态视图切换入口。
- `src/components/`：悬浮球、侧边条、课堂控制、电子课本、白板、随堂练等视图组件。
- `src/runtime/`：白板运行时容器、选择层、墨迹层、截图层。
- `src/data/`：白板场景模型与运行时数据。
- `src/services/`：白板 Mock API。
- `src/styles/replica.css`：大屏复刻样式。
- `electron/`：桌面悬浮层入口。

## 联调与验证

后端启动并完成种子数据后，可运行：

```powershell
cd backend
python scripts\test_homework_flow.py
python scripts\test_classroom_flow.py
```

前端基础验证：

```powershell
cd 教师端\teacher-app
npm run build

cd ..\..\白板端\bubu_whiteboard
npm run build

cd ..\..\学生端\bubu_student
flutter test
```

当前三端仍有部分页面使用 Mock 数据。接入真实后端时，优先对齐这些位置：

- 教师端 `src/data/` 与作业、课件、题库页面的数据读写。
- 学生端 `lib/data/student_backend_contract.dart` 中列出的学生端接口语义。
- 白板端 `src/services/whiteboardMockApi.js` 与 `/api/whiteboard/*`。
- 课堂实时消息通过 `/ws/v1/sessions/{session_id}` 统一承载。

## 设计与素材口径

- 原型图是视觉还原的首要依据，业务实现应服从当前已沉淀的页面结构与课堂流程。
- `教师端/原型图归档/`、`学生端/学生端原型图/`、`白板端/output/imagegen/` 是视觉参考与生成图归档。
- `学生端/教材PDF/` 和各端教材资源用于电子课本/课件演示。
- `白板端/output/archived_whiteboard_variants/` 保留历史白板实现快照；其中包含大体积素材和归档包，远程托管前应评估是否迁移到 Git LFS 或制品存储。

## 后续开发约定

1. 每个端保持独立应用目录，不在根目录强行引入统一构建工具，除非明确需要跨端共享包。
2. 后端接口变更先更新契约和 E2E 脚本，再改三端调用。
3. 前端临时 Mock 必须保留与真实 API 兼容的字段名、状态名和嵌套结构。
4. 新增页面优先复用现有设计 token、布局组件和交互模式。
5. 不提交本地运行日志、依赖目录、缓存、构建输出和 Codex worktree。
6. 大于常规 Git 托管限制的素材和压缩包，提交前需要确认是否改走 Git LFS 或外部制品链接。

## 提交前检查

```powershell
git status --short
```

建议每次提交至少说明清楚影响范围，例如：

```text
Prepare full-stack development baseline
Implement whiteboard classroom runtime flow
Connect student homework submission API
```
