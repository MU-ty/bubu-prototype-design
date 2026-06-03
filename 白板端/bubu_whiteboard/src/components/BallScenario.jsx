import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  CheckCircle2,
  Columns3,
  Eraser,
  FilePen,
  FileText,
  Files,
  FlaskConical,
  FlipHorizontal2,
  Gauge,
  Grid3x3,
  HelpCircle,
  ImageDown,
  Info,
  ListTree,
  MessageCircle,
  Mic,
  MousePointer2,
  PenLine,
  RotateCcw,
  RotateCw,
  Ruler,
  Scissors,
  Settings,
  ShieldAlert,
  Sparkles,
  SpellCheck,
  Star,
  TrendingDown,
  Triangle,
  Volume2,
  Wand2,
  X,
} from 'lucide-react'
import StagePlayer from './StagePlayer.jsx'
import BallRadial from './BallRadial.jsx'

const scenarioCopy = {
  pen: {
    title: '笔 · GoodNotes 式二三环',
    subtitle: '一环点「笔」后展开笔种与颜色/粗细，保留三常用色、自定义色、取色器和调色盘。',
  },
  eraser: {
    title: '板擦 · 单二环擦除模式',
    subtitle: '笔迹擦除 / 像素擦除分开，选中后显示大小调节；底层课件与投屏内容保持只读。',
  },
  capture: {
    title: '截屏 · 三向拖拽',
    subtitle: '截图缩到中央，右保存、下发送在线学生、左删除；未送达学生显示失败与重试。',
  },
  subject: {
    title: '学科工具 · 左下锚点展开',
    subtitle: '当前数学高亮，可切语文/英语/科学；具体工具落在屏幕合适处方窗。',
  },
  select: {
    title: '选择 · 智能选区菜单',
    subtitle: '矩形/自由/智能选区，选区菜单按通用与学科能力分组，保留回手动范围。',
  },
  more: {
    title: '更多 · 语音/设置/随机点名',
    subtitle: '二环入口清晰，设置继续展开布局、调整大小、重置；随机点名不进入大后台。',
  },
  undo: {
    title: '撤销 · 直接反馈',
    subtitle: '点一环撤销后只给轻反馈，不弹大窗口，避免挡住授课内容。',
  },
}

// 右上角函数图 y = 2x + 1（A04/A06 锚点共用）
function FuncGraph() {
  return (
    <svg className="wb-func-graph" viewBox="0 0 168 132" aria-hidden="true">
      <g className="wb-fg-axis">
        <line x1="34" y1="118" x2="34" y2="12" />
        <polygon points="34,6 30,16 38,16" />
        <line x1="14" y1="98" x2="160" y2="98" />
        <polygon points="166,98 156,94 156,102" />
      </g>
      <line className="wb-fg-line" x1="16" y1="118" x2="120" y2="22" />
      <g className="wb-fg-dash">
        <line x1="74" y1="98" x2="74" y2="58" />
        <line x1="34" y1="58" x2="74" y2="58" />
      </g>
      <text className="wb-fg-o" x="22" y="112">O</text>
      <text className="wb-fg-tick" x="70" y="112">1</text>
      <text className="wb-fg-tick" x="20" y="62">1</text>
      <text className="wb-fg-axislabel" x="40" y="16">y</text>
      <text className="wb-fg-axislabel" x="154" y="92">x</text>
      <text className="wb-fg-eq" x="96" y="40">y = 2x + 1</text>
    </svg>
  )
}

