'use client'

import { cn } from '@/lib/utils'

function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn('animate-pulse rounded-2xl bg-muted', className)} />
  )
}

/**
 * Dashboard loading skeleton
 */
export function DashboardSkeleton() {
  return (
    <div className="px-4 pb-6 space-y-5 max-w-lg mx-auto">
      {/* Header pills */}
      <div className="flex items-center gap-3 pt-4">
        <Skeleton className="h-8 w-16 rounded-full" />
        <Skeleton className="h-8 w-20 rounded-full" />
      </div>

      {/* Greeting */}
      <div className="flex items-center gap-4">
        <Skeleton className="h-16 w-16 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-4 w-56" />
        </div>
      </div>

      {/* Sprint CTA */}
      <Skeleton className="h-32 w-full rounded-3xl" />

      {/* Practice CTA */}
      <Skeleton className="h-32 w-full rounded-3xl" />

      {/* Progression */}
      <Skeleton className="h-48 w-full rounded-3xl" />

      {/* Coach */}
      <Skeleton className="h-20 w-full rounded-3xl" />
    </div>
  )
}

/**
 * Competencies page loading skeleton
 */
export function CompetenciesSkeleton() {
  return (
    <div className="px-4 py-6 max-w-lg mx-auto space-y-4">
      <Skeleton className="h-6 w-48 mb-2" />
      <Skeleton className="h-4 w-64 mb-6" />
      <Skeleton className="h-28 w-full rounded-2xl" />
      <Skeleton className="h-40 w-full rounded-2xl" />
      <Skeleton className="h-40 w-full rounded-2xl" />
    </div>
  )
}

/**
 * Profile page loading skeleton
 */
export function ProfileSkeleton() {
  return (
    <div className="px-4 py-6 max-w-lg mx-auto space-y-5">
      {/* User card */}
      <div className="flex items-center gap-4">
        <Skeleton className="h-16 w-16 rounded-full" />
        <div className="space-y-2 flex-1">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-4 w-48" />
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>

      {/* Extra sections */}
      <Skeleton className="h-20 w-full rounded-2xl" />
      <Skeleton className="h-12 w-full rounded-2xl" />
    </div>
  )
}

/**
 * Generic page loading with mascot
 */
export function PageLoading({ message = 'Chargement...' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <div className="w-20 h-20 rounded-full bg-brand-purple-soft animate-pulse" />
      <p className="text-muted-foreground text-sm">{message}</p>
    </div>
  )
}
