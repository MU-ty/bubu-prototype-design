import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Login from './pages/Login.jsx'
import { RequireAuth } from './lib/auth.jsx'
import Home from './pages/Home.jsx'
import Courseware from './pages/Courseware.jsx'
import CoursewareImport from './pages/CoursewareImport.jsx'
import CoursewareEditor from './pages/CoursewareEditor.jsx'
import DictationConfig from './pages/DictationConfig.jsx'
import QuizConfig from './pages/QuizConfig.jsx'
import StaticToInteractive from './pages/StaticToInteractive.jsx'
import Homework from './pages/Homework.jsx'
import HomeworkLive from './pages/HomeworkLive.jsx'
import HomeworkSelect from './pages/HomeworkSelect.jsx'
import HomeworkLayout from './pages/HomeworkLayout.jsx'
import QuestionBank from './pages/QuestionBank.jsx'
import HomeworkReview from './pages/HomeworkReview.jsx'
import ErrorAnalysis from './pages/ErrorAnalysis.jsx'
import LectureGen from './pages/LectureGen.jsx'
import Analytics from './pages/Analytics.jsx'
import SchoolResource from './pages/SchoolResource.jsx'
import PptxPoc from './pages/PptxPoc.jsx'

export default function App() {
  return (
    <Routes>
      {/* 登录页：不需要鉴权 */}
      <Route path="/login" element={<Login />} />

      {/* 全屏页面：编辑器类，不带通用 Layout */}
      <Route path="/editor" element={<RequireAuth><CoursewareEditor /></RequireAuth>} />
      <Route path="/panel" element={<Navigate to="/editor" replace />} />
      <Route path="/static-interactive" element={<RequireAuth><StaticToInteractive /></RequireAuth>} />
      <Route path="/poc-pptx" element={<RequireAuth><PptxPoc /></RequireAuth>} />

      {/* 通用 Layout 页面 */}
      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route index element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<Home />} />
        <Route path="/courseware" element={<Courseware />} />
        <Route path="/courseware/import" element={<CoursewareImport />} />
        <Route path="/dictation" element={<DictationConfig />} />
        <Route path="/quiz" element={<QuizConfig />} />
        <Route path="/homework" element={<Homework />} />
        <Route path="/homework-live" element={<HomeworkLive />} />
        <Route path="/homework/select" element={<HomeworkSelect />} />
        <Route path="/homework/layout" element={<HomeworkLayout />} />
        <Route path="/question-bank" element={<QuestionBank />} />
        <Route path="/review" element={<HomeworkReview />} />
        <Route path="/review/:pubId" element={<HomeworkReview />} />
        <Route path="/error-analysis" element={<ErrorAnalysis />} />
        <Route path="/error-analysis/:pubId" element={<ErrorAnalysis />} />
        <Route path="/lecture-gen" element={<LectureGen />} />
        <Route path="/lecture-gen/:pubId" element={<LectureGen />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/school-resource" element={<SchoolResource />} />
      </Route>
    </Routes>
  )
}
