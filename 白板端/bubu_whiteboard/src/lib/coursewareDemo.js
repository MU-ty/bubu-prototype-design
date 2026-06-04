// 课件演示页码单例：跨 C02 ↔ W01 场景导航持久化默认课件页码。
// 演示流程：12(课件) → 下一页 → 随堂练互动页(W01P) → 推送 → W01A/B/B2 → 结束 → 回 14(课件)。
let coursewarePage = 12

export const getCoursewarePage = () => coursewarePage
export const setCoursewarePage = (n) => {
  coursewarePage = Math.max(1, Math.min(45, n))
  return coursewarePage
}
