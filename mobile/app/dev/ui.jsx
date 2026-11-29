import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import {
  Avatar,
  Badge,
  BottomSheet,
  Button,
  Card,
  Chip,
  EmptyState,
  Header,
  Input,
  Modal,
  Money,
  PasswordInput,
  ProgressBar,
  Rating,
  RemoteImage,
  Select,
  Skeleton,
  SkeletonCard,
  StatusPill,
  Stepper,
  Tabs,
  Textarea,
  Toast,
  getLogicalTextStyle,
  useRTL,
  useToast,
} from '../../src/components/ui';
import { setAppLanguage } from '../../src/i18n';
import { colors, fonts, radii } from '../../src/theme/tokens';

function SectionTitle({ title, subtitle, isRTL }) {
  return (
    <View style={{ gap: 2, marginBottom: 4, alignItems: 'flex-start' }}>
      <Text
        style={[
          {
            fontFamily: fonts.bold,
            fontSize: 18,
            lineHeight: 26,
            color: colors.primaryContainer,
          },
          getLogicalTextStyle(isRTL),
        ]}
      >
        {title}
      </Text>
      {subtitle ? (
        <Text
          style={[
            {
              fontFamily: fonts.regular,
              fontSize: 12,
              lineHeight: 18,
              color: colors.onSurfaceVariant,
            },
            getLogicalTextStyle(isRTL),
          ]}
        >
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

const SWATCHES = [
  { name: 'surface', hex: colors.surface, darkText: true },
  { name: 'surface-lowest', hex: colors.surfaceContainerLowest, darkText: true },
  { name: 'surface-container', hex: colors.surfaceContainer, darkText: true },
  { name: 'surface-highest', hex: colors.surfaceContainerHighest, darkText: true },
  { name: 'primary', hex: colors.primary, darkText: false },
  { name: 'primary-container', hex: colors.primaryContainer, darkText: false },
  { name: 'primary-fixed', hex: colors.primaryFixed, darkText: true },
  { name: 'secondary', hex: colors.secondary, darkText: false },
  { name: 'secondary-container', hex: colors.secondaryContainer, darkText: false },
  { name: 'error', hex: colors.error, darkText: false },
];

export default function DevUiShowcaseScreen() {
  const { t, i18n } = useTranslation();
  const isRTL = useRTL();
  const toast = useToast();

  const [nameInput, setNameInput] = useState('');
  const [password, setPassword] = useState('Secret1234');
  const [selectedCity, setSelectedCity] = useState('cairo');
  const [notes, setNotes] = useState('يرجى التأكد من تغليف القطعة بعناية');
  const [activeTab, setActiveTab] = useState('active');
  const [pillTab, setPillTab] = useState('abayas');
  const [selectedChip, setSelectedChip] = useState('new');
  const [qty, setQty] = useState(2);
  const [wizardStep, setWizardStep] = useState(1);
  const [userRating, setUserRating] = useState(4);
  const [modalVisible, setModalVisible] = useState(false);
  const [sheetVisible, setSheetVisible] = useState(false);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <Header
        showBack
        title="WorldFashion UI Kit"
        subtitle={`RTL: ${isRTL ? 'ON (ar)' : 'OFF (en)'} • 390x844`}
        endActions={
          <Badge count={3} variant="accent">
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: radii.md,
                backgroundColor: colors.surfaceContainerLowest,
                borderWidth: 1,
                borderColor: colors.surfaceContainerHighest,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons
                name="notifications-none"
                size={22}
                color={colors.primaryContainer}
              />
            </View>
          </Badge>
        }
      />

      <ScrollView
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 48,
          gap: 20,
        }}
      >
        {/* 1. Language & RTL Switcher */}
        <Card style={{ gap: 12 }}>
          <SectionTitle
            isRTL={isRTL}
            title={t('app.language')}
            subtitle="التحقق من اتجاه الواجهة (RTL / LTR) وخط Cairo"
          />
          <Tabs
            value={i18n.language === 'en' ? 'en' : 'ar'}
            onChange={(lng) => setAppLanguage(lng)}
            tabs={[
              { value: 'ar', label: 'العربية (RTL)', icon: 'format-align-right' },
              { value: 'en', label: 'English (LTR)', icon: 'format-align-left' },
            ]}
          />
        </Card>

        {/* 2. Design Tokens: Palette & Typography */}
        <Card style={{ gap: 12 }}>
          <SectionTitle
            isRTL={isRTL}
            title="Tokens & Cairo Typography"
            subtitle="ألوان الهوية البصرية وتدرج خط Cairo (400–800)"
          />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {SWATCHES.map((swatch) => (
              <View
                key={swatch.name}
                style={{
                  width: '31%',
                  borderRadius: radii.md,
                  backgroundColor: swatch.hex,
                  padding: 8,
                  borderWidth: 1,
                  borderColor: colors.surfaceContainerHighest,
                  gap: 2,
                }}
              >
                <Text
                  numberOfLines={1}
                  style={{
                    fontFamily: fonts.bold,
                    fontSize: 10,
                    color: swatch.darkText ? colors.onSurface : '#ffffff',
                  }}
                >
                  {swatch.name}
                </Text>
                <Text
                  style={{
                    fontFamily: fonts.regular,
                    fontSize: 10,
                    color: swatch.darkText ? colors.onSurfaceVariant : '#f0e6df',
                  }}
                >
                  {swatch.hex}
                </Text>
              </View>
            ))}
          </View>

          <View
            style={{
              marginTop: 6,
              paddingTop: 10,
              borderTopWidth: 1,
              borderTopColor: colors.surfaceContainer,
              gap: 4,
            }}
          >
            <Text className="font-display-hero text-display-hero text-primary-container">
              أناقة المتاجر 2026
            </Text>
            <Text className="font-headline-md text-headline-md text-on-surface">
              تشكيلة المتاجر المختارة بعناية
            </Text>
            <Text className="font-body-md text-body-md text-on-surface-variant">
              نص تجريبي بوزن Cairo Regular 400 لاختبار وضوح الحروف العربية والمسافات.
            </Text>
          </View>
        </Card>

        {/* 3. Buttons */}
        <Card style={{ gap: 12 }}>
          <SectionTitle
            isRTL={isRTL}
            title="Buttons"
            subtitle="Primary, Accent, Outline, Ghost, Danger & Loading"
          />
          <Button
            variant="primary"
            fullWidth
            startIcon="storefront"
            endIcon="arrow-forward"
            title="تصفح المتاجر المعتمدة"
            onPress={() => toast.success('تم الضغط على الزر الأساسي')}
          />
          <Button
            variant="accent"
            fullWidth
            startIcon="shopping-bag"
            title="إضافة إلى السلة • 1,850 ج.م"
            onPress={() => toast.info('تمت الإضافة إلى السلة')}
          />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Button variant="outline" title="تعديل المقاس" startIcon="straighten" />
            <Button variant="ghost" title="تخطي" />
            <Button variant="danger" size="sm" title="حذف" startIcon="delete-outline" />
            <Button variant="primary" size="sm" loading title="تحميل" />
          </View>
        </Card>

        {/* 4. Form Inputs & Bottom Sheet Select */}
        <Card style={{ gap: 14 }}>
          <SectionTitle
            isRTL={isRTL}
            title="Inputs, Password, Select & Textarea"
            subtitle="حقول الإدخال مع محاذاة RTL وقائمة الاختيار السفلية"
          />
          <Input
            label="الاسم الكامل"
            required
            startIcon="person-outline"
            placeholder="مثال: سارة أحمد"
            value={nameInput}
            onChangeText={setNameInput}
            hint="يظهر الاسم للمتاجر عند تجهيز طلبات التوصيل"
          />
          <Input
            label="رقم الهاتف"
            startIcon="phone-iphone"
            value="01999"
            onChangeText={() => {}}
            error={t('errors.INVALID_PHONE')}
          />
          <PasswordInput
            label="كلمة المرور"
            required
            value={password}
            onChangeText={setPassword}
          />
          <Select
            label="منطقة الاستلام أو التوصيل"
            required
            searchable
            startIcon="location-on"
            value={selectedCity}
            onChange={setSelectedCity}
            options={[
              {
                value: 'cairo',
                label: 'القاهرة — المعادي والزمالك',
                subtitle: 'توصيل خلال 24 ساعة أو استلام من المتجر',
                icon: 'location-city',
              },
              {
                value: 'giza',
                label: 'الجيزة — الشيخ زايد وأكتوبر',
                subtitle: 'استلام مجاني من المتجر',
                icon: 'storefront',
              },
              {
                value: 'alex',
                label: 'الإسكندرية — سموحة وكفر عبده',
                subtitle: 'متاجر الأزياء الساحلية',
                icon: 'waves',
              },
            ]}
          />
          <Textarea
            label="ملاحظات للمتجر"
            maxLength={200}
            value={notes}
            onChangeText={setNotes}
            placeholder="اكتب ملاحظات المقاس أو التوصيل..."
          />
        </Card>

        {/* 5. Tabs, Chips & Status Pills */}
        <Card style={{ gap: 14 }}>
          <SectionTitle
            isRTL={isRTL}
            title="Tabs, Chips & StatusPill"
            subtitle="حالات الطلبات المعتمدة في الخادم والفلاتر"
          />
          <Tabs
            value={activeTab}
            onChange={setActiveTab}
            tabs={[
              { value: 'active', label: 'جارية', count: 2 },
              { value: 'completed', label: 'مكتملة', count: 5 },
              { value: 'cancelled', label: 'ملغاة', count: 1 },
            ]}
          />
          <Tabs
            variant="pills"
            value={pillTab}
            onChange={setPillTab}
            tabs={[
              { value: 'abayas', label: 'عبايات', icon: 'checkroom' },
              { value: 'dresses', label: 'فساتين سهرة' },
              { value: 'casual', label: 'كاجوال' },
              { value: 'accessories', label: 'إكسسوارات' },
            ]}
          />

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Chip
              label="وصل حديثاً"
              icon="auto-awesome"
              selected={selectedChip === 'new'}
              onPress={() => setSelectedChip('new')}
            />
            <Chip
              label="استلام من المتجر"
              selected={selectedChip === 'pickup'}
              onPress={() => setSelectedChip('pickup')}
            />
            <Chip
              label="مقاس M"
              selected
              onRemove={() => toast.info('تمت إزالة الفلتر')}
            />
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <StatusPill status="awaiting_payment" />
            <StatusPill status="placed" />
            <StatusPill status="ready" />
            <StatusPill status="out_for_delivery" />
            <StatusPill status="completed" />
            <StatusPill status="cancelled" />
          </View>
        </Card>

        {/* 6. Money, Rating, Stepper, ProgressBar, Avatar & Badge */}
        <Card style={{ gap: 16 }}>
          <SectionTitle
            isRTL={isRTL}
            title="Money, Rating, Stepper, ProgressBar & Avatar"
            subtitle="تنسيق الأسعار بالأرقام الغربية (1,850 ج.م) ومؤشر الحد الائتماني"
          />

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <Money amount={1850} originalAmount={2400} size="lg" />
            <Badge label="-23%" variant="accent" />
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <Rating value={4.8} count={128} />
            <Rating
              interactive
              value={userRating}
              showValue={false}
              onChange={setUserRating}
            />
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.onSurface }}>
              الكمية المطلوبة
            </Text>
            <Stepper value={qty} min={1} max={10} onChange={setQty} />
          </View>

          <Stepper
            steps={['بيانات المتجر', 'المستندات', 'التحقق', 'الاعتماد']}
            currentStep={wizardStep}
          />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button
              size="sm"
              variant="outline"
              title="الخطوة السابقة"
              onPress={() => setWizardStep((s) => Math.max(0, s - 1))}
            />
            <Button
              size="sm"
              variant="primary"
              title="الخطوة التالية"
              onPress={() => setWizardStep((s) => Math.min(3, s + 1))}
            />
          </View>

          <View style={{ gap: 10 }}>
            <ProgressBar
              value={420}
              max={1000}
              autoThreshold
              showPercentage
              label="مديونية آمنة (420 ج.م من 1,000 ج.م)"
            />
            <ProgressBar
              value={760}
              max={1000}
              autoThreshold
              showPercentage
              label="تنبيه 70%+ (760 ج.م من 1,000 ج.م)"
            />
            <ProgressBar
              value={940}
              max={1000}
              autoThreshold
              showPercentage
              label="خطر الإيقاف 90%+ (940 ج.م من 1,000 ج.م)"
            />
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Avatar name="نورهان الشريف" size="lg" verified />
            <Avatar fallbackIcon="storefront" shape="rounded" size="lg" online />
            <Avatar name="Velvet Boutique" size="md" />
            <Badge count={120} variant="primary" />
            <Badge dot variant="danger">
              <MaterialIcons name="chat-bubble-outline" size={24} color={colors.primaryContainer} />
            </Badge>
          </View>
        </Card>

        {/* 7. RemoteImage (Fallback), Skeleton & EmptyState */}
        <Card style={{ gap: 14 }}>
          <SectionTitle
            isRTL={isRTL}
            title="RemoteImage, Skeleton & EmptyState"
            subtitle="الصور البعيدة مع البديل الآمن وحالات التحميل والفراغ"
          />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <RemoteImage
                uri=""
                height={130}
                fallbackIcon="checkroom"
                fallbackLabel="صورة بديلة للمنتج"
              />
            </View>
            <View style={{ flex: 1 }}>
              <SkeletonCard />
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Skeleton variant="circle" width={44} />
            <View style={{ flex: 1, gap: 6 }}>
              <Skeleton width="65%" height={14} variant="text" />
              <Skeleton width="40%" height={12} variant="text" />
            </View>
          </View>

          <EmptyState
            icon="shopping-bag"
            title="سلة المشتريات فارغة"
            description="تصفح أحدث تشكيلات المتاجر وأضف قطعك المفضلة للسلة."
            actionLabel="استكشف المتاجر"
            actionVariant="accent"
            onAction={() => toast.info('سيتم الانتقال لتصفح المتاجر')}
          />
        </Card>

        {/* 8. Overlays: Toast, Modal & BottomSheet */}
        <Card style={{ gap: 12 }}>
          <SectionTitle
            isRTL={isRTL}
            title="Toast, Modal & BottomSheet"
            subtitle="التنبيهات العائمة والنوافذ الحوارية"
          />
          <Toast
            variant="success"
            title="تم تأكيد الطلب"
            message="تم إرسال طلبك إلى المتجر بنجاح."
          />
          <Toast
            variant="error"
            title="تعذر الإرسال"
            message={t('errors.MESSAGE_BLOCKED')}
          />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Button
              size="sm"
              variant="primary"
              title="فتح Modal"
              onPress={() => setModalVisible(true)}
            />
            <Button
              size="sm"
              variant="outline"
              title="فتح BottomSheet"
              onPress={() => setSheetVisible(true)}
            />
            <Button
              size="sm"
              variant="accent"
              title="إظهار Toast عائم"
              onPress={() =>
                toast.success('تم حفظ التغييرات بنجاح!', 'WorldFashion')
              }
            />
          </View>
        </Card>

        {/* 9. Error Codes Dictionary Sample */}
        <Card variant="subtle" style={{ gap: 8 }}>
          <SectionTitle
            isRTL={isRTL}
            title="i18n Error Dictionary (83 Codes)"
            subtitle="عينة من ترجمة أكواد الخادم عبر errors.<CODE>"
          />
          {[
            'INVALID_CREDENTIALS',
            'SHOP_CREDIT_LIMIT_REACHED',
            'CANNOT_BUY_OWN_PRODUCT',
            'NETWORK',
            'UNKNOWN',
          ].map((code) => (
            <View
              key={code}
              style={{
                paddingVertical: 6,
                borderBottomWidth: 1,
                borderBottomColor: colors.surfaceContainerHighest,
              }}
            >
              <Text style={{ fontFamily: fonts.bold, fontSize: 11, color: colors.secondary }}>
                {`errors.${code}`}
              </Text>
              <Text style={{ fontFamily: fonts.regular, fontSize: 13, color: colors.onSurface }}>
                {t(`errors.${code}`)}
              </Text>
            </View>
          ))}
        </Card>
      </ScrollView>

      <Modal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        icon="verified-user"
        title="تأكيد الاستلام من المتجر"
        description="سيتم إشعار المتجر بتجهيز طلبك خلال 24 ساعة للاستلام المباشر مجاناً."
        cancelLabel={t('app.cancel')}
        confirmLabel={t('app.confirm')}
        onConfirm={() => {
          setModalVisible(false);
          toast.success('تم التأكيد بنجاح');
        }}
      />

      <BottomSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        title="جدول مقاسات المتجر"
        subtitle="القياسات بالسنتيمتر (0-9)"
        footer={
          <Button
            variant="primary"
            fullWidth
            title={t('app.close')}
            onPress={() => setSheetVisible(false)}
          />
        }
      >
        <View style={{ gap: 10 }}>
          {[
            { size: 'S', chest: '94 cm', length: '138 cm' },
            { size: 'M', chest: '100 cm', length: '142 cm' },
            { size: 'L', chest: '106 cm', length: '145 cm' },
          ].map((row) => (
            <Pressable
              key={row.size}
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                padding: 12,
                borderRadius: radii.md,
                backgroundColor: colors.surfaceContainerLow,
              }}
            >
              <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.primaryContainer }}>
                {row.size}
              </Text>
              <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.onSurfaceVariant }}>
                {`الصدر: ${row.chest} • الطول: ${row.length}`}
              </Text>
            </Pressable>
          ))}
        </View>
      </BottomSheet>
    </View>
  );
}