function ScenarioPanel({ mode }) {
  if (mode === 'eraser') {
    return (
      <>
        <div className="wb-eraser-confirm"><AlertTriangle /> 清空当前页需确认</div>
        <div className="wb-eraser-particles">
          <span className="wb-erase-word">移项</span>
          <i />
          <i />
          <i />
          <em />
        </div>
        <div className="wb-eraser-panel">
          <header><Eraser /> 擦除尺寸 <b>40px</b></header>
          <div className="wb-eraser-slider"><span style={{ left: '54%' }} /></div>
          <div className="wb-eraser-actions">
            <button type="button"><RotateCcw /> 撤销擦除</button>
            <button type="button"><RotateCw /> 恢复擦除</button>
          </div>
        </div>
        <div className="wb-eraser-note">课件 / 课本 / 投屏底层只读，只擦上层批注与白板对象</div>
      </>
    )
  }

  if (mode === 'capture') {
    return (
      <div className="wb-capture-stage">
        <svg className="wb-capture-connectors" viewBox="0 0 1300 760" aria-hidden="true">
          <path d="M630 345 C470 330 345 310 225 300" />
          <path d="M700 345 C860 320 980 300 1100 288" />
          <path d="M665 410 C665 520 668 604 672 682" />
        </svg>
        <div className="wb-capture-target wb-capture-target--delete"><ArrowLeft /> <span>拖至删除区</span><em>吸附高亮</em></div>
        <div className="wb-capture-target wb-capture-target--save"><ArrowRight /> <span>拖至保存区</span><em>吸附高亮</em></div>
        <div className="wb-capture-target wb-capture-target--send"><ArrowDown /> <span>拖至发送区</span><em>吸附高亮</em></div>
        <div className="wb-shot-card">
          <header><Scissors /> 来源：课件 · 09:54</header>
          <div className="wb-shot-mini">
            <strong>2x + 3 &gt; 7</strong>
            <span />
            <span />
            <em>x &gt; 2</em>
          </div>
          <small>拖拽中 · 靠近目标自动吸附</small>
        </div>
        <div className="wb-capture-legend">
          <span><CheckCircle2 /> 吸附高亮</span>
          <span><MousePointer2 /> 松手前目标提示</span>
          <span><RotateCcw /> 未命中回弹</span>
        </div>
        <div className="wb-send-status"><CheckCircle2 /> 38 人已收到 · 4 人失败 · 可重试</div>
      </div>
    )
  }

  if (mode === 'subject') {
    const tools = [
      ['数轴', Ruler], ['方格纸', Grid3x3], ['分数条', Columns3], ['单位换算', ArrowRightLeft],
      ['角度标注', Triangle], ['对称轴', FlipHorizontal2], ['平移旋转', RotateCw], ['同类型题', FileText],
    ]
    return (
      <>
        <FuncGraph />
        <div className="wb-tool-win">
          <header><FlaskConical aria-hidden="true" /> <strong>数学工具</strong> <X className="wb-tool-x" aria-hidden="true" /></header>
          <div className="wb-tool-grid">
            {tools.map(([l, I]) => (
              <button key={l} type="button"><I aria-hidden="true" /><span>{l}</span></button>
            ))}
          </div>
          <div className="wb-tool-foot"><Info aria-hidden="true" /> 工具窗口不遮挡讲解内容，可拖动</div>
        </div>
      </>
    )
  }

  if (mode === 'select') {
    const common = [
      ['板书工整化', Sparkles, true], ['内容整理', ListTree], ['重点提取', Star], ['生成练习', FilePen],
      ['生成提问', HelpCircle], ['降低难度', TrendingDown], ['错别字修正', SpellCheck], ['朗读', Volume2],
    ]
    const math = [
      ['数轴', Ruler], ['方格纸', Grid3x3], ['分数条', Columns3],
      ['单位换算', ArrowRightLeft], ['对称轴', FlipHorizontal2], ['同类型题', Files],
    ]
    return (
      <>
      <div className="wb-select-overlay">
        <div className="wb-selection-box">
          <span className="wb-selection-tag"><Sparkles /> 智能补齐：已识别并完整补齐<br />数轴与解集表达</span>
          {Array.from({ length: 8 }).map((_, i) => <i key={i} className={`wb-handle wb-handle-${i}`} />)}
        </div>
        <div className="wb-selection-menu">
          <div className="wb-sel-row">
            <span className="wb-sel-rowlabel">通用操作</span>
            {common.map(([l, I, active]) => (
              <button key={l} type="button" className={active ? 'is-active' : ''}><I aria-hidden="true" /><span>{l}</span></button>
            ))}
          </div>
          <div className="wb-sel-row">
            <span className="wb-sel-rowlabel">数学快捷</span>
            {math.map(([l, I]) => (
              <button key={l} type="button" className="is-math"><I aria-hidden="true" /><span>{l}</span></button>
            ))}
            <button type="button" className="wb-sel-return"><RotateCcw aria-hidden="true" /><span>回到手动范围<br />撤销智能补齐</span></button>
          </div>
        </div>
      </div>
      <div className="wb-selection-note"><Info /> 底层课件 / 课本 / 投屏只读<br />只操作上层对象</div>
      </>
    )
  }

  if (mode === 'more') {
    return (
      <>
        <FuncGraph />
        <div className="wb-voice-pill"><Mic /> 长按控制笔说话，松手执行</div>
        <div className="wb-more-card">
          <header><Settings aria-hidden="true" /> 设置说明</header>
          <p>布局为<b>交换 / 替换</b>，不允许任意乱改</p>
        </div>
        <div className="wb-more-notes">
          <span className="is-light"><Gauge /> 影响全班需轻确认</span>
          <span className="is-strong"><AlertTriangle /> 下课 / 清屏 / 结束投屏需强确认</span>
        </div>
      </>
    )
  }

  if (mode === 'undo') {
    return (
      <>
        <div className="wb-undo-toast">
          <CheckCircle2 className="wb-undo-toast-ok" aria-hidden="true" />
          <strong>已撤销上一笔操作</strong>
        </div>
        <div className="wb-undo-ghost">
          <span>已撤销的标注</span>
        </div>
        <div className="wb-undo-recover">
          <header><RotateCw aria-hidden="true" /> 可恢复：<b>蓝色数轴标注</b></header>
          <div className="wb-undo-recover-row">
            <div className="wb-undo-mini-axis">
              <span className="wb-undo-mini-tag">x ≥ -1</span>
              <div className="wb-undo-mini-line" />
              <div className="wb-undo-mini-ray" />
              <div className="wb-undo-mini-dot" />
              <div className="wb-undo-mini-ticks">
                {[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((t) => <span key={t}>{t}</span>)}
              </div>
            </div>
            <button type="button">恢复</button>
          </div>
          <p>操作时间：今天 09:54</p>
        </div>
        <div className="wb-undo-boundary">
          <ShieldAlert aria-hidden="true" />
          <span><strong>边界说明：</strong>发送全班 / 投屏切换 / 下课<br />不进入通用撤销栈</span>
        </div>
      </>
    )
  }

  // pen(A01)：锡点无额外说明胶囊，只有三环 + 锡预览圈（另行渲染）
  return null
}

export default function BallScenario({ mode = 'pen' }) {
  return (
    <StagePlayer chrome={false} thoughtShift={mode === 'select'}>
      <div className={`wb-ball-scenario wb-ball-scenario--${mode}`}>
        <BallRadial className="wb-radial--scenario" activeId={mode === 'capture' ? 'capture' : mode} expanded />
        <ScenarioPanel mode={mode} />
      </div>
    </StagePlayer>
  )
}
