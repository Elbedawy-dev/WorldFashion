import React, { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, fonts, radii } from '../../theme/tokens';
import { Skeleton } from './Skeleton';

export function RemoteImage({
  uri,
  source,
  width = '100%',
  height = 160,
  borderRadius = radii.md,
  resizeMode = 'cover',
  fallbackIcon = 'checkroom',
  fallbackLabel,
  accessibilityLabel,
  style,
}) {
  const resolvedUri = uri || (typeof source === 'object' ? source?.uri : null);
  const [status, setStatus] = useState(resolvedUri ? 'loading' : 'error');

  useEffect(() => {
    setStatus(resolvedUri ? 'loading' : 'error');
  }, [resolvedUri]);

  const showFallback = !resolvedUri || status === 'error';

  return (
    <View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: colors.surfaceContainer,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      {showFallback ? (
        <View
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            padding: 12,
            gap: 6,
          }}
        >
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: radii.full,
              backgroundColor: colors.surfaceContainerHigh,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons
              name={fallbackIcon}
              size={22}
              color={colors.onSurfaceVariant}
            />
          </View>
          {fallbackLabel ? (
            <Text
              numberOfLines={1}
              style={{
                fontFamily: fonts.medium,
                fontSize: 11,
                color: colors.onSurfaceVariant,
              }}
            >
              {fallbackLabel}
            </Text>
          ) : null}
        </View>
      ) : (
        <>
          {status === 'loading' ? (
            <Skeleton
              width="100%"
              height="100%"
              borderRadius={0}
              style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0 }}
            />
          ) : null}
          <Image
            source={source || { uri: resolvedUri }}
            resizeMode={resizeMode}
            accessibilityLabel={accessibilityLabel}
            onLoad={() => setStatus('loaded')}
            onError={() => setStatus('error')}
            style={{
              width: '100%',
              height: '100%',
            }}
          />
        </>
      )}
    </View>
  );
}

export default RemoteImage;
