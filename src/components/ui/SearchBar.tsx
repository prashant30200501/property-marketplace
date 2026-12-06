import { Pressable, Text, TextInput, View, StyleSheet, type ViewStyle } from 'react-native';
import { theme } from '../../constants/theme';
import { Icon, type IconName } from './Icon';

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onClear?: () => void;
  /** When provided, the whole bar is pressable (jumps to a search screen). */
  onPress?: () => void;
  /** When true the bar is non-interactive and shows no clear affordance. */
  readOnly?: boolean;
  size?: 'md' | 'lg';
  leftIcon?: IconName;
  style?: ViewStyle;
  testID?: string;
}

/**
 * Premium search field with leading icon, optional clear action and
 * generous 52–60pt touch height.
 */
export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search',
  onClear,
  onPress,
  readOnly = false,
  size = 'lg',
  leftIcon = 'search-outline',
  style,
  testID,
}: SearchBarProps) {
  const height = size === 'lg' ? 56 : 48;

  const inner = (
    <View
      style={[
        styles.container,
        {
          height,
          borderRadius: theme.borderRadius.xl,
        },
        readOnly && styles.containerReadOnly,
        style,
      ]}
      testID={testID}
    >
      <Icon name={leftIcon} size={size === 'lg' ? 'lg' : 'md'} color={theme.colors.text.tertiary} />
      {readOnly ? (
        <Text style={[styles.placeholder, { fontSize: size === 'lg' ? 16 : 14 }]} numberOfLines={1}>
          {placeholder}
        </Text>
      ) : (
        <TextInput
          style={[styles.input, { fontSize: size === 'lg' ? 16 : 14 }]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.text.tertiary}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
        />
      )}
      {!readOnly && onClear && value.length > 0 && (
        <Pressable onPress={onClear} hitSlop={12} style={styles.clearButton} accessibilityLabel="Clear search">
          <Icon name="close-circle" size="sm" color={theme.colors.text.tertiary} />
        </Pressable>
      )}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={placeholder}
        style={({ pressed }) => [pressed && styles.pressed]}
      >
        {inner}
      </Pressable>
    );
  }

  return inner;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.sm,
    paddingHorizontal: theme.space.lg,
    backgroundColor: theme.colors.background.secondary,
    borderWidth: 1,
    borderColor: theme.colors.border.main,
    ...theme.shadows.xs,
  },
  containerReadOnly: {
    backgroundColor: theme.colors.background.tertiary,
    borderColor: theme.colors.border.light,
  },
  input: {
    flex: 1,
    color: theme.colors.text.primary,
    fontWeight: theme.typography.fontWeight.medium,
    paddingVertical: 0,
  },
  placeholder: {
    flex: 1,
    color: theme.colors.text.tertiary,
    fontWeight: theme.typography.fontWeight.medium,
  },
  clearButton: {
    padding: 2,
  },
  pressed: {
    opacity: 0.7,
  },
});

export default SearchBar;
