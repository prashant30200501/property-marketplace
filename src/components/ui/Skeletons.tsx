import {
  View,
  Animated,
  StyleSheet,
  Easing,
  type ViewStyle,
  type DimensionValue,
} from 'react-native';
import { useEffect, useMemo } from 'react';
import { theme } from '../../constants/theme';

function usePulse() {
  const opacity = useMemo(() => new Animated.Value(0.5), []);

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.5,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => {
      animation.stop();
    };
  }, [opacity]);

  return opacity;
}

interface SkeletonStyle {
  width?: DimensionValue;
  height: number;
  borderRadius?: number;
  style?: ViewStyle;
}

/** A single pulsing placeholder block. */
export function Skeleton({ width = '100%', height, borderRadius, style }: SkeletonStyle) {
  const opacity = usePulse();
  return (
    <Animated.View
      style={[
        styles.block,
        {
          width,
          height,
          borderRadius: borderRadius ?? theme.borderRadius.md,
          opacity,
        },
        style,
      ]}
    />
  );
}

/**
 * Loading placeholder that mirrors the shape of a PropertyCard
 * (image block + text rows), so content swaps in with no layout jump.
 */
export function PropertyCardSkeleton({ variant = 'vertical' }: { variant?: 'vertical' | 'horizontal' | 'compact' }) {
  if (variant === 'horizontal') {
    return (
      <View style={styles.cardHorizontal}>
        <Skeleton width={120} height={96} borderRadius={theme.borderRadius.xl} />
        <View style={skeletonColumn}>
          <Skeleton width="40%" height={18} />
          <Skeleton width="80%" height={14} style={{ marginTop: theme.space.sm }} />
          <Skeleton width="60%" height={12} style={{ marginTop: theme.space.sm }} />
        </View>
      </View>
    );
  }

  if (variant === 'compact') {
    return (
      <View style={styles.cardCompact}>
        <Skeleton width={80} height={80} borderRadius={theme.borderRadius.xl} />
        <View style={skeletonColumn}>
          <Skeleton width="70%" height={13} />
          <Skeleton width="50%" height={11} style={{ marginTop: theme.space.xs }} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.cardVertical}>
      <Skeleton width="100%" height={190} borderRadius={theme.borderRadius['2xl']} />
      <View style={[skeletonColumn, { paddingTop: theme.space.lg }]}>
        <Skeleton width="45%" height={22} />
        <Skeleton width="75%" height={15} style={{ marginTop: theme.space.sm }} />
        <Skeleton width="55%" height={13} style={{ marginTop: theme.space.sm }} />
      </View>
    </View>
  );
}

const blockColor = theme.colors.neutral[200];

const styles = StyleSheet.create({
  block: {
    backgroundColor: blockColor,
  },
  cardVertical: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius['2xl'],
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    overflow: 'hidden',
  },
  cardHorizontal: {
    flexDirection: 'row',
    gap: theme.space.lg,
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius['2xl'],
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    padding: theme.space.md,
    overflow: 'hidden',
  },
  cardCompact: {
    flexDirection: 'row',
    gap: theme.space.md,
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius['2xl'],
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    padding: theme.space.md,
    overflow: 'hidden',
  },
});

const skeletonColumn = {
  flex: 1,
  justifyContent: 'center',
} as const;
