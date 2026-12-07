import {
  Pressable,
  ScrollView,
  Text,
  View,
  StyleSheet,
  type ViewStyle,
  type DimensionValue,
} from 'react-native';
import { theme } from '../../constants/theme';
import { Icon, type IconName } from './Icon';

export interface CategoryOption {
  value: string;
  label: string;
  icon?: IconName;
}

interface CategorySelectorProps {
  options: CategoryOption[];
  value: string;
  onChange: (value: string) => void;
  /** Render as a vertical icon-tile grid (home discovery) instead of scrollable chips. */
  variant?: 'chips' | 'grid';
  gridColumns?: number;
  style?: ViewStyle;
  testID?: string;
}

/**
 * Filter selector for property types / discovery categories.
 *
 * - `chips`: horizontally scrollable pill chips (search results, filters).
 * - `grid`: a grid of icon tiles with labels (home discovery).
 */
export function CategorySelector({
  options,
  value,
  onChange,
  variant = 'chips',
  gridColumns = 3,
  style,
  testID,
}: CategorySelectorProps) {
  const columns = Math.max(1, Math.floor(gridColumns));
  const tileWidth: DimensionValue = `${100 / columns - 2}%`;

  if (variant === 'grid') {
    return (
      <View style={[styles.grid, { gap: theme.space.md }, style]} testID={testID}>
        {options.map((option) => {
          const isSelected = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onChange(option.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
            >
              <View
                style={[
                  styles.tile,
                  { width: tileWidth,
                    backgroundColor: isSelected
                      ? theme.colors.primary[800]
                      : theme.colors.background.secondary,
                    ...theme.shadows.xs,
                  },
                ]}
              >
                <View
                  style={[
                    styles.tileIcon,
                    {
                      backgroundColor: isSelected ? theme.colors.primary[700] : theme.colors.primary[50],
                    },
                  ]}
                >
                  {option.icon ? (
                    <Icon
                      name={option.icon}
                      size="lg"
                      color={isSelected ? theme.colors.text.inverse : theme.colors.primary[700]}
                    />
                  ) : null}
                </View>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.tileLabel,
                    {
                      color: isSelected
                        ? theme.colors.text.inverse
                        : theme.colors.text.primary,
                    },
                  ]}
                >
                  {option.label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    );
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.chipRow, style]}
      testID={testID}
    >
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
          >
            <View
              style={[
                styles.chip,
                {
                  backgroundColor: isSelected
                    ? theme.colors.primary[800]
                    : theme.colors.background.secondary,
                  borderColor: isSelected
                    ? theme.colors.primary[800]
                    : theme.colors.border.main,
                  ...theme.shadows.xs,
                },
              ]}
            >
              {option.icon ? (
                <Icon
                  name={option.icon}
                  size="sm"
                  color={isSelected ? theme.colors.text.inverse : theme.colors.text.secondary}
                />
              ) : null}
              <Text
                numberOfLines={1}
                style={[
                  styles.chipLabel,
                  {
                    color: isSelected
                      ? theme.colors.text.inverse
                      : theme.colors.text.secondary,
                  },
                ]}
              >
                {option.label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chipRow: {
    gap: theme.space.sm,
    paddingVertical: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.xs,
    borderRadius: theme.borderRadius.pill,
    paddingHorizontal: theme.space.lg,
    paddingVertical: theme.space.sm,
    borderWidth: 1,
  },
  chipLabel: {
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 0.2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  tile: {
    borderRadius: theme.borderRadius.xl,
    borderWidth: 1,
    borderColor: 'transparent',
    padding: theme.space.md,
    alignItems: 'center',
    gap: theme.space.sm,
  },
  tileIcon: {
    width: 44,
    height: 44,
    borderRadius: theme.borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: {
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 0.2,
  },
});

export default CategorySelector;
