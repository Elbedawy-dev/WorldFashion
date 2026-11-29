import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { colors, radii } from '../../theme/tokens';

export function Skeleton({
  width = '100%',
  height = 16,
  variant = 'rect', // 'rect' | 'circle' | 'text'
  borderRadius,
  style,
}) {
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.95,
          duration: 750,
          useNativeDriver: false,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 750,
          useNativeDriver: false,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  const resolvedHeight = variant === 'circle' && typeof width === 'number' ? width : height;
  const resolvedRadius =
    borderRadius ??
    (variant === 'circle'
      ? radii.full
      : variant === 'text'
      ? radii.sm
      : radii.md);

  return (
    <Animated.View
      style={[
        {
          width,
          height: resolvedHeight,
          borderRadius: resolvedRadius,
          backgroundColor: colors.surfaceContainerHighest,
          opacity,
        },
        style,
      ]}
    />
  );
}

export function SkeletonCard({ style }) {
  return (
    <View
      style={[
        {
          borderRadius: radii.lg,
          backgroundColor: colors.surfaceContainerLowest,
          borderWidth: 1,
          borderColor: colors.surfaceContainerHighest,
          padding: 12,
          gap: 10,
        },
        style,
      ]}
    >
      <Skeleton height={140} borderRadius={radii.md} />
      <Skeleton width="45%" height={12} variant="text" />
      <Skeleton width="80%" height={16} variant="text" />
      <Skeleton width="35%" height={18} variant="text" />
    </View>
  );
}

export default Skeleton;
