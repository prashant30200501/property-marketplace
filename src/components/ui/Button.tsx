import { Pressable, Text, StyleSheet, View } from 'react-native';
import { theme } from '../../constants/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'accent' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  style?: any;
}

const variantStyles: Record<ButtonVariant, any> = {
  primary: {
    backgroundColor: theme.colors.primary[800],
    borderColor: theme.colors.primary[800],
    textColor: theme.colors.text.inverse,
    shadow: theme.shadows.primary,
  },
  secondary: {
    backgroundColor: theme.colors.background.tertiary,
    borderColor: theme.colors.border.main,
    textColor: theme.colors.text.primary,
    shadow: theme.shadows.sm,
  },
  outline: {
    backgroundColor: 'transparent',
    borderColor: theme.colors.primary[800],
    textColor: theme.colors.primary[800],
    shadow: theme.shadows.none,
  },
  ghost: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    textColor: theme.colors.primary[800],
    shadow: theme.shadows.none,
  },
  accent: {
    backgroundColor: theme.colors.accent[500],
    borderColor: theme.colors.accent[500],
    textColor: theme.colors.text.primary,
    shadow: theme.shadows.accent,
  },
  destructive: {
    backgroundColor: theme.colors.error.main,
    borderColor: theme.colors.error.main,
    textColor: theme.colors.text.inverse,
    shadow: theme.shadows.none,
  },
};

const sizeStyles: Record<ButtonSize, any> = {
  sm: {
    height: theme.componentDefaults.button.heightSmall,
    paddingHorizontal: theme.componentDefaults.button.paddingHorizontalSmall,
    fontSize: theme.typography.styles.buttonSmall.fontSize,
    fontWeight: theme.typography.styles.buttonSmall.fontWeight,
    borderRadius: theme.borderRadius.md,
  },
  md: {
    height: theme.componentDefaults.button.height,
    paddingHorizontal: theme.componentDefaults.button.paddingHorizontal,
    fontSize: theme.typography.styles.button.fontSize,
    fontWeight: theme.typography.styles.button.fontWeight,
    borderRadius: theme.componentDefaults.button.borderRadius,
  },
  lg: {
    height: theme.componentDefaults.button.heightLarge,
    paddingHorizontal: theme.space['2xl'],
    fontSize: theme.typography.styles.button.fontSize,
    fontWeight: theme.typography.styles.button.fontWeight,
    borderRadius: theme.componentDefaults.button.borderRadius,
  },
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  style,
}: ButtonProps) {
  const v = variantStyles[variant];
  const s = sizeStyles[size];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.container,
        fullWidth && styles.fullWidth,
        {
          backgroundColor: pressed && !disabled ? (v.backgroundColor === 'transparent' ? 'transparent' : v.backgroundColor) : v.backgroundColor,
          borderColor: v.borderColor,
          borderWidth: variant === 'outline' ? 1.5 : 0,
          ...v.shadow,
          height: s.height,
          borderRadius: s.borderRadius,
          paddingHorizontal: s.paddingHorizontal,
          opacity: disabled || loading ? 0.6 : 1,
        },
        style,
      ]}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading }}
    >
      <View style={styles.content} pointerEvents="none">
        {loading ? (
          <View style={styles.spinner} />
        ) : (
          <>
            {leftIcon && <View style={styles.iconLeft}>{leftIcon}</View>}
            <Text style={[
              styles.text,
              { color: v.textColor, fontSize: s.fontSize, fontWeight: s.fontWeight },
            ]}>
              {title}
            </Text>
            {rightIcon && <View style={styles.iconRight}>{rightIcon}</View>}
          </>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space.sm,
  },
  fullWidth: {
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space.sm,
  },
  text: {
    textAlign: 'center',
  },
  iconLeft: {
    marginRight: theme.space.xs,
  },
  iconRight: {
    marginLeft: theme.space.xs,
  },
  spinner: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: 'transparent',
    borderTopColor: theme.colors.text.inverse,
    borderRadius: 10,
  },
});

export default Button;