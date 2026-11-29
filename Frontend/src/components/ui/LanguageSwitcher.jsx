import { useTranslation } from 'react-i18next';
import { Icon } from './Icon';
import { cn } from '../../utils/cn';

export function LanguageSwitcher({ variant = 'ghost', className }) {
  const { i18n, t } = useTranslation('common');
  const currentLang = i18n.language === 'en' ? 'en' : 'ar';
  const nextLang = currentLang === 'ar' ? 'en' : 'ar';

  const handleSwitch = () => {
    i18n.changeLanguage(nextLang);
  };

  return (
    <button
      type="button"
      onClick={handleSwitch}
      aria-label={t('language.switch')}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-label-md font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary-container',
        variant === 'topbar'
          ? 'text-on-primary hover:text-primary-fixed'
          : 'bg-surface-container-low text-on-surface hover:bg-surface-container border border-outline-variant/40',
        className
      )}
    >
      <Icon name="language" size={16} mirrorInRtl={false} />
      <span>{nextLang === 'en' ? 'English' : 'العربية'}</span>
    </button>
  );
}

export default LanguageSwitcher;
