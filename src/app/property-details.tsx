import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  Dimensions,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Image } from "expo-image";

import { getProperties, getPropertyPhotos } from "../services/api";
import { theme } from "../constants/theme";
import { Badge, Button, ErrorState, Icon, PropertyCardSkeleton } from "../components/ui";

type Property = {
  id: string;
  title: string;
  description?: string | null;
  property_type: string;
  price: number | string;
  address: string;
  pincode: string;
  status: string;
  created_at: string;
};

function formatPrice(price: number | string): string {
  const amount = Number(price);

  if (!Number.isFinite(amount)) {
    return "Price on request";
  }

  return `₹${amount.toLocaleString("en-IN")}`;
}

function getPropertyTypeLabel(propertyType: string): string {
  switch (propertyType.toLowerCase()) {
    case "residential":
      return "Residential Property";
    case "commercial":
      return "Commercial Property";
    case "land":
      return "Land";
    default:
      return propertyType;
  }
}

function getPropertyTypeIcon(propertyType: string): "home-outline" | "business-outline" | "construct-outline" {
  switch (propertyType.toLowerCase()) {
    case "commercial":
      return "business-outline";
    case "land":
      return "construct-outline";
    default:
      return "home-outline";
  }
}

export default function PropertyDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();

  const id = Array.isArray(params.id) ? params.id[0] : params.id;

  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [galleryVisible, setGalleryVisible] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const screenWidth = Dimensions.get("window").width;
  const screenHeight = Dimensions.get("window").height;

  const openGallery = (index: number) => {
    setActivePhotoIndex(index);
    setGalleryVisible(true);
  };

  const loadProperty = useCallback(async () => {
    if (!id) {
      await Promise.resolve();
      setProperty(null);
      setError("No property was selected. Please return to the listings.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = (await getProperties()) as Property[];

      const selectedProperty = data.find(
        (item) => String(item.id) === String(id)
      );

      if (!selectedProperty) {
        setProperty(null);
        setError("");
      } else {
        setProperty(selectedProperty);
        try {
          const photos = await getPropertyPhotos(String(selectedProperty.id));
          setPhotoUrls(photos.map((photo) => photo.imageUrl));
        } catch {
          setPhotoUrls([]);
        }
      }
    } catch (err) {
      setProperty(null);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load property details. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void loadProperty();
    }, [loadProperty])
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <View style={styles.loadingList}>
          <PropertyCardSkeleton variant="vertical" />
        </View>
      </View>
    );
  }

  if (error || !property) {
    return (
      <View style={styles.centerContainer}>
        <ErrorState
          icon="home-outline"
          title={error ? "Unable to load property" : "Property not found"}
          message={
            error ||
            "This property may no longer be available or may not appear in the current listings."
          }
          actionLabel={error ? "Try again" : undefined}
          onAction={error ? loadProperty : undefined}
        />
        <Button
          title="Go back to properties"
          variant="outline"
          leftIcon={<Icon name="arrow-back" size="sm" color={theme.colors.primary[800]} />}
          onPress={() => router.back()}
        />
      </View>
    );
  }

  const price = formatPrice(property.price);
  const propertyType = getPropertyTypeLabel(property.property_type);
  const typeIcon = getPropertyTypeIcon(property.property_type);

  return (
    <>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <Pressable
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
            onPress={() => router.back()}
            accessibilityLabel="Go back to properties"
            hitSlop={8}
          >
            <Icon name="arrow-back" size="md" color={theme.colors.text.primary} />
          </Pressable>
          <View style={styles.topSpacer} />
        </View>

        {/* Hero image */}
        <View style={styles.hero}>
          {photoUrls[0] ? (
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => openGallery(0)}
              accessibilityRole="button"
              accessibilityLabel="Open property photo gallery"
              hitSlop={0}
            >
              <Image
                source={{ uri: photoUrls[0] }}
                style={styles.heroImage}
                contentFit="cover"
                transition={150}
              />
            </Pressable>
          ) : (
            <View style={styles.heroFallback}>
              <Icon name={typeIcon} size="2xl" color={theme.colors.primary[300]} />
            </View>
          )}

          <View style={styles.heroTopRow}>
            <View style={styles.heroPill}>
              <Text style={styles.heroPillText}>{propertyType}</Text>
            </View>
            <View style={styles.heroPill}>
              <Icon name="camera-outline" size="xs" color={theme.colors.text.inverse} />
              <Text style={styles.heroPillText}>
                {photoUrls.length > 0 ? photoUrls.length : "Photos"}
              </Text>
            </View>
          </View>

          <View style={styles.priceChip}>
            <Text style={styles.priceOnPhoto}>{price}</Text>
          </View>
        </View>

        {/* Photo strip */}
        {photoUrls.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.photoStrip}
            contentContainerStyle={styles.photoStripContent}
          >
            {photoUrls.slice(1).map((uri, index) => (
              <Pressable
                key={`${uri}-${index}`}
                style={({ pressed }) => [styles.galleryPhoto, pressed && { opacity: 0.8 }]}
                onPress={() => openGallery(index + 1)}
                accessibilityRole="button"
                accessibilityLabel={`Open property photo ${index + 2}`}
              >
                <Image
                  source={{ uri }}
                  style={styles.galleryPhotoImage}
                  contentFit="cover"
                />
              </Pressable>
            ))}
          </ScrollView>
        ) : null}

        {/* Details */}
        <View style={styles.detailsCard}>
          <View style={styles.detailsHeader}>
            <Text style={styles.title}>{property.title}</Text>
            <View style={styles.locationRow}>
              <Icon name="pin-outline" size="sm" color={theme.colors.text.tertiary} />
              <Text style={styles.location}>{property.address}</Text>
            </View>
          </View>

          <View style={styles.factsGrid}>
            <View style={styles.factItem}>
              <Icon name={typeIcon} size="md" color={theme.colors.primary[700]} />
              <Text style={styles.factValue}>{propertyType}</Text>
              <Text style={styles.factLabel}>Type</Text>
            </View>
            <View style={styles.factDivider} />
            <View style={styles.factItem}>
              <Icon name="construct-outline" size="md" color={theme.colors.text.tertiary} />
              <Text style={styles.factValue}>{property.pincode}</Text>
              <Text style={styles.factLabel}>PIN code</Text>
            </View>
            <View style={styles.factDivider} />
            <View style={styles.factItem}>
              <Badge
                variant={property.status === "available" ? "status-available" : "status-pending"}
                size="sm"
                dot
              >
                {property.status === "available" ? "Available" : property.status}
              </Badge>
              <Text style={styles.factLabel}>Status</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>About this property</Text>
          <Text style={styles.description}>
            {property.description?.trim() ||
              "The broker has not added a description for this property yet."}
          </Text>

          <View style={styles.actions}>
            <Button
              title="Enquire Now"
              variant="primary"
              size="lg"
              fullWidth
              leftIcon={
                <Icon
                  name="chatbox-ellipses-outline"
                  size="sm"
                  color={theme.colors.text.inverse}
                />
              }
              onPress={() =>
                router.push({
                  pathname: "/enquiry-confirmation",
                  params: {
                    propertyId: String(property.id),
                    title: property.title,
                    location: property.address,
                    price,
                  },
                })
              }
            />
          </View>

          <Text style={styles.disclaimer}>
            Property information is provided by the listing broker.
          </Text>
        </View>
      </ScrollView>

      {/* Full-screen gallery */}
      <Modal
        visible={galleryVisible}
        animationType="fade"
        transparent={false}
        presentationStyle="fullScreen"
        statusBarTranslucent
        onRequestClose={() => setGalleryVisible(false)}
      >
        <View style={styles.galleryModal}>
          <FlatList
            key={activePhotoIndex}
            data={photoUrls}
            horizontal
            pagingEnabled
            initialScrollIndex={activePhotoIndex}
            getItemLayout={(_, index) => ({
              length: screenWidth,
              offset: screenWidth * index,
              index,
            })}
            keyExtractor={(uri, index) => `${uri}-${index}`}
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(event) => {
              const nextIndex = Math.round(
                event.nativeEvent.contentOffset.x / screenWidth
              );
              setActivePhotoIndex(nextIndex);
            }}
            renderItem={({ item }) => (
              <View style={{ width: screenWidth, height: screenHeight }}>
                <Image
                  source={{ uri: item }}
                  style={styles.fullScreenPhoto}
                  contentFit="contain"
                />
              </View>
            )}
          />

          <Pressable
            style={styles.galleryCloseButton}
            onPress={() => setGalleryVisible(false)}
            accessibilityRole="button"
            accessibilityLabel="Close photo gallery"
          >
            <Icon name="close" size="md" color={theme.colors.text.inverse} />
          </Pressable>

          <View style={styles.photoCounter}>
            <Text style={styles.photoCounterText}>
              {activePhotoIndex + 1} / {photoUrls.length}
            </Text>
          </View>
        </View>
      </Modal>
    </>
  );
}

