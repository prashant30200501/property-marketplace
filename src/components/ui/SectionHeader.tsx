import { Pressable, Text, View, StyleSheet, type ViewStyle } from 'react-native';
import { theme } from '../../constants/theme';
import { Icon, type IconName } from './Icon';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  /** Trailing action, e.g. "View all". */
  actionLabel?: string;
  onAction?: () => void;
  style?: ViewStyle;
  leftIcon?: IconName;
}

/**
 * Section heading with an optional trailing link action.
 */
export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onAction,
  style,
  leftIcon,
}: SectionHeaderProps) {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.titles}>
        {leftIcon ? (
          <Icon name={leftIcon} size="md" color={theme.colors.primary[600]} />
        ) : null}
        <View style={styles.titleColumn}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
        </View>
      </View>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={10} accessibilityRole="button">
          <Text style={styles.action}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.space.md,
    gap: theme.space.md,
  },
  titles: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.sm,
    flex: 1,
  },
  titleColumn: {
    gap: 2,
  },
  title: {
    fontSize: theme.typography.fontSize.xl,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.medium,
    color: theme.colors.text.tertiary,
  },
  action: {
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.link,
    flexShrink: 0,
  },
});

export default SectionHeader;
