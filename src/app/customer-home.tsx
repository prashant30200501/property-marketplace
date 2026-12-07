import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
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
import {
  EmptyState,
  ErrorState,
  Icon,
  PropertyCardSkeleton,
  SearchBar,
  SegmentedControl,
} from "../components/ui";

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

      const listings = Array.isArray(data) ? (data as Property[]) : [];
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
        !pincode.trim() || String(property.pincode ?? "") === pincode.trim();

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

  async function clearPincode() {
    await AsyncStorage.removeItem(PIN_KEY);
    setPincode("");
    setDraftPincode("");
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
      listingType,
      status: "available",
      coverPhotoUrl: property.coverPhotoUrl,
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
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>WELCOME BACK</Text>
            <Text style={styles.brand}>Find your place</Text>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.avatar,
              pressed && styles.avatarPressed,
            ]}
            onPress={() => router.push("/customer/account")}
            accessibilityLabel="Open account"
            hitSlop={8}
          >
            <Icon name="person-circle-outline" size="xl" color={theme.colors.primary[800]} />
          </Pressable>
        </View>

        {/* Search */}
        <SearchBar
          value={search}
          onChangeText={setSearch}
          onClear={() => setSearch("")}
          placeholder="Search locality, property, or type"
          size="lg"
          style={styles.search}
        />

        {/* Buy/Rent segment */}
        <SegmentedControl
          options={[
            { value: "Buy", label: "Buy" },
            { value: "Rent", label: "Rent" },
          ]}
          value={listingType}
          onChange={(value) => {
            setListingType(value as "Buy" | "Rent");
            setShowSavedOnly(false);
          }}
          style={styles.segment}
        />

        {/* Location filter row */}
        <Pressable
          style={({ pressed }) => [styles.locationCard, pressed && styles.pressed]}
          onPress={() => {
            setDraftPincode(pincode);
            setLocationModal(true);
          }}
          hitSlop={8}
        >
          <View style={styles.locationIconWrapper}>
            <Icon name="pin-outline" size="md" color={theme.colors.primary[800]} />
          </View>
          <View style={styles.locationText}>
            <Text style={styles.locationLabel}>Search area</Text>
            <Text style={styles.locationValue}>
              {pincode ? `PIN code ${pincode}` : "Set your PIN code"}
            </Text>
          </View>
          <View style={styles.locationAction}>
            <Text style={styles.locationActionText}>
              {pincode ? "Change" : "Set"}
            </Text>
            <Icon name="chevron-forward-outline" size="sm" color={theme.colors.text.tertiary} />
          </View>
        </Pressable>

        {/* Section header with saved toggle */}
        <View style={styles.sectionHeader}>
          <View style={{ flex: 1 }}>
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
          <Pressable
            onPress={() => setShowSavedOnly(!showSavedOnly)}
            style={[styles.filterToggle, showSavedOnly && styles.filterToggleActive]}
            hitSlop={8}
          >
            <Icon
              name={showSavedOnly ? "heart" : "heart-outline"}
              size="sm"
              color={showSavedOnly ? theme.colors.primary[800] : theme.colors.text.secondary}
            />
            <Text
              style={[
                styles.filterToggleText,
                showSavedOnly && { color: theme.colors.primary[800] },
              ]}
            >
              Saved
            </Text>
          </Pressable>
        </View>

        {/* Properties */}
        {loading ? (
          <View style={styles.list}>
            {[0, 1, 2].map((key) => (
              <PropertyCardSkeleton key={key} variant="vertical" />
            ))}
          </View>
        ) : error ? (
          <ErrorState
            title="Couldn't load listings"
            message={error}
            actionLabel="Try again"
            onAction={loadHomeData}
          />
        ) : cardProperties.length === 0 ? (
          <EmptyState
            icon="home-outline"
            title={showSavedOnly ? "No saved properties yet" : "No matching properties"}
            message={
              showSavedOnly
                ? "Tap the heart on any property to save it here."
                : pincode
                ? "Try another PIN code or clear your location filter."
                : "New listings will appear here when available."
            }
            actionLabel={pincode && !showSavedOnly ? "Show all locations" : undefined}
            onAction={pincode && !showSavedOnly ? clearPincode : undefined}
          />
        ) : (
          <View style={styles.list}>
            {cardProperties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                variant="vertical"
                showSaveButton
                onSaveToggle={toggleSaved}
                onPress={property.onPress}
              />
            ))}
            <Text style={styles.footer}>A place for every next chapter.</Text>
          </View>
        )}
      </ScrollView>

      {/* Location modal */}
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
              onChangeText={(value) => setDraftPincode(value.replace(/\D/g, "").slice(0, 6))}
              keyboardType="numeric"
              maxLength={6}
              type="number"
              size="lg"
            />
            <View style={styles.modalActions}>
              <Button title="Apply" variant="primary" onPress={savePincode} fullWidth />
              <Button
                title="Cancel"
                variant="ghost"
                onPress={() => setLocationModal(false)}
                fullWidth
              />
            </View>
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
    paddingBottom: theme.space["3xl"],
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.space.lg,
  },
  eyebrow: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  brand: {
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize["2xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: -0.4,
    marginTop: theme.space.xs,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.primary[100],
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarPressed: {
    opacity: 0.7,
  },
  search: {
    marginBottom: theme.space.lg,
  },
  segment: {
    marginBottom: theme.space.lg,
  },
  pressed: {
    opacity: 0.9,
  },
  locationCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius["2xl"],
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    padding: theme.space.md,
    marginBottom: theme.space.xl,
    gap: theme.space.md,
    ...theme.shadows.xs,
  },
  locationIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: theme.borderRadius.xl,
    backgroundColor: theme.colors.primary[50],
    alignItems: "center",
    justifyContent: "center",
  },
  locationText: { flex: 1 },
  locationLabel: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  locationValue: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.base,
    fontWeight: theme.typography.fontWeight.bold,
    marginTop: 2,
  },
  locationAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  locationActionText: {
    color: theme.colors.text.link,
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.bold,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.space.lg,
  },
  sectionTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.xl,
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: -0.2,
  },
  sectionSubtitle: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm,
    marginTop: theme.space.xs,
  },
  filterToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.xs,
    paddingHorizontal: theme.space.md,
    paddingVertical: theme.space.sm,
    borderRadius: theme.borderRadius.pill,
    backgroundColor: theme.colors.background.secondary,
    borderWidth: 1,
    borderColor: theme.colors.border.main,
  },
  filterToggleActive: {
    backgroundColor: theme.colors.primary[50],
    borderColor: theme.colors.primary[300],
  },
  filterToggleText: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  list: {
    gap: theme.space.lg,
  },
  footer: {
    textAlign: "center",
    color: theme.colors.text.quaternary,
    fontSize: theme.typography.fontSize.xs,
    marginTop: theme.space.xl,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  modalCard: {
    backgroundColor: theme.colors.background.primary,
    borderTopLeftRadius: theme.borderRadius["4xl"],
    borderTopRightRadius: theme.borderRadius["4xl"],
    padding: theme.space.xl,
    paddingBottom: theme.space["3xl"],
  },
  modalHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.neutral[300],
    alignSelf: "center",
    marginBottom: theme.space.lg,
  },
  modalTitle: {
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize["2xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    textAlign: "center",
  },
  modalSubtitle: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.sm,
    marginTop: theme.space.sm,
    marginBottom: theme.space.lg,
    textAlign: "center",
  },
  modalActions: {
    gap: theme.space.sm,
  },
});
