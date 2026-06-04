// 白板端静态复刻 — mock 数据模型
// 说明：纯静态数据，供 1:1 复刻渲染；字段即接口契约草案，真实数据来源由 Codex 接入。

// 当前授课上下文（顶栏）
export const courseContext = {
  subjectTag: '数学',
  breadcrumb: '八年级（下）· 第8章  一元一次不等式',
  clock: '09:54',
  page: 12,
  total: 45,
}

// 主授课页课件内容（W00B00 / W00C02 共用底图，示例：一元一次不等式）
export const slideContent = {
  exampleTag: '例1',
  title: '解不等式：  2x + 3 > 7',
  steps: ['2x + 3 > 7', '2x > 4', 'x > 2'],
  axisLabel: '数轴表示：',
  axisTicks: [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5],
  axisDotValue: 2,
  solution: 'x > 2',
  thoughtTitle: '思路：',
  thoughts: ['1. 移项；', '2. 合并同类项；', '3. 系数化为 1。'],
}

// 底部白板工具栏（左下）
export const boardTools = [
  { id: 'select', label: '选择', icon: 'MousePointer2', active: true },
  { id: 'shape', label: '图形', icon: 'Shapes' },
  { id: 'text', label: '文本', icon: 'Type' },
  { id: 'eraser', label: '板擦', icon: 'Eraser' },
  { id: 'more', label: '更多', icon: 'Ellipsis' },
]

// 条形组件（W00B00 可拖动胶囊条）顺序与配色
// color = 图标方块底色；teacher 为头像项
// variant: box=彩色方块底 | avatar=圆头像 | plain=无底色图标 | danger=橙胶囊
export const sideStripItems = [
  { id: 'home', label: '主页', icon: 'Home', variant: 'box', color: '#3b82f6' },
  { id: 'cloud', label: '云空间', icon: 'FolderClosed', variant: 'box', color: '#f6a623' },
  { id: 'textbook', label: '电子课本', icon: 'BookOpen', variant: 'box', color: '#34c759' },
  { id: 'classroom', label: '课堂控制', icon: 'MonitorSmartphone', variant: 'box', color: '#4a90e2' },
  { id: 'teacher', label: '张老师', variant: 'avatar', avatarText: '张' },
  { id: 'component', label: '组件', icon: 'Boxes', variant: 'plain', color: '#30c98b' },
  { id: 'board', label: '白板', icon: 'Copy', variant: 'plain', color: '#eef1f6' },
  { id: 'split', label: '分屏', icon: 'LayoutGrid', variant: 'plain', color: '#eef1f6' },
  { id: 'more', label: '更多', icon: 'Ellipsis', variant: 'plain', color: '#eef1f6' },
  { id: 'dismiss', label: '下课', icon: 'Power', variant: 'danger' },
]

// W00B01 主页（Windows 桌面 / 课前检查）
export const homeData = {
  clock: '08:30',
  date: '5月28日 星期三',
  rightClock: '10:30',
  teacher: '张老师',
  courseTitle: '数学 · 8.2 一元一次不等式（第1课时）',
  topStatus: [
    { icon: 'Users', label: '五线 32/35' },
    { icon: 'Wifi', label: '网络良好' },
    { icon: 'Mic', label: '麦克风正常' },
    { icon: 'MonitorUp', label: '投屏可用' },
  ],
  precheck: [
    { icon: 'UsersRound', title: '当前班级', main: '五年级（3）班', sub: '学生人数：35人' },
    { icon: 'BookOpen', title: '当前课节', main: '数学 · 8.2 一元一次不等式', sub: '（第 1 课时）' },
    { icon: 'Clock', title: '下一节课', main: '语文 · 10:50', sub: '' },
  ],
  connection: { selected: '32 / 35', total: 35, online: 32, weak: 1, offline: 2, abnormal: 2, abnormalDetail: ['网络断开：1人', '麦克风故障：1人'] },
  statusCards: [
    { id: 'net', icon: 'Wifi', title: '网络', value: '良好', sub: '延迟 18ms', tone: 'green' },
    { id: 'mic', icon: 'Mic', title: '麦克风', value: '正常', sub: '设备正常', tone: 'green' },
    { id: 'cast', icon: 'MonitorUp', title: '投屏状态', value: '备用', sub: '1 台设备已投屏', tone: 'blue' },
  ],
  teacherNotice: { title: '教师课前发布', text: '已加载 8.2 一元一次不等式课件，请保持安静。', time: '08:25 张老师' },
}

