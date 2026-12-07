import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { theme } from "../constants/theme";
import {
  Button,
  Card,
  Icon,
  Input,
} from "../components/ui";

export default function ProfileSetupScreen() {
    const router = useRouter();

const { role } = useLocalSearchParams<{
  role?: "Customer" | "Broker";
}>();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [pincode, setPincode] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [verified, setVerified] = useState(false);

  const handleSendOtp = () => {
    if (phone.length !== 10) {
      Alert.alert(
        "Invalid mobile number",
        "Please enter a 10-digit mobile number."
      );
      return;
    }

    // Prototype only: no real OTP is sent.
    setOtpSent(true);
    setVerified(false);

    Alert.alert(
      "Demo OTP",
      "OTP sending will be connected to the backend later."
    );
  };

  const handleVerifyOtp = () => {
    if (otp.length !== 6) {
      Alert.alert(
        "Invalid OTP",
        "Please enter a 6-digit OTP."
      );
      return;
    }

    // Prototype only: this does not verify a real OTP.
    setVerified(true);
    Alert.alert("Verified", "Demo verification successful.");
  };

  const handleContinue = () => {
    if (!name.trim() || !email.trim()) {
      Alert.alert(
        "Profile incomplete",
        "Please enter your name and email."
      );
      return;
    }

    if (!verified) {
      Alert.alert(
        "Verify your number",
        "Please verify your mobile number first."
      );
      return;
    }

    if (!/^\d{6}$/.test(pincode)) {
      Alert.alert(
        "Invalid PIN code",
        "Please enter a valid 6-digit PIN code."
      );
      return;
    }

    router.replace(
  role === "Broker" ? "/broker-home" : "/customer-home"
);
 };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header */}
      <Text style={styles.eyebrow}>NESTORA</Text>

      <Text style={styles.heading}>
        Complete your profile
      </Text>

      <Text style={styles.subtitle}>
        Just a few details to make your property search easier.
      </Text>

      {/* Progress */}
      <View style={styles.progressContainer}>
        <View style={styles.progressTrack}>
          <View style={styles.progressFill} />
        </View>
        <Text style={styles.progressText}>
          Almost there · 1 of 1
        </Text>
      </View>

      {/* Personal details */}
      <Card variant="default" padding="lg" style={styles.card}>
        <Text style={styles.sectionTitle}>
          Personal details
        </Text>

        <Input
          label="Full name"
          placeholder="Enter your full name"
          value={name}
          onChangeText={setName}
          size="lg"
          autoCapitalize="words"
        />

        <Input
          label="Email address"
          placeholder="Enter your email"
          value={email}
          onChangeText={setEmail}
          size="lg"
          type="email"
          autoCapitalize="none"
          helperText="These details will come from Google sign-in when authentication is connected."
        />
      </Card>

      {/* Mobile verification */}
      <Card variant="default" padding="lg" style={styles.card}>
        <Text style={styles.sectionTitle}>
          Mobile number
        </Text>

        <Text style={styles.helperText}>
          Your number is required so brokers can contact you about your enquiries.
        </Text>

        <View style={styles.phoneRow}>
          <View style={styles.countryCode}>
            <Text style={styles.countryCodeText}>+91</Text>
          </View>

          <Input
            placeholder="10-digit mobile number"
            value={phone}
            onChangeText={(value) => {
              setPhone(value.replace(/\D/g, "").slice(0, 10));
              setOtpSent(false);
              setVerified(false);
              setOtp("");
            }}
            type="phone"
            size="lg"
            autoCapitalize="none"
            maxLength={10}
            style={styles.phoneInput}
          />
        </View>

        {!verified ? (
          <Button
            title={otpSent ? "Resend OTP" : "Send OTP"}
            variant="outline"
            size="md"
            fullWidth
            style={styles.otpButton}
            onPress={handleSendOtp}
          />
        ) : (
          <View style={styles.verifiedBadge}>
            <View style={styles.verifiedRow}>
              <Icon
                name="checkmark-circle"
                size="md"
                color={theme.colors.success.main}
              />
              <Text style={styles.verifiedText}>
                Mobile number verified
              </Text>
            </View>
          </View>
        )}

        {otpSent && !verified && (
          <>
            <Input
              label="Enter OTP"
              placeholder="6-digit OTP"
              value={otp}
              onChangeText={(value) =>
                setOtp(value.replace(/\D/g, "").slice(0, 6))
              }
              type="number"
              size="lg"
              autoCapitalize="none"
              maxLength={6}
              style={styles.otpField}
            />

            <Button
              title="Verify OTP"
              variant="outline"
              size="md"
              fullWidth
              style={styles.otpButton}
              onPress={handleVerifyOtp}
            />
          </>
        )}
      </Card>

      {/* Location */}
      <Card variant="default" padding="lg" style={styles.card}>
        <Text style={styles.sectionTitle}>
          Your location
        </Text>

        <Text style={styles.helperText}>
          Enter your PIN code so we can help connect you with brokers in the relevant area.
        </Text>

        <Input
          label="PIN code"
          placeholder="Enter 6-digit PIN code"
          value={pincode}
          onChangeText={(value) =>
            setPincode(value.replace(/\D/g, "").slice(0, 6))
          }
          type="number"
          size="lg"
          autoCapitalize="none"
          maxLength={6}
        />

        <Pressable
          style={({ pressed }) => [
            styles.locationButton,
            pressed && { opacity: 0.7 },
          ]}
          onPress={() =>
            Alert.alert(
              "Location",
              "Current location detection will be added later. You can enter your PIN code manually."
            )
          }
        >
          <View style={styles.locationRow}>
            <Icon
              name="locate-outline"
              size="sm"
              color={theme.colors.primary[800]}
            />
            <Text style={styles.locationButtonText}>
              Use my current location
            </Text>
          </View>
        </Pressable>
      </Card>

      {/* Continue */}
      <Button
        title="Complete profile"
        variant="primary"
        size="lg"
        fullWidth
        style={styles.continueButton}
        rightIcon={
          <Icon
            name="arrow-forward"
            size="sm"
            color={theme.colors.text.inverse}
          />
        }
        onPress={handleContinue}
      />

      <Text style={styles.footer}>
        Your details help us connect you with relevant property brokers.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },
  content: {
    padding: theme.space.xl,
    paddingTop: theme.space["3xl"],
    paddingBottom: theme.space["3xl"],
  },
  eyebrow: {
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: 2,
    color: theme.colors.text.tertiary,
    marginBottom: theme.space.md,
  },
  heading: {
    fontSize: theme.typography.fontSize["3xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: -0.5,
    color: theme.colors.primary[800],
  },
  subtitle: {
    fontSize: theme.typography.fontSize.base,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.base,
    color: theme.colors.text.tertiary,
    marginTop: theme.space.sm,
  },
  progressContainer: {
    marginTop: theme.space["2xl"],
    marginBottom: theme.space["2xl"],
  },
  progressTrack: {
    height: 5,
    backgroundColor: theme.colors.border.main,
    borderRadius: 5,
    overflow: "hidden",
  },
  progressFill: {
    width: "75%",
    height: "100%",
    backgroundColor: theme.colors.primary[800],
    borderRadius: 5,
  },
  progressText: {
    fontSize: theme.typography.fontSize.xs,
    color: theme.colors.text.tertiary,
    marginTop: theme.space.sm,
  },
  card: {
    borderColor: theme.colors.border.light,
    marginBottom: theme.space.lg,
    gap: theme.space.sm,
    ...theme.shadows.xs,
  },
  sectionTitle: {
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
    marginBottom: theme.space.md,
  },
  helperText: {
    fontSize: theme.typography.fontSize.sm,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
    marginBottom: theme.space.xs,
  },
  phoneRow: {
    flexDirection: "row",
    gap: theme.space.md,
  },
  countryCode: {
    height: 44,
    paddingHorizontal: theme.space.lg,
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.colors.border.main,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.background.primary,
  },
  countryCodeText: {
    fontSize: theme.typography.fontSize.base,
    fontWeight: theme.typography.fontWeight.semibold,
    color: theme.colors.text.primary,
  },
  phoneInput: {
    flex: 1,
  },
  otpButton: {
    marginTop: theme.space.lg,
  },
  otpField: {
    marginTop: theme.space.lg,
  },
  verifiedBadge: {
    backgroundColor: theme.colors.success.light,
    borderRadius: theme.borderRadius.md,
    padding: theme.space.md,
    marginTop: theme.space.lg,
  },
  verifiedRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.space.xs,
  },
  verifiedText: {
    color: theme.colors.success.main,
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.bold,
  },
  locationButton: {
    marginTop: theme.space.md,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.xs,
  },
  locationButtonText: {
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.bold,
  },
  continueButton: {
    marginTop: theme.space.xs,
  },
  footer: {
    textAlign: "center",
    fontSize: theme.typography.fontSize.xs,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.xs,
    color: theme.colors.text.quaternary,
    marginTop: theme.space.lg,
  },
});
