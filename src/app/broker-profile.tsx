import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { theme } from "../constants/theme";
import {
  Button,
  ErrorState,
  Icon,
  Skeleton,
  type IconName,
} from "../components/ui";
import {
  getBrokerVerificationStatus,
  type BrokerVerificationStatus,
} from "../services/api";

type StatusTone = {
  background: string;
  border: string;
  icon: IconName;
  iconColor: string;
};

const getStatusTone = (status: BrokerVerificationStatus["status"] | undefined): StatusTone => {
  switch (status) {
    case "verified":
      return {
        background: theme.colors.success.light,
        border: theme.colors.success.main,
        icon: "checkmark-circle-outline",
        iconColor: theme.colors.success.main,
      };
    case "under_review":
      return {
        background: theme.colors.info.light,
        border: theme.colors.info.main,
        icon: "time-outline",
        iconColor: theme.colors.info.main,
      };
    case "rejected":
      return {
        background: theme.colors.error.light,
        border: theme.colors.error.main,
        icon: "alert-circle-outline",
        iconColor: theme.colors.error.main,
      };
    default:
      return {
        background: theme.colors.primary[100],
        border: theme.colors.primary[300],
        icon: "lock-closed-outline",
        iconColor: theme.colors.primary[600],
      };
  }
};

export default function BrokerProfileScreen() {
  const router = useRouter();

  const [verification, setVerification] =
    useState<BrokerVerificationStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadVerification = useCallback(async () => {
    try {
      setError("");
      const data = await getBrokerVerificationStatus();
      setVerification(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load verification status.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadVerification();
    }, [loadVerification]),
  );

  const status = verification?.status;

  const getStatusTitle = () => {
    switch (status) {
      case "verified":
        return "Verified";
      case "under_review":
        return "Under review";
      case "rejected":
        return "Verification rejected";
      case "suspended":
        return "Verification suspended";
      default:
        return "Verification required";
    }
  };

  const getStatusDescription = () => {
    switch (status) {
      case "verified":
        return "Your broker account has been verified. You can manage your Nestora business.";
      case "under_review":
        return "Your KYC submission is being reviewed by the Nestora team.";
      case "rejected":
        return (
          verification?.rejection_reason ||
          "Your verification was rejected. Please review your information and submit again."
        );
      case "suspended":
        return "Your broker verification is currently suspended. Please contact Nestora support.";
      default:
        return "Complete your KYC verification before publishing properties or accessing customer leads.";
    }
  };

  const tone = getStatusTone(status);
  const isVerified = status === "verified";

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.skeletonContent}>
          <Skeleton width={140} height={16} />
          <Skeleton
            width={240}
            height={32}
            style={{ marginTop: theme.space.md }}
          />
          <Skeleton
            width="100%"
            height={96}
            borderRadius={theme.borderRadius["2xl"]}
            style={{ marginTop: theme.space["2xl"] }}
          />
          <Skeleton
            width="100%"
            height={220}
            borderRadius={theme.borderRadius["2xl"]}
            style={{ marginTop: theme.space["3xl"] }}
          />
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          hitSlop={8}
        >
          <Icon name="arrow-back-outline" size="md" color={theme.colors.primary[600]} />
        </Pressable>

        <View>
          <Text style={styles.eyebrow}>Your account</Text>
          <Text style={styles.headerTitle}>Broker Profile</Text>
          <Text style={styles.headerSubtitle}>
            Manage your business verification
          </Text>
        </View>
      </View>

      {error ? (
        <ErrorState
          title="Unable to load profile"
          message={error}
          actionLabel="Try again"
          onAction={loadVerification}
          style={styles.errorState}
        />
      ) : (
        <>
          <View
            style={[
              styles.statusCard,
              { backgroundColor: tone.background, borderColor: tone.border },
            ]}
          >
            <View style={styles.statusIconContainer}>
              <Icon name={tone.icon} size="xl" color={tone.iconColor} />
            </View>

            <View style={styles.statusContent}>
              <Text style={styles.statusLabel}>VERIFICATION STATUS</Text>

              <Text style={styles.statusTitle}>{getStatusTitle()}</Text>

              <Text style={styles.statusDescription}>
                {getStatusDescription()}
              </Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Business verification</Text>

          <View style={styles.infoCard}>
            <InfoRow
              icon="id-card-outline"
              title="PAN verification"
              value={isVerified ? "Completed" : "Required"}
            />

            <InfoRow
              icon="business-outline"
              title="Business details"
              value={isVerified ? "Completed" : "Required"}
            />

            <InfoRow
              icon="document-text-outline"
              title="RERA / firm information"
              value="Part of KYC review"
            />

            <InfoRow
              icon="location-outline"
              title="Location verification"
              value="Part of KYC review"
            />

            <InfoRow
              icon="person-outline"
              title="Face verification"
              value="Part of KYC review"
              last
            />
          </View>

          {!isVerified && (
            <Button
              title={
                status === "under_review"
                  ? "View verification"
                  : "Complete KYC verification"
              }
              variant="primary"
              size="lg"
              fullWidth
              onPress={() => router.push("/broker-kyc")}
              style={styles.primaryButton}
            />
          )}

          {isVerified && (
            <View style={styles.verifiedNotice}>
              <View style={styles.verifiedNoticeIconCircle}>
                <Icon
                  name="checkmark-circle-outline"
                  size="lg"
                  color={theme.colors.success.main}
                />
              </View>
              <View style={styles.verifiedNoticeContent}>
                <Text style={styles.verifiedNoticeTitle}>
                  Your account is verified
                </Text>
                <Text style={styles.verifiedNoticeText}>
                  You can now publish properties and access eligible customer
                  enquiries.
                </Text>
              </View>
            </View>
          )}

          <Text style={styles.sectionTitle}>Verification timeline</Text>

          <View style={styles.timelineCard}>
            <TimelineRow
              title="KYC submitted"
              completed={Boolean(verification?.submitted_at)}
              date={verification?.submitted_at ?? null}
            />

            <TimelineRow
              title="Admin review"
              completed={Boolean(verification?.reviewed_at)}
              date={verification?.reviewed_at ?? null}
            />

            <TimelineRow
              title="Verification completed"
              completed={Boolean(verification?.verified_at)}
              date={verification?.verified_at ?? null}
              last
            />
          </View>
        </>
      )}
    </ScrollView>
  );
}

