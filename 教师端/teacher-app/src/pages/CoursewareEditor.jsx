import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatSize, pickAndParse, readImportedDeck } from '../lib/importEngine'
import PptxSlideRenderer from '../lib/pptxRender/PptxSlideRenderer.jsx'
import ChapterTree, { inChapter } from '../components/ChapterTree.jsx'
import { chapterTree, questions as bankQuestions, diffStyle, TEXTBOOK } from '../data/questionBank.js'
import {
  BookOpen, Minus, Square, X, Undo2, Redo2, Play, Send, Plus,
  Type, Image as ImageIcon, Shapes, Sigma, BarChart3, Table, Sparkles, Music,
  Video, GitBranch, MoreHorizontal, CheckCircle2, Cloud, Maximize2, FileText,
  GripVertical, Clock3, Layers3, FlaskConical, CircleDot,
  Shuffle, Trash2, Copy, MousePointer2, Ruler, Loader2,
  DraftingCompass, Calculator, Move, PanelRight, Save, Database, Search, Check, Settings
} from 'lucide-react'

const uid = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
const cx = (...classes) => classes.filter(Boolean).join(' ')

function bytesToObjectUrl(bytes, mime) {
  if (!bytes) return ''
  const data = bytes instanceof Uint8Array
    ? bytes
    : bytes instanceof ArrayBuffer
      ? new Uint8Array(bytes)
      : Array.isArray(bytes)
        ? new Uint8Array(bytes)
        : bytes.data
          ? new Uint8Array(bytes.data)
          : new Uint8Array(bytes)
  return URL.createObjectURL(new Blob([data], { type: mime }))
}

function mediaMime(ext, mediaType) {
  const value = String(ext || '').toLowerCase()
  if (mediaType === 'image') {
    if (value === 'svg') return 'image/svg+xml'
    if (value === 'webp') return 'image/webp'
    if (value === 'gif') return 'image/gif'
    if (value === 'bmp') return 'image/bmp'
    return value === 'png' ? 'image/png' : 'image/jpeg'
  }
  if (mediaType === 'audio') {
    if (value === 'wav') return 'audio/wav'
    if (value === 'ogg') return 'audio/ogg'
    if (value === 'm4a') return 'audio/mp4'
    if (value === 'aac') return 'audio/aac'
    if (value === 'flac') return 'audio/flac'
    return 'audio/mpeg'
  }
  if (value === 'webm') return 'video/webm'
  if (value === 'mov') return 'video/quicktime'
  if (value === 'avi') return 'video/x-msvideo'
  if (value === 'mkv') return 'video/x-matroska'
  return 'video/mp4'
}

const INTERACTIONS = {
  quiz: {
    label: '随堂练',
    icon: FileText,
    tone: 'emerald',
    desc: '选择 / 判断 / 填空混合，支持题源和分层推送',
    trigger: '翻页触发或教师手动',
    collect: '客观题秒批，主观题保留步骤',
    track: '正确率 / 错误选项 / 步骤卡点',
    layerBody: '本页题目下发到学生端，白板同步显示作答进度和统计结果。'
  },
  pick: {
    label: '抽人回答',
    icon: Shuffle,
    tone: 'amber',
    desc: '随机单人 / 多人，名单高亮，平板进入回答态',
    trigger: '教师手动点击',
    collect: '抽中记录与回答结果回收',
    track: '抽中分布 / 应答正确率',
    layerBody: '抽中后学生平板进入回答态，其他学生端保持旁听。'
  }
}

const CONFIG_FIELDS = {
  quiz: {
    basic: [
      { key: 'source', label: '题目来源', kind: 'single', options: ['老师手动录入', '智能题库', '学科网API', '从课件圈选'], default: '智能题库' },
      { key: 'questionTypes', label: '题型组合', kind: 'multi', options: ['选择题', '判断题', '填空题'], default: ['选择题', '判断题'] },
      { key: 'count', label: '题目数量', kind: 'text', default: '10 题' },
      { key: 'duration', label: '预计时长', kind: 'text', default: '8 分钟' }
    ],
    advanced: [
      { key: 'delivery', label: '分层下发', kind: 'single', options: ['全班同题', '按学情分 3 档', '只发需关注学生'], default: '全班同题' },
      { key: 'afterSubmit', label: '提交后', kind: 'multi', options: ['公布统计', '允许看解析', '收集学情'], default: ['公布统计', '允许看解析', '收集学情'] },
      { key: 'pushMode', label: '推送方式', kind: 'single', options: ['手动点击触发', '翻到本页自动提示', '翻到本页自动下发'], default: '手动点击触发' }
    ]
  },
  pick: {
    basic: [
      { key: 'range', label: '抽取范围', kind: 'single', options: ['全班', '未发言学生', '需关注学生', '自定义名单'], default: '全班' },
      { key: 'count', label: '抽取人数', kind: 'text', default: '1 人，可追加 1 名同伴补充' }
    ],
    advanced: [
      { key: 'push', label: '题目推送', kind: 'multi', options: ['白板显示题目', '抽中学生平板进入回答态', '全班可见'], default: ['白板显示题目', '抽中学生平板进入回答态'] },
      { key: 'protect', label: '保护机制', kind: 'multi', options: ['允许求助同桌', '跳过一次', '老师确认后公布'], default: ['允许求助同桌'] }
    ]
  }
}

const makeInitialConfig = () => Object.fromEntries(
  Object.entries(CONFIG_FIELDS).map(([type, sections]) => {
    const fields = [...sections.basic, ...sections.advanced]
    return [type, Object.fromEntries(fields.map((field) => [field.key, field.default]))]
  })
)

const tagTone = {
  blue: 'bg-blue-50 text-blue-700 border-blue-100',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  amber: 'bg-amber-50 text-amber-700 border-amber-100',
  rose: 'bg-rose-50 text-rose-700 border-rose-100',
  violet: 'bg-violet-50 text-violet-700 border-violet-100',
  slate: 'bg-slate-100 text-slate-700 border-slate-200'
}

const interactionTone = {
  blue: 'bg-blue-50 text-blue-700 border-blue-100',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  amber: 'bg-amber-50 text-amber-700 border-amber-100',
  violet: 'bg-violet-50 text-violet-700 border-violet-100',
  sky: 'bg-sky-50 text-sky-700 border-sky-100',
  rose: 'bg-rose-50 text-rose-700 border-rose-100'
}

const layerDefaults = {
  text: { x: 54, y: 96, w: 240 },
  shape: { x: 322, y: 116, w: 160, h: 94 },
  media: { x: 512, y: 92, w: 190, h: 118 },
  formula: { x: 78, y: 302, w: 260 },
  question: { x: 56, y: 286, w: 640 },
  interaction: { x: 360, y: 326, w: 340, h: 86 },
  quizQuestion: { x: 84, y: 252, w: 468, h: 156 },
  quizPushButton: { x: 586, y: 308, w: 118, h: 48 },
  mind: { x: 262, y: 82, w: 260 }
}

const quizTypes = ['选择题', '主观题']

const makeQuizQuestionDraft = (seed = {}) => ({
  id: seed.id || uid('quiz-question'),
  source: '',
  questionType: seed.questionType || '选择题',
  text: seed.text || '点击右上角“配置题目”录入随堂练题目。',
  imageUrl: seed.imageUrl || '',
  imageName: seed.imageName || '',
  options: seed.options || ['A. x > 2', 'B. x = 2', 'C. x < 2', 'D. 无法判断'],
  answer: seed.answer || 'A',
  analysis: seed.analysis || '',
  score: seed.score || 5,
  countdown: seed.countdown || 60,
  bankQuestionId: seed.bankQuestionId || null
})

const makeQuestionDraftFromBank = (question) => {
  const isChoice = ['选择题', '判断题'].includes(question.type)
  return makeQuizQuestionDraft({
    questionType: isChoice ? '选择题' : '主观题',
    text: [question.stem, ...(question.lines || [])].filter(Boolean).join('\n'),
    options: isChoice ? inferQuestionOptions(question) : [],
    answer: isChoice ? 'A' : '',
    analysis: '',
    score: question.score || 5,
    countdown: Math.max(45, Number(question.minutes || 1) * 30),
    bankQuestionId: question.id
  })
}

function inferQuestionOptions(question) {
  const stem = question.stem || ''
  const optionMatches = stem.match(/[A-D]\.\s*[^A-D]+/g)
  if (optionMatches?.length) return optionMatches.map((item) => item.trim())
  if (question.type === '判断题') return ['A. 正确', 'B. 错误']
  return ['A. 选项一', 'B. 选项二', 'C. 选项三', 'D. 选项四']
}

function isQuizLayer(layer) {
  return layer?.kind === 'quizQuestionBox' || layer?.kind === 'quizPushButton'
}

function layerMatchesBind(layer, type) {
  if (!layer) return false
  if (type === 'quiz') return isQuizLayer(layer) || (layer.kind === 'interaction' && layer.type === 'quiz')
  return layer.kind === 'interaction' && layer.type === type
}

function getLayerQuizQuestion(layer) {
  return layer?.question || makeQuizQuestionDraft({
    text: layer?.body || '点击“配置题目”录入随堂练题目。'
  })
}

const initialSlides = [
  {
    id: 'slide-intro',
    name: '情境导入',
    time: 3,
    tag: '导入',
    tagTone: 'blue',
    title: '8.2 一元一次不等式',
    subtitle: '从优惠券是否够用，进入“不等关系”的表达。',
    bullets: ['比较 2x + 3 与 7 的大小关系', '把生活问题转成不等式语言'],
    formula: '2x + 3 > 7',
    cards: [
      ['问题', '一张优惠券最多抵 7 元'],
      ['表达', '未知数 x 参与比较'],
      ['目标', '找出满足条件的 x']
    ],
    caption: '本页用于建立真实情境，后续页面可直接绑定随堂练或抽人回答。'
  },
  {
    id: 'slide-review',
    name: '等式性质回顾',
    time: 4,
    tag: '复习',
    tagTone: 'slate',
    title: '等式两边同时变化',
    subtitle: '先回顾等式性质，再迁移到不等式。',
    bullets: ['等式两边同时加减同一个数，等式仍成立', '等式两边同时乘除同一个正数，等式仍成立'],
    formula: 'a = b  =>  a + c = b + c',
    caption: '复习环节建议保留白板书写空间，教师可现场补充例子。'
  },
  {
    id: 'slide-property',
    name: '不等式性质',
    time: 6,
    tag: '核心概念',
    tagTone: 'rose',
    title: '不等式的三个基本性质',
    subtitle: '重点处理“同乘负数，方向改变”。',
    bullets: ['两边同时加减同一个数，不等号方向不变', '两边同时乘除同一个正数，不等号方向不变', '两边同时乘除同一个负数，不等号方向改变'],
    formula: '若 a > b，则 -2a < -2b',
    cards: [
      ['加减', '方向不变'],
      ['乘正数', '方向不变'],
      ['乘负数', '方向改变']
    ],
      caption: '本页是高风险概念页，适合在后续插入随堂练互动页。'
  },
  {
    id: 'slide-example',
    name: '例题精讲',
    time: 7,
    tag: '例题',
    tagTone: 'emerald',
    title: '解不等式：2x + 3 > 7',
    subtitle: '请写出解集，并说明每一步依据。',
    bullets: ['移项：2x > 4', '系数化为 1：x > 2', '在数轴上表示解集'],
    formula: 'x > 2',
    numberLine: true,
    caption: '例题页可以拖入“随堂练”到当前页，形成题目与作答入口同页。'
  },
  {
    id: 'slide-quiz',
    name: '随堂练',
    time: 5,
    tag: '随堂互动',
    tagTone: 'emerald',
    title: '判断解集是否正确',
    subtitle: '解不等式：-3x < 6',
    bullets: ['学生独立完成', '提交后显示正确率和错误步骤', '重点观察是否忘记改变方向'],
    formula: 'x > -2',
    bind: { type: 'quiz', label: '随堂练' },
    layers: [
      {
        id: 'layer-quiz-existing-box',
        kind: 'quizQuestionBox',
        quizId: 'quiz-existing',
        question: makeQuizQuestionDraft({
          questionType: '选择题',
          text: '解不等式 -3x < 6，得到 x > -2。这个结论是否正确？请说明判断依据。',
          options: ['A. 正确', 'B. 错误'],
          answer: 'A',
          countdown: 60
        }),
        x: 74,
        y: 266,
        w: 486,
        h: 146
      },
      {
        id: 'layer-quiz-existing-push',
        kind: 'quizPushButton',
        quizId: 'quiz-existing',
        label: '推送',
        x: 594,
        y: 314,
        w: 118,
        h: 48
      }
    ],
    caption: '本页已放置随堂练题框和推送按钮。题目只能从“配置题目”弹窗修改，授课预览时点击推送进入批阅与讲评流程。'
  },
  {
    id: 'slide-axis',
    name: '数轴表示',
    time: 5,
    tag: '板书',
    tagTone: 'blue',
    title: '在数轴上表示解集',
    subtitle: '开闭圆点与方向箭头要和不等号一致。',
    bullets: ['x > 2：空心圆点，向右', 'x ≥ 2：实心圆点，向右'],
    numberLine: true,
    caption: '板书页不默认绑定互动，便于教师现场圈画。'
  },
  {
    id: 'slide-pick',
    name: '抽人验收',
    time: 3,
    tag: '课堂调度',
    tagTone: 'amber',
    title: '说出这一步的依据',
    subtitle: '从 -3x < 6 到 x > -2，为什么不等号方向改变？',
    bullets: ['随机抽取 1 名学生回答', '可追加 1 名同伴补充', '教师确认后记录回答结果'],
    bind: { type: 'pick', label: '抽人回答' },
    layers: [
      {
        id: 'layer-pick-existing',
        kind: 'interaction',
        type: 'pick',
        title: '第 7 页互动：抽人回答已绑定',
        body: '抽中后，学生平板进入回答态，白板显示学生姓名和倒计时。',
        x: 56,
        y: 292,
        w: 640
      }
    ],
    caption: '抽人回答用于课堂验收，抽取范围和保护机制可在右侧配置。'
  },
  {
    id: 'slide-summary',
    name: '课堂小结',
    time: 4,
    tag: '收束',
    tagTone: 'violet',
    title: '一元一次不等式解题流程',
    subtitle: '读题、变形、方向、数轴、检验。',
    bullets: ['先判断每一步是否保持同解', '遇到负数乘除先提醒方向', '用数轴检查答案区间'],
    formula: '变形时始终关注不等号方向',
    caption: '小结页可从校本资源插入错因卡或讲评提纲。'
  }
]

function buildSlidesFromDeck(deck) {
  return deck.pages.map((p, i) => ({
    id: `imp-${i + 1}`,
    name: `第 ${i + 1} 页`,
    time: 2,
    tag: '导入',
    tagTone: 'blue',
    title: '',
    subtitle: '',
    bgImage: p.dataUrl,
    videoUrl: p.videoUrl,
    pptxElements: p.pptxElements || [],
    pptxFill: p.pptxFill,
    pptxSize: p.pptxSize || deck.pptxSize,
    renderMode: p.renderMode || (p.pptxElements?.length ? 'editable' : 'image'),
    renderReason: p.renderReason,
    layers: [],
    caption: `${deck.name} · 第 ${i + 1}/${deck.pageCount} 页`
  }))
}

const importStageLabels = {
  picking: '等待选择文件',
  'parse-pptx': '解析 PPTX 可编辑层',
  convert: '转换 Office 预览',
  read: '读取本地文件',
  render: '渲染页面预览',
  applying: '替换当前课件'
}

function bootEditor() {
  try {
    if (typeof window !== 'undefined' && sessionStorage.getItem('bubu:enter-imported') === '1') {
      sessionStorage.removeItem('bubu:enter-imported')
      const deck = readImportedDeck()
      if (deck && deck.pages && deck.pages.length) {
        return { slides: buildSlidesFromDeck(deck), deckName: deck.name }
      }
    }
  } catch {}
  return { slides: initialSlides, deckName: null }
}

const toolbar = [
  { key: 'select', icon: MousePointer2, label: '选择' },
  { key: 'image', icon: ImageIcon, label: '图片' },
  { key: 'audio', icon: Music, label: '音频' },
  { key: 'video', icon: Video, label: '视频' },
  { key: 'interaction', icon: Sparkles, label: '互动' },
  { key: 'text', icon: Type, label: '文本' },
  { key: 'shape', icon: Shapes, label: '形状' },
  { key: 'formula', icon: Sigma, label: '公式' },
  { key: 'chart', icon: BarChart3, label: '图表' },
  { key: 'table', icon: Table, label: '表格' },
  { key: 'mind', icon: GitBranch, label: '思维导图' }
]

const subjectTools = [
  { name: '几何画板', icon: DraftingCompass, subject: '数学', ops: ['绘制点线面', '动态测量边长与角度', '下发学生同步操作'] },
  { name: '直尺 / 量角器', icon: Ruler, subject: '数学', ops: ['白板测量', '角度标注', '过程留痕'] },
  { name: '数轴工具', icon: GitBranch, subject: '数学', ops: ['拖动端点', '开闭圆点', '区间高亮'] },
  { name: '函数画板', icon: BarChart3, subject: '数学', ops: ['输入解析式', '自动绘图', '观察交点'] },
  { name: '口算器', icon: Calculator, subject: '数学', ops: ['随机出题', '限时作答', '即时统计'] },
  { name: '随机骰子', icon: Shuffle, subject: '数学', ops: ['概率演示', '随机抽样', '课堂热身'] }
]

const questionCards = [
  { text: '解不等式 4x - 5 ≤ 11，并在数轴上表示解集。', diff: '基础', kp: '一元一次不等式', source: '校本题库', accuracy: '86%' },
  { text: '若 -2x > 8，则 x 的取值范围是什么？说明不等号方向变化原因。', diff: '中档', kp: '不等式性质', source: '智能题库', accuracy: '61%' },
  { text: '某商品原价 x 元，满减后不超过 50 元，请列出不等式。', diff: '中档', kp: '实际应用', source: 'AI 变式', accuracy: '72%' },
  { text: '比较 x > 2 与 x ≥ 2 在数轴表示上的差异。', diff: '提高', kp: '数轴表示', source: '校本题库', accuracy: '68%' }
]

