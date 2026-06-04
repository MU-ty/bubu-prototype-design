import {
  ArrowLeft,
  Clock,
  Check,
  UserRound,
  AlertTriangle,
  Wifi,
  Mic,
  ChevronRight,
  Send,
  RefreshCw,
  CheckCheck,
  Play,
  Info,
  Hourglass,
  FileText,
  Eye,
  ScanSearch,
  MonitorCheck,
  MonitorUp,
  Pause,
  Search,
  ChevronDown,
  ChevronLeft,
  Shuffle,
  Columns2,
  CornerUpLeft,
  Cloud,
  Lightbulb,
  Rocket,
  Pencil,
} from 'lucide-react'
import BubuShell from './BubuShell.jsx'
import StagePlayer from './StagePlayer.jsx'

// 奖牌名次（1/2/3 金银铜带绶带；4+ 蓝色纯数字）。W01A / W01B 共用。
export function RankMedal({ rank }) {
  if (rank > 3) return <span className="w01-rank-no is-plain">{rank}</span>
  return (
    <span className={`w01-medal m${rank}`}>
      <i className="w01-medal-ribbon left" />
      <i className="w01-medal-ribbon right" />
      <span className="w01-medal-disc">{rank}</span>
    </span>
  )
}

// W01A 随堂练回收看板（对照 飞书白板端MVP image3 魔鬼级复刻）
const statusCols = [
  { id: 'done', label: '已交', value: 38, pct: '84%', tone: 'green' },
  { id: 'ai', label: 'AI自动批阅', value: 30, pct: '66%', tone: 'blue' },
  { id: 'manual', label: '待人工', value: 8, pct: '18%', tone: 'orange' },
  { id: 'undone', label: '未交', value: 7, pct: '16%', tone: 'gray' },
  { id: 'error', label: '异常', value: 3, pct: '7%', tone: 'red' },
]

function StatBadge({ id }) {
  if (id === 'ai') return <span className="w01-detail-badge">AI</span>
  if (id === 'error') return <span className="w01-detail-badge"><AlertTriangle aria-hidden="true" /></span>
  const Icon = id === 'done' ? Check : id === 'manual' ? UserRound : Clock
  return <span className="w01-detail-badge"><Icon aria-hidden="true" /></span>
}

const rankList = [
  { rank: 1, name: '李想', time: '0:38', state: '已批对', tone: 'ok' },
  { rank: 2, name: '王芳', time: '0:41', state: '已批对', tone: 'ok' },
  { rank: 3, name: '张可', time: '0:50', state: '待批', tone: 'wait' },
  { rank: 4, name: '刘洋', time: '0:56', state: '已批对', tone: 'ok' },
]

