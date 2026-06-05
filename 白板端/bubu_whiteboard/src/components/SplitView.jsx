import {
  Pencil, MonitorSmartphone, Ellipsis, MousePointer2, Eraser, Shapes, Type, Undo2,
  Trash2, Plus, Sparkles, LayoutGrid, Magnet, ShieldCheck, ArrowLeftRight, Replace, Lock, Check, Move,
} from 'lucide-react'
import SideStrip from './SideStrip.jsx'
import FloatingBall from './FloatingBall.jsx'
import { splitData } from '../data/whiteboardModel.js'

const ctrlIcon = { LayoutGrid, Magnet, ShieldCheck, ArrowLeftRight, Replace, Lock, Check }

// 布局编辑态：每个窗格的蓝色选中框 + 四角/四边中点 8 个方形手柄
function PaneFrame() {
  return (
    <div className="wb-pane-frame" aria-hidden="true">
      <span className="hh tl" /><span className="hh tc" /><span className="hh tr" />
      <span className="hh ml" /><span className="hh mr" />
      <span className="hh bl" /><span className="hh bc" /><span className="hh br" />
    </div>
  )
}

// W00B08 分屏：全屏四窗格布局编辑态
export default function SplitView({ stripProps = {}, stripSlot = null, uiState = {} }) {
  const d = splitData
  const isRuntime = uiState.source === 'runtime'
  const publicDisplay = uiState.publicDisplay ?? isRuntime
  return (
    <div className="wb-split" data-runtime-source={uiState.source ?? 'fixture'} data-public-display={String(publicDisplay)}>
      <header className="wb-split-top">
        <span className="wb-split-time">{d.topbar.time} <i className="wb-split-live" /> {d.topbar.status}</span>
        <span className="wb-split-title">{d.topbar.title}<b>{d.topbar.mode}</b></span>
        <div className="wb-split-top-actions">
          <span><Pencil aria-hidden="true" /> 批注模式</span>
          <span><MonitorSmartphone aria-hidden="true" /> 连接设备</span>
          <span><Ellipsis aria-hidden="true" /> 更多</span>
        </div>
      </header>

      {stripSlot ?? <SideStrip docked activeId="split" {...stripProps} />}
      {!isRuntime ? <FloatingBall collapsed={false} /> : null}

      <div className="wb-split-grid">
        <section className="wb-pane">
          <PaneFrame />
          <div className="wb-pane-tag">课件讲解</div>
          <h3 className="wb-pane-h">8.2 一元一次不等式</h3>
          <p className="wb-pane-line">例1  解不等式：2x + 3 &gt; 7</p>
          <p className="wb-pane-line">解：2x + 3 &gt; 7 ／ 2x &gt; 4 ／ <span className="wb-pane-ul">x &gt; 2</span></p>
          <div className="wb-pane-axislabel">数轴表示：</div>
          <div className="wb-pane-axis">
            <i className="wb-pane-axis-line" />
            <i className="wb-pane-axis-ray" />
            <i className="wb-pane-axis-dot" />
            {['-5', '-4', '-3', '-2', '-1', '0', '1', '2', '3', '4', '5'].map((t) => (<span key={t}>{t}</span>))}
          </div>
          <p className="wb-pane-line">解集：<span className="wb-pane-ul">x &gt; 2</span></p>
          <div className="wb-pane-thought">思路：1.移项 2.合并同类项 3.系数化为1</div>
        </section>

        <section className="wb-pane wb-pane-board">
          <PaneFrame />
          <div className="wb-pane-head"><strong>电子白板</strong><span><Trash2 aria-hidden="true" /> 清屏 <Plus aria-hidden="true" /> 插入 <Ellipsis aria-hidden="true" /> 更多</span></div>
          <div className="wb-pane-chalk">
            <p className="wb-pane-blue">小明的解法：</p>
            <p>2x + 3 &gt; 7</p>
            <p>2x &gt; 7 − 3</p>
            <p>2x &gt; 4</p>
            <p>x &gt; 2</p>
          </div>
          <div className="wb-pane-tools">
            {[['选择', MousePointer2], ['笔', Pencil], ['板擦', Eraser], ['形状', Shapes], ['文本', Type], ['撤销', Undo2]].map(([l, I]) => (
              <button key={l} type="button"><I aria-hidden="true" /><span>{l}</span></button>
            ))}
            <span className="wb-pane-ai"><Sparkles aria-hidden="true" /> AI 工具</span>
          </div>
        </section>

        <section className="wb-pane">
          <PaneFrame />
          <div className="wb-pane-head"><strong>学生投屏（4人）</strong><span>全班 45 / 45</span></div>
          <div className="wb-split-students">
            {d.students.map((s) => (
              <div key={s.no} className="wb-split-stu">
                <small>{s.no} {s.name}</small>
                <div className="wb-split-stu-thumb" />
              </div>
            ))}
          </div>
          <div className="wb-split-stu-foot">
            <span>申请列表 0</span><span>全员静音</span><span>取消关注</span><span>更多控制</span>
          </div>
        </section>

        <section className="wb-pane">
          <PaneFrame />
          <div className="wb-pane-head"><strong>作业讲评</strong><span>共 12 题 ⌄</span></div>
          <p className="wb-pane-line">第 3 题　解不等式：5x − 3 ≤ 2x + 6</p>
          <div className="wb-split-answers">
            <div className="wb-split-ans is-stu"><small>学生答案</small><p>5x − 3 ≤ 2x + 6</p><p>3x ≤ 9</p><p>x ≤ 3 ✓</p></div>
            {publicDisplay ? (
              <div className="wb-split-ans is-public-safe"><small>讲评依据</small><p>已切换为公开展示</p><p>大屏仅展示学生作答过程</p></div>
            ) : (
              <div className="wb-split-ans"><small>正确答案</small><p>5x − 3 ≤ 2x + 6</p><p>3x ≤ 9</p><p>x ≤ 3</p></div>
            )}
          </div>
        </section>

        <div className="wb-split-hint"><Move aria-hidden="true" /> 拖动窗口到蓝色吸附区，松手完成交换／替换</div>
      </div>

      <div className="wb-split-controls">
        {d.controls.map((c) => {
          const I = ctrlIcon[c.icon]
          return (
            <button key={c.label} type="button" className={`wb-split-ctrl ${c.active ? 'is-active' : ''} ${c.primary ? 'is-primary' : ''}`}>
              <I aria-hidden="true" />
              <span>{c.label}</span>
              {c.toggle && <i className="wb-split-toggle" />}
              {c.sub && !c.toggle && <em>{c.sub}</em>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
