import { Text, View, StyleSheet, type ViewStyle } from 'react-native';
import { theme } from '../../constants/theme';
import { Icon, type IconName } from './Icon';
import { Button, type ButtonVariant } from './Button';

interface EmptyStateProps {
  icon?: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionVariant?: ButtonVariant;
  /** Fill remaining space and center content vertically. */
  fill?: boolean;
  style?: ViewStyle;
}

/**
 * Consistent empty state: icon in a soft primary circle, title, muted
 * message, and optional action button.
 */
export function EmptyState({
  icon = 'folder-open-outline',
  title,
  message,
  actionLabel,
  onAction,
  actionVariant = 'primary',
  fill = false,
  style,
}: EmptyStateProps) {
  return (
    <View style={[styles.container, fill && styles.fill, style]}>
      <View style={styles.iconCircle}>
        <Icon name={icon} size="2xl" color={theme.colors.primary[600]} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <View style={styles.actionWrap}>
          <Button
            variant={actionVariant}
            size="sm"
            title={actionLabel}
            onPress={onAction}
          />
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
    backgroundColor: theme.colors.primary[100],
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

export default EmptyState;
