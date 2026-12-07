import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { theme } from "../constants/theme";
import { getProperties, getPropertyPhotos } from "../services/api";
import {
  CategorySelector,
  EmptyState,
  ErrorState,
  PropertyCard,
  PropertyCardSkeleton,
  SearchBar,
  SectionHeader,
  SegmentedControl,
} from "../components/ui";

const propertyTypes = [
  { value: "All", label: "All", icon: "apps-outline" as const },
  { value: "Flat", label: "Flat", icon: "home-outline" as const },
  { value: "Individual House", label: "House", icon: "home" as const },
  { value: "PG", label: "PG", icon: "school-outline" as const },
  { value: "Commercial Property", label: "Commercial", icon: "business-outline" as const },
  { value: "Office", label: "Office", icon: "briefcase-outline" as const },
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
      setError("Unable to load properties. Check your connection and try again.");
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
        (property.location || "").toLowerCase().includes(searchText) ||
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
    propertyType: p.type?.toLowerCase().includes("commercial")
      ? ("commercial" as const)
      : ("residential" as const),
    listingType: selectedListingType,
    status: "available" as const,
    coverPhotoUrl: p.coverPhotoUrl,
    onPress: () =>
      router.push({
        pathname: "/property-details",
        params: { id: String(p.id) },
      }),
    details: p.details,
  }));

  function resetFilters() {
    setSearch("");
    setSelectedPropertyType("All");
  }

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
          <Text style={styles.eyebrow}>Discover</Text>
          <Text style={styles.heading}>Explore properties</Text>
          <Text style={styles.subtitle}>Find a place that feels like home.</Text>
        </View>

        {/* Search */}
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search location, property or type"
          onClear={() => setSearch("")}
          size="lg"
          style={styles.search}
        />

        {/* Buy / Rent selector */}
        <SectionHeader title="Looking to" style={styles.section} />
        <SegmentedControl
          options={[
            { value: "Buy", label: "Buy" },
            { value: "Rent", label: "Rent" },
          ]}
          value={selectedListingType}
          onChange={(next) => {
            setSelectedListingType(next);
            setSelectedPropertyType("All");
          }}
        />

        {/* Categories */}
        <SectionHeader title="Property type" style={styles.section} />
        <CategorySelector
          options={propertyTypes}
          value={selectedPropertyType}
          onChange={setSelectedPropertyType}
        />

        {/* Results Header */}
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsTitle}>Available properties</Text>
          <Text style={styles.resultCount}>
            {loading ? "…" : `${filteredProperties.length} found`}
          </Text>
        </View>

        {loading ? (
          <View style={styles.propertiesList}>
            {[0, 1, 2].map((key) => (
              <PropertyCardSkeleton key={key} variant="vertical" />
            ))}
          </View>
        ) : error ? (
          <ErrorState
            message={error}
            actionLabel="Try again"
            onAction={loadProperties}
          />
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
          <EmptyState
            icon="search-outline"
            title="No properties found"
            message="Try another search or select a different category."
            actionLabel="Reset filters"
            onAction={resetFilters}
          />
        )}

        <Pressable
          onPress={resetFilters}
          style={({ pressed }) => [
            styles.disclaimer,
            pressed && styles.disclaimerPressed,
          ]}
          hitSlop={8}
        >
          <Text style={styles.disclaimerText}>Properties from Nestora</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background.primary },
  scroll: { flex: 1 },
  content: {
    padding: theme.space.xl,
    paddingBottom: theme.space["3xl"],
  },
  header: {
    marginBottom: theme.space["2xl"],
  },
  eyebrow: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginBottom: theme.space.xs,
  },
  heading: {
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize["3xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: -0.6,
    lineHeight: theme.typography.fontSize["3xl"] * 1.15,
  },
  subtitle: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.base,
    marginTop: theme.space.md,
  },
  search: {
    marginBottom: theme.space.xl,
  },
  section: {
    marginBottom: theme.space.lg,
  },
  resultsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginBottom: theme.space.lg,
  },
  resultsTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.xl,
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: -0.2,
  },
  resultCount: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.bold,
  },
  propertiesList: {
    gap: theme.space.lg,
  },
  disclaimer: {
    alignItems: "center",
    marginTop: theme.space["2xl"],
  },
  disclaimerPressed: {
    opacity: 0.6,
  },
  disclaimerText: {
    color: theme.colors.text.quaternary,
    fontSize: theme.typography.fontSize.xs,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    fontWeight: theme.typography.fontWeight.bold,
  },
});
