import { router, useLocalSearchParams } from "expo-router";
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
import { Button, Icon } from "../components/ui";

import { createEnquiry } from "../services/api";

export default function EnquiryConfirmation() {
  const params = useLocalSearchParams<{
    propertyId: string;
    title: string;
    location: string;
    price: string;
  }>();

  const propertyId = Array.isArray(params.propertyId)
    ? params.propertyId[0]
    : params.propertyId;
  const title = Array.isArray(params.title) ? params.title[0] : params.title;
  const location = Array.isArray(params.location)
    ? params.location[0]
    : params.location;
  const price = Array.isArray(params.price) ? params.price[0] : params.price;

  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async () => {
    if (submitting || confirmed) return;

    if (!propertyId) {
      Alert.alert("Missing property", "Please return to the listing and try again.");
      return;
    }

    setSubmitting(true);

    try {
      await createEnquiry({
        property_id: propertyId,
        customer_message: `Enquiry about ${title || "this property"}.`,
      });

      setConfirmed(true);
      Alert.alert(
        "Enquiry submitted",
        "Nestora has received your enquiry. Our team will review it and assign a suitable broker."
      );
    } catch (error) {
      Alert.alert(
        "Couldn't submit enquiry",
        error instanceof Error
          ? error.message
          : "Please check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <Pressable
        onPress={() => router.back()}
        disabled={submitting}
        style={styles.backButton}
        hitSlop={theme.space.sm}
      >
        <Icon name="arrow-back" size="md" color={theme.colors.primary[800]} />
        <Text style={styles.backText}>Back to property</Text>
      </Pressable>

      <View style={[styles.iconContainer, confirmed && styles.confirmedIconContainer]}>
        <Icon
          name={confirmed ? "checkmark-circle" : "home-outline"}
          size="xl"
          color={confirmed ? theme.colors.success.main : theme.colors.primary[800]}
        />
      </View>

      <Text style={styles.eyebrow}>
        {confirmed ? "Confirmation" : "Step 2 of 2"}
      </Text>
      <Text style={styles.heading}>
        {confirmed ? "Enquiry Submitted" : "Confirm Your Enquiry"}
      </Text>

      <Text style={styles.subtitle}>
        {confirmed
          ? "Your enquiry has been submitted to Nestora for review."
          : "Confirm your interest and our team will help connect you with a suitable broker."}
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>PROPERTY DETAILS</Text>
        <Text style={styles.propertyTitle}>{title || "Selected Property"}</Text>
        <View style={styles.locationRow}>
          <Icon name="pin-outline" size="sm" color={theme.colors.text.tertiary} />
          <Text style={styles.location}>{location || "Location unavailable"}</Text>
        </View>
        <Text style={styles.price}>{price || "Price unavailable"}</Text>
        <Text style={styles.reference}>Property ID: {propertyId || "N/A"}</Text>
      </View>

      <View style={styles.infoBox}>
        <Text style={styles.infoTitle}>What happens next?</Text>
        {([
          "Your enquiry will be saved in Nestora.",
          "Our admin team will review your requirements.",
          "A suitable broker will be assigned after review.",
        ] as const).map((line) => (
          <View key={line} style={styles.infoRow}>
            <Icon name="ellipse" size="xs" color={theme.colors.info.main} />
            <Text style={styles.infoText}>{line}</Text>
          </View>
        ))}
      </View>

      <Button
        title={confirmed ? "Enquiry Submitted" : "Submit Enquiry"}
        variant="primary"
        size="lg"
        fullWidth
        loading={submitting}
        disabled={confirmed || submitting}
        onPress={handleConfirm}
        rightIcon={
          confirmed ? (
            <Icon
              name="checkmark-circle"
              size="sm"
              color={theme.colors.text.inverse}
            />
          ) : undefined
        }
        style={styles.confirmButton}
      />

      <Button
        title="Back to Home"
        variant="outline"
        size="md"
        fullWidth
        disabled={submitting}
        leftIcon={
          <Icon
            name="home-outline"
            size="sm"
            color={theme.colors.primary[800]}
          />
        }
        onPress={() => router.replace("/customer-home")}
      />

      <Text style={styles.disclaimer}>
        Your enquiry will not be assigned to a broker automatically.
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
    paddingTop: theme.space["2xl"],
    paddingBottom: theme.space["3xl"],
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.xs,
    marginBottom: theme.space["2xl"],
  },
  backText: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.base,
    fontWeight: theme.typography.fontWeight.medium,
  },
  iconContainer: {
    width: 76,
    height: 76,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.primary[50],
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: theme.space.xl,
  },
  confirmedIconContainer: {
    backgroundColor: theme.colors.success.light,
  },
  eyebrow: {
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: theme.colors.text.tertiary,
    textAlign: "center",
    marginBottom: theme.space.xs,
  },
  heading: {
    fontSize: theme.typography.fontSize["3xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: -0.5,
    color: theme.colors.primary[800],
    textAlign: "center",
    marginBottom: theme.space.sm,
  },
  subtitle: {
    fontSize: theme.typography.fontSize.base,
    color: theme.colors.text.tertiary,
    textAlign: "center",
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.base,
    marginBottom: theme.space["2xl"],
  },
  card: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius["3xl"],
    padding: theme.space.xl,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    gap: theme.space.sm,
    marginBottom: theme.space.xl,
    ...theme.shadows.sm,
  },
  cardLabel: {
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: theme.colors.text.tertiary,
    marginBottom: theme.space.xs,
  },
  propertyTitle: {
    fontSize: theme.typography.fontSize.xl,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.xs,
  },
  location: {
    fontSize: theme.typography.fontSize.base,
    color: theme.colors.text.tertiary,
    flex: 1,
  },
  price: {
    fontSize: theme.typography.fontSize["2xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: -0.5,
    color: theme.colors.primary[900],
    marginTop: 2,
  },
  reference: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.quaternary,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.light,
    paddingTop: theme.space.sm,
    marginTop: theme.space.sm,
  },
  infoBox: {
    backgroundColor: theme.colors.info.light,
    borderRadius: theme.borderRadius["3xl"],
    borderWidth: 1,
    borderColor: theme.colors.info.light,
    padding: theme.space.lg,
    marginBottom: theme.space["2xl"],
    gap: theme.space.sm,
  },
  infoTitle: {
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.space.sm,
  },
  infoText: {
    flex: 1,
    fontSize: theme.typography.fontSize.base,
    color: theme.colors.text.secondary,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.base,
  },
  confirmButton: {
    marginBottom: theme.space.md,
  },
  disclaimer: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.quaternary,
    textAlign: "center",
    marginTop: theme.space.lg,
  },
});
