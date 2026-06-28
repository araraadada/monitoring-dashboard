'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { fetchStats, type DashboardStats } from '@/services/api';
import {
  ClipboardList,
  Clock,
  Code2,
  Beaker,
  CheckCircle2,
  LucideIcon,
} from 'lucide-react';

interface CardDef {
  label: string;
  key: keyof DashboardStats;
  icon: LucideIcon;
  color: string;
}

const cards: CardDef[] = [
  { label: 'Total Tasks', key: 'total', icon: ClipboardList, color: '#3b82f6' },
  { label: 'Pending', key: 'pending', icon: Clock, color: '#f59e0b' },
  { label: 'Coding', key: 'coding', icon: Code2, color: '#3b82f6' },
  { label: 'QA', key: 'qa', icon: Beaker, color: '#8b5cf6' },
  { label: 'Done', key: 'done', icon: CheckCircle2, color: '#22c55e' },
];

export default function StatsPanel() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats()
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {cards.map((c) => (
          <Card key={c.label} className="animate-pulse">
            <CardContent className="p-4 space-y-2">
              <div className="h-3 bg-[#222] rounded w-16" />
              <div className="h-8 bg-[#222] rounded w-12" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
      {cards.map((card) => {
        const Icon = card.icon;
        const value = (stats[card.key] as number) || 0;
        return (
          <Card key={card.label} className="hover:border-[#3b82f6]/30 transition-colors">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-[#888] uppercase tracking-wider">
                  {card.label}
                </span>
                <Icon className="w-4 h-4" style={{ color: card.color, opacity: 0.6 }} />
              </div>
              <div className="text-3xl font-bold tracking-tight text-white">
                {value.toLocaleString()}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
