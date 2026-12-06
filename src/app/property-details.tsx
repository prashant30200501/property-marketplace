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

          <View style={styles.heroBadge}>
            <Badge variant="accent" size="sm">
              {propertyType}
            </Badge>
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
          <Badge
            variant={property.status === "available" ? "status-available" : "status-pending"}
            size="sm"
            dot
          >
            {property.status === "available" ? "Available" : property.status}
          </Badge>

          <Text style={styles.price}>{price}</Text>

          <Text style={styles.title}>{property.title}</Text>

          <View style={styles.locationRow}>
            <Icon name="pin-outline" size="sm" color={theme.colors.text.tertiary} />
            <Text style={styles.location}>{property.address}</Text>
          </View>

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Icon name={typeIcon} size="sm" color={theme.colors.primary[600]} />
              <Text style={styles.metaText}>{propertyType}</Text>
            </View>
            <View style={styles.metaItem}>
              <Icon name="construct-outline" size="sm" color={theme.colors.text.tertiary} />
              <Text style={styles.metaText}>PIN {property.pincode}</Text>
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
  heroBadge: {
    position: "absolute",
    top: theme.space.md,
    left: theme.space.md,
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
    gap: theme.space.sm,
    ...theme.shadows.xs,
  },
  price: {
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize["2xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: -0.5,
    marginTop: theme.space.xs,
  },
  title: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.xl,
    fontWeight: theme.typography.fontWeight.bold,
    marginTop: 2,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.xs,
    marginTop: theme.space.sm,
  },
  location: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.base,
    flex: 1,
  },
  metaRow: {
    flexDirection: "row",
    gap: theme.space.lg,
    marginTop: theme.space.xs,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.xs,
  },
  metaText: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.semibold,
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
