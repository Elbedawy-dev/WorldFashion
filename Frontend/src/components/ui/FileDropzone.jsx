import { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../utils/cn';
import { formatNumber } from '../../utils/format';
import { Icon } from './Icon';

export function FileDropzone({
  label,
  accept = 'image/jpeg,image/png,image/webp',
  multiple = false,
  maxSizeMB = 3,
  files = [],
  onChange,
  error,
  disabled = false,
  className,
}) {
  const { t } = useTranslation('common');
  const inputId = useId();
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState('');

  const handleFiles = (incomingList) => {
    if (disabled || !incomingList?.length) return;
    setLocalError('');

    const maxBytes = maxSizeMB * 1024 * 1024;
    const valid = [];

    for (const file of Array.from(incomingList)) {
      if (file.size > maxBytes) {
        setLocalError(t('errors.FILE_TOO_LARGE'));
        continue;
      }
      valid.push(file);
    }

    if (!valid.length) return;
    const nextFiles = multiple ? [...files, ...valid] : [valid[0]];
    onChange?.(nextFiles);
  };

  const removeFileAt = (idx) => {
    const next = files.filter((_, i) => i !== idx);
    onChange?.(next);
  };

  const displayedError = error || localError;

  return (
    <div className={cn('flex flex-col gap-2 w-full text-start', className)}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-label-lg font-semibold text-on-surface"
        >
          {label}
        </label>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        role="button"
        tabIndex={disabled ? -1 : 0}
        className={cn(
          'flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center transition-colors cursor-pointer',
          'focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container',
          isDragging
            ? 'border-secondary-container bg-secondary-fixed/25'
            : 'border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low',
          displayedError && 'border-error',
          disabled && 'opacity-50 pointer-events-none'
        )}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
          className="sr-only"
        />
        <div className="h-11 w-11 rounded-full bg-surface-container text-primary-container flex items-center justify-center">
          <Icon name="cloud_upload" size={24} mirrorInRtl={false} />
        </div>
        <span className="text-label-lg font-semibold text-on-surface">
          {t('dropzone.title')}
        </span>
        <span className="text-body-sm text-on-surface-variant">
          {t('dropzone.hint', { maxSize: formatNumber(maxSizeMB) })}
        </span>
      </div>

      {displayedError && (
        <p role="alert" className="text-body-sm font-medium text-error">
          {displayedError}
        </p>
      )}

      {files.length > 0 && (
        <ul className="flex flex-col gap-2 mt-1">
          {files.map((file, idx) => (
            <li
              key={`${file.name}-${idx}`}
              className="flex items-center justify-between gap-3 rounded-md bg-surface-container-low px-3.5 py-2 border border-outline-variant/30"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon
                  name={
                    file.type?.startsWith('image/') ? 'image' : 'description'
                  }
                  size={18}
                  mirrorInRtl={false}
                  className="text-primary-container"
                />
                <span className="text-body-sm font-medium text-on-surface truncate">
                  {file.name}
                </span>
                <span className="text-label-sm text-outline tabular-nums shrink-0">
                  ({formatNumber(Math.ceil(file.size / 1024))} KB)
                </span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeFileAt(idx);
                }}
                aria-label={t('dropzone.remove')}
                className="text-outline hover:text-error p-1 rounded"
              >
                <Icon name="delete" size={18} mirrorInRtl={false} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default FileDropzone;
