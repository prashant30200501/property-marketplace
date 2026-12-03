import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../../constants/theme';

export type BadgeVariant =
  | 'default'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'status-available'
  | 'status-pending'
  | 'status-sold'
  | 'status-rented'
  | 'status-inactive'
  | 'outline'
  | 'accent';
export type BadgeSize = 'sm' | 'md' | 'lg';

interface BadgeProps {
  children?: React.ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  style?: any;
  dot?: boolean;
}

const variantStyles: Record<BadgeVariant, { bg: string; text: string; border: string }> = {
  default: {
    bg: theme.colors.neutral[200],
    text: theme.colors.text.secondary,
    border: 'transparent',
  },
  success: {
    bg: theme.colors.success.light,
    text: theme.colors.success.main,
    border: 'transparent',
  },
  warning: {
    bg: theme.colors.warning.light,
    text: theme.colors.warning.main,
    border: 'transparent',
  },
  error: {
    bg: theme.colors.error.light,
    text: theme.colors.error.main,
    border: 'transparent',
  },
  info: {
    bg: theme.colors.info.light,
    text: theme.colors.info.main,
    border: 'transparent',
  },
  'status-available': {
    bg: theme.colors.status.available.bg,
    text: theme.colors.status.available.text,
    border: theme.colors.status.available.border,
  },
  'status-pending': {
    bg: theme.colors.status.pending.bg,
    text: theme.colors.status.pending.text,
    border: theme.colors.status.pending.border,
  },
  'status-sold': {
    bg: theme.colors.status.sold.bg,
    text: theme.colors.status.sold.text,
    border: theme.colors.status.sold.border,
  },
  'status-rented': {
    bg: theme.colors.status.rented.bg,
    text: theme.colors.status.rented.text,
    border: theme.colors.status.rented.border,
  },
  'status-inactive': {
    bg: theme.colors.status.inactive.bg,
    text: theme.colors.status.inactive.text,
    border: theme.colors.status.inactive.border,
  },
  outline: {
    bg: 'transparent',
    text: theme.colors.primary[800],
    border: theme.colors.primary[800],
  },
  accent: {
    bg: theme.colors.accent[100],
    text: theme.colors.accent[600],
    border: 'transparent',
  },
};

const sizeStyles: Record<BadgeSize, any> = {
  sm: {
    paddingHorizontal: theme.space.sm,
    paddingVertical: theme.space.xs,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.semibold,
    borderRadius: theme.borderRadius.pill,
    gap: theme.space.xs,
    dotSize: 5,
  },
  md: {
    paddingHorizontal: theme.componentDefaults.badge.paddingHorizontal,
    paddingVertical: theme.componentDefaults.badge.paddingVertical,
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.semibold,
    borderRadius: theme.borderRadius.pill,
    gap: theme.space.sm,
    dotSize: 6,
  },
  lg: {
    paddingHorizontal: theme.space.md,
    paddingVertical: theme.space.sm,
    fontSize: theme.typography.fontSize.base,
    fontWeight: theme.typography.fontWeight.bold,
    borderRadius: theme.borderRadius.pill,
    gap: theme.space.sm,
    dotSize: 8,
  },
};

export function Badge({
  children,
  variant = 'default',
  size = 'md',
  style,
  dot = false,
}: BadgeProps) {
  const v = variantStyles[variant];
  const s = sizeStyles[size];

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: v.bg,
          borderColor: v.border,
          borderWidth: variant === 'outline' ? 1.5 : 0,
          paddingHorizontal: s.paddingHorizontal,
          paddingVertical: s.paddingVertical,
          borderRadius: s.borderRadius,
          gap: s.gap,
        },
        style,
      ]}
    >
      {dot && (
        <View
          style={[
            styles.dot,
            {
              width: s.dotSize,
              height: s.dotSize,
              borderRadius: s.dotSize / 2,
              backgroundColor: v.text,
            },
          ]}
        />
      )}
      <Text style={[
        styles.text,
        {
          color: v.text,
          fontSize: s.fontSize,
          fontWeight: s.fontWeight,
        },
      ]}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {},
  dot: {},
});

export default Badge;