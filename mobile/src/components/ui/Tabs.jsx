import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, fonts, radii, shadows } from '../../theme/tokens';

export function Tabs({
  tabs = [],
  value,
  onChange,
  variant = 'segmented', // 'segmented' | 'pills'
  style,
}) {
  if (variant === 'pills') {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingVertical: 2,
          },
          style,
        ]}
      >
        {tabs.map((tab) => {
          const active = tab.value === value;
          return (
            <Pressable
              key={String(tab.value)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => onChange?.(tab.value)}
              style={{
                height: 38,
                paddingHorizontal: 14,
                borderRadius: radii.full,
                backgroundColor: active
                  ? colors.primaryContainer
                  : colors.surfaceContainerLowest,
                borderWidth: 1,
                borderColor: active
                  ? colors.primaryContainer
                  : colors.surfaceContainerHighest,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
              }}
            >
              {tab.icon ? (
                <MaterialIcons
                  name={tab.icon}
                  size={16}
                  color={active ? colors.onPrimary : colors.onSurfaceVariant}
                />
              ) : null}
              <Text
                style={{
                  fontFamily: active ? fonts.bold : fonts.semiBold,
                  fontSize: 13,
                  lineHeight: 18,
                  color: active ? colors.onPrimary : colors.onSurface,
                }}
              >
                {tab.label}
                {typeof tab.count === 'number' ? ` (${tab.count})` : ''}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    );
  }

  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.surfaceContainer,
          borderRadius: radii.md,
          padding: 4,
          gap: 4,
        },
        style,
      ]}
    >
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <Pressable
            key={String(tab.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange?.(tab.value)}
            style={[
              {
                flex: 1,
                minHeight: 40,
                borderRadius: radii.default,
                paddingHorizontal: 8,
                paddingVertical: 8,
                backgroundColor: active
                  ? colors.surfaceContainerLowest
                  : 'transparent',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              },
              active ? shadows.card : null,
            ]}
          >
            {tab.icon ? (
              <MaterialIcons
                name={tab.icon}
                size={17}
                color={active ? colors.primaryContainer : colors.onSurfaceVariant}
              />
            ) : null}
            <Text
              numberOfLines={1}
              style={{
                fontFamily: active ? fonts.bold : fonts.semiBold,
                fontSize: 13,
                lineHeight: 18,
                color: active ? colors.primaryContainer : colors.onSurfaceVariant,
              }}
            >
              {tab.label}
              {typeof tab.count === 'number' ? ` (${tab.count})` : ''}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default Tabs;