function RecycleBoard({ data = {}, uiState = {}, callbacks = {} }) {
  const cols = data.statusCols ?? statusCols
  const ranks = data.rankList ?? rankList
  const submitted = data.submitted ?? 38
  const total = data.total ?? 45
  const progressPercent = data.progressPercent ?? '84%'
  const abnormal = data.abnormal ?? { count: 3, detail: '网络掉线 1 · 提交失败 1 · 重复提交 1' }
  return (
    <>
      <div className="w01-tophead">
        <button type="button" className="w01-back"><ArrowLeft aria-hidden="true" /> 返回看题目</button>
        <div className="w01-statuspill">
          <span><Wifi aria-hidden="true" /> 网络良好</span>
          <span className="w01-statuspill-sep" />
          <span><Mic aria-hidden="true" /> 麦克风正常</span>
        </div>
      </div>
      <header className="w01-titlebar">
        <strong className="w01-title">{data.title ?? '回收中 · 小数除法'}</strong>
        <span className="w01-timer"><Clock aria-hidden="true" /> {data.timer ?? '02:18'}</span>
        <span className="w01-divider" />
        <span className="w01-submitcount">已交 <b>{submitted}</b>/{total}</span>
        <button type="button" className="w01-collect" onClick={() => callbacks.onPushPractice?.()}>收卷</button>
      </header>

      <div
        className="w01a-grid"
        data-runtime-source={uiState.source}
        data-practice-stage={uiState.practiceStage}
        data-answer-visibility={uiState.answerVisibility}
        data-lecture-public={data.lecturePublicPayload ? 'true' : 'false'}
      >
        <section className="w01-card w01-progress">
          <header className="w01-card-h">回收进度</header>
          <div className="w01-ring">
            <div className="w01-ring-fill">
              <div className="w01-ring-inner">
                <strong>{String(progressPercent).replace('%', '')}<span>%</span></strong>
                <em>已交 / 应交</em>
                <i>{submitted} / {total}</i>
              </div>
            </div>
          </div>
        </section>

        <section className="w01-card w01-detail">
          <header className="w01-card-h">状态明细</header>
          <div className="w01-detail-cols">
            {cols.map((c) => (
              <div key={c.id} className={`w01-detail-col tone-${c.tone}`}>
                <span className="w01-detail-label"><StatBadge id={c.id} /> {c.label}</span>
                <strong>{c.value}</strong>
                <em>{c.pct}</em>
              </div>
            ))}
          </div>
          <div className="w01-detail-note">
            <span><Info aria-hidden="true" /> 自动批阅 = AI 后端判分，可人工复核（低置信结果转入待人工）</span>
            <button type="button">了解自动批阅规则 <ChevronRight aria-hidden="true" /></button>
          </div>
        </section>

        <section className="w01-card w01-rank">
          <header className="w01-card-h">最快又对榜（前10） <Info className="w01-h-info" aria-hidden="true" /></header>
          <ul className="w01-rank-list">
            {ranks.map((r) => (
              <li key={r.rank}>
                <RankMedal rank={r.rank} />
                <span className="w01-rank-avatar"><UserRound aria-hidden="true" /></span>
                <span className="w01-rank-name">{r.name}</span>
                <span className="w01-rank-time">{r.time}</span>
                <span className={`w01-rank-state state-${r.tone}`}>{r.tone === 'ok' ? <Check aria-hidden="true" /> : <Hourglass aria-hidden="true" />}{r.state}</span>
              </li>
            ))}
          </ul>
          <button type="button" className="w01-rank-more">查看完整榜单（前10） <ChevronRight aria-hidden="true" /></button>
        </section>
      </div>

      <footer className="w01a-bottom">
        <div className="w01-abnormal-region">
          <div className="w01-abnormal">
            <span className="w01-abnormal-icon"><AlertTriangle aria-hidden="true" /></span>
            <div className="w01-abnormal-text">
              <strong>异常学生 <b>{abnormal.count}</b></strong>
              <span>{abnormal.detail}</span>
            </div>
          </div>
          <div className="w01-abnormal-actions">
            <button type="button" onClick={() => callbacks.onRetryPush?.()}><Send aria-hidden="true" /> 补推未送</button>
            <button type="button" onClick={() => callbacks.onRetryPush?.()}><RefreshCw aria-hidden="true" /> 重发题目</button>
            <button type="button"><CheckCheck aria-hidden="true" /> 标记已处理</button>
          </div>
        </div>
        <button type="button" className="w01-start-explain" onClick={() => callbacks.onStartExplain?.()}>
          <span className="w01-start-play"><Play aria-hidden="true" /></span>
          <span className="w01-start-text">
            <b>开始讲解</b>
            <em>剩余 8 份后台继续批阅</em>
          </span>
        </button>
      </footer>
    </>
  )
}

// W01B 讲评白板（对照 image4）
const explainTop = [
  { rank: 1, name: '李想', time: '00:38' },
  { rank: 2, name: '王芳', time: '00:41' },
  { rank: 3, name: '刘洋', time: '00:45' },
  { rank: 4, name: '陈思', time: '00:51' },
  { rank: 5, name: '张可', time: '00:53' },
]
const errorTags = [
  { label: '小数点移动错', count: 5, tone: 'red' },
  { label: '漏补 0', count: 3, tone: 'amber' },
  { label: '列式颠倒', count: 2, tone: 'amber' },
  { label: '估商 / 计算错', count: 1, tone: 'amber' },
  { label: '单位 / 答语错', count: 1, tone: 'amber' },
]

