import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, fonts, radii } from '../../theme/tokens';
import { BottomSheet } from './BottomSheet';
import { Input } from './Input';
import { getLogicalTextStyle, useRTL } from './rtl';

export function Select({
  label,
  required = false,
  placeholder,
  value,
  options = [],
  onChange,
  error,
  hint,
  disabled = false,
  searchable = false,
  startIcon,
  sheetTitle,
}) {
  const { t } = useTranslation();
  const isRTL = useRTL();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) || null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    if (!searchable || !query.trim()) {
      return options;
    }
    const q = query.trim().toLowerCase();
    return options.filter(
      (opt) =>
        String(opt.label || '')
          .toLowerCase()
          .includes(q) ||
        String(opt.subtitle || '')
          .toLowerCase()
          .includes(q)
    );
  }, [options, query, searchable]);

  const handleSelect = (option) => {
    if (option.disabled) return;
    onChange?.(option.value, option);
    setOpen(false);
    setQuery('');
  };

  return (
    <View style={{ width: '100%', gap: 6 }}>
      {label ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text
            style={{
              fontFamily: fonts.semiBold,
              fontSize: 13,
              lineHeight: 18,
              color: colors.onSurface,
            }}
          >
            {label}
          </Text>
          {required ? (
            <Text
              style={{
                fontFamily: fonts.bold,
                fontSize: 13,
                color: colors.secondaryContainer,
              }}
            >
              *
            </Text>
          ) : null}
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          minHeight: 48,
          borderRadius: radii.md,
          backgroundColor: disabled
            ? colors.surfaceContainer
            : pressed
            ? colors.surfaceContainerLow
            : colors.surfaceContainerLowest,
          borderWidth: 1.5,
          borderColor: error
            ? colors.error
            : open
            ? colors.primaryContainer
            : colors.surfaceDim,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 14,
          gap: 10,
          opacity: disabled ? 0.65 : 1,
        })}
      >
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
          }}
        >
          {startIcon || selectedOption?.icon ? (
            <MaterialIcons
              name={selectedOption?.icon || startIcon}
              size={20}
              color={colors.onSurfaceVariant}
            />
          ) : null}

          <Text
            numberOfLines={1}
            style={[
              {
                flex: 1,
                fontFamily: selectedOption ? fonts.medium : fonts.regular,
                fontSize: 14,
                lineHeight: 20,
                color: selectedOption ? colors.onSurface : colors.outline,
              },
              getLogicalTextStyle(isRTL),
            ]}
          >
            {selectedOption ? selectedOption.label : placeholder || ''}
          </Text>
        </View>

        <MaterialIcons
          name="keyboard-arrow-down"
          size={22}
          color={colors.onSurfaceVariant}
        />
      </Pressable>

      {error ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <MaterialIcons name="error-outline" size={15} color={colors.error} />
          <Text
            style={{
              flex: 1,
              fontFamily: fonts.medium,
              fontSize: 12,
              lineHeight: 18,
              color: colors.error,
            }}
          >
            {error}
          </Text>
        </View>
      ) : hint ? (
        <Text
          style={{
            fontFamily: fonts.regular,
            fontSize: 12,
            lineHeight: 18,
            color: colors.onSurfaceVariant,
          }}
        >
          {hint}
        </Text>
      ) : null}

      <BottomSheet
        visible={open}
        onClose={() => {
          setOpen(false);
          setQuery('');
        }}
        title={sheetTitle || label || placeholder}
      >
        <View style={{ gap: 10 }}>
          {searchable ? (
            <Input
              startIcon="search"
              placeholder={t('app.search')}
              value={query}
              onChangeText={setQuery}
            />
          ) : null}

          {filteredOptions.length === 0 ? (
            <View style={{ paddingVertical: 24, alignItems: 'center' }}>
              <Text
                style={{
                  fontFamily: fonts.medium,
                  fontSize: 14,
                  color: colors.onSurfaceVariant,
                }}
              >
                {t('app.noResults')}
              </Text>
            </View>
          ) : (
            <View style={{ gap: 6 }}>
              {filteredOptions.map((option) => {
                const isSelected = option.value === value;
                return (
                  <Pressable
                    key={String(option.value)}
                    disabled={option.disabled}
                    onPress={() => handleSelect(option)}
                    style={({ pressed }) => ({
                      minHeight: 50,
                      borderRadius: radii.md,
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                      backgroundColor: isSelected
                        ? colors.primaryFixed
                        : pressed
                        ? colors.surfaceContainerLow
                        : colors.surfaceContainerLowest,
                      borderWidth: 1,
                      borderColor: isSelected
                        ? colors.primaryContainer
                        : colors.surfaceContainer,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      opacity: option.disabled ? 0.45 : 1,
                      gap: 10,
                    })}
                  >
                    <View
                      style={{
                        flex: 1,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      {option.icon ? (
                        <MaterialIcons
                          name={option.icon}
                          size={20}
                          color={
                            isSelected
                              ? colors.primaryContainer
                              : colors.onSurfaceVariant
                          }
                        />
                      ) : null}
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            fontFamily: isSelected ? fonts.bold : fonts.medium,
                            fontSize: 14,
                            lineHeight: 20,
                            color: isSelected
                              ? colors.onPrimaryFixed
                              : colors.onSurface,
                          }}
                        >
                          {option.label}
                        </Text>
                        {option.subtitle ? (
                          <Text
                            style={{
                              fontFamily: fonts.regular,
                              fontSize: 12,
                              lineHeight: 18,
                              color: colors.onSurfaceVariant,
                              marginTop: 2,
                            }}
                          >
                            {option.subtitle}
                          </Text>
                        ) : null}
                      </View>
                    </View>

                    {isSelected ? (
                      <MaterialIcons
                        name="check-circle"
                        size={20}
                        color={colors.primaryContainer}
                      />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </BottomSheet>
    </View>
  );
}

export default Select;
