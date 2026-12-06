import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { theme } from '../../constants/theme';
import { Badge } from './Badge';
import { Card } from './Card';
import { Icon } from './Icon';

export type PropertyCardVariant = 'horizontal' | 'vertical' | 'compact';
export type PropertyCardSize = 'small' | 'medium' | 'large';

export interface PropertyData {
  id: string;
  title: string;
  location: string;
  price: string;
  /** e.g. "Buy" | "Rent" — rendered as a small type indicator. */
  type?: string;
  propertyType: 'residential' | 'commercial' | 'land';
  listingType: 'Buy' | 'Rent';
  status: 'available' | 'pending' | 'sold' | 'rented' | 'inactive';
  coverPhotoUrl?: string;
  /** @deprecated kept for backward compatibility; no longer rendered as an emoji. */
  emoji?: string;
  saved?: boolean;
  /** True when a verified-listing badge should be shown. */
  verified?: boolean;
  onSaveToggle?: (id: string, saved: boolean) => void;
  onPress?: () => void;
  details?: string;
}

const propertyTypeIcons: Record<string, import('./Icon').IconName> = {
  residential: 'home-outline',
  commercial: 'business-outline',
  land: 'construct-outline',
  flat: 'home-outline',
  'individual house': 'home-outline',
  pg: 'home-outline',
  office: 'briefcase-outline',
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

function CoverImage({
  property,
  variant,
}: {
  property: PropertyData;
  variant: PropertyCardVariant;
}) {
  const { coverPhotoUrl } = property;
  const dims: Record<PropertyCardVariant, { width: any; height: number; radius: number }> = {
    horizontal: { width: 124, height: 96, radius: theme.borderRadius.xl },
    vertical: { width: '100%', height: 190, radius: 0 },
    compact: { width: 80, height: 80, radius: theme.borderRadius.lg },
  };
  const d = dims[variant];

  if (coverPhotoUrl) {
    return (
      <Image
        source={{ uri: coverPhotoUrl }}
        style={[
          styles.cover,
          { width: d.width, height: d.height, borderRadius: d.radius },
        ]}
        contentFit="cover"
        transition={150}
      />
    );
  }

  const iconName = propertyTypeIcons[property.propertyType] ?? 'home-outline';
  return (
    <View
      style={[
        styles.cover,
        styles.coverPlaceholder,
        { width: d.width, height: d.height, borderRadius: d.radius },
      ]}
      accessibilityLabel="No photo available"
    >
      <Icon name={iconName} size="2xl" color={theme.colors.primary[300]} />
    </View>
  );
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
  const {
    id,
    title,
    location,
    price,
    type,
    propertyType,
    listingType,
    status,
    saved = false,
    verified = false,
    details,
  } = property;

  const typeLabel = propertyTypeLabels[propertyType] || type;
  const statusVariant = `status-${status}` as any;
  const typeIcon = propertyTypeIcons[propertyType] ?? 'home-outline';

  const handlePress = () => onPress?.();
  const handleSavePress = () => {
    onSaveToggle?.(id, !saved);
  };

  const saveButton = showSaveButton ? (
    <Pressable
      onPress={handleSavePress}
      style={({ pressed }) => [
        styles.saveButton,
        saved && styles.saveButtonActive,
        pressed && { opacity: 0.7 },
      ]}
      hitSlop={10}
      accessibilityLabel={saved ? 'Remove from saved' : 'Save property'}
      accessibilityRole="button"
    >
      <Icon
        name={saved ? 'heart' : 'heart-outline'}
        size="sm"
        color={saved ? theme.colors.error.main : theme.colors.text.secondary}
      />
    </Pressable>
  ) : null;

  const listingBadge = (
    <Badge variant="outline" size="sm">{listingType}</Badge>
  );

  return (
    <Card
      variant="default"
      padding="none"
      onPress={handlePress}
      style={[
        styles.card,
        variant === 'horizontal' && styles.cardRow,
        variant === 'compact' && styles.cardRow,
        style,
      ]}
    >
      {variant === 'horizontal' ? (
        <View style={styles.rowContent}>
          <View style={styles.imageBlock}>
            <CoverImage property={property} variant="horizontal" />
            <View style={styles.imageTopRow}>
              {listingBadge}
              {saveButton}
            </View>
            {verified ? (
              <View style={styles.verifiedTag}>
                <Icon name="checkmark-circle-outline" size="xs" color={theme.colors.primary[600]} />
                <Text style={styles.verifiedText}>Verified</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.rowInfo}>
            <View style={styles.infoHeader}>
              <View style={styles.priceRow}>
                <Text style={styles.price}>{price}</Text>
              </View>
              <Badge variant={statusVariant} size="sm" dot />
            </View>
            <Text style={styles.title} numberOfLines={2}>{title}</Text>
            <View style={styles.locationRow}>
              <Icon name="pin-outline" size="xs" color={theme.colors.text.tertiary} />
              <Text style={styles.location} numberOfLines={1}>{location}</Text>
            </View>
            <View style={styles.metaRow}>
              <Icon name={typeIcon} size="xs" color={theme.colors.primary[500]} />
              {typeLabel ? <Text style={styles.metaText}>{typeLabel}</Text> : null}
              <Text style={styles.metaDot}>·</Text>
              <Text style={styles.metaText}>{listingType}</Text>
            </View>
            {details ? (
              <Text style={styles.details} numberOfLines={2}>{details}</Text>
            ) : null}
          </View>
        </View>
      ) : variant === 'compact' ? (
        <View style={styles.rowContent}>
          <View style={styles.imageBlock}>
            <CoverImage property={property} variant="compact" />
          </View>
          <View style={styles.compactInfo}>
            <Text style={styles.compactTitle} numberOfLines={1}>{title}</Text>
            <View style={styles.locationRow}>
              <Icon name="pin-outline" size="xs" color={theme.colors.text.tertiary} />
              <Text style={styles.compactLocation} numberOfLines={1}>{location}</Text>
            </View>
            <View style={styles.compactFooter}>
              <Text style={styles.compactPrice}>{price}</Text>
              <Badge variant={statusVariant} size="sm" dot />
            </View>
          </View>
        </View>
      ) : (
        <View>
          <View style={styles.imageBlock}>
            <CoverImage property={property} variant="vertical" />
            <View style={styles.imageTopRow}>
              {listingBadge}
              {saveButton}
            </View>
            {verified ? (
              <View style={styles.verifiedTag}>
                <Icon name="checkmark-circle-outline" size="xs" color={theme.colors.primary[600]} />
                <Text style={styles.verifiedText}>Verified</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.verticalInfo}>
            <View style={styles.infoHeader}>
              <Text style={styles.price}>{price}</Text>
              <Badge variant={statusVariant} size="sm" dot />
            </View>
            <Text style={styles.title} numberOfLines={2}>{title}</Text>
            <View style={styles.locationRow}>
              <Icon name="pin-outline" size="xs" color={theme.colors.text.tertiary} />
              <Text style={styles.location} numberOfLines={1}>{location}</Text>
            </View>
            <View style={styles.metaRow}>
              <Icon name={typeIcon} size="xs" color={theme.colors.primary[500]} />
              {typeLabel ? <Text style={styles.metaText}>{typeLabel}</Text> : null}
              <Text style={styles.metaDot}>·</Text>
              <Text style={styles.metaText}>{listingType}</Text>
            </View>
            {details ? (
              <Text style={styles.details} numberOfLines={2}>{details}</Text>
            ) : null}
          </View>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    marginBottom: theme.space.lg,
    borderRadius: theme.borderRadius['2xl'],
  },
  cardRow: {
    marginBottom: 0,
  },
  rowContent: {
    flexDirection: 'row',
  },
  imageBlock: {
    position: 'relative',
  },
  cover: {
    backgroundColor: theme.colors.primary[50],
  },
  coverPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageTopRow: {
    position: 'absolute',
    top: theme.space.md,
    left: theme.space.md,
    right: theme.space.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  verifiedTag: {
    position: 'absolute',
    bottom: theme.space.md,
    left: theme.space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.xs,
    backgroundColor: theme.colors.background.secondary,
    paddingHorizontal: theme.space.sm,
    paddingVertical: theme.space.xs,
    borderRadius: theme.borderRadius.pill,
    ...theme.shadows.xs,
  },
  verifiedText: {
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.primary[600],
  },
  saveButton: {
    width: 34,
    height: 34,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.sm,
  },
  saveButtonActive: {
    backgroundColor: theme.colors.error.light,
  },
  rowInfo: {
    flex: 1,
    padding: theme.space.lg,
    justifyContent: 'space-between',
    gap: theme.space.sm,
  },
  infoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.space.md,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: theme.space.xs,
    flex: 1,
    minWidth: 0,
  },
  price: {
    fontSize: theme.typography.fontSize['2xl'],
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.primary[800],
    letterSpacing: -0.5,
  },
  title: {
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.xs,
  },
  location: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.xs,
  },
  metaText: {
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.secondary,
  },
  metaDot: {
    color: theme.colors.text.quaternary,
  },
  details: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.sm,
  },
  verticalInfo: {
    padding: theme.space.lg,
    gap: theme.space.sm,
  },
  compactInfo: {
    flex: 1,
    padding: theme.space.md,
    gap: theme.space.xs,
    justifyContent: 'space-between',
  },
  compactTitle: {
    fontSize: theme.typography.fontSize.base,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
  },
  compactLocation: {
    fontSize: theme.typography.fontSize.xs,
    color: theme.colors.text.tertiary,
    flex: 1,
  },
  compactFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  compactPrice: {
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.primary[800],
  },
});

export default PropertyCard;
