import { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../constants/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export type IconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

const sizeMap: Record<IconSize, number> = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 28,
  '2xl': 32,
};

interface IconProps {
  name: IconName;
  size?: IconSize;
  color?: string;
  style?: ComponentProps<typeof Ionicons>['style'];
}

/**
 * Icon wrapper over Ionicons — the single icon language for the app
 * (Material 3 style, outlined by default). Replace raw glyph/emoji text
 * with this everywhere.
 */
export function Icon({
  name,
  size = 'md',
  color = theme.colors.text.secondary,
  style,
}: IconProps) {
  return <Ionicons name={name} size={sizeMap[size]} color={color} style={style} />;
}

export default Icon;
