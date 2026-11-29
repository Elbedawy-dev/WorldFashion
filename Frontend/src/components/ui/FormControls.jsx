import { forwardRef, useId } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { cn } from '../../utils/cn';
import { Icon } from './Icon';

function FieldShell({ id, label, required, hint, error, className, children }) {
  return (
    <div className={cn('flex flex-col gap-1.5 w-full text-start', className)}>
      {label && (
        <label
          htmlFor={id}
          className="text-label-lg font-semibold text-on-surface flex items-center gap-1"
        >
          <span>{label}</span>
          {required && (
            <span aria-hidden="true" className="text-error font-bold">
              *
            </span>
          )}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-body-sm font-medium text-error">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-body-sm text-on-surface-variant">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export const Input = forwardRef(function Input(
  {
    id,
    label,
    hint,
    error,
    required,
    startIcon,
    endAdornment,
    containerClassName,
    className,
    ...props
  },
  ref
) {
  const autoId = useId();
  const inputId = id || autoId;
  const describedBy = error
    ? `${inputId}-error`
    : hint
      ? `${inputId}-hint`
      : undefined;

  return (
    <FieldShell
      id={inputId}
      label={label}
      required={required}
      hint={hint}
      error={error}
      className={containerClassName}
    >
      <div className="relative flex items-center w-full">
        {startIcon && (
          <span className="pointer-events-none absolute start-3.5 text-outline flex items-center">
            {typeof startIcon === 'string' ? (
              <Icon name={startIcon} size={20} />
            ) : (
              startIcon
            )}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy}
          required={required}
          className={cn(
            'h-11 w-full rounded-md bg-surface-container-lowest px-3.5 text-body-md text-on-surface placeholder:text-outline',
            'border-[1.5px] border-outline-variant/60 transition-all',
            'focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/15',
            'disabled:bg-surface-container disabled:text-outline disabled:cursor-not-allowed',
            startIcon && 'ps-10',
            endAdornment && 'pe-14',
            error && 'border-error focus:border-error focus:ring-error/15',
            className
          )}
          {...props}
        />
        {endAdornment && (
          <span className="absolute end-2.5 flex items-center text-label-md font-semibold text-on-surface-variant">
            {endAdornment}
          </span>
        )}
      </div>
    </FieldShell>
  );
});

export const Select = forwardRef(function Select(
  {
    id,
    label,
    hint,
    error,
    required,
    options,
    placeholder,
    startIcon,
    containerClassName,
    className,
    children,
    ...props
  },
  ref
) {
  const autoId = useId();
  const selectId = id || autoId;
  const describedBy = error
    ? `${selectId}-error`
    : hint
      ? `${selectId}-hint`
      : undefined;

  return (
    <FieldShell
      id={selectId}
      label={label}
      required={required}
      hint={hint}
      error={error}
      className={containerClassName}
    >
      <div className="relative flex items-center w-full">
        {startIcon && (
          <span className="pointer-events-none absolute start-3.5 text-outline flex items-center">
            {typeof startIcon === 'string' ? (
              <Icon name={startIcon} size={20} />
            ) : (
              startIcon
            )}
          </span>
        )}
        <select
          ref={ref}
          id={selectId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy}
          required={required}
          className={cn(
            'h-11 w-full appearance-none rounded-md bg-surface-container-lowest ps-3.5 pe-10 text-body-md text-on-surface cursor-pointer',
            'border-[1.5px] border-outline-variant/60 transition-all',
            'focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/15',
            'disabled:bg-surface-container disabled:text-outline disabled:cursor-not-allowed',
            startIcon && 'ps-10',
            error && 'border-error focus:border-error focus:ring-error/15',
            className
          )}
          {...props}
        >
          {placeholder !== undefined && (
            <option value="" disabled={required}>
              {placeholder}
            </option>
          )}
          {Array.isArray(options)
            ? options.map((opt) => (
                <option
                  key={String(opt.value)}
                  value={opt.value}
                  disabled={opt.disabled}
                >
                  {opt.label}
                </option>
              ))
            : children}
        </select>
        <span className="pointer-events-none absolute end-3 text-on-surface-variant flex items-center">
          <Icon name="expand_more" size={20} mirrorInRtl={false} />
        </span>
      </div>
    </FieldShell>
  );
});

export const Textarea = forwardRef(function Textarea(
  {
    id,
    label,
    hint,
    error,
    required,
    rows = 4,
    containerClassName,
    className,
    ...props
  },
  ref
) {
  const autoId = useId();
  const textareaId = id || autoId;
  const describedBy = error
    ? `${textareaId}-error`
    : hint
      ? `${textareaId}-hint`
      : undefined;

  return (
    <FieldShell
      id={textareaId}
      label={label}
      required={required}
      hint={hint}
      error={error}
      className={containerClassName}
    >
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={describedBy}
        required={required}
        className={cn(
          'w-full rounded-md bg-surface-container-lowest p-3.5 text-body-md text-on-surface placeholder:text-outline',
          'border-[1.5px] border-outline-variant/60 transition-all resize-y',
          'focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/15',
          'disabled:bg-surface-container disabled:text-outline disabled:cursor-not-allowed',
          error && 'border-error focus:border-error focus:ring-error/15',
          className
        )}
        {...props}
      />
    </FieldShell>
  );
});

export const Checkbox = forwardRef(function Checkbox(
  { id, label, description, error, disabled, className, ...props },
  ref
) {
  const autoId = useId();
  const checkboxId = id || autoId;

  return (
    <div className={cn('flex flex-col gap-1 text-start', className)}>
      <label
        htmlFor={checkboxId}
        className={cn(
          'inline-flex items-start gap-2.5 cursor-pointer select-none',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <span className="relative flex items-center justify-center mt-0.5 shrink-0">
          <input
            ref={ref}
            id={checkboxId}
            type="checkbox"
            disabled={disabled}
            aria-invalid={Boolean(error) || undefined}
            className="peer sr-only"
            {...props}
          />
          <span
            aria-hidden="true"
            className={cn(
              'h-5 w-5 rounded-[6px] border-[1.5px] border-outline-variant bg-surface-container-lowest transition-all flex items-center justify-center',
              'peer-checked:bg-primary-container peer-checked:border-primary-container',
              'peer-focus-visible:ring-2 peer-focus-visible:ring-secondary-container peer-focus-visible:ring-offset-2',
              error && 'border-error'
            )}
          />
          <Icon
            name="check"
            size={15}
            mirrorInRtl={false}
            className="pointer-events-none absolute text-on-primary opacity-0 peer-checked:opacity-100 transition-opacity"
          />
        </span>
        {(label || description) && (
          <span className="flex flex-col">
            {label && (
              <span className="text-body-md font-medium text-on-surface leading-snug">
                {label}
              </span>
            )}
            {description && (
              <span className="text-body-sm text-on-surface-variant">
                {description}
              </span>
            )}
          </span>
        )}
      </label>
      {error && (
        <p role="alert" className="text-body-sm font-medium text-error ps-7">
          {error}
        </p>
      )}
    </div>
  );
});

export const Switch = forwardRef(function Switch(
  { id, label, description, error, disabled, className, ...props },
  ref
) {
  const autoId = useId();
  const switchId = id || autoId;

  return (
    <div className={cn('flex flex-col gap-1 text-start', className)}>
      <label
        htmlFor={switchId}
        className={cn(
          'inline-flex items-center justify-between gap-3 cursor-pointer select-none',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        {(label || description) && (
          <span className="flex flex-col">
            {label && (
              <span className="text-body-md font-semibold text-on-surface leading-snug">
                {label}
              </span>
            )}
            {description && (
              <span className="text-body-sm text-on-surface-variant">
                {description}
              </span>
            )}
          </span>
        )}
        <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
          <input
            ref={ref}
            id={switchId}
            type="checkbox"
            role="switch"
            disabled={disabled}
            aria-invalid={Boolean(error) || undefined}
            className="peer sr-only"
            {...props}
          />
          <span
            aria-hidden="true"
            className={cn(
              'h-6 w-11 rounded-full bg-surface-container-highest border border-outline-variant/50 transition-colors',
              'peer-checked:bg-secondary-container peer-checked:border-secondary-container',
              'peer-focus-visible:ring-2 peer-focus-visible:ring-primary-container peer-focus-visible:ring-offset-2'
            )}
          />
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute start-0.5 top-0.5 h-5 w-5 rounded-full bg-surface-container-lowest shadow-sm transition-transform duration-200',
              'peer-checked:translate-x-5 rtl:peer-checked:-translate-x-5'
            )}
          />
        </span>
      </label>
      {error && (
        <p role="alert" className="text-body-sm font-medium text-error">
          {error}
        </p>
      )}
    </div>
  );
});

/* ---------------- react-hook-form Wrappers ---------------- */

function useOptionalControl(passedControl) {
  const ctx = useFormContext();
  return passedControl || ctx?.control;
}

export function RHFInput({ name, control, rules, defaultValue = '', ...props }) {
  const resolvedControl = useOptionalControl(control);
  return (
    <Controller
      name={name}
      control={resolvedControl}
      rules={rules}
      defaultValue={defaultValue}
      render={({ field, fieldState }) => (
        <Input
          {...field}
          value={field.value ?? ''}
          error={props.error ?? fieldState.error?.message}
          {...props}
        />
      )}
    />
  );
}

export function RHFSelect({ name, control, rules, defaultValue = '', ...props }) {
  const resolvedControl = useOptionalControl(control);
  return (
    <Controller
      name={name}
      control={resolvedControl}
      rules={rules}
      defaultValue={defaultValue}
      render={({ field, fieldState }) => (
        <Select
          {...field}
          value={field.value ?? ''}
          error={props.error ?? fieldState.error?.message}
          {...props}
        />
      )}
    />
  );
}

export function RHFTextarea({ name, control, rules, defaultValue = '', ...props }) {
  const resolvedControl = useOptionalControl(control);
  return (
    <Controller
      name={name}
      control={resolvedControl}
      rules={rules}
      defaultValue={defaultValue}
      render={({ field, fieldState }) => (
        <Textarea
          {...field}
          value={field.value ?? ''}
          error={props.error ?? fieldState.error?.message}
          {...props}
        />
      )}
    />
  );
}

export function RHFCheckbox({
  name,
  control,
  rules,
  defaultValue = false,
  ...props
}) {
  const resolvedControl = useOptionalControl(control);
  return (
    <Controller
      name={name}
      control={resolvedControl}
      rules={rules}
      defaultValue={defaultValue}
      render={({ field: { value, onChange, ...restField }, fieldState }) => (
        <Checkbox
          {...restField}
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
          error={props.error ?? fieldState.error?.message}
          {...props}
        />
      )}
    />
  );
}

export function RHFSwitch({
  name,
  control,
  rules,
  defaultValue = false,
  ...props
}) {
  const resolvedControl = useOptionalControl(control);
  return (
    <Controller
      name={name}
      control={resolvedControl}
      rules={rules}
      defaultValue={defaultValue}
      render={({ field: { value, onChange, ...restField }, fieldState }) => (
        <Switch
          {...restField}
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
          error={props.error ?? fieldState.error?.message}
          {...props}
        />
      )}
    />
  );
}
