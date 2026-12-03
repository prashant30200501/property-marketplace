import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
} from "react-native";
import { theme } from "../constants/theme";
import { getProperties, getPropertyPhotos } from "../services/api";
import { PropertyCard } from "../components/ui/PropertyCard";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";

const propertyTypes = [
  "All",
  "Flat",
  "Individual House",
  "PG",
  "Commercial Property",
  "Office",
];

export default function PropertiesScreen() {
  const router = useRouter();
  const [selectedListingType, setSelectedListingType] = useState<"Buy" | "Rent">("Buy");
  const [selectedPropertyType, setSelectedPropertyType] = useState("All");
  const [search, setSearch] = useState("");
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    void loadProperties();
  }, []);

  async function loadProperties() {
    try {
      setLoading(true);
      setError("");

      const data = await getProperties();

      const formattedProperties = data.map((property: any) => ({
        id: property.id,
        title: property.title,
        location: property.address,
        price: `₹${Number(property.price).toLocaleString("en-IN")}`,
        type:
          property.property_type === "residential"
            ? "Flat"
            : property.property_type === "commercial"
            ? "Commercial Property"
            : property.property_type,
        listingType: "Buy",
        details: property.description || "Property details available",
        coverPhotoUrl: undefined as string | undefined,
        emoji:
          property.property_type === "commercial"
            ? "🏬"
            : "🏡",
      }));

      const listingsWithPhotos = await Promise.all(
        formattedProperties.map(async (property: any) => {
          try {
            const photos = await getPropertyPhotos(String(property.id));
            return { ...property, coverPhotoUrl: photos[0]?.imageUrl };
          } catch {
            return property;
          }
        })
      );

      setProperties(listingsWithPhotos);
    } catch (error) {
      console.error("Failed to load properties:", error);
      setError("Unable to load properties.");
    } finally {
      setLoading(false);
    }
  }

  const filteredProperties = useMemo(() => {
    return properties.filter((property) => {
      const matchesListingType = property.listingType === selectedListingType;

      const matchesPropertyType =
        selectedPropertyType === "All" || property.type === selectedPropertyType;

      const searchText = search.toLowerCase();

      const matchesSearch =
        property.title.toLowerCase().includes(searchText) ||
        property.location.toLowerCase().includes(searchText) ||
        property.type.toLowerCase().includes(searchText);

      return matchesListingType && matchesPropertyType && matchesSearch;
    });
  }, [properties, selectedListingType, selectedPropertyType, search]);

  const cardProperties = filteredProperties.map((p) => ({
    id: String(p.id),
    title: p.title,
    location: p.location || "Location not provided",
    price: p.price,
    type: p.type,
    propertyType: p.type?.toLowerCase().includes("commercial") ? "commercial" as const : "residential" as const,
    listingType: selectedListingType,
    status: "available" as const,
    coverPhotoUrl: p.coverPhotoUrl,
    emoji: p.emoji,
    onPress: () =>
      router.push({
        pathname: "/property-details",
        params: { id: String(p.id) },
      }),
    details: p.details,
  }));

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>NESTORA</Text>
            <Text style={styles.heading}>Explore properties</Text>
            <Text style={styles.subtitle}>Find a place that feels like home.</Text>
          </View>
        </View>

        {/* Search */}
        <View style={styles.searchWrapper}>
          <Input
            placeholder="Search location or property"
            value={search}
            onChangeText={setSearch}
            leftIcon={<Text style={styles.searchIcon}>⌕</Text>}
            rightIcon={search.length > 0 ? (
              <Pressable onPress={() => setSearch("")} hitSlop={10}>
                <Text style={styles.clearIcon}>×</Text>
              </Pressable>
            ) : null}
            size="md"
          />
        </View>

        {/* Buy / Rent selector */}
        <Text style={styles.sectionTitle}>Looking to</Text>

        <View style={styles.listingTypeContainer}>
          {(["Buy", "Rent"] as const).map((listingType) => {
            const isSelected = selectedListingType === listingType;

            return (
              <Pressable
                key={listingType}
                onPress={() => {
                  setSelectedListingType(listingType);
                  setSelectedPropertyType("All");
                }}
                style={[
                  styles.listingTypeButton,
                  isSelected && styles.listingTypeButtonSelected,
                ]}
              >
                <Text
                  style={[
                    styles.listingTypeText,
                    isSelected && styles.listingTypeTextSelected,
                  ]}
                >
                  {listingType}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Categories */}
        <Text style={styles.sectionTitle}>Property type</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}
        >
          {propertyTypes.map((type) => {
            const isSelected = selectedPropertyType === type;

            return (
              <Pressable
                key={type}
                onPress={() => setSelectedPropertyType(type)}
                style={[
                  styles.categoryButton,
                  isSelected && styles.categoryButtonSelected,
                ]}
              >
                <Text
                  style={[
                    styles.categoryText,
                    isSelected && styles.categoryTextSelected,
                  ]}
                >
                  {type}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Results Header */}
        <View style={styles.resultsHeader}>
          <Text style={styles.sectionTitle}>Available properties</Text>
          <Text style={styles.resultCount}>
            {filteredProperties.length} found
          </Text>
        </View>

        {loading ? (
          <View style={styles.stateCard}>
            <ActivityIndicator size="large" color={theme.colors.primary[800]} />
            <Text style={styles.stateText}>Loading properties…</Text>
          </View>
        ) : error ? (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle}>Couldn&apos;t load properties</Text>
            <Text style={styles.stateText}>{error}</Text>
            <Button title="Try again" variant="primary" onPress={loadProperties} />
          </View>
        ) : cardProperties.length > 0 ? (
          <View style={styles.propertiesList}>
            {cardProperties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                variant="vertical"
                size="medium"
                onPress={property.onPress}
              />
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🔎</Text>
            <Text style={styles.emptyTitle}>No properties found</Text>
            <Text style={styles.emptySubtitle}>
              Try another search or select a different category.
            </Text>

            <Button
              title="Reset filters"
              variant="outline"
              onPress={() => {
                setSearch("");
                setSelectedPropertyType("All");
              }}
            />
          </View>
        )}

        <Text style={styles.disclaimer}>Properties from Nestora&apos;</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background.primary },
  scroll: { flex: 1 },
  content: {
    padding: theme.space.xl,
    paddingTop: theme.space.xl,
    paddingBottom: theme.space["3xl"],
  },
  header: {
    marginBottom: theme.space["2xl"],
  },
  eyebrow: {
    color: theme.colors.primary[500],
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: 2,
    marginBottom: theme.space.md,
  },
  heading: {
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize["3xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    lineHeight: theme.typography.fontSize["3xl"] * 1.2,
  },
  subtitle: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.base,
    marginTop: theme.space.md,
  },
  searchWrapper: {
    marginBottom: theme.space.xl,
  },
  searchIcon: {
    fontSize: 24,
    color: theme.colors.primary[600],
  },
  clearIcon: {
    fontSize: 22,
    color: theme.colors.text.tertiary,
  },
  sectionTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.xl,
    fontWeight: theme.typography.fontWeight.extrabold,
    marginBottom: theme.space.lg,
  },
  listingTypeContainer: {
    flexDirection: "row",
    backgroundColor: theme.colors.neutral[100],
    borderRadius: theme.borderRadius.xl,
    padding: theme.space.xs,
    marginBottom: theme.space["2xl"],
  },
  listingTypeButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: theme.space.md,
    borderRadius: theme.borderRadius.lg,
  },
  listingTypeButtonSelected: {
    backgroundColor: theme.colors.primary[800],
    ...theme.shadows.sm,
  },
  listingTypeText: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.bold,
  },
  listingTypeTextSelected: {
    color: theme.colors.text.inverse,
  },
  categoryList: {
    gap: theme.space.md,
    paddingVertical: theme.space.lg,
    paddingRight: theme.space.xl,
  },
  categoryButton: {
    paddingHorizontal: theme.space.lg,
    paddingVertical: theme.space.sm,
    borderRadius: theme.borderRadius.pill,
    backgroundColor: theme.colors.background.secondary,
    borderWidth: 1,
    borderColor: theme.colors.border.main,
  },
  categoryButtonSelected: {
    backgroundColor: theme.colors.primary[800],
    borderColor: theme.colors.primary[800],
  },
  categoryText: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.bold,
  },
  categoryTextSelected: {
    color: theme.colors.text.inverse,
  },
  resultsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.space.xl,
  },
  resultCount: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm,
  },
  propertiesList: {
    gap: theme.space.lg,
  },
  stateCard: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius["3xl"],
    padding: theme.space["2xl"],
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.colors.border.main,
    ...theme.shadows.sm,
  },
  stateTitle: {
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.extrabold,
    textAlign: "center",
    marginTop: theme.space.lg,
  },
  stateText: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm,
    textAlign: "center",
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.sm,
    marginTop: theme.space.md,
  },
  emptyState: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius["3xl"],
    padding: theme.space["2xl"],
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.colors.border.main,
    ...theme.shadows.sm,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: theme.space.lg,
  },
  emptyTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.extrabold,
  },
  emptySubtitle: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm,
    textAlign: "center",
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.sm,
    marginTop: theme.space.md,
  },
  disclaimer: {
    textAlign: "center",
    color: theme.colors.text.quaternary,
    fontSize: theme.typography.fontSize.xs,
    marginTop: theme.space["2xl"],
  },
});