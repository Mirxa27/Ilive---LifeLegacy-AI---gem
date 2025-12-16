/**
 * Skeleton loading components for async operations
 * Modern shimmer animation with Vercel/Linear aesthetics
 */
import React from 'react';
import { cn } from '../utils';

interface SkeletonProps {
  className?: string;
}

/**
 * Base skeleton with shimmer animation
 */
export const Skeleton: React.FC<SkeletonProps> = ({ className }) => (
  <div
    className={cn(
      'animate-pulse bg-gradient-to-r from-muted via-muted/50 to-muted bg-[length:200%_100%] animate-shimmer rounded-lg',
      className
    )}
  />
);

/**
 * Skeleton for text lines
 */
export const SkeletonText: React.FC<{ lines?: number; className?: string }> = ({ 
  lines = 3, 
  className 
}) => (
  <div className={cn('space-y-3', className)}>
    {Array.from({ length: lines }).map((_, i) => (
      <Skeleton
        key={i}
        className={cn(
          'h-4',
          i === lines - 1 ? 'w-3/4' : 'w-full'
        )}
      />
    ))}
  </div>
);

/**
 * Skeleton for avatar/profile images
 */
export const SkeletonAvatar: React.FC<{ size?: 'sm' | 'md' | 'lg'; className?: string }> = ({ 
  size = 'md',
  className 
}) => {
  const sizes = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12',
    lg: 'w-20 h-20'
  };
  
  return <Skeleton className={cn('rounded-full', sizes[size], className)} />;
};

/**
 * Skeleton for cards
 */
export const SkeletonCard: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn('rounded-2xl border border-border bg-card p-6 space-y-4', className)}>
    <div className="flex items-center gap-4">
      <SkeletonAvatar size="md" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-3 w-1/4" />
      </div>
    </div>
    <SkeletonText lines={2} />
  </div>
);

/**
 * Skeleton for feed items
 */
export const SkeletonFeedItem: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn('rounded-xl border-none shadow-sm bg-card/50 backdrop-blur-sm p-5', className)}>
    <div className="flex justify-between items-start mb-3">
      <div className="flex items-center gap-3">
        <Skeleton className="w-10 h-10 rounded-xl" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <Skeleton className="w-5 h-5 rounded" />
    </div>
    <div className="pl-13 border-l-2 border-border pl-4 ml-4">
      <SkeletonText lines={2} />
    </div>
  </div>
);

/**
 * Skeleton for home feed
 */
export const SkeletonHomeFeed: React.FC = () => (
  <div className="space-y-6 p-4">
    {/* Header skeleton */}
    <div className="space-y-2 pt-2">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-32" />
    </div>

    {/* Daily insight card skeleton */}
    <div className="rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 p-6 space-y-4">
      <Skeleton className="h-4 w-24 bg-white/10" />
      <Skeleton className="h-20 w-full bg-white/10" />
      <div className="flex gap-3">
        <Skeleton className="h-10 w-24 rounded-full bg-white/10" />
        <Skeleton className="h-10 w-24 rounded-full bg-white/10" />
      </div>
    </div>

    {/* Family stories skeleton */}
    <div className="flex gap-4 overflow-hidden">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex flex-col items-center gap-2">
          <SkeletonAvatar size="lg" />
          <Skeleton className="h-3 w-12" />
        </div>
      ))}
    </div>

    {/* Feed items skeleton */}
    <div className="space-y-4">
      <Skeleton className="h-4 w-32" />
      {Array.from({ length: 3 }).map((_, i) => (
        <SkeletonFeedItem key={i} />
      ))}
    </div>
  </div>
);

/**
 * Skeleton for profile page
 */
export const SkeletonProfile: React.FC = () => (
  <div className="space-y-6 p-4">
    {/* Avatar and name */}
    <div className="flex flex-col items-center gap-4 py-6">
      <SkeletonAvatar size="lg" className="w-24 h-24" />
      <div className="space-y-2 text-center">
        <Skeleton className="h-6 w-40 mx-auto" />
        <Skeleton className="h-4 w-56 mx-auto" />
      </div>
    </div>

    {/* Stats */}
    <div className="grid grid-cols-3 gap-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="text-center space-y-2">
          <Skeleton className="h-8 w-12 mx-auto" />
          <Skeleton className="h-3 w-16 mx-auto" />
        </div>
      ))}
    </div>

    {/* Settings cards */}
    {Array.from({ length: 4 }).map((_, i) => (
      <SkeletonCard key={i} />
    ))}
  </div>
);

/**
 * Skeleton for journal page
 */
export const SkeletonJournal: React.FC = () => (
  <div className="space-y-6 p-4">
    {/* Header */}
    <div className="flex justify-between items-center">
      <Skeleton className="h-8 w-36" />
      <Skeleton className="h-10 w-10 rounded-full" />
    </div>

    {/* Search */}
    <Skeleton className="h-12 w-full rounded-xl" />

    {/* Journal entries */}
    <div className="space-y-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-border bg-card p-4 space-y-3">
          <div className="flex justify-between">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-20" />
          </div>
          <SkeletonText lines={2} />
          {i % 2 === 0 && <Skeleton className="h-40 w-full rounded-lg" />}
        </div>
      ))}
    </div>
  </div>
);

/**
 * Skeleton for chat messages
 */
export const SkeletonChat: React.FC = () => (
  <div className="space-y-4 p-4">
    {Array.from({ length: 4 }).map((_, i) => (
      <div
        key={i}
        className={cn(
          'flex',
          i % 2 === 0 ? 'justify-start' : 'justify-end'
        )}
      >
        <div
          className={cn(
            'rounded-2xl p-4 max-w-[80%] space-y-2',
            i % 2 === 0 ? 'bg-muted' : 'bg-primary/10'
          )}
        >
          <SkeletonText lines={i % 2 === 0 ? 3 : 1} />
        </div>
      </div>
    ))}
  </div>
);

/**
 * Skeleton for image studio
 */
export const SkeletonImageStudio: React.FC = () => (
  <div className="space-y-6 p-4">
    <Skeleton className="h-8 w-48" />
    
    {/* Image preview area */}
    <Skeleton className="aspect-square w-full max-w-md mx-auto rounded-2xl" />
    
    {/* Prompt input */}
    <Skeleton className="h-24 w-full rounded-xl" />
    
    {/* Action buttons */}
    <div className="flex gap-4">
      <Skeleton className="h-12 flex-1 rounded-xl" />
      <Skeleton className="h-12 flex-1 rounded-xl" />
    </div>
  </div>
);

export default {
  Skeleton,
  SkeletonText,
  SkeletonAvatar,
  SkeletonCard,
  SkeletonFeedItem,
  SkeletonHomeFeed,
  SkeletonProfile,
  SkeletonJournal,
  SkeletonChat,
  SkeletonImageStudio
};
