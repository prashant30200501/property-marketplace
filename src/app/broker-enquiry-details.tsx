
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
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
import { Badge } from "../components/ui/Badge";
import { Card } from "../components/ui/Card";
import {
    getBrokerEnquiry,
    updateBrokerEnquiryStatus,
    type BrokerEnquiryResponse,
} from "../services/api";

const STATUS_LABELS: Record<string, string> = {
  new: "New",
  assigned: "Assigned",
  accepted: "Accepted",
  rejected: "Rejected",
  in_progress: "In Progress",
  closed: "Closed",
};

const STATUS_BADGE: Record<string, "success" | "warning" | "error" | "info" | "default"> = {
  new: "warning",
  assigned: "warning",
  accepted: "success",
  rejected: "error",
  in_progress: "info",
  closed: "default",
};

export default function BrokerEnquiryDetailsScreen() {
  const { enquiryId } = useLocalSearchParams<{
    enquiryId: string;
  }>();

  const [enquiry, setEnquiry] =
    useState<BrokerEnquiryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  async function fetchEnquiry() {
    if (!enquiryId || Array.isArray(enquiryId)) {
      setError("Invalid enquiry ID.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = await getBrokerEnquiry(enquiryId);
      setEnquiry(data);
    } catch (err) {
      setEnquiry(null);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load enquiry."
      );
    } finally {
      setLoading(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      void fetchEnquiry();
    }, [enquiryId])
  );

  async function handleAccept() {
    if (!enquiry || !enquiryId) return;
    setUpdating(true);
    try {
      const updated = await updateBrokerEnquiryStatus(enquiryId, { status: "accepted" });
      setEnquiry(updated);
    } catch (err) {
      Alert.alert("Error", err instanceof Error ? err.message : "Failed to accept enquiry");
    } finally {
      setUpdating(false);
    }
  }

  async function handleReject() {
    if (!enquiry || !enquiryId) return;
    Alert.alert(
      "Reject Enquiry",
      "Are you sure you want to reject this enquiry? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reject",
          style: "destructive",
          onPress: async () => {
            setUpdating(true);
            try {
              const updated = await updateBrokerEnquiryStatus(enquiryId, { status: "rejected" });
              setEnquiry(updated);
            } catch (err) {
              Alert.alert("Error", err instanceof Error ? err.message : "Failed to reject enquiry");
            } finally {
              setUpdating(false);
            }
          },
        },
      ]
    );
  }

  async function handleStartFollowUp() {
    if (!enquiry || !enquiryId) return;
    setUpdating(true);
    try {
      const updated = await updateBrokerEnquiryStatus(enquiryId, { status: "in_progress" });
      setEnquiry(updated);
    } catch (err) {
      Alert.alert("Error", err instanceof Error ? err.message : "Failed to start follow-up");
    } finally {
      setUpdating(false);
    }
  }

  async function handleClose() {
    if (!enquiry || !enquiryId) return;
    Alert.alert(
      "Close Enquiry",
      "Close this enquiry? It can no longer be moved after closing.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Close",
          style: "destructive",
          onPress: async () => {
            setUpdating(true);
            try {
              const updated = await updateBrokerEnquiryStatus(enquiryId, { status: "closed" });
              setEnquiry(updated);
            } catch (err) {
              Alert.alert("Error", err instanceof Error ? err.message : "Failed to close enquiry");
            } finally {
              setUpdating(false);
            }
          },
        },
      ]
    );
  }

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#173F35" />
        <Text style={styles.muted}>Loading enquiry details...</Text>
      </View>
    );
  }

  if (error || !enquiry) {
    return (
      <View style={[styles.container, styles.content]}>
        <Text style={styles.heading}>
          {error.includes("404")
            ? "Enquiry not found"
            : "Unable to load enquiry"}
        </Text>
        <Text style={styles.muted}>
          {error || "This enquiry could not be found."}
        </Text>

        <Button
          title="Try Again"
          variant="primary"
          onPress={fetchEnquiry}
          style={{ marginTop: 20 }}
        />

        <Button
          title="Go Back"
          variant="ghost"
          onPress={() => router.back()}
          style={{ marginTop: 8 }}
        />
      </View>
    );
  }

  const currentStatus = enquiry.status.toLowerCase();
  const badgeVariant = STATUS_BADGE[currentStatus] ?? "default";
  const badgeLabel = STATUS_LABELS[currentStatus] ?? enquiry.status;

  // `new` and `assigned` both mean "awaiting your response" -> the broker
  // can Accept or Reject.
  const canAccept = currentStatus === "new" || currentStatus === "assigned";
  // Follow-up can only start from `accepted` (backend enforces this).
  const canStartFollowUp = currentStatus === "accepted";
  const canClose = currentStatus === "accepted" || currentStatus === "in_progress";

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Back to enquiries</Text>
        </TouchableOpacity>

        <Badge variant={badgeVariant} size="md">
          {badgeLabel}
        </Badge>
      </View>

      <Text style={styles.heading}>Enquiry Details</Text>
      <Text style={styles.reference}>{enquiry.id}</Text>

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>PROPERTY</Text>
        <Text style={styles.detailLabel}>Property ID</Text>
        <Text style={styles.value}>{enquiry.property_id ?? "Not available"}</Text>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>CUSTOMER</Text>
        <Text style={styles.detailLabel}>Customer ID</Text>
        <Text style={styles.value}>{enquiry.customer_id ?? "Not available"}</Text>

        <Text style={[styles.detailLabel, styles.messageLabel]}>
          Customer message
        </Text>
        <Text style={styles.message}>
          {enquiry.customer_message?.trim() || "No message was provided."}
        </Text>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>ASSIGNMENT</Text>
        <Text style={styles.detailLabel}>Assigned broker ID</Text>
        <Text style={styles.value}>{enquiry.assigned_broker_id ?? "Not assigned"}</Text>
      </Card>

      {/* Action Buttons */}
      <View style={styles.actionsSection}>
        <Text style={styles.actionsTitle}>Actions</Text>

        {canAccept && (
          <>
            <Button
              title="Accept Enquiry"
              variant="primary"
              size="lg"
              loading={updating}
              onPress={handleAccept}
              fullWidth
              style={styles.actionButton}
            />
            <Button
              title="Reject Enquiry"
              variant="destructive"
              size="lg"
              loading={updating}
              onPress={handleReject}
              fullWidth
              style={styles.actionButton}
            />
          </>
        )}

        {canStartFollowUp && (
          <Button
            title="Start Follow-Up"
            variant="outline"
            size="lg"
            loading={updating}
            onPress={handleStartFollowUp}
            fullWidth
            style={styles.actionButton}
          />
        )}

        {canClose && (
          <Button
            title="Close Enquiry"
            variant="outline"
            size="lg"
            loading={updating}
            onPress={handleClose}
            fullWidth
            style={styles.actionButton}
          />
        )}

        {currentStatus === "in_progress" && (
          <Text style={styles.helpText}>
            You are actively following up with this customer.
          </Text>
        )}

        {currentStatus === "rejected" && (
          <Text style={styles.helpText}>
            This enquiry has been rejected.
          </Text>
        )}

        {currentStatus === "closed" && (
          <Text style={styles.helpText}>
            This enquiry has been closed.
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F8F5",
  },
  centered: {
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  content: {
    padding: 20,
    paddingTop: 24,
    paddingBottom: 40,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  backButton: {
    paddingVertical: 4,
  },
  backText: {
    color: "#47765E",
    fontSize: 14,
    fontWeight: "600",
  },
  heading: {
    fontSize: 27,
    fontWeight: "700",
    color: "#173F35",
    marginBottom: 4,
  },
  reference: {
    fontSize: 13,
    color: "#888",
    marginBottom: 20,
  },
  card: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: "#EAECE8",
    backgroundColor: "#FFFFFF",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#888",
    letterSpacing: 1,
    marginBottom: 14,
  },
  detailLabel: {
    fontSize: 12,
    color: "#777",
    marginBottom: 6,
  },
  value: {
    fontSize: 14,
    fontWeight: "600",
    color: "#263B30",
    lineHeight: 21,
  },
  messageLabel: {
    marginTop: 18,
  },
  message: {
    fontSize: 14,
    color: "#526057",
    lineHeight: 22,
  },
  muted: {
    color: "#777",
    fontSize: 14,
    lineHeight: 21,
    marginTop: 12,
  },
  actionsSection: {
    marginTop: 8,
    gap: 12,
  },
  actionsTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#173F35",
    marginBottom: 4,
  },
  actionButton: {
    marginTop: 4,
  },
  helpText: {
    fontSize: 13,
    color: "#888",
    textAlign: "center",
    lineHeight: 20,
    marginTop: 4,
  },
});