const resourceRows = [
  { title: '错因卡：同乘负数忘记变号', author: '王老师', uses: 18, related: '不等式性质', preview: '把“除以 -3”步骤拆成方向提醒与检验两步。' },
  { title: '讲评提纲：一元一次不等式', author: '教研组', uses: 42, related: '第 8 章', preview: '按概念、性质、例题、易错点组织 12 分钟讲评。' },
  { title: '题包：数轴表示专项 6 题', author: '校本资源库', uses: 36, related: '数轴表示', preview: '覆盖开闭圆点、方向箭头和区间描述。' },
  { title: '技能包：追问不等号方向', author: 'AI 学伴', uses: 21, related: '课堂提问', preview: '三层追问：现象、依据、反例验证。' }
]

const bankScenes = ['全部', '作业', '课后练习', '单元测']
const bankTypes = ['全部', '选择题', '填空题', '判断题', '计算题', '解答题']
const bankDiffs = ['全部', '容易', '适中', '困难']
const bankSources = ['全部来源', '校本题库', '近三年', '本学期']

function bankMatchesSource(question, source) {
  if (source === '校本题库') return question.source.includes('校本')
  if (source === '本学期') return question.source.includes('本学期') || question.source.includes('2024-2025')
  if (source === '近三年') return /2023|2024|2025|真题|期中|期末|单元测/.test(question.source)
  return true
}

function bankMatchesScene(question, scene) {
  if (scene === '作业') return true
  if (scene === '课后练习') return question.diff !== '困难'
  if (scene === '单元测') return question.source.includes('单元测') || question.source.includes('期中') || question.source.includes('期末') || question.diff !== '容易'
  return true
}

