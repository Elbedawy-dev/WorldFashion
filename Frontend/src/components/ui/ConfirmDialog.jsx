import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from './Modal';
import { Button } from './Button';
import { Textarea } from './FormControls';

export function ConfirmDialog({
  open = false,
  onClose,
  onConfirm,
  title,
  description,
  confirmText,
  cancelText,
  variant = 'danger',
  loading = false,
  withReason = false,
  reasonRequired = false,
  reasonLabel,
  reasonPlaceholder,
}) {
  const { t } = useTranslation('common');
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');

  useEffect(() => {
    if (open) {
      setReason('');
      setReasonError('');
    }
  }, [open]);

  const handleConfirm = () => {
    const trimmed = reason.trim();
    if (withReason && reasonRequired && !trimmed) {
      setReasonError(t('confirmDialog.reasonRequired'));
      return;
    }
    setReasonError('');
    onConfirm?.(withReason ? trimmed : undefined);
  };

  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      title={title}
      description={description}
      size="sm"
      closeOnBackdrop={!loading}
      footer={
        <>
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={loading}
            autoFocus={variant === 'danger'}
          >
            {cancelText || t('actions.cancel')}
          </Button>
          <Button
            variant={variant}
            onClick={handleConfirm}
            loading={loading}
            autoFocus={variant !== 'danger' && !withReason}
          >
            {confirmText || t('actions.confirm')}
          </Button>
        </>
      }
    >
      {withReason ? (
        <Textarea
          label={reasonLabel || t('confirmDialog.reasonLabel')}
          placeholder={reasonPlaceholder || t('confirmDialog.reasonPlaceholder')}
          required={reasonRequired}
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            if (reasonError) setReasonError('');
          }}
          error={reasonError}
          rows={3}
        />
      ) : (
        <p className="text-body-md text-on-surface-variant">
          {description || title}
        </p>
      )}
    </Modal>
  );
}

export default ConfirmDialog;
