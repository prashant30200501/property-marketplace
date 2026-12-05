import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
} from "react-native";
import { theme } from "../constants/theme";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { PropertyCard, type PropertyData } from "../components/ui/PropertyCard";
import {
  getProperties,
  getPropertyPhotos,
  getBrokerEnquiries,
  isAwaitingBrokerResponse,
} from "../services/api";

export default function BrokerHomeScreen() {
  const router = useRouter();
  const [properties, setProperties] = useState<PropertyData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stats, setStats] = useState({
    activeListings: 0,
    newEnquiries: 0,
  });

  function formatPrice(price: number | string) {
    const amount = Number(price);
    if (!Number.isFinite(amount)) return String(price);
    return `₹${amount.toLocaleString("en-IN")}`;
  }

  const mapPropertyToCardData = useCallback((property: any): PropertyData => {
    const isCommercial = property.property_type?.toLowerCase() === "commercial";
    return {
      id: String(property.id),
      title: property.title,
      location: property.address || "Location not provided",
      price: formatPrice(property.price),
      type: property.property_type || "Property",
      propertyType: isCommercial ? "commercial" : "residential",
      listingType: "Buy",
      status: "available" as const,
      coverPhotoUrl: property.coverPhotoUrl,
      emoji: isCommercial ? "🏬" : "🏡",
      onPress: () =>
        router.push({
          pathname: "/property-details",
          params: { id: String(property.id) },
        }),
      details: property.description,
    };
  }, [router]);

  useEffect(() => {
    let cancelled = false;

    async function fetchBrokerData() {
      try {
        if (!cancelled) {
          setLoading(true);
          setError("");
        }

        const [data, enquiryData] = await Promise.all([
          getProperties(),
          getBrokerEnquiries().catch(() => []),
        ]);
        const listings = Array.isArray(data) ? data : [];

        // Fetch photos for each property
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

        const mappedProperties = listingsWithPhotos.map((p) => mapPropertyToCardData(p));

        // "New enquiries" = enquiries still awaiting this broker's response
        // (`new` or `assigned`) — the same definition the enquiries list and
        // its summary use.
        const newEnquiries = Array.isArray(enquiryData)
          ? enquiryData.filter(isAwaitingBrokerResponse).length
          : 0;

        if (!cancelled) {
          setProperties(mappedProperties);
          setStats({
            activeListings: mappedProperties.filter((p) => p.status === "available").length,
            newEnquiries,
          });
        }
      } catch (e) {
        console.error("Failed to load broker data:", e);
        if (!cancelled) {
          setError("Couldn't load your dashboard data.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchBrokerData();

    return () => {
      cancelled = true;
    };
  }, [mapPropertyToCardData]);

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
            <Text style={styles.greeting}>Broker Dashboard</Text>
            <Text style={styles.subtitle}>Manage your properties with ease.</Text>
          </View>

          <Pressable
            style={styles.profileButton}
            onPress={() => router.push("/broker-profile")}
            accessibilityLabel="Open profile"
          >
            <Text style={styles.profileIcon}>👤</Text>
          </Pressable>

          <Button
            title="Logout"
            variant="ghost"
            size="sm"
            onPress={() => router.replace("/(tabs)")}
          />
        </View>

        {/* Welcome Card */}
        <Card variant="elevated" style={styles.welcomeCard}>
          <Text style={styles.welcomeLabel}>WELCOME TO NESTORA</Text>
          <Text style={styles.welcomeTitle}>Grow your property business.</Text>
          <Text style={styles.welcomeSubtitle}>
            Manage listings and connect with potential buyers.
          </Text>
        </Card>

        {/* Overview Stats */}
        <Text style={styles.sectionTitle}>Your overview</Text>

        <View style={styles.statsContainer}>
          <Card variant="outlined" style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <Text style={styles.statIcon}>🏠</Text>
            </View>
            <Text style={styles.statNumber}>{stats.activeListings}</Text>
            <Text style={styles.statLabel}>Active listings</Text>
          </Card>

          <Card variant="outlined" style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <Text style={styles.statIcon}>📩</Text>
            </View>
            <Text style={styles.statNumber}>{stats.newEnquiries}</Text>
            <Text style={styles.statLabel}>New enquiries</Text>
          </Card>
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick actions</Text>

        <View style={styles.actionsContainer}>
          <Pressable
            style={styles.actionCard}
            onPress={() => router.push("/broker-enquiries")}
          >
            <View style={styles.actionIconContainer}>
              <Text style={styles.actionIcon}>💬</Text>
            </View>
            <View style={styles.actionTextContainer}>
              <Text style={styles.actionTitle}>Customer enquiries</Text>
              <Text style={styles.actionSubtitle}>
                Keep track of interested customers
              </Text>
            </View>
            <Text style={styles.arrow}>›</Text>
          </Pressable>

          <Pressable
            style={styles.actionCard}
            onPress={() => router.push("/broker-properties")}
          >
            <View style={styles.actionIconContainer}>
              <Text style={styles.actionIcon}>🏘️</Text>
            </View>
            <View style={styles.actionTextContainer}>
              <Text style={styles.actionTitle}>My properties</Text>
              <Text style={styles.actionSubtitle}>
                View and manage your listings
              </Text>
            </View>
            <Text style={styles.arrow}>›</Text>
          </Pressable>

          <Button
            title="+ Add Property"
            variant="accent"
            size="lg"
            fullWidth
            onPress={() => router.push("/add-property")}
            style={styles.addPropertyButton}
          />
        </View>

        {/* Recent Activity */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent activity</Text>
          <Pressable onPress={() => (router.push as any)("/broker-activity")}>
            <Text style={styles.viewAll}>View all</Text>
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.stateCard}>
            <ActivityIndicator size="large" color={theme.colors.primary[800]} />
            <Text style={styles.stateText}>Loading your dashboard…</Text>
          </View>
        ) : error ? (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle}>Couldn&apos;t load activity</Text>
            <Text style={styles.stateText}>{error}</Text>
            <Button title="Try again" variant="outline" onPress={() => {
              // Trigger reload by updating a state or using router
              router.push("/broker-home");
            }} />
          </View>
        ) : properties.length === 0 ? (
          <View style={styles.stateCard}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.stateTitle}>Nothing here yet</Text>
            <Text style={styles.stateText}>
              Your property activity and customer enquiries will appear here.
            </Text>
            <Button
              title="Add your first property"
              variant="primary"
              onPress={() => router.push("/add-property")}
            />
          </View>
        ) : (
          <View style={styles.propertiesList}>
            {properties.slice(0, 5).map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                variant="vertical"
                size="medium"
                onPress={property.onPress}
              />
            ))}
          </View>
        )}

        <Text style={styles.footer}>Your business. Your properties. Nestora&apos;</Text>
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
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.space.xl,
    gap: theme.space.md,
  },
  greeting: {
    fontSize: theme.typography.fontSize["2xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.primary[800],
  },
  subtitle: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
    marginTop: theme.space.xs,
  },
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.primary[100],
    alignItems: "center",
    justifyContent: "center",
  },
  profileIcon: {
    fontSize: 22,
  },
  welcomeCard: {
    backgroundColor: theme.colors.primary[800],
    borderRadius: theme.borderRadius["3xl"],
    padding: theme.space.xl,
    marginBottom: theme.space["2xl"],
  },
  welcomeLabel: {
    color: theme.colors.primary[200],
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: 1.5,
    marginBottom: theme.space.md,
  },
  welcomeTitle: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.fontSize["4xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    lineHeight: 36,
    letterSpacing: -0.7,
  },
  welcomeSubtitle: {
    color: theme.colors.primary[200],
    fontSize: theme.typography.fontSize.base,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.base,
    marginTop: theme.space.md,
  },
  sectionTitle: {
    fontSize: theme.typography.fontSize.xl,
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.text.primary,
    marginBottom: theme.space.lg,
  },
  statsContainer: {
    flexDirection: "row",
    gap: theme.space.md,
    marginBottom: theme.space["2xl"],
  },
  statCard: {
    flex: 1,
    padding: theme.space.lg,
  },
  statIconContainer: {
    width: 44,
    height: 44,
    borderRadius: theme.borderRadius.xl,
    backgroundColor: theme.colors.primary[50],
    alignItems: "center",
    justifyContent: "center",
    marginBottom: theme.space.md,
  },
  statIcon: {
    fontSize: 22,
  },
  statNumber: {
    fontSize: theme.typography.fontSize["3xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.primary[800],
  },
  statLabel: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
    marginTop: theme.space.xs,
  },
  actionsContainer: {
    gap: theme.space.md,
    marginBottom: theme.space["2xl"],
  },
  actionCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: theme.space.lg,
    gap: theme.space.md,
  },
  actionIconContainer: {
    width: 48,
    height: 48,
    borderRadius: theme.borderRadius.xl,
    backgroundColor: theme.colors.primary[50],
    alignItems: "center",
    justifyContent: "center",
  },
  actionIcon: {
    fontSize: 24,
    color: theme.colors.primary[800],
  },
  actionTextContainer: {
    flex: 1,
  },
  actionTitle: {
    fontSize: theme.typography.fontSize.base,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
  },
  actionSubtitle: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
    marginTop: theme.space.xs,
  },
  arrow: {
    fontSize: 28,
    color: theme.colors.text.quaternary,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.space.lg,
  },
  viewAll: {
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.primary[600],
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
    marginTop: theme.space["2xl"],
  },
  addPropertyButton: {
    marginTop: theme.space.sm,
  },
});