export default function CoursewareEditor() {
  const bootRef = useRef(null)
  if (!bootRef.current) bootRef.current = bootEditor()
  const { slides: bootSlides, deckName } = bootRef.current
  const [slides, setSlides] = useState(bootSlides)
  const [currentDeckName, setDeckName] = useState(deckName)
  const [activeSlideId, setActiveSlideId] = useState(bootSlides[0]?.id)
  const [activeTool, setActiveTool] = useState('select')
  const [dragActive, setDragActive] = useState(false)
  const [history, setHistory] = useState({ past: [], future: [] })
  const [rightTab, setRightTab] = useState('interact')
  const [interactionPanelOpen, setInteractionPanelOpen] = useState(true)
  const [configTab, setConfigTab] = useState('basic')
  const [selectedLayerId, setSelectedLayerId] = useState(null)
  const [selectedPptxElementId, setSelectedPptxElementId] = useState(null)
  const [editingPptxElementId, setEditingPptxElementId] = useState(null)
  const [interactionConfigs, setInteractionConfigs] = useState(makeInitialConfig)
  const [configDialog, setConfigDialog] = useState(null)
  const [quizConfigDialog, setQuizConfigDialog] = useState(null)
  const [thumbnailDropId, setThumbnailDropId] = useState(null)
  const [saveState, setSaveState] = useState('已保存')
  const [toast, setToast] = useState('')
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewIndex, setPreviewIndex] = useState(0)
  const [previewAudience, setPreviewAudience] = useState('board')
  const [previewQuizSession, setPreviewQuizSession] = useState(null)
  const [importProgress, setImportProgress] = useState(null)
  const canvasRef = useRef(null)
  const interactionDragRef = useRef(null)
  const saveTimer = useRef(null)
  const toastTimer = useRef(null)
  const slidesRef = useRef(slides)

  const activeIndex = slides.findIndex((slide) => slide.id === activeSlideId)
  const activeSlide = slides[activeIndex] || slides[0]
  const safePreviewIndex = Math.min(Math.max(previewIndex, 0), Math.max(0, slides.length - 1))
  const previewSlide = slides[safePreviewIndex] || activeSlide
  const previewQuizQuestionLayer = (previewSlide?.layers || []).find((layer) => (
    layer.kind === 'quizQuestionBox' &&
    (!previewQuizSession?.quizId || previewQuizSession.slideId !== previewSlide?.id || layer.quizId === previewQuizSession.quizId)
  ))
  const previewQuizPushLayer = (previewSlide?.layers || []).find((layer) => (
    layer.kind === 'quizPushButton' && (!previewQuizQuestionLayer || layer.quizId === previewQuizQuestionLayer.quizId)
  ))
  const isInlineQuizPreview = Boolean(previewQuizQuestionLayer && previewQuizPushLayer)
  const isQuizPracticePreview = previewSlide?.kind === 'quizPractice'
  const isQuizPreview = isQuizPracticePreview || isInlineQuizPreview
  const selectedLayer = activeSlide?.layers?.find((layer) => layer.id === selectedLayerId)
  const configSlide = configDialog ? slides.find((slide) => slide.id === configDialog.slideId) : null
  const configLayer = configSlide?.layers?.find((layer) => layer.id === configDialog.layerId)
  const quizConfigSlide = quizConfigDialog ? slides.find((slide) => slide.id === quizConfigDialog.slideId) : null
  const quizConfigLayer = quizConfigSlide?.layers?.find((layer) => layer.id === quizConfigDialog.layerId)

  const stats = useMemo(() => {
    const minutes = slides.reduce((sum, slide) => sum + Number(slide.time || 0), 0)
    const binds = slides.reduce((sum, slide) => sum + slideBindLabels(slide).length, 0)
    return { minutes, binds }
  }, [slides])

  useEffect(() => { slidesRef.current = slides }, [slides])

  useEffect(() => {
    return () => {
      clearTimeout(saveTimer.current)
      clearTimeout(toastTimer.current)
    }
  }, [])

  const markChanged = () => {
    setSaveState('保存中')
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => setSaveState('已保存'), 650)
  }

  const showToast = (message) => {
    setToast(message)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 2200)
  }

  const recordHistory = () => {
    const snapshot = slidesRef.current
    setHistory((h) => ({ past: [...h.past, snapshot], future: [] }))
  }

  const commitSlides = (updater) => {
    recordHistory()
    setSlides((prev) => updater(prev))
    markChanged()
  }

  const undo = () => {
    if (!history.past.length) { showToast('没有可以撤销的步骤'); return }
    const previous = history.past[history.past.length - 1]
    setHistory((h) => ({ past: h.past.slice(0, -1), future: [slidesRef.current, ...h.future] }))
    setSlides(previous)
    setSelectedLayerId(null)
    setSelectedPptxElementId(null)
    setEditingPptxElementId(null)
    markChanged()
    showToast('已撤销上一步')
  }

  const redo = () => {
    if (!history.future.length) { showToast('没有可以重做的步骤'); return }
    const next = history.future[0]
    setHistory((h) => ({ past: [...h.past, slidesRef.current], future: h.future.slice(1) }))
    setSlides(next)
    setSelectedLayerId(null)
    setSelectedPptxElementId(null)
    setEditingPptxElementId(null)
    markChanged()
    showToast('已重做下一步')
  }

  const replaceActiveSlide = (patcher) => {
    commitSlides((prev) => prev.map((slide) => (
      slide.id === activeSlideId ? patcher(slide) : slide
    )))
  }

  const selectSlide = (id) => {
    setActiveSlideId(id)
    setSelectedLayerId(null)
    setSelectedPptxElementId(null)
    setEditingPptxElementId(null)
  }

  const insertSlideAfterCurrent = (config, toastText, afterSlideId = activeSlideId) => {
    recordHistory()
    const slide = {
      id: uid('slide'),
      time: 4,
      tag: '新页面',
      tagTone: 'blue',
      bullets: [],
      cards: [],
      layers: [],
      caption: '新页面已加入当前课件，可继续编辑内容和互动。',
      ...config
    }
    setSlides((prev) => {
      const targetIndex = prev.findIndex((item) => item.id === afterSlideId)
      const index = targetIndex >= 0 ? targetIndex : Math.max(activeIndex, 0)
      return [...prev.slice(0, index + 1), slide, ...prev.slice(index + 1)]
    })
    setActiveSlideId(slide.id)
    setSelectedLayerId(null)
    setSelectedPptxElementId(null)
    setEditingPptxElementId(null)
    const type = slide.bind?.type || slide.binds?.[0]?.type || slide.layers?.find((layer) => layer.kind === 'interaction')?.type
    if (type) {
      setConfigTab('basic')
    }
    markChanged()
    showToast(toastText || `"${slide.name}" 已加入课件`)
    return slide
  }

  const addBlankSlide = () => {
    insertSlideAfterCurrent({
      name: '新建环节',
      title: '新建教学环节',
      subtitle: '补充讲解、练习或课堂活动。',
      bullets: ['在这里写入本环节目标', '可从右侧加入互动、题目或校本资源'],
      formula: '新内容',
      caption: '新增环节会同步出现在左侧流程和底部缩略图。'
    }, '已新增教学环节')
  }

  const makeInteractionLayer = (type, point = {}) => {
    const detail = INTERACTIONS[type] || INTERACTIONS.quiz
    const d = layerDefaults.interaction
    return {
      id: uid(`layer-${type}`),
      kind: 'interaction',
      type,
      title: `${detail.label} 已加入当前页`,
      body: detail.layerBody,
      x: Math.max(8, Math.min(point.x ?? d.x, 660)),
      y: Math.max(8, Math.min(point.y ?? d.y, 350)),
      w: point.w ?? d.w,
      h: point.h ?? d.h
    }
  }

  const makeQuizControlLayers = (point = {}) => {
    const quizId = uid('quiz')
    const questionDefault = layerDefaults.quizQuestion
    const pushDefault = layerDefaults.quizPushButton
    const x = Math.max(8, Math.min(point.x ?? questionDefault.x, 660))
    const y = Math.max(8, Math.min(point.y ?? questionDefault.y, 350))
    const questionLayer = {
      id: uid('layer-quiz-question'),
      kind: 'quizQuestionBox',
      quizId,
      question: makeQuizQuestionDraft(),
      x,
      y,
      w: point.w ?? questionDefault.w,
      h: point.h ?? questionDefault.h
    }
    const pushLayer = {
      id: uid('layer-quiz-push'),
      kind: 'quizPushButton',
      quizId,
      label: '推送',
      x: Math.max(8, Math.min(x + questionLayer.w + 26, 660)),
      y: Math.max(8, Math.min(y + 46, 350)),
      w: pushDefault.w,
      h: pushDefault.h
    }
    return [questionLayer, pushLayer]
  }

  const makeQuizPracticeSlide = (source = '互动模块设置') => ({
    name: '随堂练习',
    time: 5,
    tag: '随堂互动',
    tagTone: 'emerald',
    kind: 'quizPractice',
    title: '随堂练习 · 一元一次不等式',
    subtitle: `${source} · 比较 2x + 3 与 7 的大小关系，并说明理由。`,
    bind: { type: 'quiz', label: '随堂练' },
    quizTypeOptions: ['选择题', '判断题', '填空题', '手写题', '画图题', '口答题'],
    quizQuestions: [
      {
        type: 'choice',
        label: '选择题',
        title: '比较 2x + 3 与 7 的大小关系',
        stem: '当 x 满足哪个条件时，2x + 3 > 7？',
        options: ['A. x > 2', 'B. x = 2', 'C. x < 2', 'D. 无法判断'],
        answer: '正确答案：A',
        hint: '客观题自动批阅，并统计错误选项分布。'
      },
      {
        type: 'handwriting',
        label: '手写题',
        title: '写出推理过程',
        stem: '请在学生端手写比较 2x + 3 与 7 的过程，并用数轴表示结论。',
        answer: '参考要点：分类讨论 x > 2、x = 2、x < 2 三种情况。',
        hint: '主观题回收笔迹，支持后续 AI 批阅与讲评。'
      }
    ],
    caption: '按文档效果图新建的随堂练待推送页，插入在当前页面之后，点击推送题目后选择题型和推送范围。'
  })

  const makeInteractionSlide = (type, source = '互动卡片') => {
    if (type === 'quiz') return makeQuizPracticeSlide(source)
    const detail = INTERACTIONS[type] || INTERACTIONS.quiz
    return {
      name: detail.label,
      time: type === 'pick' ? 3 : 5,
      tag: '课堂互动',
      tagTone: detail.tone === 'rose' ? 'rose' : detail.tone === 'amber' ? 'amber' : 'emerald',
      title: detail.label,
      subtitle: `${source} · ${detail.desc}`,
      bullets: [`触发：${detail.trigger}`, `回收：${detail.collect}`, `学情：${detail.track}`],
      cards: [
        ['触发', detail.trigger],
        ['回收', detail.collect],
        ['学情', detail.track]
      ],
      bind: { type, label: detail.label },
      layers: [makeInteractionLayer(type, { x: 56, y: 326, w: 640, h: 86 })],
      caption: `${detail.label} 已作为可编辑互动页加入课件，可在右侧继续配置规则。`
    }
  }

  const addInteractionAsPage = (type, afterSlideId = activeSlideId) => {
    if (type === 'quiz') {
      addInteractionToSlide(type, afterSlideId)
      return
    }
    insertSlideAfterCurrent(makeInteractionSlide(type), `${INTERACTIONS[type]?.label || '互动'} 已新建为互动页`, afterSlideId)
  }

  const addInteractionToSlide = (type, slideId = activeSlideId, point) => {
    const detail = INTERACTIONS[type] || INTERACTIONS.quiz
    const newLayers = type === 'quiz'
      ? makeQuizControlLayers(point)
      : [makeInteractionLayer(type, point)]
    commitSlides((prev) => prev.map((slide) => {
      if (slide.id !== slideId) return slide
      const binds = slide.binds || []
      const hasSameBind = slide.bind?.type === type || binds.some((bind) => bind.type === type)
      return {
        ...slide,
        layers: [...(slide.layers || []), ...newLayers],
        binds: hasSameBind ? binds : [...binds, { type, label: detail.label }]
      }
    }))
    setActiveSlideId(slideId)
    setSelectedLayerId(newLayers[0].id)
    setSelectedPptxElementId(null)
    setEditingPptxElementId(null)
    if (type === 'quiz') {
      showToast('随堂练题框和推送按钮已加入当前页')
      return
    }
    setConfigTab('basic')
    showToast(`${detail.label} 已插入当前页`)
  }

  const addInteractionToCurrentPage = (type, point) => {
    addInteractionToSlide(type, activeSlideId, point)
  }

  const insertMediaLayer = async (mediaType) => {
    if (!window.bubuDesktop?.openMediaFile || !window.bubuDesktop?.readFileBytes) {
      showToast('请在桌面端插入本地媒体文件')
      return
    }
    const picked = await window.bubuDesktop.openMediaFile(mediaType)
    if (!picked) return
    const bytes = await window.bubuDesktop.readFileBytes(picked.filePath)
    const url = bytesToObjectUrl(bytes, mediaMime(picked.ext, mediaType))
    const d = layerDefaults.media
    const titleMap = { image: '图片素材', audio: '音频素材', video: '视频素材' }
    const layer = {
      id: uid(`layer-${mediaType}`),
      kind: 'media',
      mediaType,
      title: titleMap[mediaType] || '媒体素材',
      body: `${picked.fileName} · ${formatSize(picked.size)}`,
      fileName: picked.fileName,
      filePath: picked.filePath,
      fileSize: picked.size,
      mediaUrl: url,
      x: d.x,
      y: d.y,
      w: mediaType === 'audio' ? 280 : d.w,
      h: mediaType === 'audio' ? 74 : d.h
    }
    replaceActiveSlide((slide) => ({ ...slide, layers: [...(slide.layers || []), layer] }))
    setSelectedLayerId(layer.id)
    setSelectedPptxElementId(null)
    setEditingPptxElementId(null)
    showToast(`${picked.fileName} 已插入当前页`)
  }

  const addToolLayer = (kind) => {
    const d = layerDefaults[kind] || layerDefaults.text
    const layerMap = {
      text: { kind: 'text', title: '重点提示', body: '输入课堂讲解要点。' },
      image: { kind: 'media', title: '图片占位', body: '插入题图或教材截图。' },
      shape: { kind: 'shape', title: '重点框', body: '' },
      formula: { kind: 'formula', title: '公式', body: '2x + 3 > 7' },
      chart: { kind: 'media', title: '图表占位', body: '作答统计或函数图像。' },
      table: { kind: 'media', title: '表格占位', body: '步骤、结论或分层名单。' },
      audio: { kind: 'media', title: '音频占位', body: '听力、口令或朗读材料。' },
      video: { kind: 'media', title: '视频占位', body: '情境导入或课堂素材视频。' },
      mind: { kind: 'mind', title: '知识结构', body: '不等式|性质|解集|数轴' }
    }
    const base = layerMap[kind]
    if (!base) return
    const layer = { id: uid(`layer-${kind}`), ...base, x: d.x, y: d.y, w: d.w, h: d.h }
    replaceActiveSlide((slide) => ({ ...slide, layers: [...(slide.layers || []), layer] }))
    setSelectedLayerId(layer.id)
    setSelectedPptxElementId(null)
    setEditingPptxElementId(null)
    showToast(`${base.title} 已插入当前页`)
  }

  const handleToolClick = (tool) => {
    setActiveTool(tool.key)
    if (tool.key === 'select') return
    if (['image', 'audio', 'video'].includes(tool.key)) {
      insertMediaLayer(tool.key)
      return
    }
    if (tool.key === 'interaction') {
      setRightTab('interact')
      setInteractionPanelOpen(true)
      showToast('选择或拖拽右侧互动卡片')
      return
    }
    if (tool.key === 'more') {
      showToast('更多工具开发中')
      return
    }
    addToolLayer(tool.key)
  }

  const replaceCoursewareFromFile = async () => {
    setImportProgress({
      active: true,
      stage: 'picking',
      stageText: importStageLabels.picking,
      fileName: '',
      current: 0,
      total: 0,
      percent: 0,
      detail: '请选择要导入的 PPT/PDF/Office 文件'
    })
    try {
      showToast('正在导入新课件…')
      const deck = await pickAndParse({
        onStage: (stage, info = {}) => {
          setImportProgress((prev) => ({
            ...(prev || {}),
            active: true,
            stage,
            stageText: importStageLabels[stage] || '处理课件',
            fileName: info.fileName || prev?.fileName || '',
            current: stage === 'render' ? (prev?.current || 0) : 0,
            total: stage === 'render' ? (prev?.total || 0) : 0,
            percent: stage === 'render' ? (prev?.percent || 0) : stage === 'parse-pptx' ? 18 : stage === 'convert' ? 36 : stage === 'read' ? 12 : 0,
            detail: info.detail || (stage === 'parse-pptx'
              ? '正在提取文本、图片、形状等可编辑元素'
              : stage === 'convert'
                ? '正在调用本机 Office/LibreOffice 转换预览'
                : stage === 'render'
                  ? '正在逐页生成预览图'
                  : '正在读取文件')
          }))
        },
        onRenderProgress: (current, total) => {
          const percent = total > 0 ? Math.round((current / total) * 100) : 0
          setImportProgress((prev) => ({
            ...(prev || {}),
            active: true,
            stage: 'render',
            stageText: importStageLabels.render,
            current,
            total,
            percent,
            detail: total > 0 ? `正在渲染第 ${current} / ${total} 页` : '正在渲染页面'
          }))
        }
      })
      if (!deck) {
        setImportProgress(null)
        showToast('已取消导入')
        return
      }
      setImportProgress((prev) => ({
        ...(prev || {}),
        active: true,
        stage: 'applying',
        stageText: importStageLabels.applying,
        fileName: deck.name,
        current: deck.pageCount,
        total: deck.pageCount,
        percent: 100,
        detail: `${deck.pageCount} 页解析完成，正在替换编辑器内容`
      }))
      const nextSlides = buildSlidesFromDeck(deck)
      recordHistory()
      setSlides(nextSlides)
      setActiveSlideId(nextSlides[0]?.id)
      setSelectedLayerId(null)
      setSelectedPptxElementId(null)
      setEditingPptxElementId(null)
      setDeckName(deck.name)
      markChanged()
      showToast(`${deck.name} 已替换当前课件`)
      setImportProgress(null)
    } catch (error) {
      setImportProgress(null)
      showToast(error?.message || '导入课件失败')
    }
  }

  const addQuestionPage = (info) => {
    insertSlideAfterCurrent({
      name: `题目：${info.text.slice(0, 10)}`,
      time: 5,
      tag: `随堂练 · ${info.diff}`,
      tagTone: info.diff === '提高' ? 'rose' : 'amber',
      title: info.text,
      subtitle: `${info.kp} · 来源：${info.source} · 正确率 ${info.accuracy}`,
      bullets: ['题目已转为互动页', '学生作答后回收步骤与正确率', '可在右侧调整题型和分层规则'],
      cards: [
        ['知识点', info.kp],
        ['来源', info.source],
        ['正确率', info.accuracy]
      ],
      bind: { type: 'quiz', label: '随堂练' },
      layers: [makeInteractionLayer('quiz')],
      caption: '题库题目已加入课件，并自动绑定随堂练。'
    }, '题目已新建为随堂练页面')
  }

  const addResourcePage = (info) => {
    insertSlideAfterCurrent({
      name: info.title.slice(0, 14),
      time: 4,
      tag: '校本资源',
      tagTone: 'violet',
      title: info.title,
      subtitle: `${info.author} · 使用 ${info.uses} 次 · 关联 ${info.related}`,
      bullets: ['资源已插入为课件页', '可继续编辑成讲评页、题目页或互动页', info.preview],
      cards: [
        ['来源', info.author],
        ['使用', `${info.uses} 次`],
        ['关联', info.related]
      ],
      formula: info.preview,
      caption: '校本资源已加入当前课件，后续可复用到讲评或作业。'
    }, '校本资源已新建为课件页')
  }

  const addSubjectToolPage = (tool) => {
    insertSlideAfterCurrent({
      name: tool.name,
      time: 4,
      tag: `学科工具 · ${tool.subject}`,
      tagTone: 'blue',
      title: tool.name,
      subtitle: '可投白板，也可下发到学生平板。',
      bullets: tool.ops,
      cards: tool.ops.slice(0, 3).map((op, index) => [`0${index + 1}`, op]),
      caption: `${tool.name} 已作为工具页加入课件。`
    }, `${tool.name} 已新建为工具页`)
  }

  const applyAISuggestion = () => {
    insertSlideAfterCurrent({
      name: '变号专项练习',
      time: 5,
      tag: 'AI 变式题',
      tagTone: 'amber',
      title: '若 -2x > 8，则 x 的取值范围是什么？',
      subtitle: '针对“同乘负数忘记变号”的薄弱点。',
      bullets: ['先判断两边同时除以 -2', '再说明不等号方向改变', '最后用代入法检验'],
      formula: 'x < -4',
      bind: { type: 'quiz', label: '随堂练' },
      layers: [makeInteractionLayer('quiz')],
      caption: 'AI 变式题已插入课件，默认绑定随堂练并回收错因。'
    }, 'AI 变式题已加入课件')
  }

  const updateLayer = (layerId, patch) => {
    replaceActiveSlide((slide) => ({
      ...slide,
      layers: (slide.layers || []).map((layer) => (
        layer.id === layerId ? { ...layer, ...patch } : layer
      ))
    }))
  }

  const updatePptxElement = (index, nextElement) => {
    replaceActiveSlide((slide) => {
      const elements = (slide.pptxElements || []).slice()
      elements[index] = nextElement
      return { ...slide, pptxElements: elements }
    })
  }

  const updateQuizPracticeQuestion = (questionType) => {
    replaceActiveSlide((slide) => ({
      ...slide,
      addedQuizQuestionType: questionType,
      caption: `已添加${questionType}随堂练题目，可继续预览学生端或进入授课时推送。`
    }))
  }

  const togglePptxRenderMode = () => {
    if (!activeSlide?.pptxElements?.length) return
    replaceActiveSlide((slide) => ({
      ...slide,
      renderMode: slide.renderMode === 'editable' ? 'image' : 'editable'
    }))
    setSelectedPptxElementId(null)
    setEditingPptxElementId(null)
  }

  const updateLayerInSlide = (slideId, layerId, patch) => {
    commitSlides((prev) => prev.map((slide) => (
      slide.id === slideId
        ? {
            ...slide,
            layers: (slide.layers || []).map((layer) => (
              layer.id === layerId ? { ...layer, ...patch } : layer
            ))
          }
        : slide
    )))
  }

  const openInteractionConfig = (layer, slideId = activeSlideId) => {
    if (!layer || layer.kind !== 'interaction') return
    setSelectedLayerId(layer.id)
    setSelectedPptxElementId(null)
    setEditingPptxElementId(null)
    setConfigTab('basic')
    setConfigDialog({ type: layer.type, layerId: layer.id, slideId })
  }

  const openLayerConfig = (layer, slideId = activeSlideId) => {
    if (!layer) return
    if (layer.kind === 'quizQuestionBox') {
      setSelectedLayerId(layer.id)
      setSelectedPptxElementId(null)
      setEditingPptxElementId(null)
      setQuizConfigDialog({ slideId, layerId: layer.id })
      return
    }
    openInteractionConfig(layer, slideId)
  }

  const deleteSelectedLayer = () => {
    if (!selectedLayerId) return
    replaceActiveSlide((slide) => {
      const deleting = (slide.layers || []).find((layer) => layer.id === selectedLayerId)
      const nextLayers = (slide.layers || []).filter((layer) => (
        isQuizLayer(deleting)
          ? layer.quizId !== deleting.quizId
          : layer.id !== selectedLayerId
      ))
      const nextBinds = (slide.binds || []).filter((bind) => (
        nextLayers.some((layer) => layerMatchesBind(layer, bind.type))
      ))
      const keepPrimaryBind = !slide.bind || nextLayers.some((layer) => layerMatchesBind(layer, slide.bind.type))
      return { ...slide, layers: nextLayers, binds: nextBinds, bind: keepPrimaryBind ? slide.bind : undefined }
    })
    setSelectedLayerId(null)
    showToast('已删除选中元素')
  }

  const copySelectedLayer = () => {
    if (!selectedLayer) return
    if (isQuizLayer(selectedLayer)) {
      const sourceLayers = (activeSlide.layers || []).filter((layer) => layer.quizId === selectedLayer.quizId)
      const nextQuizId = uid('quiz')
      const copies = sourceLayers.map((layer) => ({
        ...layer,
        id: uid(layer.kind === 'quizPushButton' ? 'layer-quiz-push' : 'layer-quiz-question'),
        quizId: nextQuizId,
        x: (layer.x || 0) + 18,
        y: (layer.y || 0) + 18
      }))
      replaceActiveSlide((slide) => ({ ...slide, layers: [...(slide.layers || []), ...copies] }))
      setSelectedLayerId(copies.find((layer) => layer.kind === 'quizQuestionBox')?.id || copies[0]?.id)
      setSelectedPptxElementId(null)
      setEditingPptxElementId(null)
      showToast('已复制随堂练控件')
      return
    }
    const copy = { ...selectedLayer, id: uid('layer-copy'), x: (selectedLayer.x || 0) + 18, y: (selectedLayer.y || 0) + 18 }
    replaceActiveSlide((slide) => ({ ...slide, layers: [...(slide.layers || []), copy] }))
    setSelectedLayerId(copy.id)
    setSelectedPptxElementId(null)
    setEditingPptxElementId(null)
    showToast('已复制选中元素')
  }

  const startLayerDrag = (event, layer) => {
    event.preventDefault()
    event.stopPropagation()
    setSelectedLayerId(layer.id)
    setSelectedPptxElementId(null)
    setEditingPptxElementId(null)
    const canvas = canvasRef.current
    const node = event.currentTarget.closest('[data-layer-id]')
    if (!canvas || !node) return
    const canvasRect = canvas.getBoundingClientRect()
    const nodeRect = node.getBoundingClientRect()
    const startX = event.clientX
    const startY = event.clientY
    const startLeft = nodeRect.left - canvasRect.left
    const startTop = nodeRect.top - canvasRect.top
    const maxLeft = canvas.clientWidth - node.offsetWidth - 6
    const maxTop = canvas.clientHeight - node.offsetHeight - 6
    let nextLeft = startLeft
    let nextTop = startTop

    const move = (moveEvent) => {
      nextLeft = Math.max(6, Math.min(maxLeft, startLeft + moveEvent.clientX - startX))
      nextTop = Math.max(6, Math.min(maxTop, startTop + moveEvent.clientY - startY))
      node.style.left = `${Math.round(nextLeft)}px`
      node.style.top = `${Math.round(nextTop)}px`
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      updateLayer(layer.id, { x: Math.round(nextLeft), y: Math.round(nextTop) })
      showToast('已移动元素')
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up, { once: true })
  }

  const startLayerResize = (event, layer) => {
    event.preventDefault()
    event.stopPropagation()
    setSelectedLayerId(layer.id)
    setSelectedPptxElementId(null)
    setEditingPptxElementId(null)
    const canvas = canvasRef.current
    const node = event.currentTarget.closest('[data-layer-id]')
    if (!canvas || !node) return
    const startX = event.clientX
    const startY = event.clientY
    const startWidth = node.offsetWidth
    const startHeight = node.offsetHeight
    const maxWidth = canvas.clientWidth - Number(layer.x || 0) - 8
    const maxHeight = canvas.clientHeight - Number(layer.y || 0) - 8
    let nextWidth = startWidth
    let nextHeight = startHeight

    const move = (moveEvent) => {
      nextWidth = Math.max(120, Math.min(maxWidth, startWidth + moveEvent.clientX - startX))
      nextHeight = Math.max(64, Math.min(maxHeight, startHeight + moveEvent.clientY - startY))
      node.style.width = `${Math.round(nextWidth)}px`
      node.style.height = `${Math.round(nextHeight)}px`
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      updateLayer(layer.id, { w: Math.round(nextWidth), h: Math.round(nextHeight) })
      showToast('已缩放元素')
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up, { once: true })
  }

  const handleDrop = (event) => {
    event.preventDefault()
    try {
      const payload = JSON.parse(event.dataTransfer.getData('application/json'))
      const rect = event.currentTarget.getBoundingClientRect()
      const point = {
        x: Math.round(event.clientX - rect.left - 90),
        y: Math.round(event.clientY - rect.top - 32)
      }
      if (payload.kind === 'interaction') addInteractionToCurrentPage(payload.type, point)
      if (payload.kind === 'question') addQuestionPage(payload.info)
      if (payload.kind === 'resource') addResourcePage(payload.info)
      if (payload.kind === 'subject') addSubjectToolPage(payload.tool)
    } catch {
      showToast('请拖入右侧卡片')
    }
  }

  const handleThumbnailDrop = (event, slideId) => {
    event.preventDefault()
    event.stopPropagation()
    setThumbnailDropId(null)
    try {
      const payload = JSON.parse(event.dataTransfer.getData('application/json'))
      if (payload.kind === 'interaction') {
        addInteractionToSlide(payload.type, slideId)
        return
      }
      showToast('缩略图只接收互动卡片')
    } catch {
      showToast('请拖入右侧互动卡片')
    }
  }

  const setDragPayload = (event, payload) => {
    event.dataTransfer.effectAllowed = 'copy'
    event.dataTransfer.setData('application/json', JSON.stringify(payload))
  }

  const startInteractionCardDrag = (event, type) => {
    if (event.button !== 0) return
    const origin = { x: event.clientX, y: event.clientY }
    interactionDragRef.current = { type, origin, moved: false }

    const move = (moveEvent) => {
      const drag = interactionDragRef.current
      if (!drag) return
      const moved = Math.abs(moveEvent.clientX - origin.x) > 6 || Math.abs(moveEvent.clientY - origin.y) > 6
      if (moved) {
        drag.moved = true
        document.body.style.cursor = 'grabbing'
        setDragActive(true)
      }
    }

    const up = (upEvent) => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      document.body.style.cursor = ''
      setDragActive(false)

      const drag = interactionDragRef.current
      interactionDragRef.current = null
      if (!drag?.moved) return

      const target = document.elementFromPoint(upEvent.clientX, upEvent.clientY)
      const thumbs = [...document.querySelectorAll('[data-slide-thumb-id]')]
      const thumb = target?.closest?.('[data-slide-thumb-id]') || thumbs.find((node) => {
        const rect = node.getBoundingClientRect()
        return upEvent.clientX >= rect.left && upEvent.clientX <= rect.right && upEvent.clientY >= rect.top - 12 && upEvent.clientY <= rect.bottom + 12
      })
      if (thumb) {
        addInteractionToSlide(drag.type, thumb.dataset.slideThumbId)
        return
      }

      const rect = canvasRef.current?.getBoundingClientRect()
      if (rect && upEvent.clientX >= rect.left && upEvent.clientX <= rect.right && upEvent.clientY >= rect.top && upEvent.clientY <= rect.bottom) {
        addInteractionToCurrentPage(drag.type, {
          x: Math.round(upEvent.clientX - rect.left - 90),
          y: Math.round(upEvent.clientY - rect.top - 32)
        })
      }
    }

    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up, { once: true })
  }

  const updateConfigField = (type, field, value) => {
    setInteractionConfigs((prev) => ({
      ...prev,
      [type]: { ...prev[type], [field.key]: value }
    }))
    markChanged()
  }

  const handleChipField = (type, field, option) => {
    const current = interactionConfigs[type]?.[field.key]
    if (field.kind === 'single') {
      updateConfigField(type, field, option)
      return
    }
    const list = Array.isArray(current) ? current : []
    const next = list.includes(option) ? list.filter((item) => item !== option) : [...list, option]
    updateConfigField(type, field, next)
  }

  const openPreview = () => {
    setPreviewIndex(Math.max(0, activeIndex))
    setPreviewAudience(activeSlide?.kind === 'quizPractice' ? 'board' : 'courseware')
    setPreviewQuizSession(null)
    setPreviewOpen(true)
    showToast('已打开全课件预览')
  }

  const startPreviewQuizSession = (pushLayer) => {
    const questionLayer = (previewSlide?.layers || []).find((layer) => (
      layer.kind === 'quizQuestionBox' && layer.quizId === pushLayer.quizId
    ))
    setPreviewQuizSession({
      slideId: previewSlide?.id,
      quizId: pushLayer.quizId,
      phase: 'collecting',
      question: getLayerQuizQuestion(questionLayer),
      startedAt: Date.now()
    })
    showToast('题目已推送，进入课堂回收流程')
  }

  const updatePreviewQuizPhase = (phase) => {
    setPreviewQuizSession((session) => session ? { ...session, phase } : session)
  }

  const finishPreviewQuizLecture = () => {
    setPreviewQuizSession(null)
    setPreviewIndex((index) => Math.min(slides.length - 1, index + 1))
    showToast(safePreviewIndex >= slides.length - 1 ? '讲评已结束' : '讲评已结束，已进入下一页课件')
  }

  const sendToBoard = () => {
    try {
      localStorage.setItem('bubu-teacher-courseware-preview', JSON.stringify({
        slide: activeIndex + 1,
        title: activeSlide.title,
        binds: slideBindLabels(activeSlide),
        updatedAt: Date.now()
      }))
    } catch {}
    showToast('已保存到本地草稿，并上传云端后发送到白板')
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-50 text-slate-800">
      <div className="h-10 bg-white border-b border-slate-200 flex items-center px-3 gap-2">
        <BookOpen className="w-4 h-4 text-brand-600" />
        <span className="text-sm font-semibold">T04 课件编辑器</span>
        <span className="text-xs text-slate-400 max-w-[280px] truncate">{currentDeckName || '8.2 一元一次不等式'}</span>
        <div className="ml-auto flex items-center gap-1">
          <Link to="/courseware" className="w-8 h-8 hover:bg-slate-100 flex items-center justify-center" title="最小化">
            <Minus className="w-4 h-4 text-slate-500" />
          </Link>
          <button className="w-8 h-8 hover:bg-slate-100 flex items-center justify-center" title="最大化">
            <Square className="w-3.5 h-3.5 text-slate-500" />
          </button>
          <Link to="/courseware" className="w-8 h-8 hover:bg-red-100 flex items-center justify-center" title="关闭">
            <X className="w-4 h-4 text-slate-500" />
          </Link>
        </div>
      </div>

      <div className="h-11 bg-white border-b border-slate-100 flex items-center px-4 gap-5 text-sm">
        <button className="text-slate-700 hover:text-brand-600" onClick={replaceCoursewareFromFile}>文件</button>
        <button className="text-slate-700 hover:text-brand-600">插入</button>
        <button className="text-slate-700 hover:text-brand-600" onClick={() => { setRightTab('interact'); setInteractionPanelOpen(true) }}>互动</button>
        <button className="text-slate-700 hover:text-brand-600" onClick={() => { setRightTab('subject'); setInteractionPanelOpen(true) }}>学科工具</button>
        <button title="撤销 (上一步)" aria-label="撤销" disabled={!history.past.length} onClick={undo} className={cx('w-8 h-8 rounded-md flex items-center justify-center', history.past.length ? 'hover:bg-slate-100' : 'opacity-40 cursor-not-allowed')}>
          <Undo2 className="w-4 h-4 text-slate-500" />
        </button>
        <button title="重做 (下一步)" aria-label="重做" disabled={!history.future.length} onClick={redo} className={cx('w-8 h-8 rounded-md flex items-center justify-center', history.future.length ? 'hover:bg-slate-100' : 'opacity-40 cursor-not-allowed')}>
          <Redo2 className="w-4 h-4 text-slate-500" />
        </button>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={openPreview} className="btn-ghost h-8 px-3">
            <Play className="w-3.5 h-3.5 text-brand-500" /> 预览
          </button>
          <button onClick={sendToBoard} className="btn-primary h-8 px-3">
            <Send className="w-3.5 h-3.5" /> 保存并上传
          </button>
        </div>
      </div>

      <div className="bg-white border-b border-slate-100 px-4 py-2 flex items-center gap-1">
        {toolbar.map((tool) => {
          const Icon = tool.icon
          const active = activeTool === tool.key
          return (
            <button
              key={tool.key}
              title={tool.label}
              onClick={() => handleToolClick(tool)}
              className={cx(
                'w-14 h-12 rounded-md text-[11px] transition flex flex-col items-center justify-center gap-1',
                active ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50'
              )}
            >
              <Icon className="w-4 h-4" />
              <span>{tool.label}</span>
            </button>
          )
        })}
        {selectedLayer && (
          <div className="ml-auto flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs">
            <Move className="w-3.5 h-3.5 text-slate-500" />
            <span className="text-slate-600">已选中：{layerLabel(selectedLayer)}</span>
            <button onClick={copySelectedLayer} className="w-7 h-7 rounded hover:bg-white flex items-center justify-center" title="复制">
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button onClick={deleteSelectedLayer} className="w-7 h-7 rounded hover:bg-red-50 text-red-500 flex items-center justify-center" title="删除">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      <div className={cx('flex-1 grid min-h-0', interactionPanelOpen ? 'grid-cols-[240px_minmax(640px,1fr)_380px]' : 'grid-cols-[240px_minmax(640px,1fr)_52px]')}>
        <aside className="order-1 bg-white border-r border-slate-100 flex flex-col min-h-0">
          <div className="p-4 border-b border-slate-100">
            <div className="flex items-center justify-between">
              <div className="font-semibold text-sm">课堂流程</div>
              <span className="text-[11px] text-slate-500">{slides.length} 页 · {stats.minutes} 分钟</span>
            </div>
            <button onClick={addBlankSlide} className="mt-3 w-full h-8 rounded-md border border-dashed border-brand-300 text-brand-600 text-xs flex items-center justify-center gap-1 hover:bg-brand-50">
              <Plus className="w-3.5 h-3.5" /> 新增环节
            </button>
          </div>

          <div className="flex-1 overflow-auto p-3">
            <div className="relative pl-3">
              <div className="absolute left-[18px] top-2 bottom-3 w-px bg-slate-200" />
              {slides.map((slide, index) => {
                const binds = slideBindLabels(slide)
                const active = slide.id === activeSlideId
                return (
                  <button
                    key={slide.id}
                    onClick={() => selectSlide(slide.id)}
                    className={cx(
                      'relative z-10 w-full text-left rounded-md px-3 py-2.5 pl-8 mb-1 transition',
                      active ? 'bg-brand-50 text-slate-900' : 'hover:bg-slate-50 text-slate-600'
                    )}
                  >
                    <span className={cx(
                      'absolute left-2 top-4 w-3 h-3 rounded-full border-2 bg-white',
                      active ? 'border-brand-500 bg-brand-500 shadow-[0_0_0_3px_#dbeafe]' : index < activeIndex ? 'border-brand-500 bg-brand-500' : 'border-slate-300'
                    )} />
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold truncate">{index + 1}. {slide.name}</div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">{slide.title}</div>
                      </div>
                      <span className="text-[11px] text-slate-400">{slide.time}'</span>
                    </div>
                    {binds.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {binds.map((label) => (
                          <span key={label} className="inline-flex items-center gap-1 rounded border border-emerald-100 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
                            <Sparkles className="w-2.5 h-2.5" /> {label}
                          </span>
                        ))}
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="border-t border-slate-100 bg-slate-50 p-3 text-xs text-slate-500 flex justify-between">
            <span>互动绑定</span>
            <strong className="text-slate-700">{stats.binds} 个</strong>
          </div>
        </aside>

        <main className="order-2 min-w-0 flex flex-col bg-slate-100">
          <div className="h-10 bg-white border-b border-slate-100 flex items-center px-4 text-xs">
            <Layers3 className="w-3.5 h-3.5 text-slate-500 mr-1.5" />
            <span className="font-semibold text-slate-700">第 {activeIndex + 1} 页 · {activeSlide.name}</span>
            <span className="ml-3 text-slate-400">{activeSlide.caption}</span>
            {activeSlide?.pptxElements?.length > 0 && (
              <button
                className="ml-3 rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
                onClick={togglePptxRenderMode}
                title={activeSlide.renderReason || '可在保真原图和可编辑层之间切换'}
              >
                {activeSlide.renderMode === 'editable' ? 'PPTX 可编辑层' : 'PPTX 原图保真'}
              </button>
            )}
            {(selectedLayer?.kind === 'interaction' || selectedLayer?.kind === 'quizQuestionBox') && (
              <button className="ml-auto text-brand-600 hover:underline" onClick={() => openLayerConfig(selectedLayer)}>
                {selectedLayer?.kind === 'quizQuestionBox' ? '配置题目' : '配置互动'}
              </button>
            )}
          </div>

          <div className="flex-1 min-h-0 overflow-auto p-6 flex flex-col items-center">
            <div
              ref={canvasRef}
              onDragOver={(event) => { event.preventDefault(); setDragActive(true) }}
              onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDragActive(false) }}
              onDrop={(event) => { setDragActive(false); handleDrop(event) }}
              className="relative w-full max-w-[800px] aspect-video bg-white border border-slate-200 rounded-lg shadow-soft overflow-hidden"
              onPointerDown={() => {
                setSelectedLayerId(null)
                setSelectedPptxElementId(null)
                setEditingPptxElementId(null)
              }}
            >
              <SlideBase
                slide={activeSlide}
                pageNumber={activeIndex + 1}
                interactivePptx
                selectedPptxElementId={selectedPptxElementId}
                editingPptxElementId={editingPptxElementId}
                onPptxSelect={(index) => {
                  setSelectedPptxElementId(index)
                  if (index != null) setSelectedLayerId(null)
                }}
                onPptxEditingChange={setEditingPptxElementId}
                onPptxElementChange={updatePptxElement}
                onQuizPracticeQuestionAdd={updateQuizPracticeQuestion}
              />
              {(activeSlide.layers || []).map((layer) => (
                <Layer
                  key={layer.id}
                  layer={layer}
                  selected={selectedLayerId === layer.id}
                  onSelect={() => {
                    setSelectedLayerId(layer.id)
                    setSelectedPptxElementId(null)
                    setEditingPptxElementId(null)
                  }}
                  onDragStart={startLayerDrag}
                  onResizeStart={startLayerResize}
                  onChange={updateLayer}
                  onConfig={() => openLayerConfig(layer)}
                />
              ))}
              {dragActive && (
                <div className="pointer-events-none absolute inset-3 z-30 rounded-xl border-2 border-dashed border-brand-400 bg-brand-50/70 backdrop-blur-[1px] grid place-items-center text-slate-700">
                  <div className="flex items-center justify-center gap-5">
                    <div className="grid h-14 w-14 place-items-center rounded-full border border-brand-200 bg-white text-brand-600 shadow-sm">
                      <Sparkles className="h-7 w-7" />
                    </div>
                    <div>
                      <div className="text-lg font-bold">松开以插入互动模块到本页</div>
                      <div className="mt-1 text-sm text-slate-500">支持随堂练、抽人回答</div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-3 w-full max-w-[800px] rounded-lg border border-slate-200 bg-white p-3 flex items-start gap-3 text-xs">
              <div className="w-7 h-7 rounded-md bg-brand-50 text-brand-600 flex items-center justify-center flex-none">
                <PanelRight className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-slate-700">备课说明</div>
                <div className="text-slate-500 mt-0.5">{activeSlide.caption}</div>
              </div>
            </div>
          </div>

          <div className="h-20 bg-white border-t border-slate-100 flex items-center gap-2 px-4 overflow-x-auto">
            <span className="text-[11px] text-slate-400 font-semibold border-r border-slate-200 pr-3">缩略图</span>
            {slides.map((slide, index) => {
              const active = slide.id === activeSlideId
              const binds = slideBindLabels(slide)
              return (
                <button
                  key={slide.id}
                  data-slide-thumb-id={slide.id}
                  onClick={() => selectSlide(slide.id)}
                  onDragOver={(event) => {
                    event.preventDefault()
                    event.dataTransfer.dropEffect = 'copy'
                  }}
                  onDragEnter={() => setThumbnailDropId(slide.id)}
                  onDragLeave={() => setThumbnailDropId((current) => (current === slide.id ? null : current))}
                  onDrop={(event) => handleThumbnailDrop(event, slide.id)}
                  className={cx(
                    'w-20 h-14 rounded-md border p-1 text-left flex-none transition',
                    thumbnailDropId === slide.id ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-100' : active ? 'border-brand-500 bg-brand-50' : binds.length ? 'border-emerald-200 bg-white hover:border-brand-300' : 'border-slate-200 bg-white hover:border-brand-300'
                  )}
                >
                  <div className="text-[10px] font-semibold text-slate-600">P{index + 1}</div>
                  <div className="text-[10px] text-slate-500 truncate mt-0.5">{slide.name}</div>
                  {binds[0] && <div className="text-[9px] text-emerald-600 mt-0.5 truncate">{binds[0]}</div>}
                </button>
              )
            })}
          </div>
        </main>

        <aside className="order-3 bg-white border-l border-slate-100 flex flex-col min-h-0">
          {!interactionPanelOpen ? (
            <button
              onClick={() => setInteractionPanelOpen(true)}
              className="h-full w-full flex flex-col items-center justify-start gap-3 pt-4 text-brand-600 hover:bg-brand-50"
              title="展开互动模块设置"
            >
              <Sparkles className="w-5 h-5" />
              <span className="[writing-mode:vertical-rl] text-xs font-semibold tracking-widest">互动模块设置</span>
            </button>
          ) : (
            <>
          <div className="p-3 border-b border-slate-100 flex-none">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-sm">互动模块设置</div>
                <div className="mt-1 text-[11px] text-slate-500">选择模块后配置题源、触发和回收学情</div>
              </div>
              <button
                onClick={() => setInteractionPanelOpen(false)}
                className="w-7 h-7 rounded-md hover:bg-slate-100 flex items-center justify-center"
                title="收起互动模块设置"
              >
                <X className="w-3.5 h-3.5 text-slate-400" />
              </button>
            </div>
          </div>

          <div className="border-b border-slate-100 bg-slate-50 px-3 pt-2 flex">
            {[
              ['interact', '互动卡片'],
              ['subject', '学科工具']
            ].map(([key, label]) => (
              <button
                key={key}
                onClick={() => setRightTab(key)}
                className={cx(
                  'px-3 pb-2 text-xs font-medium border-b-2 transition',
                  rightTab === key ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-700'
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 min-h-0 overflow-auto p-3">
            <div className="mb-3 rounded-lg border border-blue-100 bg-blue-50 p-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold text-slate-700">当前页面互动</div>
                <button onClick={() => setRightTab('interact')} className="text-[11px] text-brand-600 hover:underline">刷新</button>
              </div>
              <div className="mt-2 space-y-2">
                {slideBindLabels(activeSlide).length ? slideBindLabels(activeSlide).map((label) => (
                  <div key={label} className="flex items-center justify-between rounded-md border border-emerald-100 bg-white px-2.5 py-2 text-xs">
                    <span className="font-semibold text-emerald-700">{label}</span>
                    <span className="text-emerald-500">已配置</span>
                  </div>
                )) : (
                  <div className="rounded-md border border-dashed border-blue-200 bg-white px-3 py-3 text-center text-xs text-slate-500">暂无互动，点击随堂练 + 会在当前页放置题框和推送按钮</div>
                )}
              </div>
            </div>
            {rightTab === 'interact' && (
              <div className="space-y-2">
                {Object.entries(INTERACTIONS).map(([type, item]) => {
                  const Icon = item.icon
                  return (
                    <div
                      key={type}
                      onPointerDown={(event) => startInteractionCardDrag(event, type)}
                      className="w-full rounded-lg border border-slate-200 bg-white p-3 hover:border-brand-300 hover:bg-brand-50/40 transition cursor-grab active:cursor-grabbing flex items-start gap-2"
                    >
                      <div className="min-w-0 flex-1 text-left">
                        <div className="flex items-start gap-3">
                          <div className={cx('w-9 h-9 rounded-lg border flex items-center justify-center flex-none', interactionTone[item.tone])}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-slate-800">{item.label}</span>
                              {type === 'quiz' && <span className="pill bg-emerald-100 text-emerald-700">高频</span>}
                            </div>
                            <div className="text-xs text-slate-500 leading-5 mt-0.5">{item.desc}</div>
                          </div>
                        </div>
                      </div>
                      <button
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                          event.stopPropagation()
                          addInteractionToCurrentPage(type)
                        }}
                        className="mt-1 w-7 h-7 rounded-md text-brand-500 hover:bg-white hover:text-brand-700 flex items-center justify-center"
                        title="插入当前页"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}

            {rightTab === 'subject' && (
              <div className="grid grid-cols-2 gap-2">
                {subjectTools.map((tool) => {
                  const Icon = tool.icon
                  return (
                    <button
                      key={tool.name}
                      draggable
                      onDragStart={(event) => setDragPayload(event, { kind: 'subject', tool })}
                      onClick={() => addSubjectToolPage(tool)}
                      className="rounded-lg border border-slate-200 bg-white p-3 text-left hover:border-brand-300 hover:bg-brand-50/40 cursor-grab active:cursor-grabbing"
                    >
                      <Icon className="w-5 h-5 text-brand-600" />
                      <div className="mt-2 text-sm font-semibold text-slate-800">{tool.name}</div>
                      <div className="mt-1 text-[11px] text-slate-500">{tool.subject}</div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
            </>
          )}
        </aside>
      </div>

      <div className="h-10 bg-white border-t border-slate-100 flex items-center px-4 text-xs text-slate-500">
        <span>第 {activeIndex + 1} / {slides.length} 页</span>
        <Clock3 className="w-3.5 h-3.5 text-slate-400 ml-4" />
        <span className="ml-1">预计 {stats.minutes} 分钟</span>
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 ml-4" />
        <span className="ml-1">{saveState}</span>
        <Cloud className="w-3.5 h-3.5 text-emerald-500 ml-4" />
        <span className="ml-1 text-emerald-600">云端同步成功</span>
        <div className="ml-auto flex items-center gap-3">
          <div className="flex border border-slate-200 rounded overflow-hidden">
            <button className="px-2 py-0.5 bg-slate-100">|</button>
            <button className="px-2 py-0.5">||</button>
          </div>
          <span>92%</span>
          <button>−</button>
          <button>+</button>
          <Maximize2 className="w-3.5 h-3.5" />
        </div>
      </div>

      {toast && (
        <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-sm text-white shadow-lg">
          {toast}
        </div>
      )}

      {importProgress?.active && (
        <ImportProgressOverlay progress={importProgress} />
      )}

      {previewOpen && (
        <div className="fixed inset-0 z-40 bg-slate-950/60 flex items-center justify-center p-8" onMouseDown={(event) => event.target === event.currentTarget && setPreviewOpen(false)}>
          <div className={cx(isQuizPreview ? 'w-[1120px]' : 'w-[960px]', 'max-w-full rounded-lg bg-white shadow-2xl overflow-hidden')}>
            <div className="min-h-12 border-b border-slate-100 px-4 py-2 flex items-center gap-3">
              <div className="font-semibold text-sm">课件预览 · 第 {safePreviewIndex + 1} / {slides.length} 页</div>
              <span className="ml-3 min-w-0 truncate text-xs text-slate-500">{previewSlide?.caption || previewSlide?.name}</span>
              {isQuizPracticePreview && (
                <div className="ml-auto inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-bold">
                  {[
                    ['board', '白板端授课'],
                    ['student', '学生端作答']
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      onClick={() => setPreviewAudience(value)}
                      className={cx(
                        'rounded-md px-3 py-1.5 transition',
                        previewAudience === value ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-500 hover:bg-white hover:text-slate-800'
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
              {isInlineQuizPreview && (
                <div className="ml-auto rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  点击页面上的推送按钮开始授课流程
                </div>
              )}
              <button onClick={() => setPreviewOpen(false)} className={cx(!isQuizPreview && 'ml-auto', 'w-8 h-8 rounded-md hover:bg-slate-100 flex items-center justify-center')}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 bg-slate-100">
              <div className={cx('relative mx-auto aspect-video bg-white rounded-lg border border-slate-200 overflow-hidden', isQuizPreview ? 'max-w-[980px]' : 'max-w-[820px]')}>
                <SlideBase
                  slide={previewSlide}
                  pageNumber={safePreviewIndex + 1}
                  preview
                  audience={isQuizPracticePreview ? previewAudience : 'courseware'}
                />
                {(previewSlide?.layers || []).map((layer) => (
                  <Layer
                    key={layer.id}
                    layer={layer}
                    preview
                    onPreviewPush={layer.kind === 'quizPushButton' ? startPreviewQuizSession : undefined}
                  />
                ))}
                {previewQuizSession?.slideId === previewSlide?.id && (
                  <QuizClassroomFlowOverlay
                    session={previewQuizSession}
                    onPhaseChange={updatePreviewQuizPhase}
                    onEnd={finishPreviewQuizLecture}
                    onClose={() => setPreviewQuizSession(null)}
                  />
                )}
              </div>
              {isQuizPreview && (
                <div className="mx-auto mt-3 max-w-[980px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs leading-5 text-slate-500">
                  {isInlineQuizPreview
                    ? '教师端预览：点击推送后进入作答回收、批阅、讲评流程，结束讲评会自动进入下一页课件。'
                    : previewAudience === 'board'
                      ? '白板端预览展示授课播放态：老师可选择范围并推送，能看到待回收、已批阅和课堂状态。'
                      : '学生端预览只展示作答视角：隐藏正确答案、推送范围和教师批阅控制。'}
                </div>
              )}
              <div className="mt-4 flex items-center justify-between gap-3">
                <button
                  className="btn-ghost h-9 px-3"
                  disabled={safePreviewIndex <= 0}
                  onClick={() => setPreviewIndex((index) => Math.max(0, index - 1))}
                >
                  上一页
                </button>
                <div className="flex min-w-0 flex-1 items-center justify-center gap-1 overflow-x-auto px-2">
                  {slides.map((slide, index) => (
                    <button
                      key={slide.id}
                      onClick={() => setPreviewIndex(index)}
                      className={cx(
                        'h-8 min-w-8 rounded-md border px-2 text-xs font-semibold',
                        index === safePreviewIndex ? 'border-brand-400 bg-brand-50 text-brand-700' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                      )}
                      title={slide.caption || slide.name}
                    >
                      {index + 1}
                    </button>
                  ))}
                </div>
                <button
                  className="btn-ghost h-9 px-3"
                  disabled={safePreviewIndex >= slides.length - 1}
                  onClick={() => setPreviewIndex((index) => Math.min(slides.length - 1, index + 1))}
                >
                  下一页
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {configDialog && configLayer && (
        <InteractionConfigDialog
          type={configDialog.type}
          layer={configLayer}
          configTab={configTab}
          setConfigTab={setConfigTab}
          configs={interactionConfigs[configDialog.type]}
          onChip={handleChipField}
          onText={updateConfigField}
          onLayerChange={(patch) => updateLayerInSlide(configDialog.slideId, configDialog.layerId, patch)}
          onClose={() => setConfigDialog(null)}
          onSave={() => {
            showToast(`${INTERACTIONS[configDialog.type].label} 配置已保存`)
            setConfigDialog(null)
          }}
        />
      )}

      {quizConfigDialog && quizConfigLayer && (
        <InlineQuizQuestionConfigDialog
          layer={quizConfigLayer}
          onClose={() => setQuizConfigDialog(null)}
          onSave={(question) => {
            updateLayerInSlide(quizConfigDialog.slideId, quizConfigDialog.layerId, { question })
            setQuizConfigDialog(null)
            showToast('随堂练题目已保存')
          }}
        />
      )}
    </div>
  )
}

function SlideBase({
  slide,
  pageNumber,
  preview = false,
  audience = 'editor',
  interactivePptx = false,
  selectedPptxElementId = null,
  editingPptxElementId = null,
  onPptxSelect,
  onPptxEditingChange,
  onPptxElementChange,
  onQuizPracticeQuestionAdd
}) {
  if (slide.videoUrl) {
    return (
      <div className="absolute inset-0 bg-slate-950">
        <video src={slide.videoUrl} controls className="h-full w-full bg-black object-contain" />
        <div className="absolute left-4 top-4 rounded-full border border-white/20 bg-black/45 px-3 py-1 text-xs font-semibold text-white">视频页</div>
        <div className="absolute bottom-3 right-4 text-[40px] font-black leading-none text-white/20">{String(pageNumber).padStart(2, '0')}</div>
      </div>
    )
  }
  if (slide.renderMode === 'editable' && slide.pptxElements?.length) {
    const size = slide.pptxSize || { width: 960, height: 540 }
    const targetWidth = preview ? 820 : 800
    const scale = targetWidth / Math.max(1, size.width)
    return (
      <div className="absolute inset-0 overflow-hidden bg-white">
        <PptxSlideRenderer
          elements={slide.pptxElements}
          size={size}
          fill={slide.pptxFill}
          scale={scale}
          pageKey={slide.id || pageNumber}
          interactive={interactivePptx && !preview}
          fidelityOverlay={false}
          selectedId={selectedPptxElementId}
          editingId={editingPptxElementId}
          onSelect={onPptxSelect}
          onEditingChange={onPptxEditingChange}
          onElementChange={onPptxElementChange}
        />
      </div>
    )
  }
  if (slide.bgImage) {
    return (
      <div className="absolute inset-0 bg-white">
        <img src={slide.bgImage} alt={slide.name} draggable={false} className="w-full h-full object-contain" />
      </div>
    )
  }
  if (slide.kind === 'quizPractice') {
    return <QuizPracticeSlide slide={slide} pageNumber={pageNumber} onQuestionAdd={onQuizPracticeQuestionAdd} preview={preview} audience={audience} />
  }
  return (
    <div className="absolute inset-0 p-9">
      <div className="absolute right-4 top-4 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
        云端课件 v14
      </div>
      <div className={cx('inline-flex rounded-full border px-3 py-1 text-xs font-semibold', tagTone[slide.tagTone] || tagTone.blue)}>
        {slide.tag}
      </div>
      <h1 className="mt-4 text-[30px] leading-tight font-bold text-slate-900">{slide.title}</h1>
      <p className="mt-2 text-sm text-slate-500">{slide.subtitle}</p>

      {slide.cards?.length > 0 && (
        <div className="mt-5 grid grid-cols-3 gap-3">
          {slide.cards.slice(0, 3).map(([title, body]) => (
            <div key={`${title}-${body}`} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="text-base font-bold text-brand-700">{title}</div>
              <div className="mt-1 text-xs leading-5 text-slate-600">{body}</div>
            </div>
          ))}
        </div>
      )}

      {slide.bullets?.length > 0 && (
        <div className="mt-5 space-y-2">
          {slide.bullets.map((bullet) => (
            <div key={bullet} className="flex items-start gap-2 text-sm text-slate-700">
              <span className="mt-2 h-1.5 w-1.5 rounded-full bg-brand-500 flex-none" />
              <span>{bullet}</span>
            </div>
          ))}
        </div>
      )}

      {slide.formula && (
        <div className="mt-5 inline-flex max-w-full rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-lg font-bold text-blue-700">
          {slide.formula}
        </div>
      )}

      {slide.numberLine && (
        <div className="absolute left-12 right-12 bottom-12">
          <div className="relative h-px bg-slate-400">
            <div className="absolute -right-1 -top-1 h-2 w-2 rotate-45 border-r border-t border-slate-400" />
          </div>
          <div className="mt-1 flex justify-between text-[11px] text-slate-500">
            {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((num) => (
              <span key={num} className="relative w-8 text-center before:absolute before:left-1/2 before:-top-2 before:h-2 before:w-px before:bg-slate-400">{num}</span>
            ))}
          </div>
        </div>
      )}

      <div className="absolute bottom-4 right-5 text-[44px] font-black leading-none text-brand-50">{String(pageNumber).padStart(2, '0')}</div>
    </div>
  )
}

function ImportProgressOverlay({ progress }) {
  const percent = Number.isFinite(progress.percent) ? Math.max(0, Math.min(100, progress.percent)) : 0
  const hasPageProgress = progress.total > 0
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/45 p-6 backdrop-blur-sm">
      <div className="w-[460px] overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center gap-4 border-b border-slate-100 px-5 py-4">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-600">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
          <div className="min-w-0">
            <div className="text-base font-black text-slate-900">正在导入课件</div>
            <div className="mt-1 truncate text-xs text-slate-500">{progress.fileName || '等待选择本地文件'}</div>
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-bold text-slate-800">{progress.stageText || '处理中'}</span>
            <span className="font-black text-brand-600">{percent}%</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-brand-600 transition-all duration-300" style={{ width: `${percent}%` }} />
          </div>
          <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600">
            {progress.detail || '正在处理文件，请稍等'}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-lg border border-slate-100 bg-white px-2 py-2">
              <div className="font-black text-slate-900">{progress.stage || '-'}</div>
              <div className="mt-1 text-slate-400">阶段</div>
            </div>
            <div className="rounded-lg border border-slate-100 bg-white px-2 py-2">
              <div className="font-black text-slate-900">{hasPageProgress ? `${progress.current}/${progress.total}` : '-'}</div>
              <div className="mt-1 text-slate-400">页数</div>
            </div>
            <div className="rounded-lg border border-slate-100 bg-white px-2 py-2">
              <div className="font-black text-slate-900">{progress.fileName ? '已选择' : '待选择'}</div>
              <div className="mt-1 text-slate-400">文件</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function QuizClassroomFlowOverlay({ session, onPhaseChange, onEnd, onClose }) {
  const question = session.question || makeQuizQuestionDraft()
  const phase = session.phase || 'collecting'
  const phases = [
    ['collecting', '作答中'],
    ['review', '批阅'],
    ['lecture', '讲评']
  ]
  const options = Array.isArray(question.options) ? question.options.filter(Boolean) : []

  return (
    <div className="absolute inset-0 z-30 bg-slate-950/70 p-5 text-slate-900 backdrop-blur-sm">
      <div className="flex h-full flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex h-14 items-center gap-3 border-b border-slate-100 px-5">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-brand-600 text-white">
            <Send className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-black text-slate-900">随堂练授课流程</div>
            <div className="truncate text-[11px] text-slate-500">{question.questionType} · 全班 45 人</div>
          </div>
          <div className="ml-auto inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-bold">
            {phases.map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => onPhaseChange(value)}
                className={cx('rounded-md px-3 py-1.5 transition', phase === value ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-500 hover:bg-white hover:text-slate-800')}
              >
                {label}
              </button>
            ))}
          </div>
          <button type="button" onClick={onClose} className="grid h-8 w-8 place-items-center rounded-md hover:bg-slate-100">
            <X className="h-4 w-4 text-slate-500" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-auto bg-slate-50 p-5">
          {phase === 'collecting' && (
            <div className="grid h-full min-h-[290px] grid-cols-[1fr_280px] gap-4">
              <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-black text-white">已推送</span>
                  <span className="text-xs font-bold text-orange-500">剩余 00:{String(Math.max(0, Number(question.countdown || 60) - 18)).padStart(2, '0')}</span>
                </div>
                <div className="mt-4 whitespace-pre-wrap text-xl font-black leading-8 text-slate-900">{question.text}</div>
                {question.imageUrl && <img src={question.imageUrl} alt={question.imageName || '题目图片'} className="mt-4 max-h-[130px] w-full rounded-lg border border-slate-100 bg-slate-50 object-contain" />}
                {options.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {options.map((option) => (
                      <div key={option} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-700">{option}</div>
                    ))}
                  </div>
                )}
              </div>
              <div className="space-y-3">
                {[
                  ['已提交', '38', '45'],
                  ['自动批阅', options.length ? '38' : '0', '38'],
                  ['待人工确认', options.length ? '0' : '12', options.length ? '0' : '12']
                ].map(([label, value, total]) => (
                  <div key={label} className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
                    <div className="text-xs font-bold text-slate-500">{label}</div>
                    <div className="mt-2 flex items-end gap-1">
                      <span className="text-3xl font-black text-slate-900">{value}</span>
                      <span className="pb-1 text-sm font-bold text-slate-400">/ {total}</span>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.min(100, Math.round(Number(value) / Math.max(1, Number(total)) * 100))}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {phase === 'review' && (
            <div className="grid min-h-[290px] grid-cols-[300px_1fr] gap-4">
              <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
                <div className="text-sm font-black text-slate-900">批阅概览</div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                  <div className="rounded-lg bg-emerald-50 p-3">
                    <div className="text-2xl font-black text-emerald-700">82%</div>
                    <div className="mt-1 text-xs font-bold text-emerald-700">正确率</div>
                  </div>
                  <div className="rounded-lg bg-orange-50 p-3">
                    <div className="text-2xl font-black text-orange-600">7</div>
                    <div className="mt-1 text-xs font-bold text-orange-600">需关注</div>
                  </div>
                </div>
                <div className="mt-4 space-y-2 text-xs text-slate-600">
                  {['张同学 · A · 5分', '李同学 · B · 0分', '王同学 · A · 5分', '陈同学 · 未提交'].map((item) => (
                    <div key={item} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 font-semibold">{item}</div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
                <div className="text-sm font-black text-slate-900">典型答案</div>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-3">
                    <div className="text-xs font-black text-emerald-700">正确样例</div>
                    <div className="mt-2 text-sm leading-6 text-slate-700">同除以 -3，不等号方向改变，x &gt; -2。</div>
                  </div>
                  <div className="rounded-lg border border-rose-100 bg-rose-50 p-3">
                    <div className="text-xs font-black text-rose-700">错误样例</div>
                    <div className="mt-2 text-sm leading-6 text-slate-700">忘记改变方向，写成 x &lt; -2。</div>
                  </div>
                </div>
                <div className="mt-4 rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm leading-6 text-slate-600">
                  当前批阅结果可直接进入讲评，讲评页会带入正确率、错误选项分布和解析要点。
                </div>
              </div>
            </div>
          )}

          {phase === 'lecture' && (
            <div className="grid min-h-[290px] grid-cols-[1fr_280px] gap-4">
              <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
                <div className="text-sm font-black text-slate-900">讲评要点</div>
                <div className="mt-4 whitespace-pre-wrap rounded-lg border border-slate-100 bg-slate-50 p-4 text-lg font-black leading-8 text-slate-900">{question.text}</div>
                <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-blue-900">
                  {question.analysis || '围绕学生错误步骤展开讲评，并保留板书空间。'}
                </div>
              </div>
              <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
                <div className="text-sm font-black text-slate-900">课堂结论</div>
                <div className="mt-3 space-y-2 text-sm text-slate-600">
                  <div className="rounded-lg bg-slate-50 px-3 py-2">正确率 82%，主要错误集中在方向改变。</div>
                  <div className="rounded-lg bg-slate-50 px-3 py-2">保留 7 名学生进入课后针对练。</div>
                  <div className="rounded-lg bg-slate-50 px-3 py-2">讲评结束后继续播放下一页课件。</div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex h-14 items-center justify-between border-t border-slate-100 px-5">
          <button type="button" onClick={() => onPhaseChange('collecting')} className="btn-ghost h-8 px-3 text-xs">回到作答</button>
          {phase === 'collecting' && <button type="button" onClick={() => onPhaseChange('review')} className="btn-primary h-8 px-4 text-xs">进入批阅</button>}
          {phase === 'review' && <button type="button" onClick={() => onPhaseChange('lecture')} className="btn-primary h-8 px-4 text-xs">进入讲评</button>}
          {phase === 'lecture' && <button type="button" onClick={onEnd} className="btn-primary h-8 px-4 text-xs">结束讲评并进入下一页</button>}
        </div>
      </div>
    </div>
  )
}

function QuizPracticeSlide({ slide, pageNumber, onQuestionAdd, preview, audience = 'editor' }) {
  const [pushDialogOpen, setPushDialogOpen] = useState(false)
  const addedQuestion = (slide.quizQuestions || []).find((question) => question.label === slide.addedQuizQuestionType)
  const previewQuestion = preview && (audience === 'board' || audience === 'student')
    ? addedQuestion || (slide.quizQuestions || [])[0]
    : addedQuestion
  const isStudentPreview = preview && audience === 'student'
  const isBoardPreview = preview && audience === 'board'
  const handleQuestionAdd = (questionType) => {
    onQuestionAdd?.(questionType)
    setPushDialogOpen(false)
  }
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#f6f9ff] p-3 text-slate-900">
      <div className={cx('flex items-center justify-between rounded-xl border border-slate-100 bg-white shadow-[0_10px_24px_rgba(15,23,42,0.08)]', previewQuestion ? 'px-4 py-2.5' : 'px-5 py-4')}>
        <div className="flex min-w-0 items-center gap-3">
          <div className={cx('grid place-items-center rounded-full bg-brand-600 text-white shadow-[0_8px_18px_rgba(37,99,235,0.28)]', previewQuestion ? 'h-10 w-10' : 'h-12 w-12')}>
            <FileText className={previewQuestion ? 'h-5 w-5' : 'h-6 w-6'} />
          </div>
          <div className="min-w-0">
            <div className={cx('font-black tracking-tight text-slate-900', previewQuestion ? 'text-[20px]' : 'text-[24px]')}>{slide.title}</div>
            <div className={cx('truncate text-slate-600', previewQuestion ? 'mt-0.5 text-sm' : 'mt-1 text-base')}>比较 2x + 3 与 7 的大小关系，并说明理由。</div>
          </div>
        </div>
        <div className={cx('rounded-lg bg-slate-50 font-semibold text-slate-600', previewQuestion ? 'px-3 py-1.5 text-[11px]' : 'px-4 py-2 text-xs')}>
          {isStudentPreview ? '学生端不显示答案' : '题目始终显示，可收起'}
        </div>
      </div>

      <div className={cx('rounded-xl border border-slate-100 bg-white shadow-[0_10px_24px_rgba(15,23,42,0.07)]', previewQuestion ? 'mt-3 px-5 py-4' : 'mt-4 px-8 py-8')}>
        {previewQuestion ? (
          isStudentPreview ? (
            <QuizStudentQuestionPanel question={previewQuestion} />
          ) : (
            <QuizAddedQuestionPanel
              question={previewQuestion}
              onChange={() => !preview && setPushDialogOpen(true)}
              audience={isBoardPreview ? 'board' : 'editor'}
              preview={preview}
            />
          )
        ) : (
          <div className="grid min-h-[260px] place-items-center text-center">
            <div>
              <div className="relative mx-auto grid h-24 w-24 place-items-center rounded-full bg-brand-50">
                <div className="grid h-14 w-16 place-items-center rounded-lg bg-brand-600 text-white shadow-lg">
                  <FileText className="h-8 w-8" />
                </div>
              </div>
              <div className="mt-5 flex items-center justify-center gap-2 text-2xl font-black text-slate-900">
                <span>准备推送题目给学生</span>
                <Send className="h-7 w-7 -rotate-12 text-brand-500" />
              </div>
              <div className="mt-2 text-sm text-slate-500">编辑期先添加题目，授课时再选择范围并推送给学生。</div>
              <div className="mt-8 flex items-center justify-center gap-5">
                <button
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => setPushDialogOpen(true)}
                  className="inline-flex h-12 min-w-48 items-center justify-center gap-2 rounded-lg bg-brand-600 px-6 text-base font-bold text-white shadow-[0_12px_24px_rgba(37,99,235,0.26)]"
                >
                  <Send className="h-5 w-5" /> 添加题目
                </button>
                <button
                  onPointerDown={(event) => event.stopPropagation()}
                  className="inline-flex h-12 min-w-48 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-6 text-base font-bold text-brand-600"
                >
                  <Play className="h-5 w-5" /> 预览学生端
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {pushDialogOpen && (
        <QuizPushDialog
          typeOptions={slide.quizTypeOptions || []}
          initialType={slide.addedQuizQuestionType || '选择题'}
          onClose={() => setPushDialogOpen(false)}
          onConfirm={handleQuestionAdd}
        />
      )}

      <div className="absolute bottom-3 right-5 text-[36px] font-black leading-none text-brand-100">{String(pageNumber).padStart(2, '0')}</div>
    </div>
  )
}

function QuizStudentQuestionPanel({ question }) {
  const isChoice = question.type === 'choice'
  return (
    <div className="grid min-h-[244px] grid-cols-[1fr_226px] gap-4">
      <div className={cx('rounded-xl border p-3', isChoice ? 'border-blue-100 bg-blue-50/35' : 'border-emerald-100 bg-emerald-50/35')}>
        <div className="flex items-center justify-between">
          <div className={cx('rounded-full px-3.5 py-1 text-sm font-black text-white', isChoice ? 'bg-blue-600' : 'bg-emerald-600')}>
            01 · {question.label}
          </div>
          <div className="text-sm font-bold text-slate-400">{isChoice ? '选择后提交' : '手写后提交'}</div>
        </div>
        <div className="mt-3 text-[20px] font-black text-slate-900">{question.title}</div>
        <div className="mt-1.5 text-sm leading-5 text-slate-700">{question.stem}</div>
        {isChoice ? (
          <div className="mt-4 grid grid-cols-2 gap-2">
            {question.options.map((option) => (
              <div key={option} className="rounded-lg border border-slate-100 bg-white px-3 py-2.5 text-sm font-bold text-slate-700 shadow-sm">{option}</div>
            ))}
          </div>
        ) : (
          <div className="mt-4 h-[92px] rounded-lg border border-dashed border-emerald-200 bg-white p-3">
            <div className="h-full rounded bg-[linear-gradient(#e2e8f0_1px,transparent_1px)] bg-[length:100%_20px]" />
          </div>
        )}
        <div className="mt-3 rounded-lg border border-slate-100 bg-white/85 px-3 py-2 text-xs leading-5 text-slate-500">
          学生端仅显示题干与作答区，提交前不展示正确答案、参考要点和教师批阅统计。
        </div>
      </div>
      <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
        <div className="rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-center text-sm font-black text-brand-700">学生端 · 待作答</div>
        <div className="mt-3 space-y-2 text-sm text-slate-600">
          <div className="rounded-lg bg-white px-3 py-2 shadow-sm">
            <div className="font-black text-slate-800">当前进度</div>
            <div className="mt-1">未提交，等待学生作答</div>
          </div>
          <div className="rounded-lg bg-white px-3 py-2 shadow-sm">
            <div className="font-black text-slate-800">课堂状态</div>
            <div className="mt-1">老师推送后进入本页</div>
          </div>
          <div className="rounded-lg bg-white px-3 py-2 shadow-sm">
            <div className="font-black text-slate-800">可用操作</div>
            <div className="mt-1">{isChoice ? '选择答案并提交' : '手写过程并提交'}</div>
          </div>
        </div>
        <button className="mt-3 w-full rounded-lg bg-brand-600 px-4 py-2 text-sm font-bold text-white shadow-[0_10px_20px_rgba(37,99,235,0.22)]">
          提交答案
        </button>
      </div>
    </div>
  )
}

function QuizAddedQuestionPanel({ question, onChange, audience = 'editor', preview = false }) {
  const isChoice = question.type === 'choice'
  const isBoard = audience === 'board'
  const hidePublicAnswer = isBoard
  return (
    <div className="grid min-h-[244px] grid-cols-[1fr_246px] gap-4">
      <div className={cx('rounded-xl border p-3', isChoice ? 'border-blue-100 bg-blue-50/35' : 'border-emerald-100 bg-emerald-50/35')}>
        <div className="flex items-center justify-between">
          <div className={cx('rounded-full px-3.5 py-1 text-sm font-black text-white', isChoice ? 'bg-blue-600' : 'bg-emerald-600')}>
            01 · {question.label}
          </div>
          <div className="text-sm font-bold text-slate-400">{isChoice ? '自动判分' : '手写回收'}</div>
        </div>
        <div className="mt-3 text-[20px] font-black text-slate-900">{question.title}</div>
        <div className="mt-1.5 text-sm leading-5 text-slate-700">{question.stem}</div>
        {isChoice ? (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {question.options.map((option) => (
              <div key={option} className="rounded-lg border border-white bg-white px-3 py-2 text-sm font-bold text-slate-700 shadow-sm">{option}</div>
            ))}
          </div>
        ) : (
          <div className="mt-3 h-[66px] rounded-lg border border-dashed border-emerald-200 bg-white p-3">
            <div className="h-full rounded bg-[linear-gradient(#e2e8f0_1px,transparent_1px)] bg-[length:100%_18px]" />
          </div>
        )}
        {hidePublicAnswer ? (
          <div className="mt-3 rounded-lg border border-white bg-white/90 px-3 py-2 text-[11px] leading-4 text-slate-500">
            白板端是教室大屏，仅展示题目与作答入口；正确答案、参考要点和批阅结论在讲评阶段由老师手动展开。
          </div>
        ) : (
          <div className="mt-3 rounded-lg border border-white bg-white/90 px-3 py-1.5">
            <div className="text-xs font-black text-slate-800">{question.answer}</div>
            <div className="mt-0.5 text-[11px] leading-4 text-slate-500">{question.hint}</div>
          </div>
        )}
      </div>
      <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
        <div className="rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-center text-sm font-black text-emerald-700">
          {isBoard ? '白板端 · 待推送' : '随堂练 · 待推送'}
        </div>
        <div className="mt-3 space-y-2 text-sm text-slate-600">
          {isBoard && (
            <div className="rounded-lg bg-white px-3 py-2 shadow-sm">
              <div className="font-black text-slate-800">推送范围</div>
              <div className="mt-1">全班 45 人 · 可改为指定/随机</div>
            </div>
          )}
          <div className="rounded-lg bg-white px-3 py-2 shadow-sm">
            <div className="font-black text-slate-800">当前题型</div>
            <div className="mt-1 text-brand-700">{question.label}</div>
          </div>
          <div className="rounded-lg bg-white px-3 py-2 shadow-sm">
            <div className="font-black text-slate-800">{isBoard ? '课堂状态' : '编辑状态'}</div>
            <div className="mt-1">{isBoard ? '待推送 · 已连接 45 人' : '已加入课件，授课时再推送'}</div>
          </div>
          <div className="rounded-lg bg-white px-3 py-2 shadow-sm">
            <div className="font-black text-slate-800">{isBoard ? '回收看板' : '回收方式'}</div>
            <div className="mt-1">{isBoard ? '提交后显示人数与分布，答案讲评手动展开' : isChoice ? '自动判分，统计选项分布' : '手写回收，支持后续 AI 批阅'}</div>
          </div>
        </div>
        {isBoard ? (
          <div className="mt-3 grid gap-2">
            <button className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-bold text-white shadow-[0_10px_20px_rgba(37,99,235,0.24)]">
              <Send className="h-4 w-4" /> 推送题目给学生
            </button>
            <div className="grid grid-cols-3 gap-1 text-center text-[10px] font-bold text-slate-500">
              <div className="rounded bg-white py-1">0 已交</div>
              <div className="rounded bg-white py-1">{isChoice ? '0 已批' : '0 待批'}</div>
              <div className="rounded bg-white py-1">0 异常</div>
            </div>
          </div>
        ) : (
          <button
            onPointerDown={(event) => event.stopPropagation()}
            onClick={onChange}
            disabled={preview}
            className={cx(
              'mt-3 w-full rounded-lg border border-brand-200 bg-white px-4 py-2 text-sm font-bold text-brand-600',
              preview ? 'cursor-default opacity-70' : 'hover:bg-brand-50'
            )}
          >
            更换题型
          </button>
        )}
      </div>
    </div>
  )
}

function QuizPushDialog({ typeOptions, initialType, onClose, onConfirm }) {
  const [selectedType, setSelectedType] = useState(initialType)
  const selectableTypes = new Set(['选择题', '手写题'])
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/35 p-4">
      <div className="w-[720px] rounded-xl bg-white shadow-2xl">
        <div className="flex h-14 items-center border-b border-slate-100 px-5">
          <div>
            <div className="text-base font-black text-slate-900">选择题型与添加范围</div>
            <div className="text-xs text-slate-500">编辑期确认添加题目，授课期再执行真实推送</div>
          </div>
          <button onClick={onClose} className="ml-auto grid h-8 w-8 place-items-center rounded-lg hover:bg-slate-100">
            <X className="h-4 w-4 text-slate-500" />
          </button>
        </div>

        <div className="grid grid-cols-[1.1fr_1fr] gap-4 p-5">
          <div>
            <div className="text-sm font-bold text-slate-800">题型配置</div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {typeOptions.map((type) => {
                const enabled = selectableTypes.has(type)
                return (
                  <button
                    key={type}
                    type="button"
                    disabled={!enabled}
                    onClick={() => enabled && setSelectedType(type)}
                    className={cx(
                      'rounded-lg border px-3 py-2.5 text-left text-sm font-bold transition',
                      selectedType === type ? 'border-brand-300 bg-brand-50 text-brand-700' : 'border-slate-200 bg-slate-50 text-slate-500',
                      enabled ? 'hover:border-brand-300 hover:bg-brand-50/70' : 'cursor-not-allowed opacity-70'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span>{type}</span>
                      {selectedType === type && <CheckCircle2 className="h-4 w-4" />}
                    </div>
                    <div className="mt-1 text-[11px] font-normal">{enabled ? '可添加到当前页' : '后续可加入'}</div>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <div className="text-sm font-bold text-slate-800">添加范围</div>
            <div className="mt-3 space-y-2">
              {['推送到全班', '选择指定学生', '随机抽取学生'].map((range, index) => (
                <div key={range} className={cx('rounded-lg border p-3 text-center', index === 0 ? 'border-brand-300 bg-brand-50 text-brand-700' : 'border-slate-200 bg-white text-slate-600')}>
                  <div className="text-2xl font-black">{index === 0 ? '45' : index === 1 ? '自选' : '6'}</div>
                  <div className="mt-1 text-xs font-bold">{range.replace('推送', '预设')}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex h-14 items-center justify-between border-t border-slate-100 px-5">
          <button onClick={onClose} className="rounded-lg border border-slate-200 px-5 py-2 text-sm font-bold text-slate-600">取消</button>
          <button onClick={() => onConfirm(selectedType)} className="rounded-lg bg-brand-600 px-6 py-2 text-sm font-bold text-white">确认添加</button>
        </div>
      </div>
    </div>
  )
}

function QuizQuestionConfigDialog({ layer, onClose, onSave }) {
  const [tab, setTab] = useState('manual')
  const [draft, setDraft] = useState(() => getLayerQuizQuestion(layer))
  const [bankType, setBankType] = useState('全部')
  const [bankDiff, setBankDiff] = useState('全部')
  const [bankKeyword, setBankKeyword] = useState('')
  const bankTypes = useMemo(() => ['全部', ...new Set(bankQuestions.map((question) => question.type))], [])
  const bankDiffs = ['全部', '容易', '适中', '困难']
  const filteredBankQuestions = useMemo(() => bankQuestions.filter((question) => {
    if (bankType !== '全部' && question.type !== bankType) return false
    if (bankDiff !== '全部' && question.diff !== bankDiff) return false
    const keyword = bankKeyword.trim()
    if (keyword && !question.stem.includes(keyword) && !question.kp.includes(keyword)) return false
    return true
  }), [bankType, bankDiff, bankKeyword])

  const patchDraft = (patch) => setDraft((current) => ({ ...current, ...patch }))
  const setOption = (index, value) => {
    patchDraft({ options: (draft.options || []).map((option, itemIndex) => itemIndex === index ? value : option) })
  }
  const addOption = () => patchDraft({ options: [...(draft.options || []), `选项${(draft.options || []).length + 1}`] })
  const removeOption = (index) => {
    const options = (draft.options || []).filter((_, itemIndex) => itemIndex !== index)
    patchDraft({ options: options.length ? options : ['A. 正确', 'B. 错误'] })
  }
  const pickImage = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => patchDraft({ imageUrl: String(reader.result || ''), imageName: file.name })
    reader.readAsDataURL(file)
  }
  const useBankQuestion = (question) => {
    setDraft(makeQuestionDraftFromBank(question))
    setTab('manual')
  }
  const questionTypeOptions = useMemo(() => [...new Set([...quizTypes, draft.questionType].filter(Boolean))], [draft.questionType])
  const canShowOptions = ['单选题', '多选题', '选择题', '判断题'].includes(draft.questionType)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-6" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="flex max-h-[88vh] w-[940px] max-w-full flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex h-14 items-center gap-3 border-b border-slate-100 px-5">
          <div className="grid h-9 w-9 place-items-center rounded-lg border border-emerald-100 bg-emerald-50 text-emerald-700">
            <FileText className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-black text-slate-900">配置随堂练题目</div>
            <div className="truncate text-[11px] text-slate-500">题框不能直接输入，所有内容从这里维护</div>
          </div>
          <button onClick={onClose} className="ml-auto grid h-8 w-8 place-items-center rounded-md hover:bg-slate-100">
            <X className="h-4 w-4 text-slate-500" />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-[1fr_300px]">
          <div className="min-h-0 overflow-auto p-5">
            <div className="mb-4 inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-bold">
              {[
                ['manual', '输入文本'],
                ['image', '插入图片'],
                ['bank', '从题库选题']
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setTab(value)}
                  className={cx('rounded-md px-3 py-1.5 transition', tab === value ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-500 hover:bg-white hover:text-slate-800')}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab === 'manual' && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <label className="block">
                    <span className="label">题型</span>
                    <select className="input mt-1 w-full" value={draft.questionType} onChange={(event) => patchDraft({ questionType: event.target.value })}>
                      {questionTypeOptions.map((type) => <option key={type}>{type}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className="label">分值</span>
                    <input className="input mt-1 w-full" value={draft.score} onChange={(event) => patchDraft({ score: event.target.value })} />
                  </label>
                  <label className="block">
                    <span className="label">倒计时（秒）</span>
                    <input className="input mt-1 w-full" value={draft.countdown} onChange={(event) => patchDraft({ countdown: event.target.value })} />
                  </label>
                </div>

                <label className="block">
                  <span className="label">题干文本</span>
                  <textarea
                    className="input mt-1 min-h-[118px] w-full resize-none py-2 leading-5"
                    value={draft.text}
                    onChange={(event) => patchDraft({ text: event.target.value, source: draft.source || '手动录入' })}
                  />
                </label>

                {canShowOptions && (
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="label">选项</span>
                      <button type="button" onClick={addOption} className="text-xs font-bold text-brand-600 hover:underline">添加选项</button>
                    </div>
                    <div className="space-y-2">
                      {(draft.options || []).map((option, index) => (
                        <div key={`${index}-${option}`} className="flex items-center gap-2">
                          <span className="w-6 text-center text-xs font-bold text-slate-400">{String.fromCharCode(65 + index)}</span>
                          <input className="input h-8 flex-1" value={option} onChange={(event) => setOption(index, event.target.value)} />
                          <button type="button" onClick={() => removeOption(index)} className="grid h-8 w-8 place-items-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-500">
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="label">正确答案</span>
                    <input className="input mt-1 w-full" value={draft.answer} onChange={(event) => patchDraft({ answer: event.target.value })} />
                  </label>
                  <label className="block">
                    <span className="label">来源</span>
                    <input className="input mt-1 w-full" value={draft.source} onChange={(event) => patchDraft({ source: event.target.value })} />
                  </label>
                </div>
                <label className="block">
                  <span className="label">解析 / 讲评要点</span>
                  <textarea className="input mt-1 min-h-[78px] w-full resize-none py-2 leading-5" value={draft.analysis} onChange={(event) => patchDraft({ analysis: event.target.value })} />
                </label>
              </div>
            )}

            {tab === 'image' && (
              <div className="space-y-4">
                <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-5 text-center">
                  <ImageIcon className="mx-auto h-8 w-8 text-brand-500" />
                  <div className="mt-2 text-sm font-bold text-slate-800">插入题目图片</div>
                  <div className="mt-1 text-xs text-slate-500">可用于几何图、教材截图或拍照题干</div>
                  <label className="mt-4 inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-bold text-white">
                    <ImageIcon className="h-4 w-4" /> 选择图片
                    <input type="file" accept="image/*" onChange={pickImage} className="hidden" />
                  </label>
                </div>
                {draft.imageUrl ? (
                  <div className="rounded-lg border border-slate-100 bg-white p-3">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-700">{draft.imageName || '题目图片'}</span>
                      <button type="button" onClick={() => patchDraft({ imageUrl: '', imageName: '' })} className="text-red-500 hover:underline">移除</button>
                    </div>
                    <img src={draft.imageUrl} alt={draft.imageName || '题目图片'} className="max-h-[240px] w-full rounded-md bg-slate-50 object-contain" />
                  </div>
                ) : (
                  <div className="rounded-lg border border-slate-100 bg-white px-3 py-8 text-center text-sm text-slate-400">尚未插入图片</div>
                )}
              </div>
            )}

            {tab === 'bank' && (
              <div className="space-y-3">
                <div className="grid grid-cols-[1fr_1fr_180px] gap-2">
                  <select className="input w-full" value={bankType} onChange={(event) => setBankType(event.target.value)}>
                    {bankTypes.map((type) => <option key={type}>{type}</option>)}
                  </select>
                  <select className="input w-full" value={bankDiff} onChange={(event) => setBankDiff(event.target.value)}>
                    {bankDiffs.map((diff) => <option key={diff}>{diff}</option>)}
                  </select>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input className="input w-full pl-8" value={bankKeyword} onChange={(event) => setBankKeyword(event.target.value)} placeholder="搜索题干" />
                  </div>
                </div>
                <div className="max-h-[420px] overflow-auto rounded-lg border border-slate-100">
                  {filteredBankQuestions.map((question) => (
                    <button
                      key={question.id}
                      type="button"
                      onClick={() => useBankQuestion(question)}
                      className="block w-full border-b border-slate-50 px-4 py-3 text-left hover:bg-brand-50/50"
                    >
                      <div className="flex items-start gap-3">
                        <Database className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold leading-5 text-slate-800">{question.stem}</div>
                          {question.lines?.slice(0, 2).map((line) => (
                            <div key={line} className="mt-1 whitespace-pre-wrap text-xs text-slate-500">{line}</div>
                          ))}
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <span className="pill bg-slate-100 text-slate-500">{question.kp}</span>
                            <span className="pill bg-slate-100 text-slate-500">{question.type}</span>
                            <span className={cx('pill', diffStyle[question.diff])}>{question.diff}</span>
                          </div>
                        </div>
                        {draft.bankQuestionId === question.id && <Check className="h-4 w-4 shrink-0 text-emerald-600" />}
                      </div>
                    </button>
                  ))}
                  {!filteredBankQuestions.length && (
                    <div className="py-12 text-center text-sm text-slate-400">没有匹配的题目</div>
                  )}
                </div>
              </div>
            )}
          </div>

          <QuizQuestionPreviewCard question={draft} />
        </div>

        <div className="flex h-14 items-center justify-between border-t border-slate-100 px-5">
          <div className="text-xs text-slate-500">保存后会更新当前课件页上的随堂练题框</div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="btn-ghost h-8 px-4 text-xs">取消</button>
            <button type="button" onClick={() => onSave(draft)} className="btn-primary h-8 px-4 text-xs">
              <Save className="h-3.5 w-3.5" /> 保存题目
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function QuizQuestionPreviewCard({ question }) {
  const options = Array.isArray(question.options) ? question.options.filter(Boolean) : []
  return (
    <div className="min-h-0 border-l border-slate-100 bg-slate-50 p-4">
      <div className="text-xs font-bold text-slate-500">学生端预览</div>
      <div className="mt-3 rounded-xl border border-slate-100 bg-white p-3 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-brand-600 px-3 py-1 text-xs font-black text-white">01 · {question.questionType}</span>
          <span className="text-xs font-bold text-orange-500">{question.countdown}秒</span>
        </div>
        <div className="mt-3 whitespace-pre-wrap text-sm font-bold leading-5 text-slate-900">{question.text}</div>
        {question.imageUrl && (
          <img src={question.imageUrl} alt={question.imageName || '题目图片'} className="mt-3 max-h-[160px] w-full rounded-lg border border-slate-100 bg-slate-50 object-contain" />
        )}
        {options.length > 0 && (
          <div className="mt-3 space-y-2">
            {options.map((option, index) => (
              <div key={`${index}-${option}`} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
                {option}
              </div>
            ))}
          </div>
        )}
        <button type="button" className="mt-4 w-full rounded-lg bg-brand-600 px-4 py-2 text-sm font-bold text-white">提交答案</button>
      </div>
      <div className="mt-3 rounded-lg border border-slate-100 bg-white px-3 py-2 text-xs leading-5 text-slate-500">
        教师端保留答案和解析；学生提交前不会看到这些内容。
      </div>
    </div>
  )
}

function InlineQuizQuestionConfigDialog({ layer, onClose, onSave }) {
  const [tab, setTab] = useState('manual')
  const [draft, setDraft] = useState(() => {
    const source = getLayerQuizQuestion(layer)
    return {
      ...source,
      questionType: source.questionType === '主观题' ? '主观题' : '选择题',
      source: '',
      analysis: ''
    }
  })
  const [bankChapter, setBankChapter] = useState(null)
  const [bankScene, setBankScene] = useState('作业')
  const [bankType, setBankType] = useState('全部')
  const [bankDiff, setBankDiff] = useState('全部')
  const [bankSource, setBankSource] = useState('全部来源')
  const [bankOnlyNew, setBankOnlyNew] = useState(false)
  const [bankKeyword, setBankKeyword] = useState('')
  const [bankSort, setBankSort] = useState('综合')
  const [selectedBankId, setSelectedBankId] = useState(draft.bankQuestionId)

  const filteredBankQuestions = useMemo(() => bankQuestions.filter((question) => {
    if (!inChapter(question, bankChapter)) return false
    if (!bankMatchesScene(question, bankScene)) return false
    if (bankType !== '全部' && question.type !== bankType) return false
    if (bankDiff !== '全部' && question.diff !== bankDiff) return false
    if (!bankMatchesSource(question, bankSource)) return false
    if (bankOnlyNew && !(question.source.includes('2024-2025') || question.source.includes('本学期') || question.id >= 6)) return false
    const keyword = bankKeyword.trim()
    if (keyword && !question.stem.includes(keyword) && !question.kp.includes(keyword)) return false
    return true
  }).sort((a, b) => {
    if (bankSort !== '最新') return 0
    const bNew = Number(b.source.includes('2024-2025') || b.source.includes('本学期') || b.id >= 6)
    const aNew = Number(a.source.includes('2024-2025') || a.source.includes('本学期') || a.id >= 6)
    return bNew - aNew || b.id - a.id
  }), [bankChapter, bankScene, bankType, bankDiff, bankSource, bankOnlyNew, bankKeyword, bankSort])

  const patchDraft = (patch) => setDraft((current) => ({ ...current, ...patch }))
  const isChoice = draft.questionType !== '主观题'
  const selectedBankQuestion = bankQuestions.find((question) => question.id === selectedBankId)

  const setOption = (index, value) => {
    patchDraft({ options: (draft.options || []).map((option, itemIndex) => itemIndex === index ? value : option) })
  }
  const addOption = () => {
    const index = (draft.options || []).length
    patchDraft({ options: [...(draft.options || []), `${String.fromCharCode(65 + index)}. 选项${index + 1}`] })
  }
  const removeOption = (index) => {
    const options = (draft.options || []).filter((_, itemIndex) => itemIndex !== index)
    const nextAnswer = options.some((_, itemIndex) => String.fromCharCode(65 + itemIndex) === draft.answer) ? draft.answer : 'A'
    patchDraft({ options: options.length ? options : ['A. 正确', 'B. 错误'], answer: nextAnswer })
  }
  const pickImage = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => patchDraft({ imageUrl: String(reader.result || ''), imageName: file.name })
    reader.readAsDataURL(file)
  }
  const useBankQuestion = (question) => {
    setSelectedBankId(question.id)
    setDraft(makeQuestionDraftFromBank(question))
  }
  const saveDraft = () => {
    const questionType = draft.questionType === '主观题' ? '主观题' : '选择题'
    onSave({
      ...draft,
      source: '',
      questionType,
      analysis: '',
      answer: questionType === '主观题' ? '' : (draft.answer || 'A'),
      options: questionType === '主观题' ? [] : ((draft.options || []).filter(Boolean).length ? (draft.options || []).filter(Boolean) : ['A. 正确', 'B. 错误'])
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-6" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="flex max-h-[88vh] w-[900px] max-w-full flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex h-14 items-center gap-3 border-b border-slate-100 px-5">
          <div className="grid h-9 w-9 place-items-center rounded-lg border border-blue-100 bg-blue-50 text-blue-700">
            <FileText className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-black text-slate-900">配置随堂练题目</div>
            <div className="truncate text-[11px] text-slate-500">题框不能直接输入，所有内容从这里维护</div>
          </div>
          <button onClick={onClose} className="ml-auto grid h-8 w-8 place-items-center rounded-md hover:bg-slate-100">
            <X className="h-4 w-4 text-slate-500" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-auto p-5">
          <div className="mb-4 inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-bold">
            {[
              ['manual', '输入文本'],
              ['image', '插入图片'],
              ['bank', '从题库选题']
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setTab(value)}
                className={cx('rounded-md px-3 py-1.5 transition', tab === value ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-500 hover:bg-white hover:text-slate-800')}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'manual' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <label className="block">
                  <span className="label">题型</span>
                  <select className="input mt-1 w-full" value={isChoice ? '选择题' : '主观题'} onChange={(event) => patchDraft({ questionType: event.target.value })}>
                    {quizTypes.map((type) => <option key={type}>{type}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="label">分值</span>
                  <input className="input mt-1 w-full" value={draft.score} onChange={(event) => patchDraft({ score: event.target.value })} />
                </label>
                <label className="block">
                  <span className="label">倒计时（秒）</span>
                  <input className="input mt-1 w-full" value={draft.countdown} onChange={(event) => patchDraft({ countdown: event.target.value })} />
                </label>
              </div>

              <label className="block">
                <span className="label">题干文本</span>
                <textarea
                  className="input mt-1 min-h-[150px] w-full resize-none py-2 leading-5"
                  value={draft.text}
                  onChange={(event) => patchDraft({ text: event.target.value })}
                />
              </label>

              {isChoice && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="label">选项与正确答案</span>
                    <button type="button" onClick={addOption} className="text-xs font-bold text-brand-600 hover:underline">添加选项</button>
                  </div>
                  <div className="space-y-2">
                    {(draft.options || []).map((option, index) => {
                      const letter = String.fromCharCode(65 + index)
                      const checked = (draft.answer || 'A') === letter
                      return (
                        <div key={`${index}-${option}`} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => patchDraft({ answer: letter })}
                            className={cx('h-8 w-8 rounded-md border text-xs font-black', checked ? 'border-brand-500 bg-brand-50 text-brand-600' : 'border-slate-200 bg-white text-slate-500')}
                          >
                            {letter}
                          </button>
                          <input className="input h-8 flex-1" value={option} onChange={(event) => setOption(index, event.target.value)} />
                          <button type="button" onClick={() => removeOption(index)} className="grid h-8 w-8 place-items-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-500">
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'image' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-5 text-center">
                <ImageIcon className="mx-auto h-8 w-8 text-brand-500" />
                <div className="mt-2 text-sm font-bold text-slate-800">插入题目图片</div>
                <div className="mt-1 text-xs text-slate-500">可用于几何图、教材截图或拍照题干</div>
                <label className="mt-4 inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-bold text-white">
                  <ImageIcon className="h-4 w-4" /> 选择图片
                  <input type="file" accept="image/*" onChange={pickImage} className="hidden" />
                </label>
              </div>
              {draft.imageUrl ? (
                <div className="rounded-lg border border-slate-100 bg-white p-3">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700">{draft.imageName || '题目图片'}</span>
                    <button type="button" onClick={() => patchDraft({ imageUrl: '', imageName: '' })} className="text-red-500 hover:underline">移除</button>
                  </div>
                  <img src={draft.imageUrl} alt={draft.imageName || '题目图片'} className="max-h-[300px] w-full rounded-md bg-slate-50 object-contain" />
                </div>
              ) : (
                <div className="rounded-lg border border-slate-100 bg-white px-3 py-8 text-center text-sm text-slate-400">尚未插入图片</div>
              )}
            </div>
          )}

          {tab === 'bank' && (
            <div className="grid h-[520px] min-h-0 grid-cols-[224px_1fr] gap-4">
              <div className="card flex min-h-0 flex-col overflow-hidden">
                <div className="shrink-0 border-b border-slate-100 px-3 py-3">
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="pill bg-brand-50 text-brand-600">{TEXTBOOK.press}</span>
                    <span className="text-slate-500">{TEXTBOOK.grade}</span>
                  </div>
                </div>
                <div className="min-h-0 flex-1 overflow-auto p-2">
                  <ChapterTree nodes={chapterTree} value={bankChapter} onChange={setBankChapter} />
                </div>
              </div>

              <div className="flex min-h-0 flex-col gap-3">
                <div className="card shrink-0 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <MiniFilterRow label="场景" options={bankScenes} value={bankScene} onChange={setBankScene} />
                      <MiniFilterRow label="题型" options={bankTypes} value={bankType} onChange={setBankType} />
                      <MiniFilterRow label="难度" options={bankDiffs} value={bankDiff} onChange={setBankDiff} />
                      <div className="flex items-center gap-2">
                        <span className="w-9 shrink-0 text-sm text-slate-400">来源</span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {bankSources.map((source) => <MiniChip key={source} active={bankSource === source} onClick={() => setBankSource(source)}>{source}</MiniChip>)}
                          <label className="ml-1 flex cursor-pointer items-center gap-1 text-xs text-slate-500">
                            <input type="checkbox" checked={bankOnlyNew} onChange={(event) => setBankOnlyNew(event.target.checked)} className="accent-brand-600" />
                            只看新题
                          </label>
                        </div>
                      </div>
                    </div>
                    <div className="relative w-[190px] shrink-0">
                      <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input className="input w-full pl-8" value={bankKeyword} onChange={(event) => setBankKeyword(event.target.value)} placeholder="在结果中搜索" />
                    </div>
                  </div>
                </div>

                <div className="card flex min-h-0 flex-1 flex-col overflow-hidden">
                  <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-4 py-2.5">
                    <div className="flex items-center gap-4 text-sm">
                      {['综合', '最新'].map((sort) => (
                        <button key={sort} type="button" onClick={() => setBankSort(sort)} className={bankSort === sort ? 'font-medium text-brand-600' : 'text-slate-500 hover:text-slate-700'}>{sort}</button>
                      ))}
                      <span className="text-xs text-slate-400">题量 {filteredBankQuestions.length} 道</span>
                    </div>
                    {selectedBankQuestion && <span className="text-xs font-bold text-brand-600">已选：{selectedBankQuestion.no} 题</span>}
                  </div>
                  <div className="min-h-0 flex-1 overflow-y-auto divide-y divide-slate-50">
                    {filteredBankQuestions.map((question) => {
                      const selected = selectedBankId === question.id
                      return (
                        <button
                          key={question.id}
                          type="button"
                          onClick={() => useBankQuestion(question)}
                          className={cx('flex w-full gap-3 px-4 py-3.5 text-left transition', selected ? 'bg-brand-50/60' : 'hover:bg-slate-50/60')}
                        >
                          <span className={cx('mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition', selected ? 'border-brand-600 bg-brand-600' : 'border-slate-300')}>
                            {selected && <Check className="h-3 w-3 text-white" />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm leading-relaxed text-slate-800">
                              <span className="mr-1 font-medium text-slate-500">{question.no}.</span>{question.stem}
                            </div>
                            {question.lines?.map((line, index) => (
                              <div key={`${question.id}-${index}`} className="mt-1 whitespace-pre-wrap font-mono text-[13px] text-slate-500">{line}</div>
                            ))}
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <span className="pill bg-slate-100 text-slate-500">{question.kp}</span>
                              <span className="pill bg-slate-100 text-slate-500">{question.type}</span>
                              <span className={cx('pill', diffStyle[question.diff])}>{question.diff}</span>
                              <span className="text-xs text-slate-400">{question.minutes} 分钟</span>
                            </div>
                          </div>
                          <span className={cx('self-start rounded-lg border px-3 py-1.5 text-xs font-medium', selected ? 'border-brand-200 bg-white text-brand-600' : 'border-slate-200 text-slate-500')}>{selected ? '已选择' : '选择'}</span>
                        </button>
                      )
                    })}
                    {!filteredBankQuestions.length && (
                      <div className="py-16 text-center text-sm text-slate-400">没有匹配的题目，试试调整筛选条件</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex h-14 items-center justify-between border-t border-slate-100 px-5">
          <div className="text-xs text-slate-500">
            {tab === 'bank'
              ? selectedBankQuestion ? `已选择 1 题：${selectedBankQuestion.stem.slice(0, 28)}${selectedBankQuestion.stem.length > 28 ? '…' : ''}` : '从题库中选择 1 道题'
              : '保存后会更新当前课件页上的随堂练题框'}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="btn-ghost h-8 px-4 text-xs">取消</button>
            <button type="button" onClick={saveDraft} disabled={tab === 'bank' && !selectedBankQuestion} className="btn-primary h-8 px-4 text-xs disabled:opacity-40">
              <Save className="h-3.5 w-3.5" /> 保存题目
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function MiniFilterRow({ label, options, value, onChange }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-9 shrink-0 text-sm text-slate-400">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => <MiniChip key={option} active={value === option} onClick={() => onChange(option)}>{option}</MiniChip>)}
      </div>
    </div>
  )
}

function MiniChip({ active, children, onClick }) {
  return (
    <button type="button" onClick={onClick} className={cx('rounded px-2.5 py-1 text-xs transition', active ? 'bg-brand-600 font-medium text-white' : 'text-slate-500 hover:bg-slate-100')}>
      {children}
    </button>
  )
}

function QuizSelectionDots() {
  const dot = 'pointer-events-none absolute h-3 w-3 rounded-full border-2 border-white bg-blue-500 shadow-sm'
  return (
    <>
      <span className={cx(dot, '-left-1.5 -top-1.5')} />
      <span className={cx(dot, 'left-1/2 -top-1.5 -translate-x-1/2')} />
      <span className={cx(dot, '-right-1.5 -top-1.5')} />
      <span className={cx(dot, '-left-1.5 top-1/2 -translate-y-1/2')} />
      <span className={cx(dot, '-right-1.5 top-1/2 -translate-y-1/2')} />
      <span className={cx(dot, '-bottom-1.5 -left-1.5')} />
      <span className={cx(dot, 'bottom-[-6px] left-1/2 -translate-x-1/2')} />
      <span className={cx(dot, '-bottom-1.5 -right-1.5')} />
    </>
  )
}

function QuizDragDot({ layer, onDragStart }) {
  return (
    <button
      onPointerDown={(event) => onDragStart(event, layer)}
      className="absolute -left-1.5 -top-1.5 z-20 h-3.5 w-3.5 rounded-full border-2 border-white bg-blue-500 shadow-sm cursor-move"
      title="拖动"
    />
  )
}

function QuizResizeDot({ layer, onResizeStart }) {
  return (
    <button
      onPointerDown={(event) => onResizeStart(event, layer)}
      className="absolute -bottom-1.5 -right-1.5 z-20 h-3.5 w-3.5 rounded-full border-2 border-white bg-blue-500 shadow-sm cursor-nwse-resize"
      title="缩放"
    />
  )
}

function Layer({ layer, selected, onSelect, onDragStart, onResizeStart, onChange, onConfig, onPreviewPush, preview }) {
  const isBareVisualMedia = layer.kind === 'media' && (layer.mediaType === 'image' || layer.mediaType === 'video') && layer.mediaUrl
  const style = {
    left: layer.x,
    top: layer.y,
    width: layer.w,
    height: layer.h
  }
  const common = cx(
    'absolute z-10 rounded-lg border shadow-[0_8px_22px_rgba(15,23,42,0.12)]',
    selected && !preview && !isBareVisualMedia ? 'ring-2 ring-brand-300 ring-offset-2' : ''
  )

  const stop = (event) => {
    event.stopPropagation()
    if (!preview) onSelect?.()
  }

  if (layer.kind === 'quizQuestionBox') {
    const question = getLayerQuizQuestion(layer)
    const optionList = Array.isArray(question.options) ? question.options.filter(Boolean) : []
    const isPlaceholder = !question.text || question.text === '点击右上角“配置题目”录入随堂练题目。'
    return (
      <div
        data-layer-id={layer.id}
        style={style}
        onPointerDown={stop}
        className="absolute z-10 rounded-none border-2 border-dotted border-blue-500 bg-transparent text-slate-900"
      >
        {!preview && <QuizSelectionDots />}
        {!preview && <QuizDragDot layer={layer} onDragStart={onDragStart} />}
        {!preview && <QuizResizeDot layer={layer} onResizeStart={onResizeStart} />}
        {!preview && (
          <button
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => onConfig?.(layer)}
            className="absolute right-3 top-3 inline-flex h-9 items-center gap-1.5 rounded-md border border-blue-300 bg-white/92 px-3 text-sm font-black text-blue-600 shadow-sm hover:bg-blue-50"
          >
            <Settings className="h-4 w-4" />
            配置题目
          </button>
        )}

        {isPlaceholder ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <FileText className="h-8 w-8 text-slate-300" />
            <div className="mt-3 text-base font-black text-slate-700">随堂练题目区</div>
            <div className="mt-2 text-sm font-bold text-slate-400">不能直接输入，点击配置题目编辑内容</div>
          </div>
        ) : (
          <div className="flex h-full flex-col justify-center px-8 py-5 pr-36">
            <div className="mb-2 text-[11px] font-black text-blue-500">{question.questionType} · {question.countdown}秒</div>
            <div className="max-h-[72px] overflow-hidden whitespace-pre-wrap text-sm font-black leading-6 text-slate-900">{question.text}</div>
            {question.imageUrl && (
              <div className="mt-2 h-[44px] overflow-hidden rounded-md bg-white/40">
                <img src={question.imageUrl} alt={question.imageName || '题目图片'} draggable={false} className="h-full w-full object-contain" />
              </div>
            )}
            {optionList.length > 0 && (
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {optionList.slice(0, 4).map((option) => (
                  <div key={option} className="truncate rounded-md bg-white/55 px-2 py-1 text-[11px] font-semibold text-slate-600">
                    {option}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  if (layer.kind === 'quizPushButton') {
    return (
      <div
        data-layer-id={layer.id}
        style={style}
        onPointerDown={stop}
        onClick={() => preview && onPreviewPush?.(layer)}
        role={preview ? 'button' : undefined}
        className={cx(
          'absolute z-10 grid place-items-center rounded-none bg-transparent',
          !preview && 'border-2 border-dotted border-blue-500',
          preview ? 'cursor-pointer hover:bg-brand-700' : 'cursor-default'
        )}
      >
        {!preview && <QuizSelectionDots />}
        {!preview && <QuizDragDot layer={layer} onDragStart={onDragStart} />}
        {!preview && <QuizResizeDot layer={layer} onResizeStart={onResizeStart} />}
        <div className="absolute inset-2 flex items-center justify-center gap-2 rounded-full bg-brand-600 text-white shadow-[0_12px_24px_rgba(37,99,235,0.32)]">
          <Send className="h-5 w-5" />
          <span>{layer.label || '推送'}</span>
        </div>
      </div>
    )
  }

  if (layer.kind === 'shape') {
    return (
      <div data-layer-id={layer.id} style={style} onPointerDown={stop} className={cx(common, 'border-2 border-brand-500 bg-brand-50/40')}>
        {!preview && <DragHandle layer={layer} onDragStart={onDragStart} />}
        {!preview && selected && <ResizeHandle layer={layer} onResizeStart={onResizeStart} />}
      </div>
    )
  }

  if (layer.kind === 'media') {
    const MediaIcon = layer.mediaType === 'audio' ? Music : layer.mediaType === 'video' ? Video : ImageIcon
    return (
      <div
        data-layer-id={layer.id}
        style={style}
        onPointerDown={stop}
        className={cx(
          common,
          isBareVisualMedia
            ? 'border-transparent bg-transparent p-0 text-center text-xs text-slate-500 grid place-items-center shadow-none'
            : 'border-slate-300 bg-slate-50 p-3 text-center text-xs text-slate-500 grid place-items-center'
        )}
      >
        {!preview && <DragHandle layer={layer} onDragStart={onDragStart} />}
        {!preview && selected && <ResizeHandle layer={layer} onResizeStart={onResizeStart} />}
        {layer.mediaType === 'image' && layer.mediaUrl ? (
          <img src={layer.mediaUrl} alt={layer.fileName || layer.title} draggable={false} className="h-full w-full rounded object-contain" />
        ) : layer.mediaType === 'audio' && layer.mediaUrl ? (
          <div className="w-full">
            <Music className="mx-auto mb-2 h-5 w-5 text-brand-500" />
            <div className="mb-2 truncate font-semibold text-slate-700">{layer.fileName || layer.title}</div>
            <audio src={layer.mediaUrl} controls className="w-full" />
          </div>
        ) : layer.mediaType === 'video' && layer.mediaUrl ? (
          <video src={layer.mediaUrl} controls className="h-full w-full rounded bg-black object-contain" />
        ) : (
          <div>
            <MediaIcon className="mx-auto mb-2 h-6 w-6 text-slate-400" />
            <div className="font-semibold text-slate-700">{layer.title}</div>
            <div className="mt-1">{layer.body}</div>
          </div>
        )}
      </div>
    )
  }

  if (layer.kind === 'formula') {
    return (
      <div data-layer-id={layer.id} style={style} onPointerDown={stop} className={cx(common, 'border-blue-100 bg-blue-50 px-4 py-3 text-blue-700')}>
        {!preview && <DragHandle layer={layer} onDragStart={onDragStart} />}
        {!preview && selected && <ResizeHandle layer={layer} onResizeStart={onResizeStart} />}
        <div className="text-xs font-semibold text-blue-500">{layer.title}</div>
        <EditableText preview={preview} className="mt-1 text-lg font-bold" value={layer.body} onBlur={(value) => onChange(layer.id, { body: value })} />
      </div>
    )
  }

  if (layer.kind === 'mind') {
    const nodes = String(layer.body || '').split('|').filter(Boolean)
    return (
      <div data-layer-id={layer.id} style={style} onPointerDown={stop} className={cx(common, 'border-violet-100 bg-white p-3')}>
        {!preview && <DragHandle layer={layer} onDragStart={onDragStart} />}
        {!preview && selected && <ResizeHandle layer={layer} onResizeStart={onResizeStart} />}
        <div className="text-xs font-semibold text-violet-700">{layer.title}</div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {nodes.map((node) => <span key={node} className="rounded-full bg-violet-50 px-2 py-1 text-[11px] font-semibold text-violet-700">{node}</span>)}
        </div>
      </div>
    )
  }

  if (layer.kind === 'interaction') {
    const detail = INTERACTIONS[layer.type] || INTERACTIONS.quiz
    const Icon = detail.icon
    return (
      <div data-layer-id={layer.id} style={style} onPointerDown={stop} onDoubleClick={() => !preview && onConfig(layer.type)} className={cx(common, 'border-emerald-300 bg-emerald-50/70 p-4 text-emerald-900')}>
        {!preview && <DragHandle layer={layer} onDragStart={onDragStart} />}
        {!preview && selected && <ResizeHandle layer={layer} onResizeStart={onResizeStart} />}
        {!preview && (
          <button
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => onConfig(layer.type)}
            className="absolute right-2 top-[-14px] rounded-full border border-emerald-400 bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-700 shadow-sm hover:bg-emerald-500 hover:text-white"
          >
            配置
          </button>
        )}
        <div className="flex items-center gap-2 font-bold">
          <Icon className="h-4 w-4" />
          <EditableText preview={preview} className="min-w-0" value={layer.title} onBlur={(value) => onChange(layer.id, { title: value })} />
          <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] text-white">同步</span>
        </div>
        <EditableText preview={preview} className="mt-2 text-xs leading-5 text-emerald-800" value={layer.body} onBlur={(value) => onChange(layer.id, { body: value })} />
      </div>
    )
  }

  return (
    <div data-layer-id={layer.id} style={style} onPointerDown={stop} className={cx(common, 'border-slate-200 bg-white p-3')}>
      {!preview && <DragHandle layer={layer} onDragStart={onDragStart} />}
      {!preview && selected && <ResizeHandle layer={layer} onResizeStart={onResizeStart} />}
      <EditableText preview={preview} className="text-base font-bold text-brand-700" value={layer.title} onBlur={(value) => onChange(layer.id, { title: value })} />
      <EditableText preview={preview} className="mt-1 text-xs leading-5 text-slate-600" value={layer.body} onBlur={(value) => onChange(layer.id, { body: value })} />
    </div>
  )
}

function DragHandle({ layer, onDragStart }) {
  return (
    <button
      onPointerDown={(event) => onDragStart(event, layer)}
      className="absolute -left-2.5 -top-2.5 h-6 w-6 rounded-md bg-brand-600 text-white shadow-md grid place-items-center cursor-move"
      title="拖动"
    >
      <GripVertical className="h-3.5 w-3.5" />
    </button>
  )
}

function ResizeHandle({ layer, onResizeStart }) {
  return (
    <button
      onPointerDown={(event) => onResizeStart(event, layer)}
      className="absolute -bottom-2.5 -right-2.5 h-6 w-6 rounded-md border border-brand-200 bg-white text-brand-600 shadow-md grid place-items-center cursor-nwse-resize"
      title="缩放"
    >
      <Maximize2 className="h-3.5 w-3.5" />
    </button>
  )
}

function EditableText({ value, onBlur, className, preview }) {
  if (preview) return <div className={className}>{value}</div>
  return (
    <div
      className={cx(className, 'outline-none rounded focus:bg-white focus:ring-2 focus:ring-brand-100')}
      contentEditable
      suppressContentEditableWarning
      onPointerDown={(event) => event.stopPropagation()}
      onBlur={(event) => onBlur(event.currentTarget.textContent)}
    >
      {value}
    </div>
  )
}

function InteractionConfigDialog({ type, layer, configTab, setConfigTab, configs, onChip, onText, onLayerChange, onClose, onSave }) {
  const detail = INTERACTIONS[type] || INTERACTIONS.quiz
  const Icon = detail.icon
  const fields = CONFIG_FIELDS[type]?.[configTab] || []
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-6" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="w-[560px] max-w-full rounded-lg bg-white shadow-2xl">
        <div className="h-14 border-b border-slate-100 px-4 flex items-center gap-3">
          <div className={cx('w-9 h-9 rounded-lg border flex items-center justify-center', interactionTone[detail.tone])}>
            <Icon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-800">配置 {detail.label}</div>
            <div className="text-[11px] text-slate-500 truncate">{detail.desc}</div>
          </div>
          <button onClick={onClose} className="ml-auto w-8 h-8 rounded-md hover:bg-slate-100 flex items-center justify-center">
            <X className="w-4 h-4 text-slate-500" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <label className="block">
            <span className="text-xs text-slate-500">互动名称</span>
            <input
              className="input mt-1 w-full"
              value={layer.title || ''}
              onChange={(event) => onLayerChange({ title: event.target.value })}
            />
          </label>
          <label className="block">
            <span className="text-xs text-slate-500">{type === 'quiz' ? '题目内容' : '任务说明'}</span>
            <textarea
              className="input mt-1 min-h-[92px] w-full resize-none py-2"
              value={layer.body || ''}
              onChange={(event) => onLayerChange({ body: event.target.value })}
            />
          </label>

          <div className="rounded-lg border border-slate-200">
            <div className="px-3 pt-2 flex border-b border-slate-100">
              <button
                onClick={() => setConfigTab('basic')}
                className={cx('flex-1 pb-2 text-xs font-medium border-b-2', configTab === 'basic' ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500')}
              >
                基础设置
              </button>
              <button
                onClick={() => setConfigTab('advanced')}
                className={cx('flex-1 pb-2 text-xs font-medium border-b-2', configTab === 'advanced' ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500')}
              >
                高级设置
              </button>
            </div>
            <div className="p-3 space-y-3">
              {fields.map((field) => (
                <ConfigField
                  key={field.key}
                  type={type}
                  field={field}
                  value={configs?.[field.key]}
                  onChip={onChip}
                  onText={onText}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="h-14 border-t border-slate-100 px-4 flex items-center justify-end gap-2">
          <button onClick={onClose} className="btn-ghost h-8 px-3 text-xs">取消</button>
          <button onClick={onSave} className="btn-primary h-8 px-3 text-xs">
            <Save className="w-3.5 h-3.5" /> 保存
          </button>
        </div>
      </div>
    </div>
  )
}

function ConfigField({ type, field, value, onChip, onText }) {
  if (field.kind === 'text') {
    return (
      <label className="block">
        <span className="text-xs text-slate-500">{field.label}</span>
        <input
          className="input mt-1 w-full"
          value={value || ''}
          onChange={(event) => onText(type, field, event.target.value)}
        />
      </label>
    )
  }
  return (
    <div>
      <div className="text-xs text-slate-500 mb-1.5">{field.label}</div>
      <div className="flex flex-wrap gap-1.5">
        {field.options.map((option) => {
          const active = Array.isArray(value) ? value.includes(option) : value === option
          return (
            <button
              key={option}
              onClick={() => onChip(type, field, option)}
              className={cx(
                'rounded-full border px-2.5 py-1 text-[11px] font-medium transition',
                active ? 'border-brand-300 bg-brand-50 text-brand-700' : 'border-slate-200 bg-white text-slate-500 hover:border-brand-200'
              )}
            >
              {option}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function slideBindLabels(slide) {
  const labels = []
  if (slide?.bind?.label) labels.push(slide.bind.label)
  ;(slide?.binds || []).forEach((bind) => labels.push(bind.label))
  if ((slide?.layers || []).some(isQuizLayer)) labels.push(INTERACTIONS.quiz.label)
  return [...new Set(labels)]
}

function layerLabel(layer) {
  if (layer.kind === 'quizQuestionBox') return '随堂练题框'
  if (layer.kind === 'quizPushButton') return '随堂练推送按钮'
  if (layer.kind === 'interaction') return INTERACTIONS[layer.type]?.label || '互动'
  if (layer.kind === 'media') return layer.title || '媒体'
  if (layer.kind === 'mind') return '思维导图'
  if (layer.kind === 'shape') return '形状'
  if (layer.kind === 'formula') return '公式'
  return '文本'
}