function InfoRow({
  icon,
  title,
  value,
  last = false,
}: {
  icon: IconName;
  title: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.infoRow, !last && styles.infoRowDivider]}>
      <View style={styles.infoIcon}>
        <Icon name={icon} size="md" color={theme.colors.primary[600]} />
      </View>

      <View style={styles.infoText}>
        <Text style={styles.infoTitle}>{title}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

function TimelineRow({
  title,
  completed,
  date,
  last = false,
}: {
  title: string;
  completed: boolean;
  date: string | null;
  last?: boolean;
}) {
  return (
    <View style={[styles.timelineRow, !last && styles.timelineRowSpacing]}>
      <View
        style={[
          styles.timelineDot,
          completed && styles.timelineDotCompleted,
        ]}
      >
        {completed && (
          <Icon name="checkmark" size="xs" color={theme.colors.text.inverse} />
        )}
      </View>

      <View style={styles.timelineContent}>
        <Text style={styles.timelineTitle}>{title}</Text>

        <Text style={styles.timelineDate}>
          {completed && date
            ? new Date(date).toLocaleDateString()
            : "Pending"}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },

  skeletonContent: {
    padding: theme.space.xl,
    paddingTop: theme.space["2xl"],
  },

  content: {
    padding: theme.space.xl,
    paddingTop: theme.space["2xl"],
    paddingBottom: theme.space["4xl"],
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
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

  headerTitle: {
    fontSize: theme.typography.fontSize["3xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.primary[800],
    letterSpacing: -0.5,
  },

  eyebrow: {
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: theme.colors.text.tertiary,
  },

  headerSubtitle: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
    marginTop: theme.space.xs,
    lineHeight:
      theme.typography.lineHeight.relaxed * theme.typography.fontSize.sm,
  },

  errorState: {
    marginBottom: theme.space["2xl"],
  },

  statusCard: {
    flexDirection: "row",
    borderRadius: theme.borderRadius["3xl"],
    padding: theme.space.lg,
    marginBottom: theme.space["3xl"],
    borderWidth: 1,
  },

  statusIconContainer: {
    width: 48,
    height: 48,
    borderRadius: theme.borderRadius.xl,
    backgroundColor: theme.colors.background.secondary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: theme.space.md,
  },

  statusContent: {
    flex: 1,
  },

  statusLabel: {
    ...theme.typography.styles.overline,
    color: theme.colors.text.tertiary,
  },

  statusTitle: {
    fontSize: theme.typography.fontSize.xl,
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.text.primary,
    marginTop: theme.space.xs,
  },

  statusDescription: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.secondary,
    marginTop: theme.space.sm,
    lineHeight:
      theme.typography.lineHeight.relaxed * theme.typography.fontSize.sm,
  },

  sectionTitle: {
    fontSize: theme.typography.fontSize.xl,
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.text.primary,
    marginBottom: theme.space.md,
  },

  infoCard: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius["3xl"],
    paddingHorizontal: theme.space.lg,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    marginBottom: theme.space.lg,
    ...theme.shadows.sm,
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: theme.space.md,
  },

  infoRowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border.light,
  },

  infoIcon: {
    width: 42,
    height: 42,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: theme.colors.primary[50],
    alignItems: "center",
    justifyContent: "center",
    marginRight: theme.space.md,
  },

  infoText: {
    flex: 1,
  },

  infoTitle: {
    fontSize: theme.typography.fontSize.base,
    fontWeight: theme.typography.fontWeight.semibold,
    color: theme.colors.text.primary,
  },

  infoValue: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
    marginTop: theme.space.xs,
  },

  primaryButton: {
    marginBottom: theme.space["2xl"],
  },

  verifiedNotice: {
    flexDirection: "row",
    backgroundColor: theme.colors.success.light,
    borderRadius: theme.borderRadius["3xl"],
    padding: theme.space.lg,
    marginBottom: theme.space["3xl"],
    borderWidth: 1,
    borderColor: theme.colors.success.light,
  },

  verifiedNoticeIconCircle: {
    width: 42,
    height: 42,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: theme.colors.background.secondary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: theme.space.md,
  },

  verifiedNoticeContent: {
    flex: 1,
  },

  verifiedNoticeTitle: {
    fontSize: theme.typography.fontSize.base,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.success.dark,
  },

  verifiedNoticeText: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.secondary,
    lineHeight:
      theme.typography.lineHeight.relaxed * theme.typography.fontSize.sm,
    marginTop: theme.space.xs,
  },

  timelineCard: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius["3xl"],
    padding: theme.space.lg,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    ...theme.shadows.sm,
  },

  timelineRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 56,
  },

  timelineRowSpacing: {
    marginBottom: theme.space.md,
  },

  timelineDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.neutral[100],
    alignItems: "center",
    justifyContent: "center",
    marginRight: theme.space.md,
  },

  timelineDotCompleted: {
    backgroundColor: theme.colors.primary[800],
  },

  timelineContent: {
    flex: 1,
  },

  timelineTitle: {
    fontSize: theme.typography.fontSize.base,
    fontWeight: theme.typography.fontWeight.semibold,
    color: theme.colors.text.primary,
  },

  timelineDate: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
    marginTop: theme.space.xs,
  },
});
