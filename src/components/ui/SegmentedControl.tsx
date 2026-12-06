import { Pressable, Text, View, StyleSheet, type ViewStyle } from 'react-native';
import { theme } from '../../constants/theme';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  style?: ViewStyle;
  /** Fill the parent width (default). Use fixed when the control should hug its content. */
  fill?: boolean;
}

/**
 * Material-style segmented control. Selected segment is a solid pill in
 * primary; unselected segments are transparent with muted labels.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
  style,
  fill = true,
}: SegmentedControlProps<T>) {
  const height = size === 'sm' ? 36 : 44;

  return (
    <View
      style={[
        styles.container,
        { height, borderRadius: theme.borderRadius.md },
        !fill && styles.hugContent,
        style,
      ]}
      accessibilityRole="tablist"
    >
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            style={[
              styles.segment,
              {
                flex: 1,
                borderRadius: theme.borderRadius.md - 2,
              },
              isSelected && styles.segmentSelected,
            ]}
          >
            <Text
              style={[
                styles.label,
                {
                  fontSize: size === 'sm' ? 12 : 14,
                  color: isSelected ? theme.colors.text.inverse : theme.colors.text.secondary,
                  fontWeight: isSelected ? theme.typography.fontWeight.bold : theme.typography.fontWeight.medium,
                },
              ]}
              numberOfLines={1}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 2,
    padding: 4,
    backgroundColor: theme.colors.primary[100],
  },
  hugContent: {
    alignSelf: 'flex-start',
  },
  segment: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space.lg,
  },
  segmentSelected: {
    backgroundColor: theme.colors.primary[800],
    ...theme.shadows.primary,
  },
  label: {
    letterSpacing: 0.2,
  },
});

export default SegmentedControl;
