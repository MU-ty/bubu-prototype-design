export function normalizeClassName(name = '') {
  return String(name).replace(/\s+/g, '')
}

export function resolveClassId(className, userClasses = []) {
  if (!userClasses.length) return null
  if (!className) return userClasses[0]?.id || null
  const target = normalizeClassName(className)
  const found = userClasses.find((item) => normalizeClassName(item.name) === target)
  return found?.id || userClasses[0]?.id || null
}
