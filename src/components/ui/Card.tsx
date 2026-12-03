import { View, Pressable, StyleSheet } from 'react-native';
import { theme } from '../../constants/theme';

export type CardVariant = 'default' | 'outlined' | 'elevated' | 'filled';

interface CardProps {
  children: React.ReactNode;
  variant?: CardVariant;
  padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  onPress?: () => void;
  style?: any;
  testID?: string;
}

const variantStyles: Record<CardVariant, any> = {
  default: {
    backgroundColor: theme.colors.background.secondary,
    borderWidth: theme.componentDefaults.card.borderWidth,
    borderColor: theme.colors.border.main,
    ...theme.shadows.sm,
  },
  outlined: {
    backgroundColor: theme.colors.background.secondary,
    borderWidth: 1.5,
    borderColor: theme.colors.border.main,
    ...theme.shadows.none,
  },
  elevated: {
    backgroundColor: theme.colors.background.secondary,
    borderWidth: 0,
    ...theme.shadows.md,
  },
  filled: {
    backgroundColor: theme.colors.background.tertiary,
    borderWidth: 0,
    ...theme.shadows.none,
  },
};

const paddingStyles = {
  none: 0,
  sm: theme.space.md,
  md: theme.componentDefaults.card.padding,
  lg: theme.space['2xl'],
  xl: theme.space['3xl'],
};

export function Card({
  children,
  variant = 'default',
  padding = 'md',
  onPress,
  style,
  testID,
}: CardProps) {
  const Component = onPress ? Pressable : View;

  return (
    <Component
      onPress={onPress}
      style={[
        styles.container,
        {
          borderRadius: theme.componentDefaults.card.borderRadius,
          padding: paddingStyles[padding],
          ...variantStyles[variant],
        },
        style,
      ]}
      testID={testID}
      accessibilityRole={onPress ? 'button' : undefined}
    >
      {children}
    </Component>
  );
}

// Card sub-components for consistent composition
export function CardHeader({ children, style }: { children: React.ReactNode; style?: any }) {
  return <View style={[styles.header, style]}>{children}</View>;
}

export function CardContent({ children, style }: { children: React.ReactNode; style?: any }) {
  return <View style={[styles.content, style]}>{children}</View>;
}

export function CardFooter({ children, style }: { children: React.ReactNode; style?: any }) {
  return <View style={[styles.footer, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  container: {},
  header: {
    marginBottom: theme.space.md,
  },
  content: {},
  footer: {
    marginTop: theme.space.md,
    paddingTop: theme.space.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.light,
  },
});

export default Card;