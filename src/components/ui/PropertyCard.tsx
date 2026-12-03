import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import { theme } from '../../constants/theme';
import { Badge } from './Badge';
import { Card } from './Card';

export type PropertyCardVariant = 'horizontal' | 'vertical' | 'compact';
export type PropertyCardSize = 'small' | 'medium' | 'large';

export interface PropertyData {
  id: string;
  title: string;
  location: string;
  price: string;
  type: string;
  propertyType: 'residential' | 'commercial' | 'land';
  listingType: 'Buy' | 'Rent';
  status: 'available' | 'pending' | 'sold' | 'rented' | 'inactive';
  coverPhotoUrl?: string;
  emoji?: string;
  saved?: boolean;
  onSaveToggle?: (id: string, saved: boolean) => void;
  onPress?: () => void;
  details?: string;
}

const propertyTypeEmoji: Record<string, string> = {
  residential: '🏡',
  commercial: '🏬',
  land: '🌳',
  flat: '🏠',
  'individual house': '🏘️',
  pg: '🏠',
  office: '🏢',
};

const propertyTypeLabels: Record<string, string> = {
  residential: 'Residential',
  commercial: 'Commercial',
  land: 'Land',
};

interface PropertyCardProps {
  property: PropertyData;
  variant?: PropertyCardVariant;
  size?: PropertyCardSize;
  showSaveButton?: boolean;
  onSaveToggle?: (id: string, saved: boolean) => void;
  onPress?: () => void;
  style?: any;
}

