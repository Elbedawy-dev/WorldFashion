import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { applyValidationErrors } from '../../api/client';
import { useAuthStore } from '../../stores/authStore';
import {
  Avatar,
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  DateTime,
  Drawer,
  EmptyState,
  FileDropzone,
  ImageWithFallback,
  LanguageSwitcher,
  Logo,
  Modal,
  Money,
  Pagination,
  ProgressBar,
  Rating,
  RHFCheckbox,
  RHFInput,
  RHFSelect,
  RHFSwitch,
  RHFTextarea,
  Skeleton,
  SkeletonCard,
  StatusPill,
  Stepper,
  Table,
  Tabs,
  toast,
} from '../../components/ui';

const SAMPLE_SVG_GARMENT =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><rect width="300" height="400" fill="#0f2a1e"/><circle cx="240" cy="70" r="90" fill="#fc6c29" fill-opacity="0.22"/><path d="M95 120 L130 95 L170 95 L205 120 L190 165 L175 155 L175 305 L125 305 L125 155 L110 165 Z" fill="#fff8f4"/></svg>`
  );

const demoSchema = z.object({
  shopName: z.string().min(2, 'Required'),
  category: z.string().min(1, 'Required'),
  notes: z.string().optional(),
  pickupEnabled: z.boolean(),
  deliveryActive: z.boolean(),
});

export default function DevUiPage() {
  const { t, i18n } = useTranslation(['common', 'customer', 'merchant']);
  const navigate = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);
  const isAr = i18n.language === 'ar';

  const previewAsRole = (role, targetPath) => {
    if (!role) {
      setUser(null);
      navigate(targetPath);
      return;
    }
    setUser({
      id: `dev-${role}`,
      name: isAr ? 'أحمد المنصوري' : 'Ahmed Mansour',
      email: `${role}@worldfashion.local`,
      role,
    });
    navigate(targetPath);
  };

  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [tabValue, setTabValue] = useState('orders');
  const [pillTab, setPillTab] = useState('week');
  const [page, setPage] = useState(2);
  const [ratingVal, setRatingVal] = useState(4);
  const [activeStep, setActiveStep] = useState(1);
  const [files, setFiles] = useState([]);

  const methods = useForm({
    resolver: zodResolver(demoSchema),
    defaultValues: {
      shopName: isAr ? 'متجر رداء النخبة' : 'Elite Attire Shop',
      category: 'men',
      notes: '',
      pickupEnabled: true,
      deliveryActive: true,
    },
  });

  const sampleOrders = [
    {
      id: 'ORD-9842',
      shop: isAr ? 'متجر رداء النخبة' : 'Elite Attire Shop',
      total: 1850,
      status: 'placed',
      createdAt: '2026-11-28T14:30:00Z',
    },
    {
      id: 'ORD-9841',
      shop: isAr ? 'متجر لوميير كايرو' : 'Lumiere Cairo',
      total: 3200,
      status: 'ready',
      createdAt: '2026-11-28T11:15:00Z',
    },
    {
      id: 'ORD-9840',
      shop: isAr ? 'دار الأصالة' : 'Dar Al Asala',
      total: 950,
      status: 'out_for_delivery',
      createdAt: '2026-11-27T19:05:00Z',
    },
    {
      id: 'ORD-9839',
      shop: isAr ? 'أتيلييه الهرم' : 'Atelier Al Haram',
      total: 2480,
      status: 'completed',
      createdAt: '2026-11-26T09:45:00Z',
    },
  ];

  const columns = [
    {
      key: 'id',
      header: isAr ? 'رقم الطلب' : 'Order ID',
      isRowHeader: true,
      numeric: true,
      render: (row) => <span className="font-bold text-primary-container">#{row.id}</span>,
    },
    {
      key: 'shop',
      header: isAr ? 'المتجر' : 'Shop',
    },
    {
      key: 'total',
      header: isAr ? 'الإجمالي' : 'Total',
      numeric: true,
      render: (row) => <Money amount={row.total} size="sm" />,
    },
    {
      key: 'status',
      header: isAr ? 'الحالة' : 'Status',
      render: (row) => <StatusPill status={row.status} size="sm" />,
    },
    {
      key: 'createdAt',
      header: isAr ? 'التوقيت (القاهرة)' : 'Created (Cairo)',
      render: (row) => <DateTime value={row.createdAt} />,
    },
  ];

  return (
    <div className="min-h-screen bg-surface text-on-surface py-8 px-4 md:px-8">
      <div className="max-w-[1360px] mx-auto flex flex-col gap-6">
        {/* Top Bar with AR / EN Toggle */}
        <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Logo subtitle={t('common:nav.devUi')} />
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              size="sm"
              variant={isAr ? 'primary' : 'secondary'}
              onClick={() => i18n.changeLanguage('ar')}
            >
              العربية (RTL)
            </Button>
            <Button
              size="sm"
              variant={!isAr ? 'primary' : 'secondary'}
              onClick={() => i18n.changeLanguage('en')}
            >
              English (LTR)
            </Button>
            <LanguageSwitcher />
          </div>
        </Card>

        <Breadcrumbs
          items={[
            { label: t('common:nav.home'), to: '/' },
            { label: t('common:nav.shops'), to: '/shops' },
            { label: t('common:nav.devUi'), to: '/dev/ui' },
          ]}
        />

        {import.meta.env.DEV && (
          <Card padding="sm" className="flex flex-wrap items-center justify-between gap-3 bg-surface-container-low">
            <span className="text-label-lg font-bold text-primary-container">
              {isAr ? 'معاينة القوالب الثلاثة (وضع التطوير):' : 'Layout Preview Switcher (Dev Mode):'}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => previewAsRole(null, '/')}>
                {isAr ? 'واجهة العميل (زائر)' : 'Customer (Guest)'}
              </Button>
              <Button size="sm" variant="primary" onClick={() => previewAsRole('merchant', '/merchant')}>
                {isAr ? 'لوحة التاجر' : 'Merchant Layout'}
              </Button>
              <Button size="sm" variant="accent" onClick={() => previewAsRole('admin', '/admin')}>
                {isAr ? 'لوحة الإدارة (مدير)' : 'Admin Layout (Full)'}
              </Button>
              <Button size="sm" variant="tonal" onClick={() => previewAsRole('support', '/admin/reports')}>
                {isAr ? 'لوحة الإدارة (دعم فني)' : 'Admin Layout (Support)'}
              </Button>
            </div>
          </Card>
        )}

        {/* 1. Buttons & Badges */}
        <Card>
          <CardHeader>
            <CardTitle>{isAr ? 'الأزرار وحالات الطلبات' : 'Buttons, Badges & Status Pills'}</CardTitle>
            <CardDescription>
              {isAr
                ? 'جميع أنماط الأزرار والشارات وحالات الطلبات الفرعية والمتاجر'
                : 'All button variants, sizes, badges, and localized backend status pills'}
            </CardDescription>
          </CardHeader>

          <div className="flex flex-wrap items-center gap-3 mb-5">
            <Button variant="primary" startIcon="shopping_bag">
              {isAr ? 'زر رئيسي' : 'Primary'}
            </Button>
            <Button variant="accent" endIcon="arrow_forward">
              {isAr ? 'إجراء مميز' : 'Accent CTA'}
            </Button>
            <Button variant="secondary">{isAr ? 'ثانوي' : 'Secondary'}</Button>
            <Button variant="outline">{isAr ? 'محدد' : 'Outline'}</Button>
            <Button variant="tonal">{isAr ? 'داكن خفيف' : 'Tonal'}</Button>
            <Button variant="ghost">{isAr ? 'شفاف' : 'Ghost'}</Button>
            <Button variant="danger" startIcon="delete">
              {isAr ? 'حذف' : 'Danger'}
            </Button>
            <Button variant="primary" loading>
              {t('common:actions.loading')}
            </Button>
            <Button size="icon" variant="secondary" aria-label="Notifications">
              <span className="material-symbols-outlined text-[20px]">notifications</span>
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary">Primary</Badge>
            <Badge variant="solidAccent">{isAr ? 'خصم 30%' : '30% OFF'}</Badge>
            <StatusPill status="awaiting_payment" />
            <StatusPill status="placed" />
            <StatusPill status="ready" />
            <StatusPill status="out_for_delivery" />
            <StatusPill status="completed" />
            <StatusPill status="cancelled" />
            <StatusPill status="approved" />
            <StatusPill status="pending" />
            <StatusPill status="suspended" />
          </div>
        </Card>

        {/* 2. Form Controls + react-hook-form */}
        <Card>
          <CardHeader
            actions={
              <Button
                size="sm"
                variant="danger-tonal"
                onClick={() =>
                  applyValidationErrors(
                    {
                      code: 'VALIDATION_ERROR',
                      details: [
                        { field: 'shopName', code: 'SLUG_TAKEN' },
                        { field: 'notes', code: 'TOO_SHORT' },
                      ],
                    },
                    methods.setError
                  )
                }
              >
                {isAr ? 'محاكاة خطأ VALIDATION_ERROR' : 'Simulate VALIDATION_ERROR'}
              </Button>
            }
          >
            <CardTitle>
              {isAr
                ? 'حقول النماذج مع react-hook-form'
                : 'Form Controls with react-hook-form'}
            </CardTitle>
            <CardDescription>
              {isAr
                ? 'Input, Select, Textarea, Checkbox, Switch مع دعم RTL الكامل وترجمة أخطاء الخادم'
                : 'Input, Select, Textarea, Checkbox, Switch with logical RTL spacing & server validation binding'}
            </CardDescription>
          </CardHeader>

          <FormProvider {...methods}>
            <form
              onSubmit={methods.handleSubmit(() =>
                toast.success(isAr ? 'تم التحقق من النموذج بنجاح' : 'Form validated successfully')
              )}
              className="grid grid-cols-1 md:grid-cols-2 gap-5"
            >
              <RHFInput
                name="shopName"
                label={isAr ? 'اسم المتجر' : 'Shop Name'}
                required
                startIcon="storefront"
                placeholder={isAr ? 'أدخل اسم المتجر...' : 'Enter shop name...'}
              />

              <RHFSelect
                name="category"
                label={isAr ? 'القسم الرئيسي' : 'Primary Category'}
                required
                options={[
                  { value: 'men', label: isAr ? 'الأزياء الرجالية' : "Men's Fashion" },
                  { value: 'women', label: isAr ? 'الأزياء النسائية' : "Women's Fashion" },
                  { value: 'kids', label: isAr ? 'ملابس الأطفال' : 'Kids Apparel' },
                ]}
              />

              <div className="md:col-span-2">
                <RHFTextarea
                  name="notes"
                  label={isAr ? 'ملاحظات القياس والتوصيل' : 'Fit & Delivery Notes'}
                  placeholder={
                    isAr
                      ? 'اكتب تفاصيل سياسة المتجر ومواعيد التجهيز...'
                      : 'Describe fit notes and shop preparation window...'
                  }
                  rows={3}
                />
              </div>

              <RHFCheckbox
                name="pickupEnabled"
                label={isAr ? 'الاستلام من المتجر متاح مجاناً' : 'Free in-store pickup enabled'}
                description={
                  isAr
                    ? 'يمكن للعميل استلام الطلب مباشرة من مقر المتجر'
                    : 'Customers can pick up ready sub-orders directly at the shop'
                }
              />

              <RHFSwitch
                name="deliveryActive"
                label={isAr ? 'تفعيل خدمة التوصيل للمتجر' : 'Enable per-shop delivery'}
                description={
                  isAr
                    ? 'يتم تحديد رسوم التوصيل الخاصة بمتجرك'
                    : 'Uses your shop-configured delivery fee'
                }
              />

              <div className="md:col-span-2 flex justify-end gap-2.5">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => methods.clearErrors()}
                >
                  {t('common:actions.clear')}
                </Button>
                <Button type="submit" variant="primary">
                  {t('common:actions.save')}
                </Button>
              </div>
            </form>
          </FormProvider>
        </Card>

        {/* 3. Credit Gauge ProgressBar (70 / 90 / 100 thresholds) & Stepper */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="flex flex-col gap-5">
            <CardHeader>
              <CardTitle>
                {isAr
                  ? 'مؤشر المديونية والحد الائتماني (70% / 90% / 100%)'
                  : 'Credit Limit Gauge (70% / 90% / 100% Thresholds)'}
              </CardTitle>
              <CardDescription>
                {t('merchant:wallet.payableFromPlatform')} • {t('merchant:wallet.platformDebt')}
              </CardDescription>
            </CardHeader>

            <ProgressBar
              variant="credit"
              value={420}
              max={1000}
              label={isAr ? 'نطاق آمن (420 ج.م)' : 'Safe Zone (420 EGP)'}
            />
            <ProgressBar
              variant="credit"
              value={780}
              max={1000}
              label={isAr ? 'تنبيه 70%+ (780 ج.م)' : 'Warning 70%+ (780 EGP)'}
            />
            <ProgressBar
              variant="credit"
              value={940}
              max={1000}
              label={isAr ? 'حرج 90%+ (940 ج.م)' : 'Danger 90%+ (940 EGP)'}
            />
            <ProgressBar
              variant="credit"
              value={1000}
              max={1000}
              label={isAr ? 'إيقاف الطلبات الجديدة 100%' : 'Blocked at 100%'}
            />
          </Card>

          <Card className="flex flex-col justify-between gap-6">
            <div>
              <CardHeader>
                <CardTitle>
                  {isAr
                    ? 'خطوات التقدم والأسعار والتقييم والصور'
                    : 'Stepper, Money, Rating, Avatar & DateTime'}
                </CardTitle>
              </CardHeader>

              <Stepper
                currentStep={activeStep}
                onStepClick={setActiveStep}
                steps={[
                  { label: isAr ? 'بيانات المتجر' : 'Shop Info' },
                  { label: isAr ? 'المستندات' : 'Documents' },
                  { label: isAr ? 'المراجعة' : 'Review' },
                ]}
              />

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-md bg-surface-container-low p-4 flex flex-col gap-2">
                  <span className="text-label-md text-on-surface-variant">
                    {isAr ? 'عرض السعر (Money)' : 'Money Formatting'}
                  </span>
                  <Money amount={1890} originalAmount={2650} size="lg" />
                  <DateTime
                    value="2026-11-28T20:05:00Z"
                    className="text-body-sm text-on-surface-variant"
                  />
                </div>

                <div className="rounded-md bg-surface-container-low p-4 flex flex-col gap-2.5">
                  <div className="flex items-center gap-3">
                    <Avatar name={isAr ? 'أحمد المنصوري' : 'Ahmed Mansour'} online />
                    <div>
                      <div className="text-label-lg font-bold">
                        {isAr ? 'أحمد المنصوري' : 'Ahmed Mansour'}
                      </div>
                      <Rating value={4.8} count={312} size={16} />
                    </div>
                  </div>
                  <div className="pt-1">
                    <Rating value={ratingVal} onChange={setRatingVal} />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <ImageWithFallback
                src={SAMPLE_SVG_GARMENT}
                alt="Garment preview"
                aspectClass="h-36 rounded-md"
              />
              <ImageWithFallback
                src=""
                alt="Fallback preview"
                fallbackLabel={isAr ? 'صورة بديلة' : 'Fallback'}
                aspectClass="h-36 rounded-md"
              />
            </div>
          </Card>
        </div>

        {/* 4. Tabs & Responsive Table (Stacked Cards on Mobile) */}
        <Card>
          <CardHeader
            actions={
              <Tabs
                variant="pills"
                value={pillTab}
                onChange={setPillTab}
                ariaLabel="Period filter"
                tabs={[
                  { value: 'week', label: isAr ? 'هذا الأسبوع' : 'This Week' },
                  { value: 'month', label: isAr ? 'هذا الشهر' : 'This Month' },
                ]}
              />
            }
          >
            <CardTitle>
              {isAr
                ? 'التبويبات والجدول المتجاوب (يتحول لبطاقات على الهاتف)'
                : 'Tabs & Responsive Table (Stacked Cards on Mobile)'}
            </CardTitle>
          </CardHeader>

          <Tabs
            value={tabValue}
            onChange={setTabValue}
            ariaLabel="Demo sections"
            tabs={[
              {
                value: 'orders',
                label: isAr ? 'الطلبات الفرعية' : 'Sub-Orders',
                icon: 'receipt_long',
                count: 48,
                content: (
                  <div>
                    <Table
                      caption="Recent sub-orders"
                      columns={columns}
                      data={sampleOrders}
                    />
                    <Pagination
                      page={page}
                      totalPages={8}
                      total={48}
                      limit={6}
                      onPageChange={setPage}
                    />
                  </div>
                ),
              },
              {
                value: 'dropzone',
                label: isAr ? 'رفع الملفات' : 'File Dropzone',
                icon: 'cloud_upload',
                content: (
                  <FileDropzone
                    label={isAr ? 'صور المنتج (حد أقصى 3 ميجابايت)' : 'Product Images (Max 3MB)'}
                    multiple
                    files={files}
                    onChange={setFiles}
                  />
                ),
              },
              {
                value: 'states',
                label: isAr ? 'التحميل والفراغ' : 'Skeleton & Empty',
                icon: 'hourglass_empty',
                content: (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <SkeletonCard />
                    <div className="md:col-span-2 flex flex-col gap-3">
                      <Skeleton className="h-12 w-full" />
                      <EmptyState
                        compact
                        icon="shopping_bag"
                        title={t('common:empty.noData')}
                        description={
                          isAr
                            ? 'عند توفر طلبات جديدة في المتجر ستظهر في هذا الجدول مباشرة.'
                            : 'New shop sub-orders will appear here automatically.'
                        }
                        action={
                          <Button size="sm" variant="primary">
                            {t('common:actions.retry')}
                          </Button>
                        }
                      />
                    </div>
                  </div>
                ),
              },
            ]}
          />
        </Card>

        {/* 5. Overlays & Toasts */}
        <Card>
          <CardHeader>
            <CardTitle>
              {isAr
                ? 'النوافذ المنبثقة والأدراج والتنبيهات الفورية'
                : 'Modal, Drawer, ConfirmDialog & Toast'}
            </CardTitle>
          </CardHeader>

          <div className="flex flex-wrap gap-3">
            <Button variant="primary" onClick={() => setModalOpen(true)}>
              {isAr ? 'فتح نافذة Modal' : 'Open Modal'}
            </Button>
            <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
              {isAr ? 'فتح درج جانبي Drawer' : 'Open Drawer'}
            </Button>
            <Button variant="danger" onClick={() => setConfirmOpen(true)}>
              {isAr ? 'تأكيد إجراء مع سبب إلزامي' : 'Confirm Dialog (with Reason)'}
            </Button>
            <Button
              variant="accent"
              onClick={() =>
                toast.success(
                  isAr ? 'تم تحديث حالة الطلب بنجاح' : 'Sub-order status updated'
                )
              }
            >
              {isAr ? 'تنبيه نجاح' : 'Success Toast'}
            </Button>
            <Button
              variant="tonal"
              onClick={() =>
                toast.apiError({ code: 'SHOP_CREDIT_LIMIT_REACHED' })
              }
            >
              {isAr ? 'تنبيه خطأ مترجم من الكود' : 'Translated API Error Toast'}
            </Button>
          </div>
        </Card>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={isAr ? 'معاينة تفاصيل المتجر' : 'Shop Details Preview'}
        description={
          isAr
            ? 'مبني باستخدام عنصر HTML <dialog> الأصلي مع دعم الإغلاق بالنقر خارج النافذة أو زر Esc.'
            : 'Built on native HTML <dialog> with light-dismiss and scroll containment.'
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              {t('common:actions.close')}
            </Button>
            <Button variant="primary" onClick={() => setModalOpen(false)}>
              {t('common:actions.confirm')}
            </Button>
          </>
        }
      >
        <p className="text-body-md text-on-surface-variant">
          {isAr
            ? 'جميع المتاجر المعتمدة في ورلد فاشن تلتزم بسياسات القياسات الدقيقة وتجهيز الطلبات خلال 24 ساعة.'
            : 'All verified shops on WorldFashion adhere to garment measurement tables and 24-hour preparation SLAs.'}
        </p>
      </Modal>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={isAr ? 'القائمة الجانبية المتجاوبة' : 'Responsive Navigation Drawer'}
      >
        <div className="flex flex-col gap-3">
          <p className="text-body-md text-on-surface-variant">
            {isAr
              ? 'يفتح الدرج من جهة البداية المنطقية (اليمين في العربية واليسار في الإنجليزية).'
              : 'Drawer opens from the logical start edge (right in RTL, left in LTR).'}
          </p>
          <Button variant="primary" onClick={() => setDrawerOpen(false)}>
            {t('common:actions.close')}
          </Button>
        </div>
      </Drawer>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={isAr ? 'تعديل حالة الطلب مع سبب التدقيق' : 'Override Status with Audit Reason'}
        description={
          isAr
            ? 'يرجى كتابة سبب الإجراء ليتم حفظه في سجل التدقيق.'
            : 'Please provide an audit reason before confirming this action.'
        }
        withReason
        reasonRequired
        onConfirm={(reason) => {
          setConfirmOpen(false);
          toast.info(
            isAr ? `تم التأكيد بالسبب: ${reason}` : `Confirmed with reason: ${reason}`
          );
        }}
      />
    </div>
  );
}
