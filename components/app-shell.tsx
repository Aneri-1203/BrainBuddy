'use client'

import { LayoutDashboard, FileUp, FileDown } from 'lucide-react'
import { AppStoreProvider, useAppStore, type TabId } from './app-store'
import { TopBar } from './top-bar'
import { SideNav } from './side-nav'
import { DashboardView } from './dashboard-view'
import { ProcessorView } from './processor-view'
import { ReportsView } from './reports-view'
import { cn } from '@/lib/utils'

const MOBILE_TABS: { id: TabId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'processor', label: 'Processor', icon: FileUp },
  { id: 'reports', label: 'Reports', icon: FileDown },
]

function Content() {
  const { activeTab } = useAppStore()
  return (
    <>
      {activeTab === 'dashboard' && <DashboardView />}
      {activeTab === 'processor' && <ProcessorView />}
      {activeTab === 'reports' && <ReportsView />}
    </>
  )
}

function MobileTabBar() {
  const { activeTab, setActiveTab } = useAppStore()
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-background/90 backdrop-blur-md md:hidden">
      {MOBILE_TABS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          onClick={() => setActiveTab(id)}
          className={cn(
            'flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium transition-colors',
            activeTab === id ? 'text-primary' : 'text-muted-foreground',
          )}
        >
          <Icon className="size-5" />
          {label}
        </button>
      ))}
    </nav>
  )
}

export function AppShell() {
  return (
    <AppStoreProvider>
      <div className="flex min-h-svh flex-col">
        <TopBar />
        <div className="flex flex-1">
          <SideNav />
          <main className="flex-1 overflow-x-hidden p-4 pb-24 md:p-6 md:pb-6">
            <div className="mx-auto max-w-6xl">
              <Content />
            </div>
          </main>
        </div>
        <MobileTabBar />
      </div>
    </AppStoreProvider>
  )
}