function ExplainBoard({ callbacks = {}, uiState = {} }) {
  const isRuntime = uiState.source === 'runtime'
  return (
    <>
      <header className="w01b-top">
        <button type="button" className="w01-back"><ArrowLeft aria-hidden="true" /> 返回看题目</button>
        <strong className="w01b-title">讲评 · 小数除法</strong>
        <div className="w01b-tools">
          <span className="w01b-sync">同步到学生端：<i className="w01b-toggle" /> 开</span>
          <button type="button" className="w01b-textver"><FileText aria-hidden="true" /> 文字版</button>
          <span className="w01b-stat"><Wifi aria-hidden="true" /> 网络良好</span>
          <span className="w01b-stat"><Mic aria-hidden="true" /> 麦克风正常</span>
          <span className="w01b-stat"><MonitorCheck aria-hidden="true" /> 已投屏</span>
        </div>
      </header>

      <div className="w01b-grid">
        <section className="w01-card w01b-rate">
          <header className="w01-card-h">正确率 <Info className="w01-h-info" aria-hidden="true" /></header>
          <div className="w01b-ring">
            <div className="w01b-ring-fill"><div className="w01b-ring-inner"><strong>78<span>%</span></strong></div></div>
          </div>
          <div className="w01b-rate-legend">
            <span><i className="dot green" /> 做对 <b>35</b></span>
            <span><i className="dot red" /> 做错 <b>8</b></span>
            <span><i className="dot gray" /> 未交 <b>2</b></span>
          </div>
          <p className="w01b-rate-note"><RefreshCw aria-hidden="true" /> 实时更新，含 3 份待人工</p>
        </section>

        <div className="w01b-rightcol">
          <section className="w01-card w01b-toplist">
            <header className="w01-card-h">最快又对榜（前10） <span className="w01b-hint"><Eye aria-hidden="true" /> 点头像调出该生答案</span></header>
            <div className="w01b-top-avatars">
              {explainTop.map((s) => (
                <div key={s.rank} className="w01b-top-item">
                  <div className="w01b-top-avatar">
                    <UserRound aria-hidden="true" />
                    <span className="w01b-top-medal"><RankMedal rank={s.rank} /></span>
                  </div>
                  <span className="w01b-top-name">{s.name}</span>
                  <span className="w01b-top-time">{s.time} <Check aria-hidden="true" /></span>
                </div>
              ))}
              <div className="w01b-top-end">
                <span className="w01b-top-more">···</span>
                <span className="w01b-top-count">已上榜：10 人</span>
              </div>
            </div>
          </section>

          <section className="w01-card w01b-causes">
            <header className="w01-card-h">错因分布 <span className="w01b-hint">（点标签查看该类型答案）</span></header>
            <div className="w01b-cause-tags">
              {errorTags.map((t) => (
                <button key={t.label} type="button" className={`w01b-tag tone-${t.tone}`}>{t.label} <b>{t.count}</b></button>
              ))}
              <button type="button" className="w01b-tag is-more">更多 +</button>
            </div>
          </section>
        </div>
      </div>

      <div className="w01b-actions">
        <button type="button" className="w01b-action-btn" onClick={() => callbacks.onOpenCaseSelect?.()}><ScanSearch aria-hidden="true" /> 进入学生案例选取页</button>
        {isRuntime ? <button type="button" className="w01b-action-btn" onClick={() => callbacks.onOpenVoice?.()}><Mic aria-hidden="true" /> 打开语音助手</button> : null}
        <button type="button" className="w01b-action-btn" onClick={() => callbacks.onReturnNextPage?.()}><MonitorUp aria-hidden="true" /> 结束讲解</button>
      </div>

    </>
  )
}

// W01C 语音助手·边缘柔光形态（对照 W01C_v3 锚点）
function VoiceBoard({ callbacks = {} }) {
  return (
    <div className="w01c-voice">
      <StagePlayer showBall={false}>
        <div className="w01c-toppill">语音助手 · 边缘形态</div>
        <div className="w01c-rainbow" aria-hidden="true" />
        <div className="w01c-card">
          <span className="w01c-orb" aria-hidden="true" />
          <div className="w01c-card-text">
            <strong>语音助手</strong>
            <span>正在听：推送这道题给全班</span>
          </div>
          <div className="w01c-wave" aria-hidden="true">
            {Array.from({ length: 9 }).map((_, i) => <i key={i} style={{ height: `${10 + ((i * 7) % 18)}px` }} />)}
          </div>
        </div>
        <div className="w01c-hints">
          <p>普通指令立即执行：翻页、换笔、撤销、打开课本</p>
          <p>影响全班的推题、锁屏、发截图需要轻确认</p>
        </div>
        <div className="w01c-confirm">
          <span className="w01c-confirm-text">检测到「推送给全班」操作</span>
          <button type="button" className="w01c-confirm-ok" onClick={() => callbacks.onConfirmVoice?.()}>确认推送</button>
          <button type="button" className="w01c-confirm-cancel" onClick={() => callbacks.onBackToExplain?.()}>取消</button>
        </div>
      </StagePlayer>
    </div>
  )
}

