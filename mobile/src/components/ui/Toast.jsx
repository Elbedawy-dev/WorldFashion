import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, fonts, radii, shadows } from '../../theme/tokens';

const TOAST_THEMES = {
  success: {
    bg: colors.primaryContainer,
    text: colors.onPrimary,
    icon: 'check-circle',
    iconColor: colors.tertiaryFixed,
  },
  error: {
    bg: colors.error,
    text: colors.onError,
    icon: 'error-outline',
    iconColor: colors.errorContainer,
  },
  warning: {
    bg: colors.warningContainer,
    text: colors.onWarningContainer,
    icon: 'warning-amber',
    iconColor: colors.warning,
  },
  info: {
    bg: colors.inverseSurface,
    text: colors.inverseOnSurface,
    icon: 'info-outline',
    iconColor: colors.secondaryFixedDim,
  },
};

export function Toast({
  variant = 'info',
  title,
  message,
  onDismiss,
  style,
}) {
  const theme = TOAST_THEMES[variant] || TOAST_THEMES.info;

  return (
    <View
      accessibilityRole="alert"
      style={[
        {
          borderRadius: radii.lg,
          backgroundColor: theme.bg,
          paddingHorizontal: 14,
          paddingVertical: 12,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
        },
        shadows.popover,
        style,
      ]}
    >
      <MaterialIcons name={theme.icon} size={22} color={theme.iconColor} />

      <View style={{ flex: 1, alignItems: 'flex-start' }}>
        {title ? (
          <Text
            style={{
              fontFamily: fonts.bold,
              fontSize: 13,
              lineHeight: 18,
              color: theme.text,
            }}
          >
            {title}
          </Text>
        ) : null}
        {message ? (
          <Text
            style={{
              fontFamily: fonts.medium,
              fontSize: 13,
              lineHeight: 19,
              color: theme.text,
            }}
          >
            {message}
          </Text>
        ) : null}
      </View>

      {onDismiss ? (
        <Pressable
          onPress={onDismiss}
          hitSlop={8}
          accessibilityRole="button"
          style={{
            width: 28,
            height: 28,
            borderRadius: radii.full,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MaterialIcons name="close" size={18} color={theme.text} />
        </Pressable>
      ) : null}
    </View>
  );
}

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState([]);
  const timersRef = useRef({});

  const dismiss = useCallback((id) => {
    if (timersRef.current[id]) {
      clearTimeout(timersRef.current[id]);
      delete timersRef.current[id];
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const show = useCallback(
    ({ title, message, variant = 'info', duration = 3500 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setItems((prev) => [...prev.slice(-2), { id, title, message, variant }]);
      if (duration > 0) {
        timersRef.current[id] = setTimeout(() => {
          dismiss(id);
        }, duration);
      }
      return id;
    },
    [dismiss]
  );

  const api = useMemo(
    () => ({
      show,
      dismiss,
      success: (message, title) => show({ message, title, variant: 'success' }),
      error: (message, title) => show({ message, title, variant: 'error' }),
      warning: (message, title) => show({ message, title, variant: 'warning' }),
      info: (message, title) => show({ message, title, variant: 'info' }),
    }),
    [show, dismiss]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      {items.length > 0 ? (
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            top: Math.max(insets.top + 8, 16),
            start: 16,
            end: 16,
            zIndex: 9999,
            gap: 8,
          }}
        >
          {items.map((item) => (
            <Toast
              key={item.id}
              variant={item.variant}
              title={item.title}
              message={item.message}
              onDismiss={() => dismiss(item.id)}
            />
          ))}
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      show: () => {},
      dismiss: () => {},
      success: () => {},
      error: () => {},
      warning: () => {},
      info: () => {},
    };
  }
  return ctx;
}

export default Toast;
