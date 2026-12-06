import { Text, View, StyleSheet, type ViewStyle } from 'react-native';
import { theme } from '../../constants/theme';
import { Icon } from './Icon';
import { Button, type ButtonVariant } from './Button';

interface ErrorStateProps {
  title?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionVariant?: ButtonVariant;
  /** Fill remaining space and center content vertically. */
  fill?: boolean;
  style?: ViewStyle;
  /** Optional custom icon name (defaults to "warning"). */
  icon?: Parameters<typeof Icon>[0]["name"];
}

/**
 * Consistent error state with a retry affordance.
 */
export function ErrorState({
  title = 'Something went wrong',
  message = 'We could not load this content. Please try again.',
  actionLabel = 'Try again',
  onAction,
  actionVariant = 'secondary',
  fill = false,
  style,
  icon = 'warning',
}: ErrorStateProps) {
  return (
    <View style={[styles.container, fill && styles.fill, style]}>
      <View style={styles.iconCircle}>
        <Icon name={icon} size="2xl" color={theme.colors.error.main} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <View style={styles.actionWrap}>
          <Button variant={actionVariant} size="sm" title={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: theme.space['3xl'],
    paddingHorizontal: theme.space.xl,
  },
  fill: {
    flex: 1,
    justifyContent: 'center',
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.error.light,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.space.lg,
  },
  title: {
    fontSize: theme.typography.fontSize.xl,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
    textAlign: 'center',
  },
  message: {
    marginTop: theme.space.xs,
    fontSize: theme.typography.fontSize.base,
    color: theme.colors.text.tertiary,
    textAlign: 'center',
    lineHeight: theme.typography.lineHeight.relaxed * 14,
    maxWidth: 280,
  },
  actionWrap: {
    marginTop: theme.space.xl,
  },
});

export default ErrorState;
