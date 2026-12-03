import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { registerUser } from "../services/api";
import { theme } from "../constants/theme";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Card } from "../components/ui/Card";

type Role = "Customer" | "Broker";

export default function RegisterScreen() {
  const router = useRouter();

  const [role, setRole] = useState<Role>("Customer");
  const [fullName, setFullName] = useState("");
  const [agencyName, setAgencyName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    if (
      !fullName.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !password.trim() ||
      !confirmPassword.trim()
    ) {
      Alert.alert(
        "Missing details",
        "Please fill in all required fields, including password confirmation."
      );
      return;
    }

    if (role === "Broker" && !agencyName.trim()) {
      Alert.alert("Agency name required", "Please enter your agency name.");
      return;
    }

    if (password.length < 8) {
      Alert.alert("Weak password", "Your password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert("Password mismatch", "Your passwords do not match.");
      return;
    }

    try {
      setLoading(true);
      const result = await registerUser({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        role: role === "Broker" ? "broker" : "customer",
      });

      if (result.role === "broker") {
        Alert.alert(
          "Account created",
          "Your broker account has been created. Please complete your KYC verification.",
          [
            {
              text: "Continue",
              onPress: () => router.replace("/broker-kyc"),
            },
          ]
        );
      } else {
        Alert.alert(
          "Account created",
          "Your account has been created successfully.",
          [
            {
              text: "Continue",
              onPress: () => router.replace("/"),
            },
          ]
        );
      }
    } catch (error) {
      Alert.alert(
        "Registration failed",
        error instanceof Error ? error.message : "Unable to create your account."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background.primary} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Brand header */}
          <View style={styles.header}>
            <Pressable
              onPress={() => router.back()}
              style={styles.backButton}
              accessibilityLabel="Go back"
              hitSlop={10}
            >
              <Text style={styles.backText}>‹</Text>
            </Pressable>

            <View style={styles.brandMark}>
              <Text style={styles.brandMarkText}>N</Text>
              <View style={styles.brandMarkDot} />
            </View>

            <Text style={styles.brandName}>NESTORA</Text>
            <Text style={styles.tagline}>FIND YOUR PERFECT HOME</Text>
          </View>

          {/* Registration form */}
          <Card variant="elevated" style={styles.card}>
            <Text style={styles.eyebrow}>JOIN NESTORA</Text>
            <Text style={styles.title}>Create account</Text>
            <Text style={styles.subtitle}>
              {role === "Customer"
                ? "Your perfect home is just a few steps away."
                : "Connect with property seekers and grow your business."}
            </Text>

            <Text style={styles.fieldLabel}>I WANT TO JOIN AS</Text>
            <View style={styles.roleSelector}>
              {(["Customer", "Broker"] as Role[]).map((item) => {
                const selected = role === item;

                return (
                  <Pressable
                    key={item}
                    onPress={() => setRole(item)}
                    style={[
                      styles.roleButton,
                      selected && styles.roleButtonSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.roleText,
                        selected && styles.roleTextSelected,
                      ]}
                    >
                      {item}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Input
              label="Full Name"
              placeholder="Enter your full name"
              value={fullName}
              onChangeText={setFullName}
              size="lg"
              autoCapitalize="words"
            />

            {role === "Broker" && (
              <Input
                label="Agency / Business Name"
                placeholder="Enter your agency name"
                value={agencyName}
                onChangeText={setAgencyName}
                size="lg"
                autoCapitalize="words"
              />
            )}

            <Input
              label="Email Address"
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
              size="lg"
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Input
              label="Phone Number"
              placeholder="Enter your phone number"
              value={phone}
              onChangeText={setPhone}
              size="lg"
              keyboardType="phone-pad"
            />

            <Input
              label="Password"
              placeholder="At least 8 characters"
              value={password}
              onChangeText={setPassword}
              size="lg"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              rightIcon={
                <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={10}>
                  <Text style={styles.showText}>
                    {showPassword ? "HIDE" : "SHOW"}
                  </Text>
                </Pressable>
              }
            />

            <Input
              label="Confirm Password"
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              size="lg"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
            />

            <Button
              title={loading ? "Creating account..." : "Create Account"}
              variant="accent"
              size="lg"
              fullWidth
              onPress={handleRegister}
              disabled={loading}
              style={styles.submitButton}
            />

            <View style={styles.signInRow}>
              <Text style={styles.signInPrompt}>Already have an account? </Text>
              <Pressable onPress={() => router.replace("/")}>
                <Text style={styles.signInLink}>Sign in</Text>
              </Pressable>
            </View>

            <Text style={styles.terms}>
              By creating an account, you agree to our{" "}
              <Text style={styles.termsLink}>Terms of Service</Text> and{" "}
              <Text style={styles.termsLink}>Privacy Policy</Text>.
            </Text>
          </Card>

          <Text style={styles.footer}>YOUR NEXT CHAPTER STARTS AT HOME</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: theme.space["3xl"],
  },
  header: {
    alignItems: "center",
    paddingTop: theme.space["2xl"],
    paddingBottom: theme.space["3xl"],
  },
  backButton: {
    position: "absolute",
    left: theme.space.xl,
    top: theme.space.xl,
    width: 44,
    height: 44,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: theme.colors.background.secondary,
    borderWidth: 1,
    borderColor: theme.colors.border.main,
    alignItems: "center",
    justifyContent: "center",
  },
  backText: {
    color: theme.colors.primary[800],
    fontSize: 28,
    lineHeight: 32,
    marginTop: -2,
  },
  brandMark: {
    width: 56,
    height: 56,
    borderWidth: 3,
    borderColor: theme.colors.accent[600],
    borderRadius: theme.borderRadius.xl,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: theme.space.md,
    position: "relative",
    backgroundColor: theme.colors.accent[50],
  },
  brandMarkText: {
    color: theme.colors.accent[600],
    fontSize: 32,
    fontWeight: theme.typography.fontWeight.extrabold,
  },
  brandMarkDot: {
    position: "absolute",
    width: 8,
    height: 8,
    backgroundColor: theme.colors.accent[600],
    borderRadius: theme.borderRadius.full,
    top: 8,
    right: 8,
  },
  brandName: {
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize["3xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: 5,
  },
  tagline: {
    color: theme.colors.accent[600],
    fontSize: theme.typography.fontSize.xs,
    letterSpacing: 2.5,
    marginTop: theme.space.md,
  },
  card: {
    marginHorizontal: theme.space.xl,
    marginTop: -theme.space.xl,
    borderRadius: theme.borderRadius["3xl"],
    padding: theme.space.xl,
    borderWidth: 1,
    borderColor: theme.colors.border.main,
    ...theme.shadows.lg,
  },
  eyebrow: {
    color: theme.colors.accent[600],
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: 2,
    marginBottom: theme.space.md,
  },
  title: {
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize["3xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: -0.7,
  },
  subtitle: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.base,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.base,
    marginTop: theme.space.md,
    marginBottom: theme.space["2xl"],
  },
  fieldLabel: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: 1.1,
    marginBottom: theme.space.sm,
  },
  roleSelector: {
    flexDirection: "row",
    backgroundColor: theme.colors.neutral[100],
    borderRadius: theme.borderRadius.xl,
    padding: theme.space.xs,
    marginBottom: theme.space.xl,
  },
  roleButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: theme.space.md,
    borderRadius: theme.borderRadius.lg,
  },
  roleButtonSelected: {
    backgroundColor: theme.colors.primary[800],
    ...theme.shadows.sm,
  },
  roleText: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.bold,
  },
  roleTextSelected: {
    color: theme.colors.text.inverse,
  },
  submitButton: {
    marginTop: theme.space.md,
  },
  signInRow: {
    flexDirection: "row",
    justifyContent: "center",
    flexWrap: "wrap",
    marginTop: theme.space.xl,
  },
  signInPrompt: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm,
  },
  signInLink: {
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.extrabold,
  },
  terms: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.xs,
    textAlign: "center",
    marginTop: theme.space.lg,
  },
  termsLink: {
    color: theme.colors.primary[800],
    fontWeight: theme.typography.fontWeight.bold,
  },
  footer: {
    color: theme.colors.text.quaternary,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 1.7,
    textAlign: "center",
    marginTop: theme.space["2xl"],
  },
  showText: {
    color: theme.colors.primary[600],
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.extrabold,
  },
});