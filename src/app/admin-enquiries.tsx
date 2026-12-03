
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { Badge } from "../components/ui/Badge";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import {
    getAdminEnquiries,
    type BrokerEnquiryResponse,
} from "../services/api";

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
      <Text style={styles.heading}>Enquiry Dashboard</Text>
      <Text style={styles.subtitle}>
        Monitor all customer enquiries across brokers in real-time.
      </Text>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <StatTile number={enquiries.length} label="Total" color="#173F35" />
        <StatTile number={newCount} label="New" color="#D4A017" />
        <StatTile number={activeCount} label="Active" color="#1565C0" />
        <StatTile number={rejectedCount} label="Rejected" color="#C62828" />
      </View>

      {/* Filter tabs */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterTab, filter === "all" && styles.filterTabActive]}
          onPress={() => setFilter("all")}
        >
          <Text style={[styles.filterText, filter === "all" && styles.filterTextActive]}>
            All ({enquiries.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterTab, filter === "new" && styles.filterTabActive]}
          onPress={() => setFilter("new")}
        >
          <Text style={[styles.filterText, filter === "new" && styles.filterTextActive]}>
            New ({newCount})
          </Text>
        </TouchableOpacity>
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
            title="Retry"
            variant="outline"
            size="sm"
            onPress={loadEnquiries}
            style={{ marginTop: 12 }}
          />
        </Card>
      )}

      {!loading && !error && filtered.length === 0 && (
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>🔍</Text>
          <Text style={styles.emptyTitle}>
            {filter === "new" ? "No new enquiries" : "No enquiries found"}
          </Text>
          <Text style={styles.emptyText}>
            {filter === "new"
              ? "All enquiries have been reviewed."
              : "Enquiries from brokers will appear here once submitted."}
          </Text>
        </Card>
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

function StatTile({
  number,
  label,
  color,
}: {
  number: number;
  label: string;
  color: string;
}) {
  return (
    <View style={styles.statTile}>
      <Text style={[styles.statNumber, { color }]}>{number}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F8F5" },
  content: { padding: 20, paddingTop: 24, paddingBottom: 40 },
  heading: {
    fontSize: 27,
    fontWeight: "700",
    color: "#173F35",
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: "#777",
    lineHeight: 21,
    marginBottom: 24,
  },
  statsRow: {
    flexDirection: "row",
    backgroundColor: "#173F35",
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 12,
    marginBottom: 20,
    justifyContent: "space-around",
  },
  statTile: { alignItems: "center", flex: 1 },
  statNumber: {
    fontSize: 24,
    fontWeight: "800",
  },
  statLabel: {
    fontSize: 11,
    color: "#D5E2DA",
    marginTop: 4,
  },
  filterRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 18,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#EAECE8",
    alignItems: "center",
  },
  filterTabActive: {
    backgroundColor: "#173F35",
    borderColor: "#173F35",
  },
  filterText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#777",
  },
  filterTextActive: {
    color: "#FFFFFF",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: "#EAECE8",
    marginBottom: 14,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  idRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  enquiryId: {
    fontSize: 12,
    fontWeight: "700",
    color: "#888",
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#D4A017",
    flexShrink: 0,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
    color: "#999",
    marginBottom: 6,
    marginTop: 12,
  },
  sectionLabelMt: {
    marginTop: 12,
  },
  propertyId: {
    fontSize: 13,
    color: "#263B30",
    fontWeight: "600",
  },
  customerId: {
    fontSize: 13,
    color: "#263B30",
    fontWeight: "600",
  },
  message: {
    fontSize: 14,
    color: "#526057",
    lineHeight: 21,
  },
  assignedLabel: {
    fontSize: 12,
    color: "#888",
    marginTop: 12,
    fontStyle: "italic",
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
