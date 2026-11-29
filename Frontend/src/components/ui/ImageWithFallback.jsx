import { useEffect, useState } from 'react';
import { cn } from '../../utils/cn';
import { Icon } from './Icon';

export function ImageWithFallback({
  src,
  alt = '',
  fallbackIcon = 'checkroom',
  fallbackLabel,
  aspectClass,
  className,
  imgClassName,
  ...props
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const showFallback = !src || failed;

  return (
    <div
      className={cn(
        'relative overflow-hidden bg-surface-container flex items-center justify-center',
        aspectClass,
        className
      )}
    >
      {showFallback ? (
        <div
          role="img"
          aria-label={alt || fallbackLabel || 'Image placeholder'}
          className="flex flex-col items-center justify-center gap-1.5 p-4 text-center text-outline select-none"
        >
          <Icon name={fallbackIcon} size={28} mirrorInRtl={false} />
          {fallbackLabel && (
            <span className="text-label-sm text-on-surface-variant">
              {fallbackLabel}
            </span>
          )}
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          className={cn('h-full w-full object-cover', imgClassName)}
          {...props}
        />
      )}
    </div>
  );
}

export default ImageWithFallback;