// 小数除法竖式（手写感）。mini=卡片缩略；annotated=预览大图带红色批注。
function DivisionFigure({ mini = false, annotated = false }) {
  return (
    <div className={`case-div ${mini ? 'is-mini' : ''}`}>
      <span className="case-div-quotient">1&nbsp;7</span>
      <div className="case-div-bar">
        <span className="case-div-divisor">0.45</span>
        <span className="case-div-frame">7.65</span>
      </div>
      <span className="case-div-row">- 0.45</span>
      <span className="case-div-row is-sum">3.15</span>
      <span className="case-div-row">- 3.15</span>
      <span className="case-div-row is-zero">0</span>
      {annotated && (
        <span className="case-div-note">把除数变整数，<br />被除数同步扩大<br />100 倍</span>
      )}
    </div>
  )
}

const caseCards = [
  { id: 'A01', time: '0:50', tag: '错因：小数点移动错', tone: 'reason', selected: true },
  { id: 'A02', time: '0:12', tag: '错因：漏补 0', tone: 'amber' },
  { id: 'A03', time: '0:41', tag: '已批对', tone: 'ok' },
  { id: 'A04', time: '1:38', tag: '错因：列式颠倒', tone: 'amber' },
  { id: 'A05', time: '1:05', tag: '待人工批阅', tone: 'wait' },
  { id: '匿名06', time: '', tag: '异常：提交失败', tone: 'error', anon: true },
]

function CaseCard({ id, time, tag, tone, selected, anon }) {
  return (
    <div className={`case-card ${selected ? 'is-selected' : ''} ${anon ? 'is-anon' : ''}`}>
      <div className="case-card-head">
        <span className={`case-card-av ${anon ? 'is-anon' : ''}`}>{anon ? <Cloud aria-hidden="true" /> : 'A'}</span>
        <strong>{id}</strong>
        {time ? <span className="case-card-time">{time} 提交</span> : <span className="case-card-time">网络异常</span>}
        {selected && <span className="case-card-check"><Check aria-hidden="true" /></span>}
      </div>
      <span className={`case-card-tag tag-${tone}`}>{tag}</span>
      {anon ? (
        <div className="case-card-anon">提交过程异常<br />已拍照但未上传成功</div>
      ) : (
        <DivisionFigure mini />
      )}
    </div>
  )
}