// W00B02 云空间（参考教师端课件列表，白板端只读）
export const cloudSpaceData = {
  storage: { used: '6.12GB', total: '20GB', percent: 30, courseFiles: '4.82 GB', resFiles: '1.30 GB' },
  filters: [
    { label: '学科', value: '数学' },
    { label: '年级', value: '初二' },
    { label: '教材版本', value: '人教版' },
    { label: '课时', value: '全部' },
  ],
  courses: [
    { title: '8.2 一元一次不等式', meta: '数学 · 初二 · 共 18 页', updated: '2026-05-15 14:32', tone: 'blue' },
    { title: '7.3 平面直角坐标系', meta: '数学 · 初二 · 共 22 页', updated: '2026-05-14 16:20', tone: 'green' },
    { title: '期中复习课', meta: '数学 · 初二 · 共 28 页', updated: '2026-05-07 11:05', tone: 'orange' },
    { title: '概率初步复习', meta: '数学 · 初二 · 共 14 页', updated: '2026-05-10 09:45', tone: 'pink' },
    { title: '作业讲评：二次根式练习', meta: '数学 · 初二 · 共 8 页', updated: '2026-05-18 17:30', tone: 'purple', isHomework: true },
    { title: '7.1 整式的乘除', meta: '数学 · 初二 · 共 16 页', updated: '2026-05-12 10:15', tone: 'cyan' },
  ],
}

// W00B04 课堂控制（深色弹窗：投屏与同步）
export const classControlData = {
  requests: [
    { name: '张三', cls: '五年级（3）班' },
    { name: '李四', cls: '五年级（3）班' },
    { name: '王五', cls: '五年级（3）班' },
  ],
  boardCast: { watch: '38 / 42', note: '学生端只能观看' },
  syncBtns: ['全班锁屏', '解除锁屏', '同步学生页', '提醒未连接'],
  receipt: { read: 36, unread: 6 },
  castStatus: { time: '07:32', note: '断线后提示重新发起' },
}

// W00B05 登录头像（深色弹窗：切换教师账号）
export const teacherAccountData = {
  current: { name: '张老师', info: '数学 · 五年级（3）班', lesson: '当前授课：第 2 节 · 8.2 一元一次不等式' },
  others: [
    { name: '王老师', subject: '语文' },
    { name: '刘老师', subject: '英语' },
  ],
}

// W00B07 组件（课堂组件占位，深色弹窗）
export const classComponents = [
  { id: 'timer', label: '计时器', icon: 'Timer', color: '#f0a020' },
  { id: 'pick', label: '随机点名', icon: 'UserRoundSearch', color: '#4a90e2' },
  { id: 'spot', label: '聚光灯', icon: 'Lightbulb', color: '#9b6ef0' },
  { id: 'mask', label: '遮罩揭晓', icon: 'EyeOff', color: '#28c0c8' },
  { id: 'group', label: '小组抽签', icon: 'Users', color: '#34c759' },
  { id: 'vote', label: '课堂投票', icon: 'BarChart3', color: '#4a90e2', sub: '也可从课堂控制进入' },
]

// W00B10 下课（收口确认对话框）
export const dismissSteps = [
  { icon: 'Save', label: '保存板书', status: '待执行' },
  { icon: 'MonitorX', label: '停止投屏', status: '待执行' },
  { icon: 'Lock', label: '断开学生投白板权限', status: '待执行' },
  { icon: 'RefreshCw', label: '同步课堂记录', status: '待执行' },
  { icon: 'AlertTriangle', label: '检查未保存内容', status: '有未保存', warn: true },
  { icon: 'Home', label: '返回主页', status: '最后一步', muted: true },
]

// AI 悬浮球一环（点球后展开的 7 个功能点 + 中心 AI）
// 飞书：笔/板擦/截屏/更多/学科工具/撤销/选择
// angle：以 12 点为 0°、顺时针的扇区角度（对齐 W00A01 整盘布局：上排选择/笔，水平撤销/板擦，下排学科工具/更多/截屏）
// 七等分（360/7≈51.4286°）：更多正下方 180°，其余依次。item 居中于各扇区，
// 与 .wb-radial-disc::before 分界线（item±25.714°）和蓝色高亮扇区严格对齐。
export const ballRingItems = [
  { id: 'pen', label: '笔', icon: 'Pencil', angle: 25.714 },
  { id: 'eraser', label: '板擦', icon: 'Eraser', angle: 77.143 },
  { id: 'capture', label: '截屏', icon: 'Scissors', angle: 128.571 },
  { id: 'more', label: '更多', icon: 'Ellipsis', angle: 180 },
  { id: 'subject', label: '学科工具', icon: 'FlaskConical', angle: 231.429 },
  { id: 'undo', label: '撤销', icon: 'Undo2', angle: 282.857 },
  { id: 'select', label: '选择', icon: 'MousePointer2', angle: 334.286 },
]

