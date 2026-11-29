import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { applyValidationErrors } from '../../api/client';
import { translateError } from '../../i18n';
import { getDefaultRouteForRole, useAuthStore } from '../../stores/authStore';
import { Button, Input, toast } from '../../components/ui';
import PlaceholderView from '../common/PlaceholderView';

export default function CustomerPlaceholderPage({ pageKey = 'home', icon = 'storefront' }) {
  const { t } = useTranslation(['customer', 'common']);
  const navigate = useNavigate();
  const location = useLocation();
  const login = useAuthStore((s) => s.login);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    defaultValues: { email: '', password: '' },
  });

  const onLoginSubmit = async (values) => {
    setSubmitting(true);
    try {
      const user = await login(values);
      const fromPath = location.state?.from?.pathname;
      navigate(fromPath || getDefaultRouteForRole(user?.role), { replace: true });
    } catch (err) {
      if (!applyValidationErrors(err, setError)) {
        toast.error(translateError(err?.code));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const quickLinks = [
    { to: '/', label: t('customer:pages.home') },
    { to: '/products', label: t('customer:pages.products') },
    { to: '/shops', label: t('customer:pages.shops') },
    { to: '/cart', label: t('customer:pages.cart') },
    { to: '/orders', label: t('customer:pages.orders') },
    { to: '/account', label: t('customer:pages.account') },
  ];

  return (
    <PlaceholderView
      icon={icon}
      title={t(`customer:pages.${pageKey}`)}
      areaLabel={t('common:roles.customer')}
      breadcrumbs={[
        { label: t('common:nav.home'), to: '/' },
        { label: t(`customer:pages.${pageKey}`), to: location.pathname },
      ]}
      quickLinks={quickLinks}
    >
      {pageKey === 'login' && (
        <form
          onSubmit={handleSubmit(onLoginSubmit)}
          className="max-w-md flex flex-col gap-4 pt-2"
        >
          <Input
            type="email"
            autoComplete="email"
            label="Email"
            startIcon="mail"
            error={errors.email?.message}
            {...register('email', { required: translateError('REQUIRED') })}
          />
          <Input
            type="password"
            autoComplete="current-password"
            label="Password"
            startIcon="lock"
            error={errors.password?.message}
            {...register('password', { required: translateError('REQUIRED') })}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variant="primary" loading={submitting}>
              {t('common:actions.login')}
            </Button>
            <Button as={Link} to="/register" variant="secondary">
              {t('common:actions.register')}
            </Button>
          </div>
        </form>
      )}
    </PlaceholderView>
  );
}
