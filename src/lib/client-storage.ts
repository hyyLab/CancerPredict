import type { ModelType, PredictionResult } from './types'

export interface DemoUser {
  username: string
  name: string
  role: 'admin' | 'researcher'
  enabled: boolean
  createdAt: string
}

export interface TaskRecord {
  id: string
  createdAt: string
  model: ModelType
  dataset: string
  fileName?: string
  sampleCount: number
  parameterSummary: string
  status: '已完成' | '运行中' | '失败'
  cindex: number | null
  auc: number | null
  result?: PredictionResult
}

export const AUTH_KEY = 'cancerprognosis-current-user'
export const USERS_KEY = 'cancerprognosis-users'
export const TASKS_KEY = 'cancerprognosis-task-history'
export const LAST_RESULT_KEY = 'cancerprognosis-last-result'

export const DEFAULT_USERS: DemoUser[] = [
  { username: 'admin', name: '系统管理员', role: 'admin', enabled: true, createdAt: '2026-01-01' },
  { username: 'researcher', name: '研究人员', role: 'researcher', enabled: true, createdAt: '2026-01-02' },
  { username: 'analyst', name: '数据分析员', role: 'researcher', enabled: true, createdAt: '2026-01-03' },
]

export const CREDENTIALS: Record<string, { password: string; name: string; role: DemoUser['role'] }> = {
  admin: { password: 'admin123', name: '系统管理员', role: 'admin' },
  researcher: { password: '123456', name: '研究人员', role: 'researcher' },
}

export function readUsers(): DemoUser[] {
  if (typeof window === 'undefined') return DEFAULT_USERS
  const raw = window.localStorage.getItem(USERS_KEY)
  if (!raw) {
    window.localStorage.setItem(USERS_KEY, JSON.stringify(DEFAULT_USERS))
    return DEFAULT_USERS
  }
  try { return JSON.parse(raw) as DemoUser[] } catch { return DEFAULT_USERS }
}

export function saveUsers(users: DemoUser[]) {
  window.localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

export function readTasks(): TaskRecord[] {
  if (typeof window === 'undefined') return []
  const raw = window.localStorage.getItem(TASKS_KEY)
  try { return raw ? JSON.parse(raw) as TaskRecord[] : [] } catch { return [] }
}

export function saveTask(task: TaskRecord) {
  const tasks = readTasks()
  window.localStorage.setItem(TASKS_KEY, JSON.stringify([task, ...tasks].slice(0, 50)))
}

export function updateTask(id: string, patch: Partial<TaskRecord>) {
  const tasks = readTasks().map((task) => task.id === id ? { ...task, ...patch } : task)
  window.localStorage.setItem(TASKS_KEY, JSON.stringify(tasks))
}

export function makeTaskId(model: ModelType): string {
  const prefix = model === 'DTAESurv' ? 'DTAE' : 'SCR'
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const count = readTasks().filter((task) => task.id.startsWith(`${prefix}-${date}`)).length + 1
  return `${prefix}-${date}-${String(count).padStart(3, '0')}`
}
