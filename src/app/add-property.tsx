import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { createProperty, uploadPropertyPhotos } from "../services/api";
import { theme } from "../constants/theme";
import { Button } from "../components/ui/Button";
import { Icon } from "../components/ui/Icon";
import { Input } from "../components/ui/Input";
import { Card } from "../components/ui/Card";

export default function AddPropertyScreen() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [propertyType, setPropertyType] = useState("residential");
  const [price, setPrice] = useState("");
  const [address, setAddress] = useState("");
  const [pincode, setPincode] = useState("");
  const [loading, setLoading] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);

  async function pickPhotos() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: 10 - photos.length,
      quality: 0.8,
    });

    if (!result.canceled) {
      const selected = result.assets.map((asset) => asset.uri);
      setPhotos((current) => [...current, ...selected].slice(0, 10));
    }
  }

  async function takePhoto() {
    if (photos.length >= 10) {
      Alert.alert("Photo limit", "You can add up to 10 photos.");
      return;
    }

    const permission = await ImagePicker.requestCameraPermissionsAsync();

    if (!permission.granted) {
      Alert.alert("Permission required", "Please allow camera access.");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      quality: 0.8,
    });

    if (!result.canceled) {
      setPhotos((current) => [...current, result.assets[0].uri].slice(0, 10));
    }
  }

  async function handleSubmit() {
    if (
      !title.trim() ||
      !price.trim() ||
      !address.trim() ||
      !pincode.trim()
    ) {
      Alert.alert(
        "Missing details",
        "Please fill in title, price, address and PIN code."
      );
      return;
    }

    const numericPrice = Number(price.replace(/,/g, ""));

    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      Alert.alert("Invalid price", "Please enter a valid property price.");
      return;
    }

    if (!/^\d{6}$/.test(pincode.trim())) {
      Alert.alert("Invalid PIN code", "Please enter a valid 6-digit PIN code.");
      return;
    }

    try {
      setLoading(true);

      const property = await createProperty({
        title: title.trim(),
        description: description.trim() || undefined,
        property_type: propertyType,
        price: numericPrice,
        address: address.trim(),
        pincode: pincode.trim(),
      });

      if (photos.length > 0) {
        await uploadPropertyPhotos(property.id, photos);
      }

      Alert.alert(
        "Property Listed",
        "Your property has been successfully added to Nestora.",
        [
          {
            text: "OK",
            onPress: () => router.replace("/broker-home"),
          },
        ]
      );
    } catch (error) {
      console.error("Failed to create property:", error);

      Alert.alert(
        "Unable to list property",
        "Something went wrong while creating the property."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>‹ Back</Text>
          </Pressable>

          <Text style={styles.eyebrow}>List a property</Text>
          <Text style={styles.title}>Add Property</Text>
          <Text style={styles.subtitle}>
            List a new property on Nestora.
          </Text>

          <Text style={styles.label}>PROPERTY PHOTOS (MAX 10)</Text>

          <View style={styles.photoButtons}>
            <Button
              title="+ Select Property Photos"
              variant="outline"
              size="lg"
              fullWidth
              onPress={pickPhotos}
              leftIcon={<Icon name="folder-outline" size="sm" color={theme.colors.primary[600]} />}
            />
            <Button
              title="Take Property Photo"
              variant="ghost"
              size="lg"
              fullWidth
              onPress={takePhoto}
              leftIcon={<Icon name="camera-outline" size="sm" color={theme.colors.primary[600]} />}
            />
          </View>

          <View style={styles.photoGrid}>
            {photos.map((uri, index) => (
              <View key={`${uri}-${index}`} style={styles.photoItem}>
                <Image source={{ uri }} style={styles.photoPreview} />
                <Pressable
                  style={styles.removePhoto}
                  onPress={() =>
                    setPhotos((current) =>
                      current.filter((_, i) => i !== index)
                    )
                  }
                >
                  <Text style={styles.removePhotoText}>×</Text>
                </Pressable>
              </View>
            ))}
          </View>

          <Text style={styles.photoCount}>
            {photos.length}/10 photos selected
          </Text>

          <Card style={styles.card}>
            <Input
              label="Property Title"
              placeholder="e.g. 3 BHK Apartment in Jaipur"
              value={title}
              onChangeText={setTitle}
              size="lg"
            />

            <Text style={styles.label}>PROPERTY TYPE</Text>

            <View style={styles.typeRow}>
              {[
                ["residential", "Residential"],
                ["commercial", "Commercial"],
                ["land", "Land"],
              ].map(([value, label]) => (
                <Pressable
                  key={value}
                  onPress={() => setPropertyType(value)}
                  style={[
                    styles.typeButton,
                    propertyType === value && styles.typeButtonSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.typeButtonText,
                      propertyType === value &&
                        styles.typeButtonTextSelected,
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Input
              label="Price"
              placeholder="e.g. 7500000"
              value={price}
              onChangeText={setPrice}
              keyboardType="numeric"
              size="lg"
            />

            <Input
              label="Address"
              placeholder="Enter complete property address"
              value={address}
              onChangeText={setAddress}
              multiline
              size="lg"
            />

            <Input
              label="PIN Code"
              placeholder="302021"
              value={pincode}
              onChangeText={setPincode}
              keyboardType="numeric"
              maxLength={6}
              size="lg"
            />

            <Input
              label="Description"
              placeholder="Describe the property"
              value={description}
              onChangeText={setDescription}
              multiline
              size="lg"
              numberOfLines={4}
            />

            <Button
              title={loading ? "Listing property..." : "List Property"}
              variant="primary"
              size="lg"
              fullWidth
              onPress={handleSubmit}
              disabled={loading}
              style={styles.submitButton}
            />
          </Card>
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
  flex: {
    flex: 1,
  },
  container: {
    padding: theme.space.xl,
    paddingBottom: theme.space["3xl"],
  },
  back: {
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize.base,
    fontWeight: theme.typography.fontWeight.bold,
    marginBottom: theme.space["2xl"],
  },
  eyebrow: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  title: {
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize["4xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    marginTop: theme.space.sm,
  },
  subtitle: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.base,
    marginTop: theme.space.md,
    marginBottom: theme.space["2xl"],
  },
  card: {
    padding: theme.space.xl,
    borderColor: theme.colors.border.light,
    ...theme.shadows.sm,
  },
  label: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.extrabold,
    marginTop: theme.space.xl,
    marginBottom: theme.space.sm,
    letterSpacing: 0.5,
  },
  photoButtons: {
    gap: theme.space.md,
    marginBottom: theme.space.lg,
  },
  buttonIcon: {
    fontSize: theme.typography.fontSize.lg,
    marginRight: theme.space.sm,
  },
  photoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.space.md,
    marginBottom: theme.space.sm,
  },
  photoItem: {
    position: "relative",
  },
  photoPreview: {
    width: 90,
    height: 90,
    borderRadius: theme.borderRadius.lg,
  },
  removePhoto: {
    position: "absolute",
    top: -6,
    right: -6,
    backgroundColor: theme.colors.error.main,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    ...theme.shadows.sm,
  },
  removePhotoText: {
    color: theme.colors.text.inverse,
    fontWeight: theme.typography.fontWeight.extrabold,
    fontSize: theme.typography.fontSize.xs,
  },
  photoCount: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm,
    marginBottom: theme.space.lg,
  },
  typeRow: {
    flexDirection: "row",
    gap: theme.space.md,
    flexWrap: "wrap",
    marginBottom: theme.space.md,
  },
  typeButton: {
    borderWidth: 1.5,
    borderColor: theme.colors.border.main,
    borderRadius: theme.borderRadius.lg,
    paddingHorizontal: theme.space.md,
    paddingVertical: theme.space.sm,
    backgroundColor: theme.colors.background.secondary,
  },
  typeButtonSelected: {
    backgroundColor: theme.colors.primary[800],
    borderColor: theme.colors.primary[800],
  },
  typeButtonText: {
    color: theme.colors.text.primary,
    fontWeight: theme.typography.fontWeight.bold,
    fontSize: theme.typography.fontSize.sm,
  },
  typeButtonTextSelected: {
    color: theme.colors.text.inverse,
  },
  submitButton: {
    marginTop: theme.space["2xl"],
  },
});