// W00A01 笔展开·二环（笔类型）angle：12点0°顺时针，沿笔扇区右侧外缘呈弧
export const ballPenTypes = [
  { id: 'hard', label: '硬笔', icon: 'Pencil', tone: '#3a7df0' },
  { id: 'fluor', label: '荧光笔', icon: 'Highlighter', tone: '#3ec96b' },
  { id: 'brush', label: '毛笔', icon: 'Paintbrush', tone: '#e0533c' },
  { id: 'shape', label: '图形笔', icon: 'PenTool', tone: '#7a4df2' },
  { id: 'laser', label: '激光笔', icon: 'PenTool', tone: '#ff4d4d' },
]
// W00A01 笔展开·三环（颜色 + 粗细）
export const ballPenColors = [
  { id: 'red', tone: '#ff4d4d' },
  { id: 'blue', tone: '#3a7df0', active: true },
  { id: 'yellow', tone: '#ffc233' },
  { id: 'green', tone: '#35c46b' },
  { id: 'black', tone: '#141821' },
  { id: 'custom', tone: 'custom' },
  { id: 'picker', tone: 'picker' },
  { id: 'palette', tone: 'palette' },
]
export const ballStrokes = [
  { id: 's1', w: 2, angle: 103 },
  { id: 's2', w: 4, angle: 116, active: true },
  { id: 's3', w: 7, angle: 129 },
]

export const ballEraserModes = [
  { id: 'whole', label: '整笔擦', icon: 'Eraser', angle: 48 },
  { id: 'local', label: '局部擦', icon: 'Eraser', angle: 66, active: true },
  { id: 'upper', label: '仅擦批注层', icon: 'MousePointer2', angle: 84 },
  { id: 'box', label: '框选清除', icon: 'Scissors', angle: 102 },
  { id: 'color', label: '按颜色擦除', icon: 'Highlighter', angle: 120 },
  { id: 'clear', label: '清空当前页', icon: 'Undo2', angle: 138, danger: true },
]

export const ballCaptureModes = [
  { id: 'area', label: '选择区域', icon: 'Scissors', angle: 128, active: true },
  { id: 'screen', label: '截取全屏', icon: 'MousePointer2', angle: 152 },
]

export const ballSelectModes = [
  { id: 'smart', label: '智能补齐', icon: 'FlaskConical', active: true },
  { id: 'free', label: '自由选择', icon: 'PenTool' },
  { id: 'rect', label: '矩形选择', icon: 'MousePointer2' },
]

// A06 更多·二环（从更多 180° 向盘右扇出，按锚点中心≈110°；设置为激活项落中心射线）
export const ballMoreModes = [
  { id: 'voice', label: '语音助手', icon: 'Mic', tone: '#7a4df2' },
  { id: 'settings', label: '设置', icon: 'Settings', tone: '#2f6bff', active: true },
  { id: 'roll', label: '随机点名', icon: 'MessageCircle', tone: '#f59e0b' },
]
// A06 更多·三环（从设置再向外扇出）
export const ballMoreSub = [
  { id: 'layout', label: '布局', icon: 'LayoutGrid', tone: '#2f6bff' },
  { id: 'resize', label: '调整大小', icon: 'MousePointer2', tone: '#35c46b' },
  { id: 'reset', label: '重置', icon: 'RotateCcw', tone: '#ff4d4d' },
]

// W00A04 学科工具展开·二环（学科切换弧，盘左下，同心 R≈203）
export const ballSubjects = [
  { id: 'kexue', label: '科学', icon: 'FlaskConical', tone: '#7a4df2', angle: 178 },
  { id: 'yingyu', label: '英语', icon: 'Languages', tone: '#35c46b', angle: 198 },
  { id: 'shuxue', label: '数学', icon: 'Calculator', tone: '#2f6bff', angle: 218, active: true },
  { id: 'yuwen', label: '语文', icon: 'BookText', tone: '#f59e0b', angle: 238 },
]

