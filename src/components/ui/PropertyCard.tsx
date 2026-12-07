import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { theme } from '../../constants/theme';
import { Badge } from './Badge';
import { Icon, type IconName } from './Icon';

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

const propertyTypeIcons: Record<string, IconName> = {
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

/* A photo always carries a cover; when it is missing we fall back to a soft
   tinted panel with the property-type glyph so the card silhouette holds. */
function CoverImage({
  property,
  variant,
}: {
  property: PropertyData;
  variant: PropertyCardVariant;
}) {
  const { coverPhotoUrl } = property;
  const dims: Record<PropertyCardVariant, { width: any; height: number }> = {
    horizontal: { width: 116, height: 108 },
    vertical: { width: '100%', height: 210 },
    compact: { width: 84, height: 84 },
  };
  const d = dims[variant];

  if (coverPhotoUrl) {
    return (
      <Image
        source={{ uri: coverPhotoUrl }}
        style={[styles.cover, { width: d.width, height: d.height }]}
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
        { width: d.width, height: d.height },
      ]}
      accessibilityLabel="No photo available"
    >
      <Icon name={iconName} size="2xl" color={theme.colors.primary[300]} />
    </View>
  );
}

/* Semi-opaque tag that reads clearly over any photo. */
function PhotoPill({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.photoPill}>
      {children}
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
        color={saved ? theme.colors.error.main : theme.colors.text.inverse}
      />
    </Pressable>
  ) : null;

  const verifiedTag = verified ? (
    <PhotoPill>
      <View style={styles.verifiedInner}>
        <Icon name="checkmark-circle-outline" size="xs" color={theme.colors.text.inverse} />
        <Text style={styles.verifiedText}>Verified</Text>
      </View>
    </PhotoPill>
  ) : null;

  const listingPill = (
    <PhotoPill>
      <Text style={styles.pillLabel}>{listingType}</Text>
    </PhotoPill>
  );

  /* Shared body pieces reused by the variants. */
  const titleEl = (
    <Text style={styles.title} numberOfLines={2}>
      {title}
    </Text>
  );
  const locationRow = (
    <View style={styles.locationRow}>
      <Icon name="pin-outline" size="xs" color={theme.colors.text.tertiary} />
      <Text style={styles.location} numberOfLines={1}>
        {location}
      </Text>
    </View>
  );
  const statusBadge = <Badge variant={statusVariant} size="sm" dot />;

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.card,
        variant === 'horizontal' && styles.cardRow,
        variant === 'compact' && styles.cardRow,
        pressed && styles.pressed,
        style,
      ]}
    >
      {variant === 'horizontal' ? (
        <View style={styles.rowContent}>
          <View style={styles.imageBlock}>
            <View style={styles.roundedImage}>
              <CoverImage property={property} variant="horizontal" />
            </View>
            <View style={styles.imageTopRow}>
              {listingPill}
              {saveButton}
            </View>
          </View>

          <View style={styles.rowInfo}>
            <View style={styles.infoTop}>
              <Text style={styles.price} numberOfLines={1}>
                {price}
              </Text>
              <Text style={styles.typeTag}>
                {typeLabel}
              </Text>
            </View>
            {titleEl}
            {locationRow}
            <View style={styles.hairline} />
            <View style={styles.footerRow}>
              {statusBadge}
              <Text style={styles.footerMeta}>
                {listingType} · {typeLabel}
              </Text>
            </View>
          </View>
        </View>
      ) : variant === 'compact' ? (
        <View style={styles.rowContent}>
          <View style={styles.roundedCompact}>
            <CoverImage property={property} variant="compact" />
          </View>
          <View style={styles.compactInfo}>
            <Text style={styles.compactTitle} numberOfLines={1}>
              {title}
            </Text>
            <View style={styles.locationRow}>
              <Icon name="pin-outline" size="xs" color={theme.colors.text.tertiary} />
              <Text style={styles.compactLocation} numberOfLines={1}>
                {location}
              </Text>
            </View>
            <View style={styles.compactFooter}>
              <Text style={styles.compactPrice}>{price}</Text>
              {statusBadge}
            </View>
          </View>
        </View>
      ) : (
        <View>
          <View style={styles.imageBlock}>
            <CoverImage property={property} variant="vertical" />
            <View style={styles.imageTopRow}>
              {listingPill}
              {saveButton}
            </View>
            <View style={styles.imageBottomRow}>
              {verifiedTag}
            </View>
            <View style={styles.priceChip}>
              <Text style={styles.priceOnPhoto}>{price}</Text>
            </View>
          </View>

          <View style={styles.verticalInfo}>
            {titleEl}
            {locationRow}
            <View style={styles.hairline} />
            <View style={styles.footerRow}>
              {statusBadge}
              <View style={styles.metaRow}>
                <Icon name={typeIcon} size="xs" color={theme.colors.primary[500]} />
                <Text style={styles.metaText}>
                  {typeLabel} · {listingType}
                </Text>
              </View>
            </View>
            {details ? (
              <Text style={styles.details} numberOfLines={2}>
                {details}
              </Text>
            ) : null}
          </View>
        </View>
      )}
    </Pressable>
  );
}

