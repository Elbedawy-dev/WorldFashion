import React, { useState } from 'react';
import { Image, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, fonts, radii } from '../../theme/tokens';

const SIZE_MAP = {
  xs: 28,
  sm: 36,
  md: 44,
  lg: 56,
  xl: 72,
};

function extractInitials(name) {
  if (!name || typeof name !== 'string') return '';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function Avatar({
  uri,
  name,
  size = 'md',
  shape = 'circle', // 'circle' | 'rounded'
  fallbackIcon = 'person',
  verified = false,
  online = false,
  style,
}) {
  const [imgError, setImgError] = useState(false);
  const dim = typeof size === 'number' ? size : SIZE_MAP[size] || SIZE_MAP.md;
  const radius = shape === 'rounded' ? radii.md : radii.full;
  const initials = extractInitials(name);
  const showImage = Boolean(uri) && !imgError;

  return (
    <View
      style={[
        {
          width: dim,
          height: dim,
          position: 'relative',
        },
        style,
      ]}
    >
      <View
        style={{
          width: dim,
          height: dim,
          borderRadius: radius,
          backgroundColor: colors.primaryContainer,
          borderWidth: 1.5,
          borderColor: colors.surfaceContainerHighest,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {showImage ? (
          <Image
            source={{ uri }}
            resizeMode="cover"
            onError={() => setImgError(true)}
            style={{ width: '100%', height: '100%' }}
          />
        ) : initials ? (
          <Text
            style={{
              fontFamily: fonts.bold,
              fontSize: Math.max(11, Math.round(dim * 0.34)),
              color: colors.primaryFixed,
            }}
          >
            {initials}
          </Text>
        ) : (
          <MaterialIcons
            name={fallbackIcon}
            size={Math.round(dim * 0.5)}
            color={colors.primaryFixed}
          />
        )}
      </View>

      {verified ? (
        <View
          style={{
            position: 'absolute',
            bottom: -2,
            end: -2,
            width: Math.max(16, Math.round(dim * 0.34)),
            height: Math.max(16, Math.round(dim * 0.34)),
            borderRadius: radii.full,
            backgroundColor: colors.secondaryContainer,
            borderWidth: 2,
            borderColor: colors.surfaceContainerLowest,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MaterialIcons
            name="check"
            size={Math.max(10, Math.round(dim * 0.2))}
            color={colors.onSecondary}
          />
        </View>
      ) : online ? (
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            end: 0,
            width: Math.max(10, Math.round(dim * 0.24)),
            height: Math.max(10, Math.round(dim * 0.24)),
            borderRadius: radii.full,
            backgroundColor: colors.success,
            borderWidth: 2,
            borderColor: colors.surfaceContainerLowest,
          }}
        />
      ) : null}
    </View>
  );
}

export default Avatar;
