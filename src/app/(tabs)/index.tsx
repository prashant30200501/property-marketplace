import { GoogleSignin, statusCodes } from "@react-native-google-signin/google-signin";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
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
import {
  getCurrentUser,
  loginUser,
  loginWithGoogle,
} from "../../services/api";
import { theme } from "../../constants/theme";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Card } from "../../components/ui/Card";
import { Icon } from "../../components/ui/Icon";

type Role = "Customer" | "Broker";

export default function LoginScreen() {
  const [role, setRole] = useState<Role>("Customer");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const router = useRouter();

  useEffect(() => {
    GoogleSignin.configure({
      webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
      scopes: ["profile", "email"],
    });
  }, []);

  const handleGoogleLogin = async () => {
    if (role !== "Customer") {
      Alert.alert(
        "Customer sign-in only",
        "Google sign-in is available for customers. Brokers should use email and password."
      );
      return;
    }

    try {
      setGoogleLoading(true);

      await GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });

      await GoogleSignin.signIn();

      const tokens = await GoogleSignin.getTokens();
      const idToken = tokens.idToken;

      if (!idToken) {
        throw new Error("Google did not return an ID token.");
      }

      const data = await loginWithGoogle(idToken);

      if (data.role !== "customer") {
        Alert.alert(
          "Sign-in unavailable",
          "Google sign-in is only available for customer accounts."
        );
        return;
      }

      const user = await getCurrentUser();

      Alert.alert(
        "Your Nestora Account",
        JSON.stringify(user, null, 2)
      );

      router.replace("/customer");
    } catch (error: any) {
      console.error("Google sign-in failed:", error);

      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        return;
      }

      Alert.alert(
        "Google sign-in failed",
        error.message ?? "Please try again."
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  // Automatically identify phone number vs email
  const isEmail = identifier.trim().includes("@");

  const handleRoleChange = (newRole: Role) => {
    setRole(newRole);
    setOtp("");
    setOtpSent(false);
    setEmailError("");
    setPasswordError("");
  };

  const handleLogin = async () => {
    setEmailError("");
    setPasswordError("");

    if (!identifier.trim()) {
      Alert.alert("Missing details", "Please enter your phone number or email.");
      return;
    }

    if (isEmail) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier.trim())) {
        setEmailError("Please enter a valid email address.");
        return;
      }

      if (!password.trim()) {
        setPasswordError("Please enter your Nestora password.");
        return;
      }

      try {
        const data = await loginUser(identifier.trim().toLowerCase(), password);

        // Make sure the selected role matches the backend role.
        const backendRole = data.role === "broker" ? "Broker" : "Customer";

        if (backendRole !== role) {
          Alert.alert(
            "Role mismatch",
            `This account is registered as ${backendRole}. Please select ${backendRole} to continue.`
          );
          return;
        }

        Alert.alert(
          "Welcome back",
          "You have successfully signed in.",
          [
            {
              text: "Continue",
              onPress: () =>
                router.replace(
                  backendRole === "Customer" ? "/customer" : "/broker-home"
                ),
            },
          ]
        );
      } catch (error) {
        console.error("Login failed:", error);

        Alert.alert(
          "Login failed",
          "Invalid email or password. Please try again."
        );
      }

      return;
    }

    // Phone login remains temporary until OTP backend is implemented.
    if (!/^\+?[\d\s()-]{7,}$/.test(identifier.trim())) {
      Alert.alert(
        "Invalid phone number",
        "Please enter a valid phone number or email address."
      );
      return;
    }

    if (!otpSent) {
      setOtpSent(true);

      Alert.alert(
        "OTP preview",
        "The OTP interface is ready. Actual SMS delivery will be added later."
      );

      return;
    }

    if (!otp.trim()) {
      Alert.alert("Missing OTP", "Please enter the OTP.");
      return;
    }

    router.replace(
      role === "Customer" ? "/customer-home" : "/broker-home"
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background.primary} />

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Brand header */}
          <View style={styles.brandHeader}>
            <View style={styles.brandMark}>
              <Text style={styles.brandMarkText}>N</Text>
              <View style={styles.brandMarkDot} />
            </View>

            <Text style={styles.brandName}>NESTORA</Text>
            <Text style={styles.brandTagline}>FIND YOUR PERFECT HOME</Text>
          </View>

          {/* Login card */}
          <Card variant="elevated" style={styles.loginCard}>
            <View style={styles.headingContainer}>
              <Text style={styles.eyebrow}>WELCOME BACK</Text>
              <Text style={styles.heading}>Find your place.</Text>
              <Text style={styles.subtitle}>
                Sign in to continue your property journey.
              </Text>
            </View>

            {/* Role selector */}
            <Text style={styles.fieldLabel}>CONTINUE AS</Text>
            <View style={styles.roleSelector}>
              {(["Customer", "Broker"] as Role[]).map((item) => {
                const selected = role === item;

                return (
                  <Pressable
                    key={item}
                    onPress={() => handleRoleChange(item)}
                    style={[
                      styles.roleButton,
                      selected && styles.roleButtonSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.roleButtonText,
                        selected && styles.roleButtonTextSelected,
                      ]}
                    >
                      {item}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Phone or Email */}
            <Input
              label="Phone Number or Email"
              placeholder="Enter phone number or email"
              value={identifier}
              onChangeText={(value) => {
                setIdentifier(value);
                setOtpSent(false);
                setOtp("");
                setEmailError("");
              }}
              size="lg"
              keyboardType="email-address"
              autoCapitalize="none"
              error={emailError}
              leftIcon={
                <Icon
                  name={isEmail ? "mail-outline" : "call-outline"}
                  size="md"
                  color={theme.colors.text.tertiary}
                />
              }
            />

            {/* Email password */}
            {isEmail && (
              <>
                <View style={styles.passwordLabelRow}>
                  <Text style={styles.fieldLabel}>PASSWORD</Text>

                  <Pressable
                    onPress={() =>
                      Alert.alert(
                        "Forgot password",
                        "Password recovery will be added later."
                      )
                    }
                  >
                    <Text style={styles.forgotText}>Forgot password?</Text>
                  </Pressable>
                </View>

                <Input
                  label=""
                  placeholder="Enter your password"
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value);
                    setPasswordError("");
                  }}
                  size="lg"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  error={passwordError}
                  leftIcon={
                    <Icon
                      name="lock-closed-outline"
                      size="md"
                      color={theme.colors.text.tertiary}
                    />
                  }
                  rightIcon={
                    <Pressable
                      onPress={() => setShowPassword(!showPassword)}
                      hitSlop={10}
                    >
                      <Icon
                        name={showPassword ? "eye" : "eye-outline"}
                        size="md"
                        color={theme.colors.primary[600]}
                      />
                    </Pressable>
                  }
                />
              </>
            )}

            {/* Phone OTP */}
            {!isEmail && otpSent && (
              <>
                <Text style={styles.fieldLabel}>ONE-TIME PASSWORD</Text>

                <Input
                  label=""
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChangeText={setOtp}
                  size="lg"
                  keyboardType="numeric"
                  maxLength={6}
                  leftIcon={
                    <Icon
                      name="key-outline"
                      size="md"
                      color={theme.colors.text.tertiary}
                    />
                  }
                />
              </>
            )}

            {/* Continue button */}
            <Button
              title={isEmail
                ? "Sign In"
                : otpSent
                ? "Verify OTP"
                : "Send OTP"}
              variant="primary"
              size="lg"
              fullWidth
              onPress={handleLogin}
              style={styles.signInButton}
            />

            {/* Google sign-in */}
            <Button
              title={googleLoading ? "Signing in..." : "Continue with Google"}
              variant="outline"
              size="lg"
              fullWidth
              onPress={handleGoogleLogin}
              disabled={role !== "Customer" || googleLoading}
              leftIcon={<Icon name="logo-google" size="md" color="#4285F4" />}
              style={styles.googleButton}
            />

            <View style={styles.dividerRow}>
              <View style={styles.divider} />
              <Text style={styles.dividerText}>NEW TO NESTORA?</Text>
              <View style={styles.divider} />
            </View>

            <Button
              title="Create an account"
              variant="ghost"
              size="lg"
              fullWidth
              onPress={() => router.push("/register")}
              style={styles.createAccountButton}
            />

            <Text style={styles.termsText}>
              By continuing, you agree to our{" "}
              <Text style={styles.termsLink}>Terms of Service</Text> and{" "}
              <Text style={styles.termsLink}>Privacy Policy</Text>.
            </Text>
          </Card>

          <Text style={styles.footerText}>
            YOUR NEXT CHAPTER STARTS AT HOME
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: theme.space["3xl"],
  },
  brandHeader: {
    alignItems: "center",
    paddingTop: theme.space["3xl"],
    paddingBottom: theme.space["3xl"],
  },
  brandMark: {
    width: 60,
    height: 60,
    borderWidth: 3,
    borderColor: theme.colors.primary[800],
    borderRadius: theme.borderRadius["3xl"],
    alignItems: "center",
    justifyContent: "center",
    marginBottom: theme.space.md,
    position: "relative",
    backgroundColor: theme.colors.primary[50],
  },
  brandMarkText: {
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize["4xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    lineHeight: 44,
  },
  brandMarkDot: {
    position: "absolute",
    width: 8,
    height: 8,
    backgroundColor: theme.colors.primary[800],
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
  brandTagline: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs,
    letterSpacing: 3,
    marginTop: theme.space.md,
  },
  loginCard: {
    marginHorizontal: theme.space.xl,
    marginTop: -theme.space.xl,
    borderRadius: theme.borderRadius["4xl"],
    padding: theme.space.xl,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    ...theme.shadows.sm,
  },
  headingContainer: {
    marginBottom: theme.space.xl,
  },
  eyebrow: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: 2,
    marginBottom: theme.space.md,
  },
  heading: {
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize["4xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: -0.8,
    lineHeight: theme.typography.fontSize["4xl"] * 1.1,
  },
  subtitle: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.base,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.base,
    marginTop: theme.space.md,
  },
  fieldLabel: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: 1.2,
    marginBottom: theme.space.sm,
  },
  roleSelector: {
    flexDirection: "row",
    backgroundColor: theme.colors.neutral[100],
    borderRadius: theme.borderRadius.xl,
    padding: theme.space.xs,
    marginBottom: theme.space["2xl"],
  },
  roleButton: {
    flex: 1,
    paddingVertical: theme.space.md,
    alignItems: "center",
    borderRadius: theme.borderRadius.lg,
  },
  roleButtonSelected: {
    backgroundColor: theme.colors.primary[800],
    ...theme.shadows.sm,
  },
  roleButtonText: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.bold,
  },
  roleButtonTextSelected: {
    color: theme.colors.text.inverse,
  },
  passwordLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: theme.space.md,
  },
  forgotText: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: 0.5,
  },
  signInButton: {
    marginTop: theme.space.sm,
  },
  googleButton: {
    marginTop: theme.space.md,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: theme.space.xl,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: theme.colors.border.main,
  },
  dividerText: {
    color: theme.colors.text.quaternary,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 1.1,
    marginHorizontal: theme.space.md,
  },
  createAccountButton: {
    marginTop: theme.space.sm,
  },
  termsText: {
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
  footerText: {
    color: theme.colors.text.quaternary,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 2,
    textAlign: "center",
    marginTop: theme.space["2xl"],
  },
});