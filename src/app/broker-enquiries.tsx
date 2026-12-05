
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
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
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

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  new: { bg: "#FFF8E1", text: "#946000" },
  assigned: { bg: "#FFF8E1", text: "#946000" },
  accepted: { bg: "#E8F5E9", text: "#2E7D32" },
  in_progress: { bg: "#E3F2FD", text: "#1565C0" },
  closed: { bg: "#F5F5F5", text: "#757575" },
  rejected: { bg: "#FDEDEC", text: "#C62828" },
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
      <TouchableOpacity onPress={() => router.back()} style={styles.backLink}>
        <Text style={styles.backText}>← Broker Dashboard</Text>
      </TouchableOpacity>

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
          <ActivityIndicator size="large" color="#173F35" />
          <Text style={styles.stateText}>Loading enquiries…</Text>
        </View>
      )}

      {!!error && (
        <Card style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
          <Button
            title="Try again"
            variant="outline"
            size="sm"
            onPress={loadEnquiries}
            style={{ marginTop: 12 }}
          />
        </Card>
      )}

      {!loading && !error && enquiries.length === 0 && (
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>📩</Text>
          <Text style={styles.emptyTitle}>No enquiries yet</Text>
          <Text style={styles.emptyText}>
            Property enquiries assigned to your account will appear here.
          </Text>
        </Card>
      )}

      {!loading &&
        !error &&
        sortedByPriority.map((enquiry) => {
          const s = enquiry.status.toLowerCase();
          const colors = STATUS_COLORS[s] ?? { bg: "#F5F5F5", text: "#757575" };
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
                  <View style={[styles.statusChip, { backgroundColor: colors.bg }]}>
                    <Text style={[styles.statusText, { color: colors.text }]}>
                      {enquiry.status}
                    </Text>
                  </View>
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
                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={() => { void handleAction(enquiry.id, "accepted"); }}
                          disabled={updatingIds.has(enquiry.id)}
                          style={styles.acceptButton}
                        >
                          <Text style={styles.acceptButtonText}>
                            {updatingIds.has(enquiry.id) ? "Accepting…" : "✓ Accept"}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={() => { confirmReject(enquiry.id); }}
                          style={styles.rejectButton}
                        >
                          <Text style={styles.rejectButtonText}>✗ Reject</Text>
                        </TouchableOpacity>
                      </View>
                      <Text style={styles.newBadge}>NEW</Text>
                    </>
                  ) : s === "accepted" ? (
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => { void handleAction(enquiry.id, "in_progress"); }}
                      disabled={updatingIds.has(enquiry.id)}
                      style={styles.followUpButton}
                    >
                      <Text style={styles.followUpButtonText}>
                        {updatingIds.has(enquiry.id) ? "Starting…" : "▶ Start Follow-Up"}
                      </Text>
                    </TouchableOpacity>
                  ) : s === "in_progress" ? (
                    <View style={styles.cardFooterRow}>
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => { confirmClose(enquiry.id); }}
                        disabled={updatingIds.has(enquiry.id)}
                        style={styles.closeButton}
                      >
                        <Text style={styles.closeButtonText}>
                          {updatingIds.has(enquiry.id) ? "Closing…" : "⏹ Close"}
                        </Text>
                      </TouchableOpacity>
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
  container: { flex: 1, backgroundColor: "#F8F8F5" },
  content: { padding: 20, paddingTop: 24, paddingBottom: 40 },
  backLink: { paddingVertical: 4 },
  backText: { color: "#47765E", fontSize: 14, fontWeight: "600" },
  heading: {
    fontSize: 27,
    fontWeight: "700",
    color: "#173F35",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: "#777",
    lineHeight: 21,
    marginBottom: 24,
  },
  summaryCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    backgroundColor: "#173F35",
    borderRadius: 18,
    paddingVertical: 22,
    marginBottom: 30,
  },
  summaryItem: { alignItems: "center", flex: 1 },
  summaryNumber: {
    fontSize: 28,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  newNumber: { color: "#FFD74D" },
  summaryLabel: { fontSize: 12, color: "#D5E2DA", marginTop: 5 },
  summaryDivider: { width: 1, height: 42, backgroundColor: "#557568" },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: "#202A25" },
  count: { fontSize: 12, color: "#777" },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: "#EAECE8",
    marginBottom: 16,
  },
  cardNew: {
    borderColor: "#FFD74D",
    borderWidth: 1.5,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  cardIdRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  newDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#D4A017",
    flexShrink: 0,
  },
  enquiryId: { flex: 1, fontSize: 12, fontWeight: "700", color: "#888" },
  statusChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: { fontSize: 12, fontWeight: "700" },
  propertyLabel: {
    fontSize: 17,
    fontWeight: "700",
    color: "#263B30",
    marginBottom: 4,
  },
  propertyId: { fontSize: 12, color: "#777", marginBottom: 12 },
  divider: { height: 1, backgroundColor: "#ECEEE9", marginVertical: 12 },
  msgLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
    color: "#999",
    marginBottom: 7,
  },
  message: { fontSize: 15, color: "#263B30", lineHeight: 22 },
  customerId: { fontSize: 12, color: "#888", marginTop: 12 },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
  },
  actionButtonsRow: {
    flexDirection: "row",
    gap: 8,
    flex: 1,
  },
  acceptButton: {
    flex: 1,
    backgroundColor: "#173F35",
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 12,
    alignItems: "center",
  },
  acceptButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  rejectButton: {
    flex: 1,
    backgroundColor: "#C62828",
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 12,
    alignItems: "center",
  },
  rejectButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  followUpButton: {
    borderWidth: 1.5,
    borderColor: "#173F35",
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  followUpButtonText: {
    color: "#173F35",
    fontSize: 14,
    fontWeight: "700",
  },
  cardFooterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  closeButton: {
    borderWidth: 1.5,
    borderColor: "#757575",
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 16,
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  closeButtonText: {
    color: "#37474F",
    fontSize: 14,
    fontWeight: "700",
  },
  tapHint: { fontSize: 13, color: "#47765E", fontWeight: "600" },
  newBadge: {
    fontSize: 11,
    fontWeight: "800",
    color: "#D4A017",
    letterSpacing: 1.2,
    marginLeft: 8,
  },
  stateCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 32,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#EAECE8",
  },
  stateText: { color: "#777", fontSize: 14, marginTop: 12, textAlign: "center" },
  errorCard: { borderWidth: 1, borderColor: "#EF9A9A", marginBottom: 16 },
  errorText: { color: "#C62828", fontSize: 14, lineHeight: 21 },
  emptyCard: { alignItems: "center", padding: 32, marginBottom: 16 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#173F35",
    marginBottom: 8,
  },
  emptyText: { fontSize: 14, color: "#777", lineHeight: 21, textAlign: "center" },
  footer: {
    textAlign: "center",
    color: "#929890",
    fontSize: 12,
    marginTop: 32,
  },
});
