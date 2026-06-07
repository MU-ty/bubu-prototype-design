import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Calendar,
  Check,
  ChevronRight,
  ClipboardCheck,
  FileEdit,
  FilePlus,
  ListTodo,
  MonitorUp,
  Plus,
  Send,
  Trash2,
  TrendingDown,
  Upload,
  UserX,
  X,
} from 'lucide-react'
import { getHomeworkTodoSummary } from '../data/homeworkStore.js'

const defaultSchedule = [
  { id: 'course-1', day: '周一', className: '初二(3)班', period: '第2节', time: '10:10-10:55', title: '8.2 一元一次不等式（第1课时）' },
  { id: 'course-2', day: '周二', className: '初二(1)班', period: '第4节', time: '14:00-14:45', title: '不等式性质回顾与练习' },
  { id: 'course-3', day: '周三', className: '初二(2)班', period: '第6节', time: '16:05-16:50', title: '一次函数图像讲评' },
  { id: 'course-4', day: '周五', className: '初二(3)班', period: '第3节', time: '11:05-11:50', title: '随堂练讲评' },
]

const SCHEDULE_STORAGE_KEY = 'bubu.teacher.home.schedule'
const weekDays = ['周一', '周二', '周三', '周四', '周五']

function readSchedule() {
  if (typeof window === 'undefined') return defaultSchedule
  try {
    const parsed = JSON.parse(window.localStorage.getItem(SCHEDULE_STORAGE_KEY) || 'null')
    return Array.isArray(parsed) ? parsed.map((course, index) => {
      const { subject, ...rest } = course
      return { day: weekDays[index % weekDays.length], ...rest }
    }) : defaultSchedule
  } catch {
    return defaultSchedule
  }
}

const recentCourseware = [
  ['8.2 一元一次不等式（第1课时）', '数学 · 初二下册', '03-27'],
  ['7.3 平面直角坐标系', '数学 · 初二下册', '03-26'],
  ['7.2 一次函数的图像', '数学 · 初二下册', '03-25'],
]

export default function Home() {
  const [schedule, setSchedule] = useState(readSchedule)
  const [todoSummary, setTodoSummary] = useState(() => getHomeworkTodoSummary())

  useEffect(() => {
    window.localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(schedule))
  }, [schedule])

  useEffect(() => {
    const refresh = () => setTodoSummary(getHomeworkTodoSummary())
    refresh()
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [])

  return (
    <div className="p-6 bg-[#f5f8fc] min-h-full space-y-6">
      <section className="grid grid-cols-3 gap-6">
        <QuickAction
          to="/editor"
          variant="blue"
          icon={<FilePlus className="w-8 h-8" />}
          title="新建课件"
          desc="创建空白课件或使用模板"
        />
        <QuickAction
          to="/courseware/import"
          variant="white"
          icon={<Upload className="w-8 h-8" />}
          title="导入课件"
          desc="从本地或资源库导入课件"
        />
        <QuickAction
          to="/homework"
          variant="green"
          icon={<Send className="w-8 h-8" />}
          title="发布作业"
          desc="布置课后作业或课堂练习"
        />
      </section>

      <section className="grid grid-cols-2 gap-6">
        <TeacherScheduleCard schedule={schedule} onChange={setSchedule} />

        <TodoSummaryCard summary={todoSummary} />
      </section>

      <section className="grid grid-cols-2 gap-6">
        <CardHeaderBox title="最近课件" icon={<BookOpen className="w-5 h-5 text-brand-600" />} action="全部课件">
          <div className="space-y-2">
            {recentCourseware.map(([title, desc, date], index) => (
              <div key={title} className="grid grid-cols-[112px_minmax(0,1fr)_56px] gap-4 items-center py-2 border-b border-slate-100 last:border-b-0">
                <div className="h-14 rounded-md bg-gradient-to-br from-slate-100 to-slate-200 border border-slate-200 overflow-hidden relative">
                  <div className="absolute inset-x-3 top-2 h-3 bg-brand-600 rounded-sm" />
                  <div className="absolute left-3 right-3 top-7 h-1.5 bg-slate-300 rounded" />
                  <div className="absolute left-3 right-8 top-10 h-1.5 bg-slate-300 rounded" />
                  <span className="absolute right-2 bottom-1 text-[10px] text-slate-400">PPT</span>
                </div>
                <div className="min-w-0">
                  <div className="text-base font-medium text-slate-900 truncate">{title}</div>
                  <div className="text-sm text-slate-500 mt-1">{desc}</div>
                </div>
                <span className="text-sm text-slate-500">{date}</span>
              </div>
            ))}
          </div>
          <Link to="/courseware" className="inline-flex items-center gap-1 mt-4 text-brand-600 text-sm font-semibold">
            查看全部课件 <ChevronRight className="w-4 h-4" />
          </Link>
        </CardHeaderBox>

        <CardHeaderBox title="学情提醒" icon={<BarChart3 className="w-5 h-5 text-brand-600" />} action="查看学情详情">
          <TodoRow
            icon={<TrendingDown className="w-6 h-6 text-violet-500" />}
            iconBg="bg-violet-50"
            title="本周薄弱知识点"
            sub="一元一次不等式 · 概念掌握薄弱"
            value="6.3%"
            unit="↓"
            valueColor="text-orange-500"
          />
          <TodoRow
            icon={<AlertTriangle className="w-6 h-6 text-red-500" />}
            iconBg="bg-red-50"
            title="高错题"
            sub="2道题目错误率超过 60%"
            value="2"
            unit="题"
            valueColor="text-red-500"
          />
          <TodoRow
            icon={<UserX className="w-6 h-6 text-orange-500" />}
            iconBg="bg-orange-50"
            title="未提交学生"
            sub="15 名学生未按时提交作业"
            value="15"
            unit="人"
            valueColor="text-red-500"
            last
          />
        </CardHeaderBox>
      </section>
    </div>
  )
}

