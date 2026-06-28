'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import StatsPanel from '@/components/StatsPanel';
import TaskList from '@/components/TaskList';
import CreateTaskForm from '@/components/CreateTaskForm';
import { Button } from '@/components/ui/button';
import {
  Plus,
  Menu,
  X,
  Bell,
  LayoutDashboard,
  LucideIcon,
} from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';

const navItems: { label: string; href: string; icon: LucideIcon }[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
];

export default function DashboardPage() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const router = useRouter();
  const pathname = usePathname();

  const handleTaskCreated = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  const currentPath = pathname;

  return (
    <div className="min-h-screen bg-black">
      {/* Fixed top nav */}
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-[#222] bg-black/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            {/* Left: logo + nav */}
            <div className="flex items-center gap-6">
              {/* Hamburger (mobile) */}
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="lg:hidden text-[#888] hover:text-white transition-colors"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              {/* Logo */}
              <span className="text-sm font-bold tracking-tight text-white">
                Iron Man Agent Monitor
              </span>

              {/* Nav items (desktop) */}
              <nav className="hidden lg:flex items-center gap-1">
                {navItems.map((item) => (
                  <button
                    key={item.label}
                    onClick={() => router.push(item.href)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      currentPath === item.href
                        ? 'bg-white/10 text-white'
                        : 'text-[#888] hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <item.icon className="w-3.5 h-3.5" />
                    {item.label}
                  </button>
                ))}
              </nav>
            </div>

            {/* Right: actions */}
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={() => setCreateOpen(true)}
                className="h-8 gap-1.5 text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                New Task
              </Button>
              <button className="p-2 text-[#888] hover:text-white transition-colors rounded-md hover:bg-white/5">
                <Bell className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile nav dropdown */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-[#222] bg-black/95 backdrop-blur-xl">
            <div className="px-4 py-2 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.label}
                  onClick={() => {
                    router.push(item.href);
                    setMobileOpen(false);
                  }}
                  className={`flex items-center gap-2 w-full px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    currentPath === item.href
                      ? 'bg-white/10 text-white'
                      : 'text-[#888] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Main content */}
      <main className="pt-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* Stats Cards */}
          <StatsPanel key={`stats-${refreshKey}`} />

          {/* Task List */}
          <div>
            <TaskList key={`tasks-${refreshKey}`} />
          </div>
        </div>
      </main>

      {/* Create Task Dialog */}
      <CreateTaskForm
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={handleTaskCreated}
      />
    </div>
  );
}