function CaseSelectBoard({ callbacks = {} }) {
  return (
    <>
      <header className="case-top">
        <button type="button" className="w01-back" onClick={() => callbacks.onBackToExplain?.()}><ArrowLeft aria-hidden="true" /> 返回讲评</button>
        <strong className="case-title">学生案例选取 · 小数除法</strong>
        <div className="case-top-tools">
          <span className="case-pill"><UserRound aria-hidden="true" /> 匿名：开</span>
          <span className="case-pill"><Pause aria-hidden="true" /> 同步到学生端：暂停</span>
          <span className="case-pill"><Wifi aria-hidden="true" /> 网络良好 · 已投屏 · 10:30</span>
        </div>
      </header>

      <div className="case-body">
        <section className="case-left">
          <header className="case-panel-h">筛选学生作答</header>
          <div className="case-tabs">
            <button type="button" className="is-active">按错因</button>
            <button type="button">最快又对榜</button>
            <button type="button">全部学生</button>
            <button type="button">随机抽取</button>
          </div>
          <div className="case-filter-tags">
            <button type="button" className="is-active">小数点移动错</button>
            <button type="button">漏补 0 <b>3</b></button>
            <button type="button">列式颠倒 <b>2</b></button>
            <button type="button">估商 / 计算错 <b>1</b></button>
            <button type="button">单位 / 答语错 <b>1</b></button>
          </div>
          <div className="case-searchrow">
            <span className="case-search"><Search aria-hidden="true" /> 搜索学生</span>
            <span className="case-count">共 6 份案例</span>
            <span className="case-sort">按提交时间 <ChevronDown aria-hidden="true" /></span>
          </div>
          <div className="case-grid">
            {caseCards.map((c) => <CaseCard key={c.id} {...c} />)}
          </div>
          <footer className="case-actions">
            <button type="button" onClick={() => callbacks.onPrevCase?.()}><ChevronLeft aria-hidden="true" /> 上一份</button>
            <button type="button" onClick={() => callbacks.onNextCase?.()}>下一份 <ChevronRight aria-hidden="true" /></button>
            <button type="button" onClick={() => callbacks.onRandomCase?.()}><Shuffle aria-hidden="true" /> 随机换一份</button>
            <button type="button" onClick={() => callbacks.onCompareCase?.()}><Columns2 aria-hidden="true" /> 加入对比</button>
            <button type="button" className="is-primary" onClick={() => callbacks.onBackToExplain?.()}><CornerUpLeft aria-hidden="true" /> 带回讲评区</button>
            <button type="button" onClick={() => callbacks.onCastCase?.()}><MonitorUp aria-hidden="true" /> 投屏此案例</button>
          </footer>
        </section>

        <section className="case-right">
          <header className="case-panel-h">案例预览 <span className="case-hidename">隐藏姓名 <i className="case-toggle" /></span></header>
          <div className="case-preview-head">
            <span className="case-av">A</span>
            <strong>A01</strong>
            <span className="case-preview-time">0:50 提交</span>
            <span className="case-aibadge"><Check aria-hidden="true" /> AI 已批阅 · 可人工复核</span>
          </div>
          <div className="case-preview-figure"><DivisionFigure annotated /></div>
          <span className="case-reason-tag">错因：小数点移动错</span>
          <p className="case-tip"><Lightbulb aria-hidden="true" /> 讲评提示：只把除数变整数，被除数同步扩大 100 倍。</p>
        </section>
      </div>

    </>
  )
}

// 随堂练互动页（对照 飞书白板端MVP image1：随堂练·小数除法 + 推送）
function PracticeBoard({ callbacks = {} }) {
  return (
    <>
      <div className="w01p-statuspill">
        <span><Wifi aria-hidden="true" /> 网络良好</span>
        <span className="w01p-sep" />
        <span><MonitorUp aria-hidden="true" /> 投屏可用</span>
        <span className="w01p-sep" />
        <span><Mic aria-hidden="true" /> 麦克风正常</span>
        <span className="w01p-clock">10:30</span>
      </div>
      <header className="w01p-title">
        <span className="w01p-title-pencil"><Pencil aria-hidden="true" /></span>
        随堂练 · 小数除法
        <span className="w01p-title-star" />
      </header>
      <div className="w01p-grid">
        <div className="w01p-qcard">
          <p>学校运动会要做奖花。一根 <b>7.65</b> 米长的彩带，每 <b>0.45</b> 米剪成一段，这根彩带一共可以剪成多少段？</p>
        </div>
        <p className="w01p-placeholder">（此处为试题区，在编辑时可自由调整大小，也可以采用图片形式）</p>
      </div>
      <div className="w01p-answer"><span className="w01p-checkbox" /> 请同学们在平板端作答</div>

      <button type="button" className="w01p-push" onClick={() => callbacks.onPushPractice?.()}>
        <Rocket aria-hidden="true" /> 推送
      </button>
    </>
  )
}

export default function W01View({ mode = 'waiting', data = {}, uiState = {}, callbacks = {} }) {
  if (mode === 'practice') {
    return (
      <BubuShell className="bubu-shell--practice">
        <PracticeBoard callbacks={callbacks} />
      </BubuShell>
    )
  }
  if (mode === 'case') {
    return (
      <BubuShell className="bubu-shell--case">
        <CaseSelectBoard callbacks={callbacks} />
      </BubuShell>
    )
  }
  if (mode === 'explain') {
    return (
      <BubuShell className="bubu-shell--explain">
        <ExplainBoard callbacks={callbacks} uiState={uiState} />
      </BubuShell>
    )
  }
  if (mode === 'voice') {
    return <VoiceBoard callbacks={callbacks} />
  }
  return (
    <BubuShell className="bubu-shell--recycle">
      <RecycleBoard data={data} uiState={uiState} callbacks={callbacks} />
    </BubuShell>
  )
}
