
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View, Text } from "react-native";
import { theme } from "../constants/theme";
import { Badge } from "../components/ui/Badge";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorState } from "../components/ui/ErrorState";
import { PropertyCardSkeleton } from "../components/ui/Skeletons";
import { StatTile } from "../components/ui/StatTile";
import { getAdminEnquiries, type BrokerEnquiryResponse } from "../services/api";

type AdminEnquiry = BrokerEnquiryResponse & {
  broker_name?: string | null;
  property_title?: string | null;
};

const STATUS_ORDER = ["new", "accepted", "in_progress", "closed", "rejected"];

const STATUS_STYLES: Record<string, { variant: "warning" | "success" | "info" | "default" | "error"; label: string }> = {
  new: { variant: "warning", label: "New" },
  accepted: { variant: "success", label: "Accepted" },
  in_progress: { variant: "info", label: "In Progress" },
  closed: { variant: "default", label: "Closed" },
  rejected: { variant: "error", label: "Rejected" },
};

export default function AdminEnquiriesScreen() {
  const [enquiries, setEnquiries] = useState<AdminEnquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | "new">("all");

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAdminEnquiries();
      setEnquiries(Array.isArray(data) ? data : []);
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

  const filtered = filter === "new"
    ? enquiries.filter((e) => e.status.toLowerCase() === "new")
    : enquiries;

  const newCount = enquiries.filter((e) => e.status.toLowerCase() === "new").length;
  const activeCount = enquiries.filter((e) => {
    const s = e.status.toLowerCase();
    return s === "accepted" || s === "in_progress";
  }).length;
  const rejectedCount = enquiries.filter((e) => e.status.toLowerCase() === "rejected").length;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.eyebrow}>Admin console</Text>
      <Text style={styles.heading}>Enquiry Dashboard</Text>
      <Text style={styles.subtitle}>
        Monitor all customer enquiries across brokers in real-time.
      </Text>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <StatTile label="Total" value={enquiries.length} icon="receipt-outline" tone="primary" />
        <StatTile label="New" value={newCount} icon="mail-unread-outline" tone="warning" />
        <StatTile label="Active" value={activeCount} icon="time-outline" tone="success" />
        <StatTile label="Rejected" value={rejectedCount} icon="close-circle-outline" tone="error" />
      </View>

      {/* Filter tabs */}
      <View style={styles.filterRow}>
        <Pressable
          style={({ pressed }) => [
            styles.filterTab,
            filter === "all" && styles.filterTabActive,
            pressed && styles.filterTabPressed,
          ]}
          onPress={() => setFilter("all")}
        >
          <Text style={[styles.filterText, filter === "all" && styles.filterTextActive]}>
            All ({enquiries.length})
          </Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.filterTab,
            filter === "new" && styles.filterTabActive,
            pressed && styles.filterTabPressed,
          ]}
          onPress={() => setFilter("new")}
        >
          <Text style={[styles.filterText, filter === "new" && styles.filterTextActive]}>
            New ({newCount})
          </Text>
        </Pressable>
      </View>

      {loading && (
        <View style={styles.list}>
          {[0, 1, 2].map((key) => (
            <PropertyCardSkeleton key={key} variant="horizontal" />
          ))}
        </View>
      )}

      {error && (
        <ErrorState
          title="Couldn't load enquiries"
          message={error}
          actionLabel="Try again"
          onAction={loadEnquiries}
        />
      )}

      {!loading && !error && filtered.length === 0 && (
        <EmptyState
          icon="chatbox-ellipses-outline"
          title={filter === "new" ? "No new enquiries" : "No enquiries found"}
          message={
            filter === "new"
              ? "All enquiries have been reviewed."
              : "Enquiries from brokers will appear here once submitted."
          }
        />
      )}

      {!loading &&
        !error &&
        filtered
          .sort((a, b) => {
            const aIdx = STATUS_ORDER.indexOf(a.status.toLowerCase());
            const bIdx = STATUS_ORDER.indexOf(b.status.toLowerCase());
            return aIdx - bIdx;
          })
          .map((enquiry) => {
            const s = enquiry.status.toLowerCase();
            const st = STATUS_STYLES[s] ?? { variant: "default", label: enquiry.status };

            return (
              <Card key={enquiry.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.idRow}>
                    <Text style={styles.enquiryId} numberOfLines={1}>
                      {enquiry.id}
                    </Text>
                    {s === "new" && (
                      <View style={styles.unreadDot} />
                    )}
                  </View>
                  <Badge variant={st.variant} size="sm">
                    {st.label}
                  </Badge>
                </View>

                <Text style={styles.sectionLabel}>PROPERTY</Text>
                <Text style={styles.propertyId}>
                  {enquiry.property_id ?? "—"}
                </Text>

                <Text style={[styles.sectionLabel, styles.sectionLabelMt]}>CUSTOMER</Text>
                <Text style={styles.customerId}>
                  {enquiry.customer_id ?? "—"}
                </Text>

                {enquiry.customer_message && (
                  <>
                    <Text style={[styles.sectionLabel, styles.sectionLabelMt]}>MESSAGE</Text>
                    <Text style={styles.message} numberOfLines={2}>
                      {enquiry.customer_message}
                    </Text>
                  </>
                )}

                <Text style={styles.assignedLabel}>
                  Assigned broker: {enquiry.assigned_broker_id ?? "Unassigned"}
                </Text>
              </Card>
            );
          })}

      <Text style={styles.footer}>Nestora Admin Panel</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background.primary },
  content: { padding: theme.space.xl, paddingTop: theme.space["2xl"], paddingBottom: theme.space["3xl"] },
  heading: {
    fontSize: theme.typography.fontSize["3xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.primary[800],
    letterSpacing: -0.5,
    marginBottom: theme.space.xs,
  },
  eyebrow: {
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: theme.colors.text.tertiary,
    marginBottom: theme.space.xs,
  },
  subtitle: {
    fontSize: theme.typography.fontSize.base,
    color: theme.colors.text.tertiary,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.base,
    marginBottom: theme.space.xl,
  },
  statsRow: {
    flexDirection: "row",
    gap: theme.space.md,
    marginBottom: theme.space.xl,
  },
  filterRow: {
    flexDirection: "row",
    gap: theme.space.md,
    marginBottom: theme.space.xl,
  },
  filterTab: {
    flex: 1,
    paddingVertical: theme.space.md,
    paddingHorizontal: theme.space.lg,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: theme.colors.background.secondary,
    borderWidth: 1,
    borderColor: theme.colors.border.main,
    alignItems: "center",
  },
  filterTabActive: {
    backgroundColor: theme.colors.primary[800],
    borderColor: theme.colors.primary[800],
  },
  filterTabPressed: {
    opacity: 0.8,
  },
  filterText: {
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.semibold,
    color: theme.colors.text.secondary,
  },
  filterTextActive: {
    color: theme.colors.text.inverse,
  },
  card: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius["3xl"],
    padding: theme.space.lg,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    marginBottom: theme.space.lg,
    ...theme.shadows.sm,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.space.lg,
  },
  idRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    minWidth: 0,
    gap: theme.space.sm,
  },
  enquiryId: {
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.quaternary,
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.accent[500],
    flexShrink: 0,
  },
  sectionLabel: {
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: 1,
    color: theme.colors.text.tertiary,
    marginBottom: theme.space.xs,
    marginTop: theme.space.md,
  },
  sectionLabelMt: {
    marginTop: theme.space.md,
  },
  propertyId: {
    fontSize: theme.typography.fontSize.base,
    color: theme.colors.text.primary,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  customerId: {
    fontSize: theme.typography.fontSize.base,
    color: theme.colors.text.primary,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  message: {
    fontSize: theme.typography.fontSize.base,
    color: theme.colors.text.secondary,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.base,
  },
  assignedLabel: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
    marginTop: theme.space.md,
    fontStyle: "italic",
  },
  list: {
    gap: theme.space.lg,
    marginTop: theme.space.xl,
  },
  footer: {
    textAlign: "center",
    color: theme.colors.text.quaternary,
    fontSize: theme.typography.fontSize.xs,
    marginTop: theme.space["2xl"],
  },
});
