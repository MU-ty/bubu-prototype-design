import { Plus, ChevronLeft, ChevronRight, Eraser, RotateCcw, Save, Grid2x2, CornerUpLeft, CheckCircle2 } from 'lucide-react'
import SideStrip from './SideStrip.jsx'
import BallRadial from './BallRadial.jsx'

// W00B06 白板：全屏黑/白板（深绿黑板，无课件栏）
export default function WhiteboardView() {
  return (
    <div className="wb-board">
      <SideStrip docked activeId="board" />
      <BallRadial className="wb-radial--board" expanded={false} />

      <div className="wb-board-content">
        <h2 className="wb-chalk-title">例1：解不等式  2x + 3 &gt; 7</h2>
        <div className="wb-chalk-solve">
          <span>解：  2x + 3 &gt; 7</span>
          <span>2x &gt; 4</span>
          <span className="wb-chalk-underline">x &gt; 2</span>
        </div>
        <div className="wb-chalk-thought">
          <strong>思路：</strong>
          <span>1. 移项</span>
          <span>2. 合并同类项</span>
          <span>3. 系数化为 1</span>
        </div>

        <div className="wb-chalk-axis">
          <div className="wb-chalk-axis-line" />
          {[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((t) => <span key={t} className="wb-chalk-tick">{t}</span>)}
          <span className="wb-chalk-dot" />
          <span className="wb-chalk-ray" />
        </div>

        <div className="wb-chalk-figures">
          <svg className="wb-chalk-tri" viewBox="0 0 200 150" aria-hidden="true">
            <polygon points="100,15 30,135 170,135" fill="none" stroke="#eef5f0" strokeWidth="2" />
            <text x="96" y="12" fill="#eef5f0" fontSize="13">A</text>
            <text x="20" y="148" fill="#eef5f0" fontSize="13">B</text>
            <text x="174" y="148" fill="#eef5f0" fontSize="13">C</text>
            <text x="52" y="128" fill="#7fd3ff" fontSize="12">45°</text>
            <text x="132" y="128" fill="#7fd3ff" fontSize="12">65°</text>
          </svg>
          <div className="wb-chalk-calc">
            <span>求 ∠A</span>
            <span>∠A = 180° − 45° − 65°</span>
            <span>= 70°</span>
          </div>
          <div className="wb-chalk-func">
            <svg className="wb-chalk-graph" viewBox="0 0 190 150" aria-hidden="true">
              {/* 网格 */}
              <g stroke="#3a5a4e" strokeWidth="0.6">
                {[20, 50, 80, 110, 140, 170].map((x) => <line key={`gx${x}`} x1={x} y1="8" x2={x} y2="132" />)}
                {[20, 44, 68, 92, 116].map((y) => <line key={`gy${y}`} x1="10" y1={y} x2="182" y2={y} />)}
              </g>
              {/* x/y 轴 */}
              <line x1="8" y1="92" x2="184" y2="92" stroke="#eef5f0" strokeWidth="1.6" />
              <line x1="80" y1="140" x2="80" y2="6" stroke="#eef5f0" strokeWidth="1.6" />
              <polygon points="184,92 176,88 176,96" fill="#eef5f0" />
              <polygon points="80,6 76,14 84,14" fill="#eef5f0" />
              <text x="186" y="98" fill="#eef5f0" fontSize="9">x</text>
              <text x="84" y="10" fill="#eef5f0" fontSize="9">y</text>
              {/* 刻度标签 */}
              {[['-2', 20], ['-1', 50], ['0', 74], ['1', 110], ['2', 140]].map(([t, x]) => (
                <text key={`xl${t}`} x={x} y="104" fill="#bcd6cc" fontSize="8">{t}</text>
              ))}
              {[['1', 68], ['2', 44]].map(([t, y]) => (
                <text key={`yl${t}`} x="66" y={y + 3} fill="#bcd6cc" fontSize="8">{t}</text>
              ))}
              {/* 直线 y = 2x + 1 */}
              <line x1="34" y1="128" x2="150" y2="14" stroke="#7fd3ff" strokeWidth="2" />
              {/* 虚线标注 (1,?) */}
              <line x1="110" y1="92" x2="110" y2="50" stroke="#7fd3ff" strokeWidth="0.8" strokeDasharray="3 2" />
              <line x1="80" y1="50" x2="110" y2="50" stroke="#7fd3ff" strokeWidth="0.8" strokeDasharray="3 2" />
            </svg>
            <div className="wb-chalk-func-text">
              <span className="wb-chalk-func-title">一次函数图像</span>
              <span>y = 2x + 1</span>
              <span>当 x ≥ −1 时，y ≥ −1</span>
            </div>
          </div>
        </div>
      </div>

      <div className="wb-board-toolbar">
        <div className="wb-board-tb-group">
          <span className="wb-board-page">1 / 5</span>
          <button type="button"><Plus aria-hidden="true" /> 新增页</button>
          <button type="button"><ChevronLeft aria-hidden="true" /> 上一页</button>
          <button type="button">下一页 <ChevronRight aria-hidden="true" /></button>
        </div>
        <div className="wb-board-tb-group">
          <button type="button"><Eraser aria-hidden="true" /> 清屏</button>
          <button type="button"><RotateCcw aria-hidden="true" /> 恢复清屏</button>
          <button type="button"><Save aria-hidden="true" /> 保存本页</button>
          <button type="button"><Grid2x2 aria-hidden="true" /> 缩略图</button>
        </div>
        <div className="wb-board-tb-group wb-board-back">
          <button type="button"><CornerUpLeft aria-hidden="true" /> 返回课件</button>
          <small><CheckCircle2 aria-hidden="true" /> 退出后保留白板内容</small>
        </div>
      </div>
    </div>
  )
}
