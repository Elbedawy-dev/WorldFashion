import { cn } from '../../utils/cn';

const DIRECTIONAL_ICONS = new Set([
  'arrow_forward',
  'arrow_back',
  'arrow_right_alt',
  'chevron_right',
  'chevron_left',
  'navigate_next',
  'navigate_before',
  'open_in_new',
  'logout',
  'login',
  'send',
  'reply',
  'menu_open',
]);

export function Icon({
  name,
  filled = false,
  size = 20,
  mirrorInRtl,
  className,
  ...props
}) {
  const shouldMirror =
    mirrorInRtl !== undefined ? mirrorInRtl : DIRECTIONAL_ICONS.has(name);

  return (
    <span
      aria-hidden="true"
      style={{ fontSize: typeof size === 'number' ? `${size}px` : size }}
      className={cn(
        'material-symbols-outlined shrink-0 select-none',
        filled && 'material-symbols-filled',
        shouldMirror && 'rtl:-scale-x-100',
        className
      )}
      {...props}
    >
      {name}
    </span>
  );
}

export default Icon;
