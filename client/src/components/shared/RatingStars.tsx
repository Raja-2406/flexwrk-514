import { Star } from 'lucide-react';
import { cn } from '@/lib/format';

export function RatingStars({
  rating,
  count,
  size = 'sm',
}: {
  rating: number;
  count?: number;
  size?: 'sm' | 'md';
}) {
  const iconSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center gap-0.5 text-amber-500">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={cn(
              iconSize,
              star <= Math.round(rating) ? 'fill-amber-500 text-amber-500' : 'text-muted-foreground/30',
            )}
          />
        ))}
      </div>
      <span className="text-xs font-semibold font-mono">
        {rating > 0 ? rating.toFixed(1) : 'New'}
      </span>
      {count !== undefined && count > 0 && (
        <span className="text-xs text-muted-foreground">({count})</span>
      )}
    </div>
  );
}
