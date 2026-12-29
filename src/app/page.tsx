'use client'

import { useEffect, useState } from 'react'
import { Activity, ClipboardList, Database, Dna, Info, LogOut, Settings2, ShieldCheck, UserRound } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import LoginScreen from '@/components/auth/LoginScreen'
import TaskHistory from '@/components/auth/TaskHistory'
import UserManagement from '@/components/auth/UserManagement'
import DTAESurvModule from '@/components/modules/DTAESurvModule'
import SCRSurvModule from '@/components/modules/SCRSurvModule'
import SystemOverview from '@/components/modules/SystemOverview'
import { AUTH_KEY, type DemoUser } from '@/lib/client-storage'

const pageWidth = 'mx-auto w-full max-w-[1440px] px-4'

export default function Home() {
  const [user, setUser] = useState<DemoUser | null>(null)
  const [activeTab, setActiveTab] = useState('overview')
  const [ready, setReady] = useState(false)
  useEffect(() => { try { const saved = localStorage.getItem(AUTH_KEY); if (saved) setUser(JSON.parse(saved) as DemoUser) } finally { setReady(true) } }, [])
  useEffect(() => { const listener = (event: Event) => { const task = (event as CustomEvent).detail; setActiveTab(task?.model === 'SCRSurv' ? 'scrsurv' : 'dtaesurv') }; window.addEventListener('cancerprognosis:view-task', listener); return () => window.removeEventListener('cancerprognosis:view-task', listener) }, [])
  if (!ready) return <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">正在加载系统…</div>
  if (!user) return <LoginScreen onLogin={setUser} />
  const logout = () => { localStorage.removeItem(AUTH_KEY); setUser(null) }
  return <div className="flex min-h-screen flex-col bg-gradient-to-br from-slate-50 via-white to-slate-100"><header className="sticky top-0 z-50 w-full border-b bg-white/90 backdrop-blur"><div className={`${pageWidth} flex min-h-16 flex-wrap items-center justify-between gap-3 py-2`}><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-teal-500 to-emerald-600 shadow-lg"><Activity className="h-6 w-6 text-white" /></div><div><h1 className="text-lg font-bold tracking-tight text-slate-900">癌症预后预测系统</h1><p className="text-xs text-slate-500">CancerPrognosis · 科研分析平台</p></div></div><div className="flex items-center gap-2"><div className="hidden items-center gap-2 text-right sm:flex"><p className="text-sm font-medium text-slate-700">{user.name}</p><Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>{user.role === 'admin' ? <ShieldCheck className="mr-1 h-3 w-3" /> : <UserRound className="mr-1 h-3 w-3" />}{user.role === 'admin' ? '系统管理员' : '普通研究人员'}</Badge></div><Button variant="ghost" size="sm" onClick={logout}><LogOut className="mr-1 h-4 w-4" />退出</Button></div></div></header><main className={`${pageWidth} min-w-0 flex-1 py-5`}><Tabs value={activeTab} onValueChange={setActiveTab} className="gap-5"><TabsList className="flex h-auto w-full flex-wrap gap-1 border bg-white p-1 shadow-sm">{[{ value: 'overview', label: '系统概述', icon: Info }, { value: 'dtaesurv', label: 'DTAESurv 预测', icon: Dna }, { value: 'scrsurv', label: 'SCRSurv 预测', icon: Database }, { value: 'tasks', label: '任务记录', icon: ClipboardList }, ...(user.role === 'admin' ? [{ value: 'users', label: '用户管理', icon: Settings2 }] : [])].map(({ value, label, icon: Icon }) => <TabsTrigger key={value} value={value} className="flex h-10 min-w-fit items-center gap-2 px-4 text-slate-600 data-[state=active]:bg-teal-50 data-[state=active]:text-teal-800"><Icon className="h-4 w-4" /><span>{label}</span></TabsTrigger>)}</TabsList><TabsContent value="overview" className="space-y-6"><SystemOverview /></TabsContent><TabsContent value="dtaesurv"><DTAESurvModule /></TabsContent><TabsContent value="scrsurv"><SCRSurvModule /></TabsContent><TabsContent value="tasks"><TaskHistory /></TabsContent>{user.role === 'admin' && <TabsContent value="users"><UserManagement /></TabsContent>}</Tabs></main><footer className="mt-auto border-t bg-white/80"><div className={`${pageWidth} flex min-h-14 flex-wrap items-center justify-between gap-3 py-3 text-sm text-slate-500`}><span>CancerPrognosis · 癌症预后预测系统</span><span>本系统预测结果仅用于科研与辅助分析，不作为临床诊断依据。</span></div></footer></div>
}
