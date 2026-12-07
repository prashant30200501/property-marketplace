import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { getProperties, updateProperty } from "../services/api";
import { theme } from "../constants/theme";
import { Button } from "../components/ui/Button";
import { Icon } from "../components/ui/Icon";
import { Input } from "../components/ui/Input";
import { Card } from "../components/ui/Card";
import { PropertyCardSkeleton } from "../components/ui/Skeletons";

export default function EditPropertyScreen() {
  const router = useRouter();
  const { propertyId } = useLocalSearchParams<{
    propertyId: string;
  }>();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [propertyType, setPropertyType] = useState("residential");
  const [price, setPrice] = useState("");
  const [address, setAddress] = useState("");
  const [pincode, setPincode] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function fetchProperty() {
      try {
        if (!propertyId) {
          throw new Error("Property ID is missing.");
        }

        /*
         * We already have GET /properties for public property data.
         * Find the property matching the selected ID.
         */
        const properties = await getProperties();

        const property = properties.find(
          (item: any) => item.id === propertyId
        );

        if (!property) {
          throw new Error("Property not found.");
        }

        if (!cancelled) {
          setTitle(property.title ?? "");
          setPropertyType(property.property_type ?? "residential");
          setPrice(String(property.price ?? ""));
          setAddress(property.address ?? "");
          setPincode(property.pincode ?? "");
          setDescription(property.description ?? "");
        }
      } catch (error) {
        console.error("Failed to load property:", error);

        if (!cancelled) {
          Alert.alert(
            "Unable to load property",
            "We couldn't load this property. Please try again.",
            [
              {
                text: "Go Back",
                onPress: () => router.back(),
              },
            ]
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchProperty();

    return () => {
      cancelled = true;
    };
  }, [propertyId, router]);

  const handleSave = async () => {
    if (!propertyId) {
      Alert.alert("Error", "Property ID is missing.");
      return;
    }

    if (!title.trim()) {
      Alert.alert("Missing title", "Please enter a property title.");
      return;
    }

    if (!price.trim()) {
      Alert.alert("Missing price", "Please enter the property price.");
      return;
    }

    const numericPrice = Number(price.replace(/,/g, ""));

    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      Alert.alert("Invalid price", "Please enter a valid property price.");
      return;
    }

    if (!address.trim()) {
      Alert.alert("Missing address", "Please enter the property address.");
      return;
    }

    if (!/^\d{6}$/.test(pincode.trim())) {
      Alert.alert(
        "Invalid PIN code",
        "Please enter a valid 6-digit PIN code."
      );
      return;
    }

    try {
      setSaving(true);

      await updateProperty(propertyId, {
        title: title.trim(),
        description: description.trim() || undefined,
        property_type: propertyType,
        price: numericPrice,
        address: address.trim(),
        pincode: pincode.trim(),
      });

      Alert.alert(
        "Property Updated",
        "Your property has been successfully updated.",
        [
          {
            text: "OK",
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      console.error("Failed to update property:", error);

      Alert.alert(
        "Update failed",
        "We couldn't update your property. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <View style={styles.loadingList}>
          <PropertyCardSkeleton variant="horizontal" />
          <PropertyCardSkeleton variant="horizontal" />
          <PropertyCardSkeleton variant="horizontal" />
        </View>
        <Text style={styles.loadingText}>Loading property…</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>Manage listing</Text>
          <Text style={styles.heading}>Edit Property</Text>
          <Text style={styles.subtitle}>
            Update your property listing.
          </Text>
        </View>

        <Pressable
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          onPress={() => router.back()}
          hitSlop={theme.space.sm}
        >
          <Icon name="arrow-back-outline" size="md" color={theme.colors.primary[600]} />
        </Pressable>
      </View>

      {/* Form */}
      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>
          Property information
        </Text>

        {/* Title */}
        <Input
          label="Property Title"
          placeholder="Enter property title"
          value={title}
          onChangeText={setTitle}
          size="lg"
        />

        {/* Property type */}
        <Text style={styles.label}>PROPERTY TYPE</Text>

        <View style={styles.typeSelector}>
          {["residential", "commercial", "land"].map((type) => {
            const selected = propertyType === type;

            return (
              <Pressable
                key={type}
                onPress={() => setPropertyType(type)}
                style={[
                  styles.typeButton,
                  selected && styles.typeButtonSelected,
                ]}
              >
                <Text
                  style={[
                    styles.typeButtonText,
                    selected && styles.typeButtonTextSelected,
                  ]}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Price */}
        <Input
          label="Price"
          placeholder="Enter property price"
          value={price}
          onChangeText={setPrice}
          keyboardType="numeric"
          size="lg"
        />

        {/* Address */}
        <Input
          label="Address"
          placeholder="Enter property address"
          value={address}
          onChangeText={setAddress}
          size="lg"
        />

        {/* PIN */}
        <Input
          label="PIN Code"
          placeholder="Enter 6-digit PIN code"
          value={pincode}
          onChangeText={setPincode}
          keyboardType="numeric"
          maxLength={6}
          size="lg"
        />

        {/* Description */}
        <Input
          label="Description"
          placeholder="Describe the property"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
          size="lg"
        />

        {/* Save */}
        <Button
          title={saving ? "Saving changes..." : "Save Changes"}
          variant="primary"
          size="lg"
          fullWidth
          onPress={handleSave}
          disabled={saving}
          loading={saving}
          style={styles.saveButton}
        />
      </Card>

      <Text style={styles.footer}>
        Your business. Your properties. Nestora.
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

  loadingScreen: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  loadingList: {
    gap: theme.space.lg,
    marginBottom: theme.space.lg,
    width: "100%",
    maxWidth: 340,
    alignSelf: "center",
  },

  loadingText: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm,
    marginTop: theme.space.md,
    textAlign: "center",
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: theme.space.lg,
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
    fontSize: theme.typography.fontSize.base,
    color: theme.colors.text.tertiary,
    marginTop: theme.space.xs,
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
    ...theme.shadows.xs,
  },

  pressed: {
    opacity: 0.82,
  },

  card: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius["3xl"],
    padding: theme.space.xl,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    ...theme.shadows.xs,
  },

  sectionTitle: {
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
    marginBottom: theme.space.lg,
  },

  label: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.extrabold,
    marginBottom: theme.space.sm,
    marginTop: theme.space.xs,
    letterSpacing: theme.typography.letterSpacing.wide,
  },

  typeSelector: {
    flexDirection: "row",
    gap: theme.space.md,
    marginBottom: theme.space.xl,
  },

  typeButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border.main,
    borderRadius: theme.borderRadius.lg,
    paddingVertical: theme.space.md,
    alignItems: "center",
    backgroundColor: theme.colors.background.secondary,
  },

  typeButtonSelected: {
    backgroundColor: theme.colors.primary[800],
    borderColor: theme.colors.primary[800],
  },

  typeButtonText: {
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.semibold,
    color: theme.colors.text.tertiary,
  },

  typeButtonTextSelected: {
    color: theme.colors.text.inverse,
  },

  saveButton: {
    marginTop: theme.space.xl,
  },

  footer: {
    textAlign: "center",
    color: theme.colors.text.quaternary,
    fontSize: theme.typography.fontSize.xs,
    marginTop: theme.space.xl,
  },
});