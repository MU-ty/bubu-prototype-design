import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Hand,
  Mic,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Users,
} from 'lucide-react'
import StagePlayer from './StagePlayer.jsx'

const submittedStudents = Array.from({ length: 45 }, (_, index) => {
  if (index < 27) return 'checked'
  if (index < 34) return 'done'
  if (index < 43) return 'pending'
  return 'error'
})

const topStudents = ['林一 01:18', '陈夏 01:24', '周禾 01:31', '许诺 01:36', '王也 01:42']
const causes = [
  ['移项漏变号', 12, 86],
  ['临界值误选', 8, 66],
  ['数轴方向错误', 6, 48],
  ['审题不完整', 4, 34],
]

function PracticeQuestionCard() {
  return (
    <article className="wb-practice-question">
      <span className="wb-practice-kicker">随堂练 · 第 1 题</span>
      <h2>比较 2x + 3 与 7 的大小关系</h2>
      <p>当 x 满足哪个条件时，2x + 3 &gt; 7？</p>
      <div className="wb-practice-options">
        <span>A. x &gt; 2</span>
        <span>B. x = 2</span>
        <span>C. x &lt; 2</span>
        <span>D. 无法判断</span>
      </div>
      <p className="wb-practice-safe">公开大屏安全：当前不显示正确答案，参考要点或批阅结论在讲解阶段展开。</p>
      <footer>
        <span>限时 03:00</span>
        <span>全班 45 人</span>
        <span>答案讲解前不可见</span>
      </footer>
    </article>
  )
}

export default function InteractionPlaceholder({ mode = 'waiting' }) {
  if (mode === 'explain') {
    return (
      <StagePlayer chrome={false} blank>
        <section className="wb-interaction wb-interaction--explain">
          <header className="wb-interaction-head">
            <span>W01B · 自动批阅后讲解</span>
            <strong>讲解白板端</strong>
            <button type="button"><Play /> 回到下一个课件页</button>
          </header>
          <div className="wb-explain-layout">
            <article className="wb-explain-board">
              <div className="wb-rate-badge">正确率 <b>76%</b></div>
              <h2>典型答案讲解</h2>
              <p className="wb-proof-line">2x + 3 &gt; 7 → 2x &gt; 4 → x &gt; 2</p>
              <div className="wb-explain-axis"><i /><b /></div>
              <div className="wb-answer-compare">
                <span>优秀答案：步骤完整，数轴方向正确</span>
                <span>典型错答：移项忘记变号</span>
              </div>
              <button type="button" className="wb-case-entry"><Sparkles /> 进入学生案例选取页 / 匿名对比</button>
            </article>
            <aside className="wb-explain-side">
              <div className="wb-feedback-strip">
                <span><Hand /> 举手 5</span>
                <span>疑惑 9</span>
                <span><CheckCircle2 /> 懂了 31</span>
              </div>
              <div className="wb-top-list">
                <h3>最快且正确前五</h3>
                {topStudents.map((item, index) => (
                  <p key={item}><b>{index + 1}</b>{item}</p>
                ))}
              </div>
              <div className="wb-cause-board">
                <h3>错因标签体系</h3>
                {causes.map(([label, count, width]) => (
                  <div key={label} className="wb-cause-row">
                    <i style={{ width: `${width}%` }} />
                    <span>{label}</span>
                    <em>{count}</em>
                  </div>
                ))}
                <button type="button"><Send /> 同步讲解到学生端</button>
              </div>
            </aside>
          </div>
        </section>
      </StagePlayer>
    )
  }

  if (mode === 'voice') {
    return (
      <StagePlayer chrome={false} blank>
        <section className="wb-voice-edge">
          <div className="wb-voice-glow" />
          <div className="wb-voice-card">
            <span className="wb-voice-orb">AI</span>
            <div className="wb-voice-title">
              <strong>语音助手</strong>
              <span>正在听：推送这道题给全班</span>
            </div>
            <div className="wb-wave">
              {Array.from({ length: 10 }).map((_, index) => <i key={index} style={{ height: `${20 + (index % 4) * 10}px` }} />)}
            </div>
          </div>
          <div className="wb-voice-rules">
            <p><CheckCircle2 /> 普通指令立即执行：翻页、换笔、撤销、打开课本</p>
            <p><AlertTriangle /> 影响全班的推题、锁屏、发截图需要轻确认</p>
          </div>
          <div className="wb-voice-bottom">
            <div className="wb-voice-confirm">
              <span>检测到「推送给全班」操作</span>
            </div>
            <div className="wb-voice-actions">
              <button type="button">确认推送</button>
              <button type="button" className="is-ghost">取消</button>
            </div>
          </div>
          <div className="wb-voice-feedback"><Sparkles /> 语音助手 · 长按确认态</div>
        </section>
      </StagePlayer>
    )
  }

  return (
    <StagePlayer chrome={false} blank>
      <section className="wb-interaction wb-interaction--waiting">
        <header className="wb-interaction-head">
          <span>W01A · 推送后等待统计</span>
          <strong>随堂练回收看板</strong>
          <button type="button"><RotateCcw /> 重新推送异常学生</button>
        </header>
        <div className="wb-waiting-layout">
          <PracticeQuestionCard />
          <article className="wb-recycle-board">
            <div className="wb-countdown">
              <span>剩余时间</span>
              <strong>02:18</strong>
              <button type="button">提前进入讲解</button>
            </div>
            <div className="wb-status-cards">
              <span><b>34</b>已交</span>
              <span><b>27</b>已批阅</span>
              <span><b>11</b>待提交</span>
              <span className="is-error"><b>2</b>异常</span>
            </div>
            <div className="wb-student-dots">
              <h3><Users /> 学生回收点阵</h3>
              <div>
                {submittedStudents.map((status, index) => (
                  <span key={index} className={`is-${status}`} />
                ))}
              </div>
            </div>
            <div className="wb-answer-dist">
              <h3>作答分布</h3>
              <p><i style={{ width: '73%' }} /> 正确路径 73%</p>
              <p><i style={{ width: '19%' }} /> 移项错误 19%</p>
              <p><i style={{ width: '8%' }} /> 空白 / 超时 8%</p>
            </div>
            <div className="wb-top-list">
              <h3>最快正确榜暂不公布</h3>
              <p><b>!</b>先上榜后判错会自动移除</p>
              <p><b>!</b>未批阅学生继续后台批阅</p>
            </div>
            <footer>
              <button type="button"><ArrowRight /> 查看实时作答</button>
              <span><AlertTriangle /> 2 人异常，可重试或转人工</span>
            </footer>
          </article>
        </div>
      </section>
    </StagePlayer>
  )
}