const chipBg = 'rgba(17, 10, 46, 0.82)';
const pillBg = 'rgba(17, 10, 46, 0.55)';

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    borderRadius: theme.borderRadius['3xl'],
    backgroundColor: theme.colors.background.secondary,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    ...theme.shadows.sm,
  },
  cardRow: {
    marginBottom: 0,
  },
  pressed: {
    opacity: 0.94,
  },
  rowContent: {
    flexDirection: 'row',
  },
  imageBlock: {
    position: 'relative',
  },
  roundedImage: {
    borderRadius: theme.borderRadius['2xl'],
    overflow: 'hidden',
  },
  roundedCompact: {
    borderRadius: theme.borderRadius['2xl'],
    overflow: 'hidden',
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
  imageBottomRow: {
    position: 'absolute',
    bottom: theme.space.md,
    left: theme.space.md,
    right: theme.space.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  priceChip: {
    position: 'absolute',
    bottom: theme.space.md,
    right: theme.space.md,
    backgroundColor: chipBg,
    borderRadius: theme.borderRadius.pill,
    paddingHorizontal: theme.space.lg,
    paddingVertical: theme.space.sm,
  },
  priceOnPhoto: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: -0.3,
  },
  photoPill: {
    backgroundColor: pillBg,
    borderRadius: theme.borderRadius.pill,
    overflow: 'hidden',
  },
  pillLabel: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    paddingVertical: theme.space.xs,
    paddingHorizontal: theme.space.sm,
    letterSpacing: 0.3,
  },
  verifiedInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.xs,
    paddingHorizontal: theme.space.sm,
    paddingVertical: theme.space.xs,
  },
  verifiedText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
  },
  saveButton: {
    width: 36,
    height: 36,
    borderRadius: theme.borderRadius.full,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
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
  infoTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: theme.space.md,
  },
  price: {
    fontSize: theme.typography.fontSize.xl,
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.primary[900],
    letterSpacing: -0.4,
    flex: 1,
  },
  typeTag: {
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.tertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 3,
  },
  title: {
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
    letterSpacing: -0.2,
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
  hairline: {
    height: 1,
    backgroundColor: theme.colors.border.light,
    marginTop: theme.space.xs,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.space.md,
  },
  footerMeta: {
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.semibold,
    color: theme.colors.text.tertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.xs,
  },
  metaText: {
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.semibold,
    color: theme.colors.text.secondary,
  },
  details: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.sm,
    marginTop: theme.space.sm,
  },
  verticalInfo: {
    padding: theme.space.lg,
    paddingTop: theme.space.md,
    gap: theme.space.xs,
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
    color: theme.colors.primary[900],
    letterSpacing: -0.3,
  },
});

export default PropertyCard;
