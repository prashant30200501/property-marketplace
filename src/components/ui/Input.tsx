import { TextInput, Text, View, Pressable, StyleSheet } from 'react-native';
import { theme } from '../../constants/theme';

export type InputType = 'text' | 'email' | 'password' | 'number' | 'phone' | 'multiline';
export type InputSize = 'sm' | 'md' | 'lg';

interface InputProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  type?: InputType;
  size?: InputSize;
  error?: string;
  helperText?: string;
  disabled?: boolean;
  required?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  onRightIconPress?: () => void;
  secureTextEntry?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad' | 'decimal-pad';
  maxLength?: number;
  multiline?: boolean;
  numberOfLines?: number;
  style?: any;
  inputStyle?: any;
}

export function Input({
  label,
  placeholder,
  value,
  onChangeText,
  type = 'text',
  size = 'md',
  error,
  helperText,
  disabled = false,
  required = false,
  leftIcon,
  rightIcon,
  onRightIconPress,
  secureTextEntry = false,
  autoCapitalize = 'sentences',
  keyboardType,
  maxLength,
  multiline = false,
  numberOfLines,
  style,
  inputStyle,
}: InputProps) {
  const isError = !!error;
  const borderColor = isError
    ? theme.colors.border.error
    : disabled
    ? theme.colors.border.light
    : theme.colors.border.main;

  const inputHeight = {
    sm: theme.componentDefaults.input.heightSmall,
    md: theme.componentDefaults.input.height,
    lg: theme.componentDefaults.input.height + 8,
  }[size];

  const paddingHorizontal = theme.componentDefaults.input.paddingHorizontal;
  const paddingVertical = theme.componentDefaults.input.paddingVertical;

  const getKeyboardType = () => {
    if (keyboardType) return keyboardType;
    switch (type) {
      case 'email':
        return 'email-address';
      case 'number':
        return 'numeric';
      case 'phone':
        return 'phone-pad';
      default:
        return 'default';
    }
  };

  return (
    <View style={[styles.container, style]}>
      {label && (
        <View style={styles.labelRow}>
          <Text style={[
            styles.label,
            { color: isError ? theme.colors.text.error : theme.colors.text.primary },
          ]}>
            {label} {required && <Text style={styles.required}>*</Text>}
          </Text>
        </View>
      )}

      <View
        style={[
          styles.inputWrapper,
          {
            borderColor,
            borderRadius: theme.componentDefaults.input.borderRadius,
            backgroundColor: disabled ? theme.colors.neutral[100] : theme.colors.background.secondary,
            minHeight: multiline ? undefined : inputHeight,
          },
        ]}
      >
        {leftIcon && (
          <View style={styles.iconLeft}>
            {leftIcon}
          </View>
        )}

        <TextInput
          style={[
            styles.input,
            {
              paddingHorizontal: leftIcon ? theme.space.sm : paddingHorizontal,
              paddingVertical: multiline ? paddingVertical : 0,
              minHeight: multiline ? inputHeight * (numberOfLines || 3) : inputHeight,
              flex: 1,
              color: theme.colors.text.primary,
              fontSize: theme.typography.fontSize.base,
            },
            multiline && styles.inputMultiline,
            inputStyle,
          ]}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.text.tertiary}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry}
          autoCapitalize={autoCapitalize}
          keyboardType={getKeyboardType()}
          maxLength={maxLength}
          multiline={multiline}
          numberOfLines={numberOfLines}
          disabled={disabled}
          editable={!disabled}
          textAlignVertical={multiline ? 'top' : 'center'}
        />

        {rightIcon && (
          <Pressable
            onPress={onRightIconPress}
            hitSlop={10}
            style={styles.iconRight}
            accessibilityLabel={secureTextEntry ? 'Show password' : 'Hide password'}
          >
            {rightIcon}
          </Pressable>
        )}
      </View>

      {(error || helperText) && (
        <Text style={[
          styles.helperText,
          { color: error ? theme.colors.text.error : theme.colors.text.tertiary },
        ]}>
          {error || helperText}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: theme.space.xs,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.semibold,
    letterSpacing: 0.5,
  },
  required: {
    color: theme.colors.error.main,
    fontWeight: theme.typography.fontWeight.bold,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: theme.space.md,
  },
  input: {
    flex: 1,
    fontSize: theme.typography.fontSize.base,
  },
  inputMultiline: {
    paddingTop: theme.space.md,
    paddingBottom: theme.space.md,
  },
  iconLeft: {
    marginRight: theme.space.sm,
  },
  iconRight: {
    marginLeft: theme.space.sm,
    padding: theme.space.xs,
  },
  helperText: {
    fontSize: theme.typography.fontSize.xs,
    lineHeight: theme.typography.lineHeight.normal * theme.typography.fontSize.xs,
  },
});

export default Input;