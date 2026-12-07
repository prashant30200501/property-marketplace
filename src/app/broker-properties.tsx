import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { theme } from "../constants/theme";
import {
  Badge,
  type BadgeVariant,
  EmptyState,
  Icon,
  PropertyCardSkeleton,
  SectionHeader,
  type IconName,
} from "../components/ui";
import { getMyProperties } from "../services/api";

type Property = {
  id: string;
  title: string;
  description?: string | null;
  property_type: string;
  price: string | number;
  address: string;
  pincode: string;
  status: string;
  created_at: string;
};

const PROPERTY_TYPE_ICONS: Record<string, IconName> = {
  land: "grid-outline",
  commercial: "business-outline",
};

const getStatusBadgeVariant = (status: string): BadgeVariant => {
  switch (status.toLowerCase()) {
    case "available":
      return "status-available";
    case "sold":
      return "status-sold";
    default:
      return "outline";
  }
};

export default function BrokerPropertiesScreen() {
  const router = useRouter();

  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadProperties = useCallback(async () => {
    try {
      const data = await getMyProperties();
      setProperties(data);
    } catch (error) {
      console.error("Failed to load broker properties:", error);

      Alert.alert(
        "Unable to load properties",
        "We couldn't fetch your properties. Please try again.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadProperties();
    }, [loadProperties]),
  );

  const handleRefresh = () => {
    setRefreshing(true);
    void loadProperties();
  };

  const formatPrice = (price: string | number) => {
    const numericPrice = Number(price);

    if (Number.isNaN(numericPrice)) {
      return String(price);
    }

    return `₹${numericPrice.toLocaleString("en-IN")}`;
  };

  const formatDate = (date: string) => {
    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          colors={[theme.colors.primary[800]]}
          progressViewOffset={theme.space.md}
        />
      }
    >
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          hitSlop={8}
        >
          <Icon
            name="arrow-back-outline"
            size="md"
            color={theme.colors.primary[600]}
          />
        </Pressable>

        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>Your portfolio</Text>
          <Text style={styles.title}>My Properties</Text>
          <Text style={styles.subtitle}>
            Manage the properties you have listed.
          </Text>
        </View>
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.summaryIconContainer}>
          <Icon name="home-outline" size="xl" color={theme.colors.accent[300]} />
        </View>

        <View style={styles.summaryContent}>
          <Text style={styles.summaryNumber}>{properties.length}</Text>
          <Text style={styles.summaryLabel}>
            {properties.length === 1
              ? "Listed property"
              : "Listed properties"}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingList}>
          <PropertyCardSkeleton variant="horizontal" />
          <PropertyCardSkeleton variant="horizontal" />
          <Text style={styles.loadingText}>Loading your properties...</Text>
        </View>
      ) : properties.length === 0 ? (
        <EmptyState
          icon="home-outline"
          title="No properties yet"
          message="Properties you list on Nestora will appear here."
          actionLabel="Add Property"
          onAction={() => router.push("/add-property")}
          style={{ marginTop: theme.space.xl }}
        />
      ) : (
        <View>
          <SectionHeader
            title="Your listings"
            actionLabel="Add"
            onAction={() => router.push("/add-property")}
            style={{ marginBottom: theme.space.md }}
          />

          <View style={styles.list}>
          {properties.map((property) => (
            <Pressable
              key={property.id}
              style={({ pressed }) => [
                styles.propertyCard,
                pressed && styles.cardPressed,
              ]}
              onPress={() =>
                router.push({
                  pathname: "/edit-property",
                  params: { propertyId: property.id },
                })
              }
            >
              <View style={styles.cardTop}>
                <View style={styles.typeIcon}>
                  <Icon
                    name={
                      PROPERTY_TYPE_ICONS[property.property_type.toLowerCase()] ??
                      "home-outline"
                    }
                    size="lg"
                    color={theme.colors.primary[600]}
                  />
                </View>

                <View style={styles.cardInfo}>
                  <Text style={styles.propertyTitle} numberOfLines={2}>
                    {property.title}
                  </Text>
                  <Text style={styles.propertyType}>
                    {property.property_type}
                  </Text>
                  <Text style={styles.propertyPrice}>
                    {formatPrice(property.price)}
                  </Text>
                  <Text style={styles.propertyAddress} numberOfLines={1}>
                    {property.address} · {property.pincode}
                  </Text>
                </View>
              </View>

              <View style={styles.cardFooter}>
                <Badge variant={getStatusBadgeVariant(property.status)} size="sm">
                  {property.status.charAt(0).toUpperCase() +
                    property.status.slice(1)}
                </Badge>

                <Text style={styles.listedDate}>
                  Listed {formatDate(property.created_at)}
                </Text>

                <Icon
                  name="chevron-forward-outline"
                  size="md"
                  color={theme.colors.text.quaternary}
                />
              </View>
              </Pressable>
          ))}
          </View>
        </View>
      )}

      <Text style={styles.footer}>
        Your business. Your properties. Nestora.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },

  content: {
    padding: theme.space.xl,
    paddingTop: theme.space["2xl"],
    paddingBottom: theme.space["4xl"],
  },

  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: theme.space["2xl"],
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.background.secondary,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    alignItems: "center",
    justifyContent: "center",
    marginRight: theme.space.md,
    ...theme.shadows.xs,
  },

  pressed: {
    opacity: 0.82,
  },

  headerText: {
    flex: 1,
  },

  eyebrow: {
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: theme.colors.text.tertiary,
  },

  title: {
    fontSize: theme.typography.fontSize["3xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.primary[800],
    marginTop: theme.space.xs,
  },

  subtitle: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
    marginTop: theme.space.xs,
    lineHeight:
      theme.typography.lineHeight.relaxed * theme.typography.fontSize.sm,
  },

  summaryCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.background.inverse,
    borderRadius: theme.borderRadius["3xl"],
    padding: theme.space.lg,
    marginBottom: theme.space["2xl"],
    ...theme.shadows.md,
  },

  summaryIconContainer: {
    width: 50,
    height: 50,
    borderRadius: theme.borderRadius.xl,
    backgroundColor: theme.colors.primary[700],
    alignItems: "center",
    justifyContent: "center",
    marginRight: theme.space.md,
  },

  summaryContent: {
    flex: 1,
  },

  summaryNumber: {
    color: theme.colors.accent[300],
    fontSize: theme.typography.fontSize["3xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
  },

  summaryLabel: {
    color: theme.colors.primary[200],
    fontSize: theme.typography.fontSize.sm,
    marginTop: theme.space.xs,
  },

  loadingList: {
    gap: theme.space.md,
  },

  list: {
    gap: theme.space.lg,
  },

  loadingText: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
    textAlign: "center",
    marginTop: theme.space.sm,
  },

  propertyCard: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius["3xl"],
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    padding: theme.space.lg,
    ...theme.shadows.sm,
  },

  cardPressed: {
    opacity: 0.82,
  },

  cardTop: {
    flexDirection: "row",
    marginBottom: theme.space.md,
  },

  typeIcon: {
    width: 48,
    height: 48,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: theme.colors.primary[100],
    alignItems: "center",
    justifyContent: "center",
    marginRight: theme.space.md,
  },

  cardInfo: {
    flex: 1,
  },

  propertyTitle: {
    fontSize: theme.typography.fontSize.base,
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.text.primary,
    lineHeight:
      theme.typography.lineHeight.relaxed * theme.typography.fontSize.base,
  },

  propertyType: {
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.semibold,
    color: theme.colors.primary[600],
    textTransform: "capitalize",
    marginTop: theme.space.xs,
  },

  propertyPrice: {
    fontSize: theme.typography.fontSize.xl,
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.primary[800],
    marginTop: theme.space.xs,
  },

  propertyAddress: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
    marginTop: theme.space.xs,
  },

  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: theme.space.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.light,
  },

  listedDate: {
    flex: 1,
    fontSize: theme.typography.fontSize.xs,
    color: theme.colors.text.quaternary,
    marginLeft: theme.space.sm,
  },

  footer: {
    textAlign: "center",
    color: theme.colors.text.quaternary,
    fontSize: theme.typography.fontSize.xs,
    marginTop: theme.space["3xl"],
  },
});