function TeacherScheduleCard({ schedule, onChange }) {
  const [editorOpen, setEditorOpen] = useState(false)
  const nextCourse = getNextCourse(schedule)
  const coursesByDay = Object.fromEntries(weekDays.map((day) => [day, sortSchedule(schedule.filter((course) => course.day === day)).slice(0, 3)]))

  return (
    <section className="card p-7">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-3 text-xl font-bold text-slate-900">
          <Calendar className="w-5 h-5 text-brand-600" />
          我的课表
        </div>
        <button onClick={() => setEditorOpen(true)} className="inline-flex h-8 items-center gap-1 rounded-lg border border-brand-200 px-3 text-sm font-semibold text-brand-600 hover:bg-brand-50">
          <FileEdit className="w-4 h-4" /> 编辑课表
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="mb-4 flex items-center gap-4">
          <div className="rounded-lg bg-white px-4 py-3 shadow-sm">
            <div className="text-xs font-semibold text-slate-400">下一节课</div>
            <div className="mt-1 text-2xl font-semibold text-slate-900">{nextCourse?.time || '未配置'}</div>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <span>{nextCourse?.day || '暂无'}</span>
              <span>{nextCourse?.className || '暂无班级'}</span>
              {nextCourse?.period && <span className="pill bg-brand-50 text-brand-600">{nextCourse.period}</span>}
            </div>
            <div className="mt-1 truncate text-lg font-bold text-slate-900">{nextCourse?.title || '点击编辑课表配置课程'}</div>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {weekDays.map((day) => (
            <div key={day} className="min-h-[116px] rounded-lg border border-slate-200 bg-white p-2">
              <div className="mb-2 text-center text-xs font-bold text-slate-500">{day}</div>
              <div className="space-y-1.5">
                {(coursesByDay[day] || []).map((course) => {
                  const active = course.id === nextCourse?.id
                  return (
                    <div key={course.id} className={`rounded-md px-2 py-1.5 ${active ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                      <div className="text-[11px] font-black">{course.period}</div>
                      <div className="truncate text-[11px]">{course.className}</div>
                    </div>
                  )
                })}
                {(!coursesByDay[day] || coursesByDay[day].length === 0) && (
                  <div className="rounded-md border border-dashed border-slate-200 py-4 text-center text-[11px] text-slate-300">空</div>
                )}
              </div>
            </div>
          ))}
        </div>

      </div>

      {editorOpen && (
        <ScheduleConfigDialog
          schedule={schedule}
          onClose={() => setEditorOpen(false)}
          onSave={(next) => {
            onChange(sortSchedule(next))
            setEditorOpen(false)
          }}
        />
      )}
    </section>
  )
}

function ScheduleConfigDialog({ schedule, onClose, onSave }) {
  const [drafts, setDrafts] = useState(() => schedule.length ? schedule.map((course) => ({ ...course })) : [makeEmptyCourse()])

  const updateCourse = (id, key, value) => {
    setDrafts((current) => current.map((course) => (course.id === id ? { ...course, [key]: value } : course)))
  }

  const addCourse = () => setDrafts((current) => [...current, makeEmptyCourse()])
  const removeCourse = (id) => setDrafts((current) => current.filter((course) => course.id !== id))

  const save = () => {
    onSave(drafts.map((course, index) => ({
      ...course,
      id: course.id || `course-${Date.now()}-${index}`,
      day: course.day || weekDays[0],
      className: course.className.trim() || '未设置班级',
      period: course.period.trim() || '未设置节次',
      time: course.time.trim() || '未设置时间',
      title: course.title.trim() || '未命名课程',
    })))
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-6" onClick={onClose}>
      <div className="w-[920px] max-w-full rounded-xl bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex h-14 items-center border-b border-slate-100 px-5">
          <div className="text-base font-semibold text-slate-900">编辑课表</div>
          <button onClick={onClose} className="ml-auto grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[560px] overflow-auto p-5">
          <div className="mb-3 grid grid-cols-[78px_140px_92px_128px_minmax(220px,1fr)_40px] gap-2 px-1 text-xs font-semibold text-slate-400">
            <span>星期</span><span>班级</span><span>节次</span><span>时间</span><span>课程内容</span><span />
          </div>
          <div className="space-y-2">
            {drafts.map((course) => (
              <div key={course.id} className="grid grid-cols-[78px_140px_92px_128px_minmax(220px,1fr)_40px] gap-2">
                <select value={course.day || weekDays[0]} onChange={(event) => updateCourse(course.id, 'day', event.target.value)} className="input">
                  {weekDays.map((day) => <option key={day}>{day}</option>)}
                </select>
                <input value={course.className} onChange={(event) => updateCourse(course.id, 'className', event.target.value)} className="input" placeholder="班级" />
                <input value={course.period} onChange={(event) => updateCourse(course.id, 'period', event.target.value)} className="input" placeholder="第几节" />
                <input value={course.time} onChange={(event) => updateCourse(course.id, 'time', event.target.value)} className="input" placeholder="10:10-10:55" />
                <input value={course.title} onChange={(event) => updateCourse(course.id, 'title', event.target.value)} className="input" placeholder="课程内容" />
                <button onClick={() => removeCourse(course.id)} className="grid h-10 w-10 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          <button onClick={addCourse} className="mt-4 inline-flex h-9 items-center gap-1 rounded-lg border border-dashed border-brand-300 px-4 text-sm font-semibold text-brand-600 hover:bg-brand-50">
            <Plus className="h-4 w-4" /> 新增课程
          </button>
        </div>
        <div className="flex h-14 items-center justify-end gap-2 border-t border-slate-100 px-5">
          <button onClick={onClose} className="btn-ghost h-9 px-5">取消</button>
          <button onClick={save} className="btn-primary h-9 px-5">
            <Check className="h-4 w-4" /> 保存课表
          </button>
        </div>
      </div>
    </div>
  )
}

function getNextCourse(schedule) {
  if (!schedule.length) return null
  const now = new Date()
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const sorted = sortSchedule(schedule)
  return sorted.find((course) => courseStartMinutes(course.time) >= nowMinutes) || sorted[0]
}

function courseStartMinutes(time = '') {
  const match = String(time).match(/(\d{1,2}):(\d{2})/)
  if (!match) return 9999
  return Number(match[1]) * 60 + Number(match[2])
}

function makeEmptyCourse() {
  return {
    id: `course-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    day: weekDays[0],
    className: '',
    period: '',
    time: '',
    title: '',
  }
}

function sortSchedule(items) {
  return [...items].sort((left, right) => {
    const dayDiff = weekDays.indexOf(left.day) - weekDays.indexOf(right.day)
    return dayDiff || courseStartMinutes(left.time) - courseStartMinutes(right.time)
  })
}

function TodoSummaryCard({ summary }) {
  const reviewSub = summary.pendingHomeworkClasses > 0
    ? `${summary.pendingHomeworkClasses}个班级 · ${summary.pendingHomeworkReviews}份提交待批`
    : '暂无待批作业'
  const draftSub = summary.unpublishedHomework > 0
    ? `${summary.unpublishedHomework}个作业草稿待发布`
    : '暂无待发布草稿'
  const interactionSub = summary.notStartedInteractions > 0
    ? `${summary.notStartedInteractions}个课堂互动未开始`
    : '暂无未开始互动'

  return (
    <CardHeaderBox title="待办事项" icon={<ListTodo className="w-5 h-5 text-brand-600" />} action="全部待办">
      <TodoRow
        icon={<ClipboardCheck className="w-6 h-6 text-orange-500" />}
        iconBg="bg-orange-50"
        title="待批作业"
        sub={reviewSub}
        value={summary.pendingHomeworkReviews ? String(summary.pendingHomeworkReviews) : ''}
        unit="份"
        valueColor="text-red-500"
      />
      <TodoRow
        icon={<FileEdit className="w-6 h-6 text-brand-500" />}
        iconBg="bg-blue-50"
        title="待发布作业"
        sub={draftSub}
        value={summary.unpublishedHomework ? String(summary.unpublishedHomework) : ''}
        unit="个"
        valueColor="text-brand-600"
      />
      <TodoRow
        icon={<ClipboardCheck className="w-6 h-6 text-emerald-500" />}
        iconBg="bg-emerald-50"
        title="未开始互动"
        sub={interactionSub}
        value={summary.notStartedInteractions ? String(summary.notStartedInteractions) : ''}
        unit="个"
        valueColor="text-emerald-600"
        last
      />
    </CardHeaderBox>
  )
}

function QuickAction({ to, variant, icon, title, desc }) {
  const styles = {
    blue: 'bg-brand-600 text-white shadow-lg shadow-brand-500/20',
    green: 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20',
    white: 'bg-white text-slate-900 border border-slate-200 shadow-sm',
  }
  const iconStyles = {
    blue: 'bg-white/20 text-white',
    green: 'bg-white/20 text-white',
    white: 'bg-blue-50 text-brand-600',
  }

  return (
    <Link to={to} className={`h-28 rounded-xl p-6 flex items-center justify-center gap-5 transition hover:-translate-y-0.5 ${styles[variant]}`}>
      <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${iconStyles[variant]}`}>{icon}</div>
      <div>
        <div className="text-xl font-bold">{title}</div>
        <div className={`text-sm mt-1 ${variant === 'white' ? 'text-slate-500' : 'text-white/85'}`}>{desc}</div>
      </div>
    </Link>
  )
}

function CardHeaderBox({ title, icon, action, children }) {
  return (
    <section className="card p-7">
      <div className="flex items-center justify-between mb-7">
        <div className="flex items-center gap-3 text-xl font-bold text-slate-900">
          {icon}
          {title}
        </div>
        <button className="text-sm text-brand-600 font-medium flex items-center gap-1">
          {action} <ChevronRight className="w-4 h-4" />
        </button>
      </div>
      {children}
    </section>
  )
}

function TodoRow({ icon, iconBg, title, sub, value, unit, valueColor = 'text-slate-900', last }) {
  return (
    <div className={`flex items-center gap-5 py-4 ${last ? '' : 'border-b border-slate-100'}`}>
      <div className={`w-11 h-11 rounded-lg ${iconBg} flex items-center justify-center`}>{icon}</div>
      <div className="flex-1 min-w-0">
        <div className="text-base font-semibold text-slate-900">{title}</div>
        <div className="text-sm text-slate-500 mt-1">{sub}</div>
      </div>
      {value && (
        <div className={`text-xl font-bold ${valueColor}`}>
          {value} <span className="text-sm font-medium">{unit}</span>
        </div>
      )}
      <ChevronRight className="w-5 h-5 text-slate-400" />
    </div>
  )
}
