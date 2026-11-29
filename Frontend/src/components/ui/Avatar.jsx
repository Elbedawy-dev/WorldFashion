import { useState } from 'react';
import { cn } from '../../utils/cn';

const AVATAR_SIZES = {
  xs: 'h-7 w-7 text-label-sm',
  sm: 'h-8 w-8 text-label-md',
  md: 'h-10 w-10 text-label-lg',
  lg: 'h-12 w-12 text-headline-sm',
  xl: 'h-16 w-16 text-headline-lg',
};

function extractInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'WF';
  const hasArabic = /[\u0600-\u06FF]/.test(name);
  if (parts.length === 1) {
    return hasArabic ? parts[0][0] : parts[0].slice(0, 2).toUpperCase();
  }
  const first = parts[0][0];
  const second = parts[1][0];
  return hasArabic ? `${first}\u200C${second}` : `${first}${second}`.toUpperCase();
}

export function Avatar({
  src,
  name = '',
  size = 'md',
  online,
  className,
}) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  return (
    <span className={cn('relative inline-flex shrink-0', className)}>
      <span
        className={cn(
          'inline-flex items-center justify-center rounded-full overflow-hidden bg-primary-fixed text-on-primary-fixed font-bold ring-1 ring-outline-variant/40 select-none',
          AVATAR_SIZES[size] || AVATAR_SIZES.md
        )}
      >
        {showImage ? (
          <img
            src={src}
            alt={name || 'Avatar'}
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <span>{extractInitials(name)}</span>
        )}
      </span>

      {online !== undefined && (
        <span
          aria-hidden="true"
          className={cn(
            'absolute bottom-0 end-0 h-2.5 w-2.5 rounded-full ring-2 ring-surface-container-lowest',
            online ? 'bg-success' : 'bg-outline'
          )}
        />
      )}
    </span>
  );
}

export default Avatar;
