import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { getProperties, getPropertyPhotos } from "../../services/api";
import { theme } from "../../constants/theme";
import { PropertyCard, type PropertyData } from "../../components/ui/PropertyCard";
import {
  Button,
  EmptyState,
  ErrorState,
  PropertyCardSkeleton,
} from "../../components/ui";

const SAVED_KEY = "nestora_saved_properties";

type Property = {
  id: string | number;
  title: string;
  address?: string;
  pincode?: string;
  price: number | string;
  property_type?: string;
  description?: string;
  coverPhotoUrl?: string;
};

export default function SavedScreen() {
  const router = useRouter();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSavedProperties = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [allProperties, savedJson] = await Promise.all([
        getProperties(),
        AsyncStorage.getItem(SAVED_KEY),
      ]);

      const savedIds: string[] = savedJson ? JSON.parse(savedJson) : [];
      const saved = (Array.isArray(allProperties) ? allProperties : []).filter(
        (property: Property) => savedIds.includes(String(property.id))
      );

      const savedWithPhotos = await Promise.all(
        saved.map(async (property) => {
          try {
            const photos = await getPropertyPhotos(String(property.id));
            return { ...property, coverPhotoUrl: photos[0]?.imageUrl };
          } catch {
            return property;
          }
        })
      );

      setProperties(savedWithPhotos);
    } catch (e) {
      console.error("Failed to load saved properties:", e);
      setError("We couldn't load your saved properties.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadSavedProperties();
    }, [loadSavedProperties])
  );

  async function removeSaved(id: string | number) {
    const savedJson = await AsyncStorage.getItem(SAVED_KEY);
    const savedIds: string[] = savedJson ? JSON.parse(savedJson) : [];
    const updatedIds = savedIds.filter((savedId) => savedId !== String(id));

    await AsyncStorage.setItem(SAVED_KEY, JSON.stringify(updatedIds));
    await loadSavedProperties();
  }

  function formatPrice(price: number | string) {
    const amount = Number(price);
    return Number.isFinite(amount)
      ? `₹${amount.toLocaleString("en-IN")}`
      : String(price);
  }

  function mapToCardData(property: Property): PropertyData {
    const isCommercial = property.property_type?.toLowerCase() === "commercial";
    return {
      id: String(property.id),
      title: property.title,
      location: property.address || "Location not provided",
      price: formatPrice(property.price),
      type: property.property_type || "Property",
      propertyType: isCommercial ? "commercial" : "residential",
      listingType: "Buy",
      status: "available",
      coverPhotoUrl: property.coverPhotoUrl,
      saved: true,
      onSaveToggle: () => void removeSaved(property.id),
      onPress: () =>
        router.push({
          pathname: "/property-details",
          params: { id: String(property.id) },
        }),
      details: property.description,
    };
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.eyebrow}>Your collection</Text>
        <Text style={styles.title}>Saved properties</Text>
        <Text style={styles.subtitle}>Keep the places you love close at hand.</Text>
      </View>

      {loading ? (
        <View style={styles.list}>
          {[0, 1].map((key) => (
            <PropertyCardSkeleton key={key} variant="horizontal" />
          ))}
        </View>
      ) : error ? (
        <ErrorState
          icon="heart-outline"
          title="Couldn't load saved properties"
          message={error}
          actionLabel="Try again"
          onAction={loadSavedProperties}
        />
      ) : properties.length === 0 ? (
        <EmptyState
          icon="heart-outline"
          title="Nothing saved yet"
          message="Tap the heart on any property to save it here."
          actionLabel="Explore properties"
          onAction={() => router.push("/customer/explore")}
        />
      ) : (
        <View style={styles.list}>
          {properties.map((property) => (
            <View key={String(property.id)} style={styles.cardWrap}>
              <PropertyCard
                property={mapToCardData(property)}
                variant="horizontal"
                showSaveButton
                onSaveToggle={() => void removeSaved(property.id)}
                onPress={() =>
                  router.push({
                    pathname: "/property-details",
                    params: { id: String(property.id) },
                  })
                }
              />
              <Button
                title="Remove from saved"
                variant="ghost"
                size="sm"
                fullWidth
                onPress={() => void removeSaved(property.id)}
                style={styles.removeButton}
              />
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background.primary },
  content: { padding: theme.space.xl, paddingBottom: theme.space["3xl"] },
  header: { marginBottom: theme.space.lg },
  eyebrow: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  title: {
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize["3xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: -0.5,
    marginTop: theme.space.xs,
  },
  subtitle: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm,
    marginTop: theme.space.sm,
  },
  list: {
    gap: theme.space.lg,
  },
  cardWrap: {
    gap: theme.space.sm,
  },
  removeButton: {
    borderRadius: theme.borderRadius.lg,
    backgroundColor: theme.colors.background.secondary,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    ...theme.shadows.xs,
  },
});