export function PropertyCard({
  property,
  variant = 'vertical',
  size = 'medium',
  showSaveButton = false,
  onSaveToggle,
  onPress,
  style,
}: PropertyCardProps) {
  const { id, title, location, price, type, propertyType, status, coverPhotoUrl, emoji, saved = false, details } = property;

  const typeEmoji = emoji || propertyTypeEmoji[type?.toLowerCase()] || propertyTypeEmoji[propertyType] || '🏠';
  const typeLabel = propertyTypeLabels[propertyType] || type;
  const statusVariant = `status-${status}` as any;

  type DimType = { width: import('react-native').DimensionValue; height: number; borderRadius: number };
  const _imageDimsMap: Record<string, DimType> = {
    horizontal: { width: 120, height: 90, borderRadius: theme.borderRadius.lg },
    vertical: { width: '100%', height: 180, borderRadius: theme.borderRadius['3xl'] },
    compact: { width: 80, height: 80, borderRadius: theme.borderRadius.lg },
  };
  const imageDimensions = _imageDimsMap[variant];

  const imageStyle = {
    ...imageDimensions,
    backgroundColor: theme.colors.primary[100],
  };

  const handlePress = () => onPress?.();
  const handleSavePress = (e: any) => {
    e.stopPropagation();
    onSaveToggle?.(id, !saved);
  };

  return (
    <Card
      variant="default"
      padding="none"
      onPress={handlePress}
      style={[
        styles.card,
        variant === 'horizontal' && styles.cardHorizontal,
        variant === 'compact' && styles.cardCompact,
        style,
      ]}
    >
      {variant === 'horizontal' ? (
        <View style={styles.horizontalContent}>
          <View style={styles.imageWrapper}>
            {coverPhotoUrl ? (
              <Image source={{ uri: coverPhotoUrl }} style={imageStyle} resizeMode="cover" />
            ) : (
              <View style={[imageStyle, styles.imagePlaceholder]}>
                <Text style={styles.emoji}>{typeEmoji}</Text>
              </View>
            )}
            <View style={styles.imageBadges}>
              <Badge variant="default" size="sm">{typeLabel}</Badge>
              <Badge variant={statusVariant} size="sm" dot />
            </View>
            {showSaveButton && (
              <Pressable onPress={handleSavePress} style={styles.saveButton} hitSlop={10}>
                <Text style={styles.saveIcon}>{saved ? '♥' : '♡'}</Text>
              </Pressable>
            )}
          </View>

          <View style={styles.horizontalInfo}>
            <View style={styles.horizontalHeader}>
              <Text style={styles.price}>{price}</Text>
              <Badge variant={statusVariant} size="sm" dot />
            </View>
            <Text style={styles.title} numberOfLines={2}>{title}</Text>
            <Text style={styles.location}>📍 {location}</Text>
            {details && <Text style={styles.details} numberOfLines={2}>{details}</Text>}
            <View style={styles.horizontalFooter}>
              <Text style={styles.viewDetails}>View details →</Text>
            </View>
          </View>
        </View>
      ) : variant === 'compact' ? (
        <View style={styles.compactContent}>
          <View style={styles.imageWrapper}>
            {coverPhotoUrl ? (
              <Image source={{ uri: coverPhotoUrl }} style={imageStyle} resizeMode="cover" />
            ) : (
              <View style={[imageStyle, styles.imagePlaceholder]}>
                <Text style={styles.emoji}>{typeEmoji}</Text>
              </View>
            )}
            <View style={styles.compactBadges}>
              <Badge variant="default" size="sm">{typeLabel}</Badge>
            </View>
          </View>
          <View style={styles.compactInfo}>
            <Text style={styles.compactTitle} numberOfLines={1}>{title}</Text>
            <Text style={styles.compactLocation} numberOfLines={1}>📍 {location}</Text>
            <View style={styles.compactFooter}>
              <Text style={styles.compactPrice}>{price}</Text>
              <Badge variant={statusVariant} size="sm" dot />
            </View>
          </View>
        </View>
      ) : (
        <>
          <View style={styles.imageWrapper}>
            {coverPhotoUrl ? (
              <Image source={{ uri: coverPhotoUrl }} style={imageStyle} resizeMode="cover" />
            ) : (
              <View style={[imageStyle, styles.imagePlaceholder]}>
                <Text style={styles.emojiLarge}>{typeEmoji}</Text>
              </View>
            )}
            <View style={styles.imageBadges}>
              <Badge variant="default" size="md">{typeLabel}</Badge>
              <Badge variant={statusVariant} size="md" dot />
            </View>
            {showSaveButton && (
              <Pressable onPress={handleSavePress} style={styles.saveButton} hitSlop={10}>
                <Text style={styles.saveIcon}>{saved ? '♥' : '♡'}</Text>
              </Pressable>
            )}
          </View>
          <View style={styles.verticalInfo}>
            <View style={styles.verticalHeader}>
              <Text style={styles.price}>{price}</Text>
              <Badge variant={statusVariant} size="sm" dot />
            </View>
            <Text style={styles.title} numberOfLines={2}>{title}</Text>
            <Text style={styles.location}>📍 {location}</Text>
            {details && <Text style={styles.details} numberOfLines={2}>{details}</Text>}
            <View style={styles.verticalFooter}>
              <Text style={styles.viewDetails}>View details →</Text>
            </View>
          </View>
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    marginBottom: theme.space.lg,
  },
  cardHorizontal: {
    flexDirection: 'row',
  },
  cardCompact: {
    flexDirection: 'row',
  },
  horizontalContent: {
    flexDirection: 'row',
  },
  compactContent: {
    flexDirection: 'row',
  },
  imageWrapper: {
    position: 'relative',
    backgroundColor: theme.colors.primary[100],
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 36,
  },
  emojiLarge: {
    fontSize: 64,
  },
  imageBadges: {
    position: 'absolute',
    top: theme.space.md,
    left: theme.space.md,
    flexDirection: 'column',
    gap: theme.space.xs,
  },
  compactBadges: {
    position: 'absolute',
    top: theme.space.sm,
    left: theme.space.sm,
  },
  saveButton: {
    position: 'absolute',
    top: theme.space.md,
    right: theme.space.md,
    width: 32,
    height: 32,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.sm,
  },
  saveIcon: {
    fontSize: 18,
    color: theme.colors.text.secondary,
  },
  horizontalInfo: {
    flex: 1,
    padding: theme.space.lg,
    justifyContent: 'space-between',
  },
  compactInfo: {
    flex: 1,
    padding: theme.space.md,
    justifyContent: 'space-between',
  },
  verticalInfo: {
    padding: theme.space.lg,
    gap: theme.space.sm,
  },
  horizontalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.space.xs,
  },
  verticalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.space.xs,
  },
  price: {
    fontSize: theme.typography.fontSize['2xl'],
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.primary[800],
  },
  title: {
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
    marginTop: theme.space.xs,
    marginBottom: theme.space.xs,
  },
  compactTitle: {
    fontSize: theme.typography.fontSize.base,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
    marginBottom: theme.space.xs,
  },
  location: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
  },
  compactLocation: {
    fontSize: theme.typography.fontSize.xs,
    color: theme.colors.text.tertiary,
    marginBottom: theme.space.sm,
  },
  details: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.secondary,
    marginTop: theme.space.sm,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.sm,
  },
  horizontalFooter: {
    marginTop: theme.space.md,
    paddingTop: theme.space.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.light,
  },
  compactFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: theme.space.sm,
  },
  verticalFooter: {
    marginTop: theme.space.sm,
    paddingTop: theme.space.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.light,
  },
  viewDetails: {
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.semibold,
    color: theme.colors.primary[600],
  },
  compactPrice: {
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.primary[800],
  },
});

export default PropertyCard;