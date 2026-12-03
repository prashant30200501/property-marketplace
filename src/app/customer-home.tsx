import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { getProperties, getPropertyPhotos } from "../services/api";
import { theme } from "../constants/theme";
import { PropertyCard, type PropertyData } from "../components/ui/PropertyCard";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";

const PIN_KEY = "nestora_customer_pincode";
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

export default function CustomerHomeScreen() {
  const router = useRouter();

  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [pincode, setPincode] = useState("");
  const [draftPincode, setDraftPincode] = useState("");
  const [locationModal, setLocationModal] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [listingType, setListingType] = useState<"Buy" | "Rent">("Buy");
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  useEffect(() => {
    void loadHomeData();
  }, []);

  async function loadHomeData() {
    try {
      setLoading(true);
      setError("");

      const [data, storedPin, storedSaved] = await Promise.all([
        getProperties(),
        AsyncStorage.getItem(PIN_KEY),
        AsyncStorage.getItem(SAVED_KEY),
      ]);

      const listings = Array.isArray(data) ? data as Property[] : [];
      const listingsWithPhotos = await Promise.all(
        listings.map(async (property) => {
          try {
            const photos = await getPropertyPhotos(String(property.id));
            return { ...property, coverPhotoUrl: photos[0]?.imageUrl };
          } catch {
            return property;
          }
        })
      );

      setProperties(listingsWithPhotos);
      setPincode(storedPin ?? "");
      setDraftPincode(storedPin ?? "");
      setSavedIds(storedSaved ? JSON.parse(storedSaved) : []);
    } catch (e) {
      console.error("Failed to load home data:", e);
      setError("We couldn't load properties. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const filteredProperties = useMemo(() => {
    const query = search.trim().toLowerCase();

    return properties.filter((property) => {
      const matchesSearch =
        !query ||
        `${property.title ?? ""} ${property.address ?? ""} ${
          property.property_type ?? ""
        } ${property.pincode ?? ""}`
          .toLowerCase()
          .includes(query);

      const matchesPin =
        !pincode.trim() ||
        String(property.pincode ?? "") === pincode.trim();

      const matchesSaved = !showSavedOnly || savedIds.includes(String(property.id));

      return matchesSearch && matchesPin && matchesSaved;
    });
  }, [properties, pincode, search, savedIds, showSavedOnly]);

  async function savePincode() {
    const value = draftPincode.trim();

    if (value && !/^\d{6}$/.test(value)) {
      Alert.alert("Invalid PIN code", "Enter a valid 6-digit Indian PIN code.");
      return;
    }

    await AsyncStorage.setItem(PIN_KEY, value);
    setPincode(value);
    setLocationModal(false);
  }

  async function toggleSaved(propertyId: string | number) {
    const id = String(propertyId);
    const updated = savedIds.includes(id)
      ? savedIds.filter((item) => item !== id)
      : [...savedIds, id];

    setSavedIds(updated);
    await AsyncStorage.setItem(SAVED_KEY, JSON.stringify(updated));
  }

  function formatPrice(price: number | string) {
    const amount = Number(price);

    if (!Number.isFinite(amount)) return String(price);

    return `₹${amount.toLocaleString("en-IN")}`;
  }

  function mapPropertyToCardData(property: Property): PropertyData {
    const isCommercial = property.property_type?.toLowerCase() === "commercial";
    return {
      id: String(property.id),
      title: property.title,
      location: property.address || "Location not provided",
      price: formatPrice(property.price),
      type: property.property_type || "Property",
      propertyType: isCommercial ? "commercial" : "residential",
      listingType: listingType,
      status: "available" as const,
      coverPhotoUrl: property.coverPhotoUrl,
      emoji: isCommercial ? "🏬" : "🏡",
      saved: savedIds.includes(String(property.id)),
      onSaveToggle: toggleSaved,
      onPress: () =>
        router.push({
          pathname: "/property-details",
          params: { id: String(property.id) },
        }),
      details: property.description,
    };
  }

  const cardProperties = filteredProperties.map(mapPropertyToCardData);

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
            <Text style={styles.brand}>NESTORA</Text>
            <Text style={styles.tagline}>Find your place.</Text>
          </View>

          <Pressable
            style={styles.avatar}
            onPress={() => router.push("/customer/account")}
            accessibilityLabel="Open account"
          >
            <Text style={styles.avatarText}>♙</Text>
          </Pressable>
        </View>

        {/* Location Selector */}
        <Pressable
          style={styles.locationCard}
          onPress={() => {
            setDraftPincode(pincode);
            setLocationModal(true);
          }}
        >
          <View style={styles.locationIconWrapper}>
            <Text style={styles.locationIcon}>⌖</Text>
          </View>
          <View style={styles.locationText}>
            <Text style={styles.locationLabel}>YOUR LOCATION</Text>
            <Text style={styles.locationValue}>
              {pincode ? `PIN code ${pincode}` : "Choose your PIN code"}
            </Text>
          </View>
          <Text style={styles.changeLocation}>Change</Text>
        </Pressable>

        {/* Main Heading */}
        <Text style={styles.heading}>Find a home you&apos;ll love.</Text>
        <Text style={styles.intro}>Explore properties in your preferred neighbourhood.</Text>

        {/* Search Bar */}
        <View style={styles.searchWrapper}>
          <Input
            placeholder="Locality, property, or PIN code"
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

        {/* Buy/Rent Segment */}
        <View style={styles.segmentContainer}>
          <View style={styles.segment}>
            {(["Buy", "Rent"] as const).map((item) => (
              <Pressable
                key={item}
                onPress={() => {
                  setListingType(item);
                  setShowSavedOnly(false);
                }}
                style={[
                  styles.segmentButton,
                  listingType === item && styles.segmentSelected,
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    listingType === item && styles.segmentTextSelected,
                  ]}
                >
                  {item === "Buy" ? "Buy a property" : "Rent a property"}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Section Header with View All & Saved Filter */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              {showSavedOnly
                ? "Saved properties"
                : pincode
                ? "Homes near you"
                : "Explore properties"}
            </Text>
            <Text style={styles.sectionSubtitle}>
              {showSavedOnly
                ? "Your bookmarked listings"
                : pincode
                ? `Listings matching PIN code ${pincode}`
                : "Find your next favourite place"}
            </Text>
          </View>
          <View style={styles.sectionActions}>
            <Pressable
              onPress={() => setShowSavedOnly(!showSavedOnly)}
              style={[
                styles.filterToggle,
                showSavedOnly && styles.filterToggleActive,
              ]}
            >
              <Text style={styles.filterToggleText}>♡ Saved</Text>
            </Pressable>
            {!showSavedOnly && (
              <Pressable onPress={() => router.push("/customer/explore")}>
                <Text style={styles.viewAll}>View all →</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Properties List */}
        {loading ? (
          <View style={styles.stateCard}>
            <ActivityIndicator size="large" color={theme.colors.primary[800]} />
            <Text style={styles.stateText}>Finding properties for you…</Text>
          </View>
        ) : error ? (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle}>Couldn&apos;t load listings</Text>
            <Text style={styles.stateText}>{error}</Text>
            <Button title="Try again" variant="primary" onPress={loadHomeData} />
          </View>
        ) : cardProperties.length === 0 ? (
          <View style={styles.stateCard}>
            <Text style={styles.emptyIcon}>🏡</Text>
            <Text style={styles.stateTitle}>
              {showSavedOnly
                ? "No saved properties yet"
                : "No matching properties"}
            </Text>
            <Text style={styles.stateText}>
              {showSavedOnly
                ? "Tap the heart icon on any property to save it here."
                : pincode
                ? "Try another PIN code or clear your location filter."
                : "New listings will appear here when available."}
            </Text>
            {pincode && !showSavedOnly && (
              <Button
                title="Show all locations"
                variant="outline"
                onPress={() => {
                  setPincode("");
                  setDraftPincode("");
                  void AsyncStorage.removeItem(PIN_KEY);
                }}
              />
            )}
          </View>
        ) : (
          <View style={styles.propertiesList}>
            {cardProperties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                variant="vertical"
                size="medium"
                showSaveButton={true}
                onSaveToggle={toggleSaved}
                onPress={property.onPress}
              />
            ))}
          </View>
        )}

        <Text style={styles.footer}>A place for every next chapter&apos;</Text>
      </ScrollView>

      {/* Location Modal */}
      <Modal
        visible={locationModal}
        transparent
        animationType="slide"
        onRequestClose={() => setLocationModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Choose your location</Text>
            <Text style={styles.modalSubtitle}>
              Enter a 6-digit Indian PIN code to find nearby listings.
            </Text>
            <Input
              placeholder="e.g. 302001"
              value={draftPincode}
              onChangeText={(value) =>
                setDraftPincode(value.replace(/\D/g, "").slice(0, 6))
              }
              keyboardType="numeric"
              maxLength={6}
              size="lg"
            />
            <Button
              title="Apply location"
              variant="primary"
              onPress={savePincode}
              fullWidth
              style={styles.modalButton}
            />
            <Button
              title="Cancel"
              variant="ghost"
              onPress={() => setLocationModal(false)}
              fullWidth
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background.primary },
  scroll: { flex: 1 },
  content: {
    padding: theme.space.xl,
    paddingTop: theme.space.xl,
    paddingBottom: theme.space['3xl'],
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.space.xl,
  },
  brand: {
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize['3xl'],
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: 2,
  },
  tagline: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm,
    marginTop: theme.space.xs,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.primary[100],
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: theme.colors.primary[800],
    fontSize: 24,
  },
  locationCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border.main,
    padding: theme.space.md,
    marginBottom: theme.space['2xl'],
    ...theme.shadows.sm,
  },
  locationIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: theme.colors.primary[50],
    alignItems: "center",
    justifyContent: "center",
    marginRight: theme.space.md,
  },
  locationIcon: {
    fontSize: 22,
    color: theme.colors.primary[800],
  },
  locationText: { flex: 1 },
  locationLabel: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: 1.2,
  },
  locationValue: {
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize.base,
    fontWeight: theme.typography.fontWeight.bold,
    marginTop: theme.space.xs,
  },
  changeLocation: {
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.bold,
  },
  heading: {
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize['4xl'],
    fontWeight: theme.typography.fontWeight.extrabold,
    lineHeight: 44,
    letterSpacing: -0.8,
  },
  intro: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.base,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.base,
    marginTop: theme.space.md,
    marginBottom: theme.space.xl,
  },
  searchWrapper: {
    marginBottom: theme.space.lg,
  },
  searchIcon: {
    fontSize: 24,
    color: theme.colors.primary[800],
  },
  clearIcon: {
    fontSize: 22,
    color: theme.colors.text.tertiary,
  },
  segmentContainer: {
    marginBottom: theme.space['2xl'],
  },
  segment: {
    flexDirection: "row",
    backgroundColor: theme.colors.neutral[200],
    padding: 4,
    borderRadius: theme.borderRadius.xl,
  },
  segmentButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: theme.space.md,
    borderRadius: theme.borderRadius.lg,
  },
  segmentSelected: {
    backgroundColor: theme.colors.primary[800],
    ...theme.shadows.sm,
  },
  segmentText: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.bold,
  },
  segmentTextSelected: {
    color: theme.colors.text.inverse,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.space.xl,
  },
  sectionTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize['2xl'],
    fontWeight: theme.typography.fontWeight.extrabold,
  },
  sectionSubtitle: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm,
    marginTop: theme.space.xs,
  },
  sectionActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.md,
  },
  filterToggle: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: theme.space.md,
    paddingVertical: theme.space.sm,
    borderRadius: theme.borderRadius.pill,
    backgroundColor: theme.colors.neutral[100],
    borderWidth: 1,
    borderColor: theme.colors.border.main,
  },
  filterToggleActive: {
    backgroundColor: theme.colors.primary[50],
    borderColor: theme.colors.primary[800],
  },
  filterToggleText: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  viewAll: {
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.extrabold,
  },
  stateCard: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius['3xl'],
    padding: theme.space['2xl'],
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
  emptyIcon: {
    fontSize: 48,
  },
  propertiesList: {
    gap: theme.space.lg,
  },
  footer: {
    textAlign: "center",
    color: theme.colors.text.quaternary,
    fontSize: theme.typography.fontSize.xs,
    marginTop: theme.space['2xl'],
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  modalCard: {
    backgroundColor: theme.colors.background.primary,
    borderTopLeftRadius: theme.borderRadius['4xl'],
    borderTopRightRadius: theme.borderRadius['4xl'],
    padding: theme.space.xl,
    paddingBottom: theme.space['3xl'],
  },
  modalHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.neutral[300],
    alignSelf: "center",
    marginBottom: theme.space.xl,
  },
  modalTitle: {
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize['2xl'],
    fontWeight: theme.typography.fontWeight.extrabold,
    textAlign: "center",
  },
  modalSubtitle: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.sm,
    marginTop: theme.space.md,
    marginBottom: theme.space.xl,
    textAlign: "center",
  },
  modalButton: {
    marginTop: theme.space.md,
  },
});