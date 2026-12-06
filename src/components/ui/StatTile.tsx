import { Text, View, StyleSheet, type ViewStyle } from 'react-native';
import { theme } from '../../constants/theme';
import { Icon, type IconName } from './Icon';

type StatTone = 'primary' | 'success' | 'warning' | 'error' | 'neutral';

interface StatTileProps {
  label: string;
  value: string | number;
  icon?: IconName;
  /** Soft tint for the icon chip; text stays in the theme's neutral scale. */
  tone?: StatTone;
  hint?: string;
  style?: ViewStyle;
}

const toneColors: Record<StatTone, { chipBg: string; chipFg: string }> = {
  primary: {
    chipBg: theme.colors.primary[50],
    chipFg: theme.colors.primary[600],
  },
  success: {
    chipBg: theme.colors.success.light,
    chipFg: theme.colors.success.main,
  },
  warning: {
    chipBg: theme.colors.warning.light,
    chipFg: theme.colors.warning.dark,
  },
  error: {
    chipBg: theme.colors.error.light,
    chipFg: theme.colors.error.main,
  },
  neutral: {
    chipBg: theme.colors.neutral[100],
    chipFg: theme.colors.text.secondary,
  },
};

/**
 * Compact metric tile for dashboards (broker / admin home screens).
 */
export function StatTile({
  label,
  value,
  icon,
  tone = 'primary',
  hint,
  style,
}: StatTileProps) {
  const t = toneColors[tone];

  return (
    <View
      style={[
        styles.tile,
        {
          borderRadius: theme.borderRadius.xl,
          borderWidth: 1,
          borderColor: theme.colors.border.light,
          ...theme.shadows.xs,
        },
        style,
      ]}
      accessibilityLabel={`${label}: ${value}`}
    >
      {icon ? (
        <View
          style={[
            styles.iconChip,
            { backgroundColor: t.chipBg, borderRadius: theme.borderRadius.lg },
          ]}
        >
          <Icon name={icon} size="md" color={t.chipFg} />
        </View>
      ) : null}
      <View style={styles.textColumn}>
        <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        {hint ? <Text style={styles.hint} numberOfLines={1}>{hint}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.md,
    padding: theme.space.lg,
    backgroundColor: theme.colors.background.secondary,
    flex: 1,
    minHeight: 84,
  },
  iconChip: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textColumn: {
    flex: 1,
    gap: 2,
  },
  value: {
    fontSize: theme.typography.fontSize['2xl'],
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.text.primary,
    letterSpacing: -0.5,
  },
  label: {
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.tertiary,
    textTransform: 'uppercase',
    letterSpacing: theme.typography.letterSpacing.wide,
  },
  hint: {
    fontSize: theme.typography.fontSize.xs,
    color: theme.colors.text.tertiary,
  },
});

export default StatTile;
