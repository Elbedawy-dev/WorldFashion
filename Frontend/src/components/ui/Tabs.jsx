import { useId, useRef } from 'react';
import { cn } from '../../utils/cn';
import { Icon } from './Icon';

export function Tabs({
  tabs = [],
  value,
  onChange,
  ariaLabel = 'Tabs',
  variant = 'underline',
  className,
  children,
}) {
  const baseId = useId();
  const listRef = useRef(null);
  const activeValue = value ?? tabs[0]?.value;

  const handleKeyDown = (e, index) => {
    if (!tabs.length) return;
    const isRtl =
      typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
    const nextKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const prevKey = isRtl ? 'ArrowRight' : 'ArrowLeft';

    let targetIndex = null;
    if (e.key === nextKey) {
      targetIndex = (index + 1) % tabs.length;
    } else if (e.key === prevKey) {
      targetIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (e.key === 'Home') {
      targetIndex = 0;
    } else if (e.key === 'End') {
      targetIndex = tabs.length - 1;
    }

    if (targetIndex !== null) {
      e.preventDefault();
      const targetTab = tabs[targetIndex];
      if (targetTab && !targetTab.disabled) {
        onChange?.(targetTab.value);
        const buttons = listRef.current?.querySelectorAll('[role="tab"]');
        buttons?.[targetIndex]?.focus();
      }
    }
  };

  return (
    <div className={cn('w-full', className)}>
      <div
        ref={listRef}
        role="tablist"
        aria-label={ariaLabel}
        {...{ focusgroup: 'tablist nomemory' }}
        className={cn(
          'flex items-center overflow-x-auto no-scrollbar',
          variant === 'pills'
            ? 'inline-flex max-w-full gap-1 rounded-md bg-surface-container-low p-1 border border-outline-variant/30'
            : 'gap-6 border-b border-outline-variant/40'
        )}
      >
        {tabs.map((tab, idx) => {
          const isSelected = tab.value === activeValue;
          const tabId = `${baseId}-tab-${tab.value}`;

          return (
            <button
              key={tab.value}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={isSelected}
              tabIndex={isSelected ? 0 : -1}
              disabled={tab.disabled}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              onClick={(e) => {
                onChange?.(tab.value);
                e.currentTarget.scrollIntoView({
                  block: 'nearest',
                  inline: 'nearest',
                });
              }}
              className={cn(
                'relative flex-none inline-flex items-center gap-2 text-label-lg font-semibold whitespace-nowrap transition-colors',
                'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-secondary-container',
                'disabled:opacity-45 disabled:pointer-events-none',
                variant === 'pills'
                  ? cn(
                      'px-3.5 py-1.5 rounded-[8px]',
                      isSelected
                        ? 'bg-surface-container-lowest text-primary-container shadow-level-1'
                        : 'text-on-surface-variant hover:text-on-surface'
                    )
                  : cn(
                      'py-3 px-1',
                      isSelected
                        ? 'text-primary-container after:content-[""] after:absolute after:inset-x-0 after:bottom-0 after:border-b-[3px] after:border-secondary-container'
                        : 'text-on-surface-variant hover:text-on-surface'
                    )
              )}
            >
              {tab.icon && <Icon name={tab.icon} size={18} />}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-label-sm tabular-nums',
                    isSelected
                      ? 'bg-secondary-container text-on-secondary'
                      : 'bg-surface-container-high text-on-surface-variant'
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {tabs.some((t) => t.content !== undefined) && (
        <div className="mt-4">
          {tabs.map((tab) => {
            const isSelected = tab.value === activeValue;
            const tabId = `${baseId}-tab-${tab.value}`;
            if (!isSelected) return null;
            return (
              <div
                key={tab.value}
                role="tabpanel"
                aria-labelledby={tabId}
                tabIndex={0}
                className="focus:outline-none"
              >
                {tab.content}
              </div>
            );
          })}
        </div>
      )}

      {children}
    </div>
  );
}

export default Tabs;