const chipBg = "rgba(17, 10, 46, 0.82)";
const pillBg = "rgba(17, 10, 46, 0.55)";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },
  content: {
    padding: theme.space.xl,
    paddingBottom: theme.space["3xl"],
  },
  centerContainer: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
    alignItems: "center",
    justifyContent: "center",
    padding: theme.space.xl,
    gap: theme.space.lg,
  },
  loadingList: {
    alignSelf: "stretch",
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: theme.space.md,
  },
  topSpacer: {
    width: 40,
    height: 40,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: theme.colors.background.secondary,
    borderWidth: 1,
    borderColor: theme.colors.border.main,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.7,
  },
  hero: {
    height: 260,
    borderRadius: theme.borderRadius["2xl"],
    overflow: "hidden",
    backgroundColor: theme.colors.primary[50],
    position: "relative",
    marginBottom: theme.space.md,
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  heroFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  heroTopRow: {
    position: "absolute",
    top: theme.space.md,
    left: theme.space.md,
    right: theme.space.md,
    flexDirection: "row",
    justifyContent: "flex-start",
    alignItems: "center",
    gap: theme.space.sm,
  },
  heroPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.xs,
    backgroundColor: pillBg,
    borderRadius: theme.borderRadius.pill,
    paddingHorizontal: theme.space.md,
    paddingVertical: theme.space.xs + 2,
    overflow: "hidden",
  },
  heroPillText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 0.3,
  },
  priceChip: {
    position: "absolute",
    bottom: theme.space.md,
    left: theme.space.md,
    backgroundColor: chipBg,
    borderRadius: theme.borderRadius.pill,
    paddingHorizontal: theme.space.lg,
    paddingVertical: theme.space.sm,
  },
  priceOnPhoto: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.fontSize.xl,
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: -0.4,
  },
  photoStrip: {
    marginBottom: theme.space.lg,
  },
  photoStripContent: {
    gap: theme.space.sm,
  },
  galleryPhoto: {
    width: 112,
    height: 82,
    borderRadius: theme.borderRadius.lg,
    overflow: "hidden",
    backgroundColor: theme.colors.neutral[200],
  },
  galleryPhotoImage: {
    width: "100%",
    height: "100%",
  },
  detailsCard: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius["2xl"],
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    padding: theme.space.xl,
    ...theme.shadows.xs,
  },
  detailsHeader: {
    gap: theme.space.sm,
    marginBottom: theme.space.lg,
  },
  title: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.xl,
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: -0.3,
    lineHeight: theme.typography.fontSize.xl * 1.25,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.xs,
  },
  location: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.base,
    flex: 1,
  },
  factsGrid: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.primary[50],
    borderRadius: theme.borderRadius.xl,
    paddingHorizontal: theme.space.lg,
    paddingVertical: theme.space.md,
    marginBottom: theme.space.lg,
  },
  factItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: theme.space.xs,
  },
  factDivider: {
    width: 1,
    height: 40,
    backgroundColor: theme.colors.border.light,
  },
  factValue: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.bold,
  },
  factLabel: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.semibold,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border.light,
    marginVertical: theme.space.lg,
  },
  sectionTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.bold,
  },
  description: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.base,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.base,
  },
  actions: {
    marginTop: theme.space.xl,
  },
  disclaimer: {
    color: theme.colors.text.quaternary,
    fontSize: theme.typography.fontSize.xs,
    textAlign: "center",
    marginTop: theme.space.lg,
  },
  galleryModal: {
    flex: 1,
    backgroundColor: theme.colors.neutral[950],
  },
  fullScreenPhoto: {
    width: "100%",
    height: "100%",
  },
  galleryCloseButton: {
    position: "absolute",
    top: 54,
    right: 20,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(24, 20, 48, 0.75)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  photoCounter: {
    position: "absolute",
    top: 64,
    alignSelf: "center",
    backgroundColor: "rgba(24, 20, 48, 0.7)",
    borderRadius: theme.borderRadius.lg,
    paddingHorizontal: theme.space.md,
    paddingVertical: theme.space.xs,
  },
  photoCounterText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.bold,
  },
});
