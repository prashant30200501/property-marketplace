
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { theme } from "../constants/theme";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { Card } from "../components/ui/Card";
import { Icon } from "../components/ui/Icon";
import { EmptyState, ErrorState } from "../components/ui";
import {
    getBrokerEnquiries,
    isAwaitingBrokerResponse,
    updateBrokerEnquiryStatus,
    type BrokerEnquiryResponse,
} from "../services/api";

const STATUS_ORDER = [
  "new",
  "assigned",
  "accepted",
  "in_progress",
  "closed",
  "rejected",
];

// Status badges follow the same mapping as the customer-facing
// my-enquiries screen (Badge status-* variants from the design system).
const STATUS_BADGE: Record<string, "status-pending" | "status-available" | "status-sold" | "status-inactive"> = {
  new: "status-pending",
  assigned: "status-pending",
  accepted: "status-available",
  in_progress: "status-available",
  closed: "status-sold",
  rejected: "status-inactive",
};

export default function BrokerEnquiriesScreen() {
  const [enquiries, setEnquiries] = useState<BrokerEnquiryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingIds, setUpdatingIds] = useState<Set<string>>(new Set());

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getBrokerEnquiries();
      setEnquiries(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load enquiries.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadEnquiries();
    }, [loadEnquiries])
  );

  // "New" = still awaiting the broker's response (customer-created `new`
  // or admin-`assigned`). Same definition as the dashboard stat.
  const newCount = enquiries.filter((e) =>
    isAwaitingBrokerResponse(e)
  ).length;
  const acceptedCount = enquiries.filter((e) => e.status.toLowerCase() === "accepted").length;
  const inProgressCount = enquiries.filter((e) => e.status.toLowerCase() === "in_progress").length;

  const sortedByPriority = [...enquiries].sort((a, b) => {
    const aIdx = STATUS_ORDER.indexOf(a.status.toLowerCase());
    const bIdx = STATUS_ORDER.indexOf(b.status.toLowerCase());
    return aIdx - bIdx;
  });

  async function handleAction(enquiryId: string, newStatus: "accepted" | "rejected" | "in_progress" | "closed") {
    setUpdatingIds((prev) => new Set(prev).add(enquiryId));
    try {
      const updated = await updateBrokerEnquiryStatus(enquiryId, { status: newStatus });
      setEnquiries((prev) => prev.map((e) => e.id === enquiryId ? updated : e));
    } catch (err) {
      Alert.alert("Error", err instanceof Error ? err.message : `Failed to ${newStatus} enquiry.`);
    } finally {
      setUpdatingIds((prev) => {
        const next = new Set(prev);
        next.delete(enquiryId);
        return next;
      });
    }
  }

  function confirmReject(enquiryId: string) {
    Alert.alert(
      "Reject Enquiry",
      "Are you sure you want to reject this enquiry? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Reject", style: "destructive", onPress: () => void handleAction(enquiryId, "rejected") },
      ]
    );
  }

  function confirmClose(enquiryId: string) {
    Alert.alert(
      "Close Enquiry",
      "Close this enquiry? You can no longer move it after closing.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Close", style: "destructive", onPress: () => void handleAction(enquiryId, "closed") },
      ]
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity
        onPress={() => router.back()}
        style={styles.backLink}
        hitSlop={8}
      >
        <Icon name="arrow-back-outline" size="sm" color={theme.colors.primary[600]} />
        <Text style={styles.backText}>Broker Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.eyebrow}>Broker activity</Text>
      <Text style={styles.heading}>Customer Enquiries</Text>
      <Text style={styles.subtitle}>
        Manage interested customers and follow up on their property enquiries.
      </Text>

      {/* Stats summary */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryNumber}>{enquiries.length}</Text>
          <Text style={styles.summaryLabel}>Total</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryNumber, styles.newNumber]}>{newCount}</Text>
          <Text style={styles.summaryLabel}>New</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryNumber}>{acceptedCount + inProgressCount}</Text>
          <Text style={styles.summaryLabel}>Active</Text>
        </View>
      </View>

      {/* Section header */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Assigned enquiries</Text>
        <Text style={styles.count}>{enquiries.length} records</Text>
      </View>

      {loading && (
        <View style={styles.stateCard}>
          <ActivityIndicator size="large" color={theme.colors.primary[800]} />
          <Text style={styles.stateText}>Loading enquiries…</Text>
        </View>
      )}

      {!!error && (
        <ErrorState
          title="Couldn't load enquiries"
          message={error}
          actionLabel="Try again"
          onAction={loadEnquiries}
        />
      )}

      {!loading && !error && enquiries.length === 0 && (
        <EmptyState
          icon="chatbox-ellipses-outline"
          title="No enquiries yet"
          message="Property enquiries assigned to your account will appear here."
        />
      )}

      {!loading &&
        !error &&
        sortedByPriority.map((enquiry) => {
          const s = enquiry.status.toLowerCase();
          const badgeVariant = STATUS_BADGE[s] ?? "status-pending";
          // `new` (customer-created) and `assigned` (admin-assigned) both mean
          // "awaiting your response" -> show the Accept/Reject actions.
          const isNew = isAwaitingBrokerResponse(enquiry);

          return (
            <TouchableOpacity
              key={enquiry.id}
              activeOpacity={0.85}
              onPress={() =>
                router.push({
                  pathname: "/broker-enquiry-details",
                  params: { enquiryId: enquiry.id },
                })
              }
            >
              <Card style={[styles.card, isNew && styles.cardNew]}>
                <View style={styles.cardTop}>
                  <View style={styles.cardIdRow}>
                    {isNew && <View style={styles.newDot} />}
                    <Text style={styles.enquiryId} numberOfLines={1}>
                      {enquiry.id}
                    </Text>
                  </View>
                  <Badge variant={badgeVariant} size="sm" dot={isNew}>
                    {enquiry.status}
                  </Badge>
                </View>

                <Text style={styles.propertyLabel}>Property enquiry</Text>
                <Text style={styles.propertyId}>ID: {enquiry.property_id}</Text>

                <View style={styles.divider} />

                <Text style={styles.msgLabel}>CUSTOMER MESSAGE</Text>
                <Text style={styles.message} numberOfLines={3}>
                  {enquiry.customer_message ?? "No message provided."}
                </Text>

                <Text style={styles.customerId}>Customer: {enquiry.customer_id}</Text>

                <View style={styles.cardFooter}>
                  {isNew ? (
                    <>
                      <View style={styles.actionButtonsRow}>
                        <Button
                          title="Accept"
                          variant="primary"
                          size="sm"
                          leftIcon={<Icon name="checkmark-outline" size="sm" />}
                          disabled={updatingIds.has(enquiry.id)}
                          loading={updatingIds.has(enquiry.id)}
                          onPress={() => { void handleAction(enquiry.id, "accepted"); }}
                          style={styles.actionButton}
                        />
                        <Button
                          title="Reject"
                          variant="destructive"
                          size="sm"
                          leftIcon={<Icon name="close-outline" size="sm" />}
                          onPress={() => { confirmReject(enquiry.id); }}
                          style={styles.actionButton}
                        />
                      </View>
                      <Badge variant="accent" size="sm">
                        NEW
                      </Badge>
                    </>
                  ) : s === "accepted" ? (
                    <Button
                      title="Start Follow-Up"
                      variant="outline"
                      size="sm"
                      leftIcon={<Icon name="play-outline" size="sm" />}
                      disabled={updatingIds.has(enquiry.id)}
                      loading={updatingIds.has(enquiry.id)}
                      onPress={() => { void handleAction(enquiry.id, "in_progress"); }}
                      style={styles.actionButton}
                    />
                  ) : s === "in_progress" ? (
                    <View style={styles.cardFooterRow}>
                      <Button
                        title="Close"
                        variant="secondary"
                        size="sm"
                        leftIcon={<Icon name="stop-outline" size="sm" />}
                        disabled={updatingIds.has(enquiry.id)}
                        loading={updatingIds.has(enquiry.id)}
                        onPress={() => { confirmClose(enquiry.id); }}
                        style={styles.actionButton}
                      />
                      <Text style={styles.tapHint}>Tap for details</Text>
                    </View>
                  ) : null}
                  {(s === "closed" || s === "rejected") && (
                    <Text style={styles.tapHint}>Tap to view details</Text>
                  )}
                </View>
              </Card>
            </TouchableOpacity>
          );
        })}

      <Text style={styles.footer}>Nestora Broker Portal</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background.primary },
  content: { padding: theme.space.xl, paddingTop: theme.space["2xl"], paddingBottom: theme.space["3xl"] },
  backLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.xs,
    paddingVertical: theme.space.xs,
    marginBottom: theme.space.md,
  },
  backText: {
    color: theme.colors.primary[600],
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  eyebrow: {
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: theme.colors.text.tertiary,
    marginBottom: theme.space.xs,
  },
  heading: {
    fontSize: theme.typography.fontSize["3xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.primary[800],
    marginBottom: theme.space.sm,
  },
  subtitle: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.sm,
    marginBottom: theme.space["2xl"],
  },
  summaryCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    backgroundColor: theme.colors.background.inverse,
    borderRadius: theme.borderRadius["3xl"],
    paddingVertical: theme.space["2xl"],
    marginBottom: theme.space["3xl"],
    ...theme.shadows.md,
  },
  summaryItem: { alignItems: "center", flex: 1 },
  summaryNumber: {
    fontSize: theme.typography.fontSize["3xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.text.inverse,
  },
  newNumber: { color: theme.colors.accent[300] },
  summaryLabel: {
    fontSize: theme.typography.fontSize.xs,
    color: theme.colors.primary[200],
    marginTop: theme.space.xs,
  },
  summaryDivider: {
    width: 1,
    height: 42,
    backgroundColor: theme.colors.primary[700],
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.space.lg,
  },
  sectionTitle: {
    fontSize: theme.typography.fontSize.xl,
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.text.primary,
  },
  count: { fontSize: theme.typography.fontSize.xs, color: theme.colors.text.tertiary },
  card: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius["3xl"],
    padding: theme.space.lg,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    marginBottom: theme.space.lg,
    ...theme.shadows.sm,
  },
  cardNew: {
    borderColor: theme.colors.accent[300],
    borderWidth: 1.5,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.space.md,
    gap: theme.space.sm,
  },
  cardIdRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    minWidth: 0,
    gap: theme.space.xs,
  },
  newDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.accent[500],
    flexShrink: 0,
  },
  enquiryId: {
    flex: 1,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.tertiary,
  },
  propertyLabel: {
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.text.primary,
    marginBottom: theme.space.xs,
  },
  propertyId: {
    fontSize: theme.typography.fontSize.xs,
    color: theme.colors.text.tertiary,
    marginBottom: theme.space.md,
  },
  divider: { height: 1, backgroundColor: theme.colors.border.light, marginVertical: theme.space.md },
  msgLabel: {
    ...theme.typography.styles.overline,
    color: theme.colors.text.quaternary,
    marginBottom: theme.space.sm,
  },
  message: {
    fontSize: theme.typography.fontSize.base,
    color: theme.colors.text.primary,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.base,
  },
  customerId: {
    fontSize: theme.typography.fontSize.xs,
    color: theme.colors.text.tertiary,
    marginTop: theme.space.md,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: theme.space.md,
    marginTop: theme.space.md,
  },
  actionButtonsRow: {
    flexDirection: "row",
    gap: theme.space.sm,
    flex: 1,
  },
  actionButton: { flex: 1 },
  cardFooterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.md,
    flex: 1,
  },
  tapHint: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.primary[600],
    fontWeight: theme.typography.fontWeight.semibold,
  },
  stateCard: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius["3xl"],
    padding: theme.space["3xl"],
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.colors.border.main,
    ...theme.shadows.sm,
  },
  stateText: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm,
    marginTop: theme.space.md,
    textAlign: "center",
  },
  footer: {
    textAlign: "center",
    color: theme.colors.text.quaternary,
    fontSize: theme.typography.fontSize.xs,
    marginTop: theme.space["2xl"],
  },
});