// W00A04 学科工具窗：点二环学科后弹出的深色工具窗（每学科 8 宫格，功能为演示占位）
// 对齐产品文字稿 10.9 学科工具方向；tools = [显示名, lucide 图标名]
export const subjectToolSets = {
  shuxue: {
    label: '数学',
    tools: [
      ['数轴', 'Ruler'], ['方格纸', 'Grid3x3'], ['分数条', 'Columns3'], ['单位换算', 'ArrowRightLeft'],
      ['角度标注', 'Triangle'], ['对称轴', 'FlipHorizontal2'], ['平移旋转', 'RotateCw'], ['同类型题', 'FileText'],
    ],
  },
  yuwen: {
    label: '语文',
    tools: [
      ['拼音', 'Type'], ['笔顺', 'PenLine'], ['词卡', 'BookText'], ['组词', 'Languages'],
      ['造句', 'MessageCircle'], ['古诗', 'Quote'], ['默写', 'SpellCheck'], ['同类型题', 'FileText'],
    ],
  },
  yingyu: {
    label: '英语',
    tools: [
      ['听写', 'Mic'], ['音标', 'Type'], ['词典', 'BookOpen'], ['时态', 'Clock'],
      ['例句', 'MessageCircle'], ['朗读', 'Volume2'], ['对话', 'Languages'], ['同类型题', 'FileText'],
    ],
  },
  kexue: {
    label: '科学',
    tools: [
      ['几何画板', 'Triangle'], ['物理实验', 'Magnet'], ['化学模型', 'Atom'], ['元素周期', 'Beaker'],
      ['电路图', 'Zap'], ['受力分析', 'ArrowRightLeft'], ['显微观察', 'Microscope'], ['同类型题', 'FileText'],
    ],
  },
}

// W00B03 电子课本（浅色弹窗：书架 + 阅读器，参考学生端）
export const textbookData = {
  classInfo: '五年级（3）班 · 人教版',
  tabs: [
    { label: '全部', n: 8 }, { label: '语文', n: 1 }, { label: '数学', n: 1 }, { label: '英语', n: 1 },
    { label: '道德与法治', n: 1 }, { label: '科学', n: 1 }, { label: '美术', n: 1 }, { label: '音乐', n: 1 },
  ],
  books: [
    { subject: '语文', press: '统编版 · 五年级上册', read: '已读入 第 28 页', tone: 'red', cover: new URL('../assets/textbook_covers/g5_up_yuwen.jpg', import.meta.url).href },
    { subject: '数学', press: '人教版 · 五年级上册', read: '最近阅读 第 45 页', tone: 'blue', active: true, cover: new URL('../assets/textbook_covers/g5_up_shuxue.jpg', import.meta.url).href },
    { subject: '英语', press: 'PEP · 五年级上册', read: '已读入 第 30 页', tone: 'purple', cover: new URL('../assets/textbook_covers/g5_up_yingyu_pep.jpg', import.meta.url).href },
    { subject: '道德与法治', press: '统编版 · 五年级上册', read: '已读入 第 86 页', tone: 'orange', cover: new URL('../assets/textbook_covers/g5_up_daode.jpg', import.meta.url).href },
    { subject: '科学', press: '教科版 · 五年级上册', read: '已读入 第 72 页', tone: 'green', cover: new URL('../assets/textbook_covers/g5_up_kexue.jpg', import.meta.url).href },
    { subject: '美术', press: '人美版 · 五年级上册', read: '已读入 第 60 页', tone: 'pink', cover: new URL('../assets/textbook_covers/g5_up_meishu.jpg', import.meta.url).href },
    { subject: '音乐', press: '人音版 · 五年级上册', read: '已读入 第 48 页', tone: 'cyan', cover: new URL('../assets/textbook_covers/g5_up_yinyue_jianpu.jpg', import.meta.url).href },
    { subject: '学生读本', press: '思政专题 · 全套学生读本', read: '已读入 第 12 页', tone: 'teal', cover: new URL('../assets/textbook_covers/g5_up_xjp.jpg', import.meta.url).href },
  ],
  readerChapter: '第8章 一元一次不等式  ＞  8.2 一元一次不等式',
  readerControls: [
    { label: '同步学生页', active: true }, { label: '批注同步' }, { label: '强制跟随' }, { label: '自由浏览' },
  ],
  footer: { recent: '数学（人教版）五年级上册 · 第 45 页', sync: '学生端 38 / 42 已同步', readonly: '课本底层只读，老师操作上层批注' },
}

// W00B08 分屏（全屏四窗格布局编辑态）
export const splitData = {
  topbar: { time: '09:54', status: '授课中', title: '8.2 一元一次不等式（第1课时）', mode: '分屏编辑模式' },
  students: [
    { no: '01', name: '李明' }, { no: '02', name: '王芳' }, { no: '03', name: '张伟' }, { no: '04', name: '赵云' },
  ],
  controls: [
    { label: '自由布局', icon: 'LayoutGrid', active: true },
    { label: '吸附开启', icon: 'Magnet', toggle: true },
    { label: '防误触开启', icon: 'ShieldCheck', toggle: true },
    { label: '交换位置', icon: 'ArrowLeftRight', sub: '交换位置' },
    { label: '替换内容', icon: 'Replace', sub: '替换当前窗口' },
    { label: '锁定布局', icon: 'Lock', sub: '防误操作' },
    { label: '完成', icon: 'Check', primary: true, sub: '保存布局' },
  ],
}
