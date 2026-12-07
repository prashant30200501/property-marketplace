import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  getCurrentUser,
  removeToken,
} from "../services/api";
import { theme } from "../constants/theme";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Icon,
  Skeleton,
} from "../components/ui";

type Account = {
  id?: number | string;
  user_id?: number | string;
  full_name?: string;
  name?: string;
  email?: string;
  role?: string;
  created_at?: string;
  auth_provider?: string;
};

export default function MyAccountScreen() {
  const router = useRouter();

  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  const loadAccount = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const user = await getCurrentUser();
      setAccount(user as Account);
    } catch (err) {
      console.error("Unable to load account details:", err);
      setError("We couldn't load your account details. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAccount();
    }, [loadAccount])
  );

  const handleSignOut = () => {
    Alert.alert(
      "Sign out",
      "Are you sure you want to sign out of Nestora?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign out",
          style: "destructive",
          onPress: async () => {
            try {
              setSigningOut(true);
              await removeToken();
              router.replace("/(tabs)");
            } catch {
              Alert.alert(
                "Sign-out failed",
                "Please try again."
              );
            } finally {
              setSigningOut(false);
            }
          },
        },
      ]
    );
  };

  const displayName =
    account?.full_name || account?.name || "Nestora Customer";

  const accountId =
    account?.id ?? account?.user_id;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backButton}
          accessibilityLabel="Go back"
          hitSlop={theme.space.sm}
        >
          <Icon
            name="arrow-back"
            size="md"
            color={theme.colors.primary[800]}
          />
        </Pressable>

        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>Your account</Text>
          <Text style={styles.heading}>My Account</Text>
          <Text style={styles.subtitle}>
            Your Nestora profile and preferences
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.skeletons}>
          <Card variant="default" padding="lg" style={styles.skeletonProfileCard}>
            <Skeleton
              height={78}
              width={78}
              borderRadius={theme.borderRadius.full}
              style={{ alignSelf: "center" }}
            />
            <Skeleton
              height={22}
              width="45%"
              borderRadius={theme.borderRadius.sm}
              style={{
                alignSelf: "center",
                marginTop: theme.space.lg,
              }}
            />
            <Skeleton
              height={14}
              width="60%"
              borderRadius={theme.borderRadius.sm}
              style={{
                alignSelf: "center",
                marginTop: theme.space.sm,
              }}
            />
          </Card>

          <Card padding="md" style={styles.skeletonInfoCard}>
            {[0, 1, 2, 3, 4].map((row) => (
              <View key={row}>
                <Skeleton
                  height={12}
                  width="35%"
                  borderRadius={theme.borderRadius.xs}
                />
                <Skeleton
                  height={20}
                  width="55%"
                  borderRadius={theme.borderRadius.xs}
                  style={{ marginTop: theme.space.sm }}
                />
              </View>
            ))}
          </Card>
        </View>
      ) : error ? (
        <ErrorState
          title="Unable to load profile"
          message={error}
          actionLabel="Try again"
          onAction={loadAccount}
        />
      ) : (
        <>
          <Card variant="default" padding="lg" style={styles.profileCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {displayName.charAt(0).toUpperCase()}
              </Text>
            </View>

            <Text style={styles.name}>{displayName}</Text>
            <Text style={styles.email}>
              {account?.email || "Email not available"}
            </Text>

            <Badge variant="default" size="sm">
              {(account?.role || "customer").toUpperCase()}
            </Badge>
          </Card>

          <Text style={styles.sectionTitle}>
            Account information
          </Text>

          <Card padding="md" style={styles.infoCard}>
            <InfoRow
              label="Full name"
              value={displayName}
            />

            <InfoRow
              label="Email address"
              value={account?.email}
            />

            <InfoRow
              label="Customer ID"
              value={accountId}
            />

            <InfoRow
              label="Account type"
              value={account?.role || "Customer"}
            />

            <InfoRow
              label="Member since"
              value={
                account?.created_at
                  ? new Date(account.created_at).toLocaleDateString()
                  : undefined
              }
            />
          </Card>

          <View style={styles.notice}>
            <View style={styles.noticeHeader}>
              <Icon
                name="lock-closed-outline"
                size="md"
                color={theme.colors.info.main}
              />
              <Text style={styles.noticeTitle}>
                Your account security
              </Text>
            </View>
            <Text style={styles.noticeText}>
              Your account details are retrieved securely
              from Nestora. Never share your password or
              sign-in credentials with anyone.
            </Text>
          </View>
        </>
      )}

      <Button
        title={signingOut ? "Signing out..." : "Sign out"}
        variant="destructive"
        size="lg"
        fullWidth
        loading={signingOut}
        disabled={signingOut}
        onPress={handleSignOut}
        style={styles.signOut}
      />

      <Text style={styles.footer}>
        NESTORA · FIND YOUR PERFECT HOME
      </Text>
    </ScrollView>
  );
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{String(value)}</Text>
    </View>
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
    paddingBottom: theme.space["3xl"],
    gap: theme.space.lg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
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
  headerText: {
    flex: 1,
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
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
    marginTop: theme.space.xs,
  },
  skeletons: {
    gap: theme.space.lg,
  },
  skeletonProfileCard: {
    borderColor: theme.colors.border.light,
    alignItems: "center",
    ...theme.shadows.xs,
  },
  skeletonInfoCard: {
    borderColor: theme.colors.border.light,
    gap: theme.space.lg,
    ...theme.shadows.xs,
  },
  profileCard: {
    backgroundColor: theme.colors.primary[800],
    borderWidth: 0,
    alignItems: "center",
    gap: theme.space.sm,
    ...theme.shadows.xs,
  },
  avatar: {
    width: 78,
    height: 78,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.primary[50],
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: theme.typography.fontSize["3xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.primary[800],
  },
  name: {
    fontSize: theme.typography.fontSize["2xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.text.inverse,
    textAlign: "center",
  },
  email: {
    fontSize: theme.typography.fontSize.base,
    color: theme.colors.primary[200],
    textAlign: "center",
  },
  sectionTitle: {
    fontSize: theme.typography.fontSize["2xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.text.primary,
  },
  infoCard: {
    borderColor: theme.colors.border.light,
    gap: theme.space.md,
    ...theme.shadows.xs,
  },
  infoRow: {
    gap: theme.space.xs,
  },
  infoLabel: {
    fontSize: theme.typography.fontSize.xs,
    color: theme.colors.text.tertiary,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  infoValue: {
    fontSize: theme.typography.fontSize.base,
    fontWeight: theme.typography.fontWeight.semibold,
    color: theme.colors.text.primary,
  },
  notice: {
    backgroundColor: theme.colors.info.light,
    borderRadius: theme.borderRadius["3xl"],
    borderWidth: 1,
    borderColor: theme.colors.info.light,
    padding: theme.space.lg,
    gap: theme.space.sm,
  },
  noticeHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
  },
  noticeTitle: {
    fontSize: theme.typography.fontSize.base,
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.text.primary,
  },
  noticeText: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.secondary,
    lineHeight:
      theme.typography.lineHeight.relaxed *
      theme.typography.fontSize.sm,
  },
  signOut: {
    marginTop: theme.space.sm,
  },
  footer: {
    textAlign: "center",
    fontSize: theme.typography.fontSize.xs,
    color: theme.colors.text.quaternary,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 1.5,
    marginTop: theme.space.sm,
  },
});
