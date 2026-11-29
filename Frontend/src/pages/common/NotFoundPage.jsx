import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button, EmptyState } from '../../components/ui';

export default function NotFoundPage() {
  const { t } = useTranslation('common');

  return (
    <div className="min-h-[70dvh] flex items-center justify-center p-4">
      <EmptyState
        icon="explore_off"
        title={t('errors.NOT_FOUND')}
        className="max-w-lg w-full"
        action={
          <Button as={Link} to="/" variant="primary" startIcon="home">
            {t('nav.home')}
          </Button>
        }
      />
    </div>
  );
}
