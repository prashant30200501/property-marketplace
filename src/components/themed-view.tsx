import { View, type ViewProps } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

type ThemeColor = string;

export type ThemedViewProps = ViewProps & {
  lightColor?: string;
  darkColor?: string;
  type?: ThemeColor;
};

export function ThemedView({ style, lightColor, darkColor, type, ...otherProps }: ThemedViewProps) {
  const theme = useTheme();

  return <View style={[{ backgroundColor: (theme as any)[type ?? 'background'] }, style]} {...otherProps} />;
}
