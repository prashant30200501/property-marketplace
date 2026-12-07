
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { theme } from "../constants/theme";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { Card } from "../components/ui/Card";
import { Icon } from "../components/ui/Icon";
import { ErrorState } from "../components/ui";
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

// Status badges follow the same mapping as my-enquiries.tsx
const STATUS_BADGE: Record<string, "status-pending" | "status-available" | "status-sold" | "status-inactive" | "default"> = {
  new: "status-pending",
  assigned: "status-pending",
  accepted: "status-available",
  in_progress: "status-available",
  closed: "status-sold",
  rejected: "status-inactive",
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

  const fetchEnquiry = useCallback(async () => {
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
  }, [enquiryId]);

  useFocusEffect(
    useCallback(() => {
      void fetchEnquiry();
    }, [fetchEnquiry])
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
        <ActivityIndicator size="large" color={theme.colors.primary[800]} />
        <Text style={styles.muted}>Loading enquiry details...</Text>
      </View>
    );
  }

  if (error || !enquiry) {
    return (
      <View style={[styles.container, styles.content]}>
        <ErrorState
          title={error.includes("404") ? "Enquiry not found" : "Unable to load enquiry"}
          message={error || "This enquiry could not be found."}
          actionLabel="Try Again"
          onAction={fetchEnquiry}
          actionVariant="primary"
          style={{ marginTop: theme.space.xl }}
        />

        <Button
          title="Go Back"
          variant="ghost"
          onPress={() => router.back()}
          style={{ marginTop: theme.space.md }}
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
        <Pressable onPress={() => router.back()} style={styles.backButton} hitSlop={8}>
          <Icon name="arrow-back-outline" size="sm" color={theme.colors.primary[600]} />
          <Text style={styles.backText}>Back to enquiries</Text>
        </Pressable>

        <Badge variant={badgeVariant} size="md">
          {badgeLabel}
        </Badge>
      </View>

      <Text style={styles.eyebrow}>Broker activity</Text>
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
    backgroundColor: theme.colors.background.primary,
  },
  centered: {
    alignItems: "center",
    justifyContent: "center",
    padding: theme.space.xl,
  },
  content: {
    padding: theme.space.xl,
    paddingTop: theme.space["2xl"],
    paddingBottom: theme.space["3xl"],
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: theme.space.md,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.xs,
    paddingVertical: theme.space.xs,
  },
  backText: {
    color: theme.colors.primary[600],
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  eyebrow: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  heading: {
    fontSize: theme.typography.fontSize["2xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.primary[800],
    marginTop: theme.space.xs,
    marginBottom: theme.space.xs,
  },
  reference: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
    marginBottom: theme.space.xl,
  },
  card: {
    borderRadius: theme.borderRadius["2xl"],
    padding: theme.space.lg,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    backgroundColor: theme.colors.background.secondary,
    marginBottom: theme.space.lg,
    ...theme.shadows.xs,
  },
  sectionTitle: {
    ...theme.typography.styles.overline,
    color: theme.colors.text.quaternary,
    marginBottom: theme.space.md,
  },
  detailLabel: {
    fontSize: theme.typography.fontSize.xs,
    color: theme.colors.text.tertiary,
    marginBottom: theme.space.xs,
  },
  value: {
    fontSize: theme.typography.fontSize.base,
    fontWeight: theme.typography.fontWeight.semibold,
    color: theme.colors.text.primary,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.base,
  },
  messageLabel: {
    marginTop: theme.space.md,
  },
  message: {
    fontSize: theme.typography.fontSize.base,
    color: theme.colors.text.primary,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.base,
  },
  muted: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.base,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.base,
    marginTop: theme.space.md,
  },
  actionsSection: {
    marginTop: theme.space.sm,
    gap: theme.space.md,
  },
  actionsTitle: {
    fontSize: theme.typography.fontSize.xl,
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.primary[800],
    marginBottom: theme.space.xs,
  },
  actionButton: {
    marginTop: theme.space.xs,
  },
  helpText: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
    textAlign: "center",
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.sm,
    marginTop: theme.space.xs,
  },
});
