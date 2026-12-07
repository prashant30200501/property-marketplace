import { router, useNavigation, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  getMyEnquiries,
  isAwaitingBrokerResponse,
  type CustomerEnquiryResponse,
} from "../services/api";
import { theme } from "../constants/theme";
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Icon,
  PropertyCardSkeleton,
} from "../components/ui";

type StatusKey =
  | "new"
  | "assigned"
  | "accepted"
  | "in_progress"
  | "closed"
  | "rejected";

const statusLabels: Record<StatusKey, string> = {
  new: "Awaiting broker",
  assigned: "Broker assigned",
  accepted: "Accepted",
  in_progress: "In progress",
  closed: "Closed",
  rejected: "Rejected",
};

function statusBadgeVariant(status: string) {
  switch (status) {
    case "accepted":
    case "in_progress":
      return "status-available" as const;
    case "closed":
      return "status-sold" as const;
    case "rejected":
      return "status-inactive" as const;
    default:
      return "status-pending" as const;
  }
}

function statusLabel(status: string): string {
  return (statusLabels as Record<string, string>)[status] ?? "Awaiting broker";
}

function formatPrice(value: number | string | null | undefined): string | null {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num === 0) return null;
  return `₹${num.toLocaleString("en-IN")}`;
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function MyEnquiries() {
  const navigation = useNavigation();
  const canGoBack = typeof navigation.canGoBack === "function" ? navigation.canGoBack() : false;
  const [enquiries, setEnquiries] = useState<CustomerEnquiryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadEnquiries = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getMyEnquiries();
      setEnquiries(data);
    } catch (e) {
      console.error("Failed to load enquiries:", e);
      setError(e instanceof Error ? e.message : "Unable to load your enquiries.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadEnquiries();
    }, [loadEnquiries])
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        {canGoBack ? (
          <Pressable
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
            onPress={() => navigation.goBack()}
            accessibilityLabel="Go back"
            hitSlop={10}
          >
            <Icon name="arrow-back" size="md" color={theme.colors.text.primary} />
          </Pressable>
        ) : (
          <View style={styles.backButton} />
        )}
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Customer activity</Text>
          <Text style={styles.heading}>My Enquiries</Text>
          <Text style={styles.subtitle}>
            Track your property enquiries and their progress.
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.list}>
          {[0, 1, 2].map((key) => (
            <PropertyCardSkeleton key={key} variant="horizontal" />
          ))}
        </View>
      ) : error ? (
        <ErrorState
          title="Couldn't load your enquiries"
          message={error}
          actionLabel="Try again"
          onAction={loadEnquiries}
        />
      ) : enquiries.length > 0 ? (
        <View style={styles.list}>
          {enquiries.map((enquiry) => {
            const price = formatPrice(enquiry.property_price);
            const awaiting = isAwaitingBrokerResponse(enquiry);

            return (
              <View
                key={enquiry.id}
                style={styles.card}
              >
                <View style={styles.topRow}>
                  <Badge
                    variant={statusBadgeVariant(enquiry.status)}
                    size="sm"
                    dot
                  >
                    {statusLabel(enquiry.status)}
                  </Badge>
                  <Text style={styles.reference}>
                    {formatDate(enquiry.created_at)}
                  </Text>
                </View>

                <Text style={styles.propertyTitle} numberOfLines={2}>
                  {enquiry.property_title || "Property"}
                </Text>

                {(enquiry.property_address || enquiry.property_pincode) ? (
                  <View style={styles.locationRow}>
                    <Icon
                      name="pin-outline"
                      size="xs"
                      color={theme.colors.text.tertiary}
                    />
                    <Text style={styles.location} numberOfLines={1}>
                      {[enquiry.property_address, enquiry.property_pincode]
                        .filter(Boolean)
                        .join(" · ")}
                    </Text>
                  </View>
                ) : null}

                {price ? <Text style={styles.price}>{price}</Text> : null}

                {enquiry.customer_message ? (
                  <Text style={styles.message} numberOfLines={2}>
                    “{enquiry.customer_message}”
                  </Text>
                ) : null}

                {enquiry.assigned_broker_name ? (
                  <View style={styles.divider} />
                ) : awaiting ? (
                  <View style={styles.divider} />
                ) : null}

                {enquiry.assigned_broker_name ? (
                  <View style={styles.brokerRow}>
                    <View style={styles.brokerChip}>
                      <Icon
                        name="person-circle-outline"
                        size="sm"
                        color={theme.colors.primary[600]}
                      />
                    </View>
                    <View style={styles.brokerText}>
                      <Text style={styles.brokerName} numberOfLines={1}>
                        {enquiry.assigned_broker_name}
                        {enquiry.assigned_broker_business_name
                          ? ` · ${enquiry.assigned_broker_business_name}`
                          : ""}
                      </Text>
                    </View>
                  </View>
                ) : awaiting ? (
                  <Text style={styles.assignmentHint}>
                    A broker will be assigned to your enquiry soon.
                  </Text>
                ) : null}
              </View>
            );
          })}
        </View>
      ) : (
        <EmptyState
          icon="chatbox-ellipses-outline"
          title="No enquiries yet"
          message="When you enquire about a property, it will show up here."
        />
      )}

      <View style={styles.actions}>
        <Button
          title="Explore properties"
          variant="primary"
          leftIcon={<Icon name="compass" size="sm" color={theme.colors.text.inverse} />}
          onPress={() => router.push("/properties")}
        />
      </View>

      <Text style={styles.disclaimer}>
        Enquiries are shared directly with Nestora brokers.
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
    paddingBottom: theme.space["3xl"],
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.space.md,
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
    marginTop: 2,
  },
  pressed: {
    opacity: 0.7,
  },
  header: {
    flex: 1,
  },
  eyebrow: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  heading: {
    fontSize: theme.typography.fontSize["3xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.primary[800],
    letterSpacing: -0.5,
    marginTop: theme.space.xs,
  },
  subtitle: {
    fontSize: theme.typography.fontSize.base,
    color: theme.colors.text.tertiary,
    marginTop: theme.space.xs,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.base,
  },
  list: {
    gap: theme.space.lg,
    marginTop: theme.space.lg,
  },
  card: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius["3xl"],
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    padding: theme.space.lg,
    gap: theme.space.sm,
    ...theme.shadows.sm,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  reference: {
    fontSize: theme.typography.fontSize.xs,
    color: theme.colors.text.quaternary,
    fontWeight: theme.typography.fontWeight.bold,
  },
  propertyTitle: {
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.xs,
  },
  location: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
    flex: 1,
  },
  price: {
    fontSize: theme.typography.fontSize["2xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.primary[900],
    letterSpacing: -0.5,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border.light,
    marginTop: theme.space.xs,
  },
  message: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.secondary,
    fontStyle: "italic",
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.sm,
  },
  brokerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
    marginTop: theme.space.xs,
    backgroundColor: theme.colors.primary[50],
    borderRadius: theme.borderRadius.xl,
    padding: theme.space.sm,
  },
  brokerChip: {
    width: 32,
    height: 32,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.primary[100],
    alignItems: "center",
    justifyContent: "center",
  },
  brokerText: {
    flex: 1,
  },
  brokerName: {
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.primary[800],
  },
  assignmentHint: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
    backgroundColor: theme.colors.warning.light,
    borderRadius: theme.borderRadius.lg,
    padding: theme.space.sm,
  },
  actions: {
    marginTop: theme.space.xl,
  },
  disclaimer: {
    textAlign: "center",
    color: theme.colors.text.quaternary,
    fontSize: theme.typography.fontSize.xs,
    marginTop: theme.space.lg,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.xs,
  },
});
