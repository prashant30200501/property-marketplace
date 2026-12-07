import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";

import KycCamera from "../components/KycCamera";
import {
  getBrokerVerificationStatus,
  submitBrokerVerification,
  uploadKycDocument,
  type KycDocumentType,
} from "../services/api";
import { theme } from "../constants/theme";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Icon } from "../components/ui/Icon";
import { Input } from "../components/ui/Input";
import { Badge } from "../components/ui/Badge";
import { ErrorState } from "../components/ui";

export default function BrokerKycScreen() {
  const router = useRouter();

  const [panNumber, setPanNumber] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [reraNumber, setReraNumber] = useState("");
  const [firmName, setFirmName] = useState("");

  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");

  const [gettingLocation, setGettingLocation] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [verificationStatus, setVerificationStatus] = useState<
  "not_submitted" | "under_review" | "verified" | "rejected" | "suspended"
>("not_submitted");

  const [activeCamera, setActiveCamera] =
  useState<KycDocumentType | null>(null);

  const [documents, setDocuments] = useState<
  Partial<Record<KycDocumentType, string>>
   >({});

  const [uploadingDocument, setUploadingDocument] =
  useState<KycDocumentType | null>(null);

  const [uploadedDocuments, setUploadedDocuments] = useState<KycDocumentType[]>([]);

  useEffect(() => {
    const loadVerificationStatus = async () => {
      try {
        const saved = await getBrokerVerificationStatus();

        setVerificationStatus(saved.status);
        setPanNumber(saved.pan_number ?? "");
        setBusinessName(saved.business_name ?? "");
        setReraNumber(saved.rera_registration_number ?? "");
        setFirmName(saved.firm_name ?? "");
        setLatitude(
          saved.latitude == null ? "" : String(saved.latitude)
        );
        setLongitude(
          saved.longitude == null ? "" : String(saved.longitude)
        );


    setUploadedDocuments(
      Array.isArray(saved.uploaded_documents)
        ? saved.uploaded_documents
        : []
    );

      } catch (err) {
        console.error("Unable to load KYC status:", err);
      }
    };

    loadVerificationStatus();
  }, []);

  const handleDocumentCapture = async (
  documentType: KycDocumentType,
  uri: string,
) => {
  try {
    setActiveCamera(null);
    setUploadingDocument(documentType);
    setError("");

    await uploadKycDocument(documentType, uri);

    setDocuments((current) => ({
      ...current,
      [documentType]: uri,
    }));
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : `Unable to upload ${documentType}.`,
    );
  } finally {
    setUploadingDocument(null);
  }
};

  const getLocation = async () => {
    try {
      setError("");
      setGettingLocation(true);

      const { status } =
        await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        setError(
          "Location permission is required to complete verification.",
        );
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      setLatitude(String(location.coords.latitude));
      setLongitude(String(location.coords.longitude));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to get your current location.",
      );
    } finally {
      setGettingLocation(false);
    }
  };

  const validate = () => {
    const pan = panNumber.trim().toUpperCase();

    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) {
      return "Please enter a valid PAN number.";
    }

    if (!businessName.trim()) {
      return "Please enter your business name.";
    }

    if (!latitude || !longitude) {
      return "Please capture your current location.";
    }

      const requiredDocuments: KycDocumentType[] = [
    "pan",
    "aadhaar_front",
    "aadhaar_back",
    "selfie",
  ];

  const missingDocument = requiredDocuments.filter(
    (type) => !documents[type] && !uploadedDocuments.includes(type)
  );

  if (missingDocument.length > 0) {
    return "Please upload all required identity documents and your selfie.";
  }

    return null;
  };

  const handleSubmit = async () => {
    const validationError = validate();

    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      await submitBrokerVerification({
        pan_number: panNumber.trim().toUpperCase(),
        business_name: businessName.trim(),
        rera_registration_number: reraNumber.trim() || undefined,
        firm_name: firmName.trim() || undefined,
        latitude,
        longitude,
      });

      Alert.alert(
        "KYC submitted",
        "Your verification has been submitted successfully and is now under review.",
        [
          {
            text: "Continue",
            onPress: () => router.replace("/broker-profile"),
          },
        ],
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit your verification.",
      );
    } finally {
      setSubmitting(false);
    }
   };

  const isLocked =
    verificationStatus === "under_review" ||
    verificationStatus === "verified" ||
    verificationStatus === "suspended";

  if (activeCamera) {
    return (
      <KycCamera
        facing={activeCamera === "selfie" ? "front" : "back"}
        documentType={activeCamera}
        title={
          activeCamera === "pan"
            ? "Capture PAN card"
            : activeCamera === "aadhaar_front"
              ? "Capture Aadhaar front"
              : activeCamera === "aadhaar_back"
                ? "Capture Aadhaar back"
                : "Take verification selfie"
        }
        onCapture={(uri) =>
          handleDocumentCapture(activeCamera, uri)
        }
        onCancel={() => setActiveCamera(null)}
      />
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          hitSlop={8}
        >
          <Icon name="arrow-back-outline" size="lg" color={theme.colors.primary[600]} />
        </Pressable>

        <View>
          <Text style={styles.eyebrow}>Broker verification</Text>
          <Text style={styles.headerTitle}>Broker KYC</Text>
          <Text style={styles.headerSubtitle}>
            Verify your Nestora business
          </Text>
        </View>
      </View>

      <Card style={styles.introCard}>
        <View style={styles.introRow}>
          <View style={styles.introIconCircle}>
            <Icon name="lock-closed-outline" size="xl" color={theme.colors.primary[600]} />
          </View>
          <View style={styles.introContent}>
            <Text style={styles.introTitle}>
              Business verification
            </Text>
            <Text style={styles.introText}>
              Provide your business information and current location.
              Your submission will be manually reviewed by Nestora.
            </Text>
          </View>
        </View>
      </Card>

      <Text style={styles.sectionTitle}>Identity & business</Text>

      <Card style={styles.formCard}>
        <Input
          label="PAN number"
          required
          value={panNumber}
          onChangeText={(value) =>
            setPanNumber(value.toUpperCase().replace(/\s/g, ""))
          }
          placeholder="ABCDE1234F"
          autoCapitalize="characters"
          maxLength={10}
          disabled={isLocked}
          error={error && error.includes("PAN") ? error : undefined}
          helperText="Enter the PAN associated with your brokerage business."
        />

        <Input
          label="Business name"
          required
          value={businessName}
          onChangeText={setBusinessName}
          placeholder="Nestora Realty"
          disabled={isLocked}
        />

        <Input
          label="Firm name"
          value={firmName}
          onChangeText={setFirmName}
          placeholder="Nestora Realty Pvt Ltd"
          disabled={isLocked}
        />

        <Input
          label="RERA registration number"
          value={reraNumber}
          onChangeText={setReraNumber}
          disabled={isLocked}
          placeholder="Optional"
        />
      </Card>

      <Text style={styles.sectionTitle}>Location verification</Text>

      <Card style={styles.locationCard}>
        <Text style={styles.locationTitle}>
          Current business location
        </Text>

        <Text style={styles.locationDescription}>
          We use your current GPS coordinates as supporting evidence
          during manual verification.
        </Text>

        {latitude && longitude ? (
          <View style={styles.locationSuccess}>
            <View style={styles.locationSuccessRow}>
              <Icon name="checkmark-circle-outline" size="sm" color={theme.colors.success.main} />
              <Text style={styles.locationSuccessTitle}>
                Location captured
              </Text>
            </View>
            <Text style={styles.coordinates}>
              {latitude}, {longitude}
            </Text>
          </View>
        ) : (
          <Button
            title="Capture current location"
            variant="primary"
            size="lg"
            loading={gettingLocation}
            disabled={gettingLocation || isLocked}
            onPress={getLocation}
            fullWidth
          />
        )}
      </Card>

      <Card style={styles.noticeCard}>
        <View style={styles.noticeRow}>
          <View style={styles.noticeIconCircle}>
            <Icon name="information-circle-outline" size="md" color={theme.colors.info.main} />
          </View>
          <Text style={styles.noticeText}>
            Your KYC information and documents will be reviewed by the
            Nestora verification team. Your selfie will be used as
            supporting evidence during manual verification.
          </Text>
        </View>
      </Card>

      {error ? (
        <ErrorState
          title="Unable to continue"
          message={error}
          style={{ marginBottom: theme.space.lg }}
        />
      ) : null}

      <Text style={styles.footerText}>
        By submitting, you confirm that the information provided is
        accurate.
      </Text>

      <Text style={styles.sectionTitle}>
        Identity documents
      </Text>

      <DocumentCard
        title="PAN card"
        description="Capture the PAN card directly using your camera."
        documentType="pan"
        uri={documents.pan}
        uploading={uploadingDocument === "pan"}
        alreadyUploaded={uploadedDocuments.includes("pan") ?? false}
        onPress={() => !isLocked && setActiveCamera("pan")}
      />

      <DocumentCard
        title="Aadhaar — front"
        description="Capture the front side of your Aadhaar."
        documentType="aadhaar_front"
        uri={documents.aadhaar_front}
        uploading={uploadingDocument === "aadhaar_front"}
        alreadyUploaded={uploadedDocuments.includes("aadhaar_front") ?? false}
        onPress={() => !isLocked && setActiveCamera("aadhaar_front")}
      />

      <DocumentCard
        title="Aadhaar — back"
        description="Capture the back side of your Aadhaar."
        documentType="aadhaar_back"
        uri={documents.aadhaar_back}
        uploading={uploadingDocument === "aadhaar_back"}
        alreadyUploaded={uploadedDocuments.includes("aadhaar_back") ?? false}
        onPress={() => !isLocked && setActiveCamera("aadhaar_back")}
      />

      <Text style={styles.sectionTitle}>
        Face verification
      </Text>

      <DocumentCard
        title="Verification selfie"
        description="Take a selfie directly using the front camera."
        documentType="selfie"
        uri={documents.selfie}
        uploading={uploadingDocument === "selfie"}
        alreadyUploaded={uploadedDocuments.includes("selfie") ?? false}
        onPress={() => !isLocked && setActiveCamera("selfie")}
      />

      {verificationStatus !== "under_review" &&
      verificationStatus !== "verified" &&
      verificationStatus !== "suspended" ? (
        <Button
          title="Submit for verification"
          variant="primary"
          size="lg"
          loading={submitting}
          disabled={submitting}
          onPress={handleSubmit}
          fullWidth
          style={styles.submitButton}
        />
      ) : null}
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
    paddingBottom: theme.space["3xl"],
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

  eyebrow: {
    fontSize: theme.typography.fontSize.xs,
    fontWeight: theme.typography.fontWeight.bold,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: theme.colors.text.tertiary,
  },

  headerTitle: {
    fontSize: theme.typography.fontSize["3xl"],
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.primary[800],
    letterSpacing: -0.5,
  },

  headerSubtitle: {
    marginTop: theme.space.xs,
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.base,
  },

  introCard: {
    borderColor: theme.colors.border.light,
    marginBottom: theme.space["2xl"],
    ...theme.shadows.sm,
  },

  introRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },

  introIconCircle: {
    width: 48,
    height: 48,
    borderRadius: theme.borderRadius.xl,
    backgroundColor: theme.colors.primary[100],
    alignItems: "center",
    justifyContent: "center",
    marginRight: theme.space.md,
  },

  introContent: {
    flex: 1,
  },

  introTitle: {
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.primary[800],
    marginBottom: theme.space.xs,
  },

  introText: {
    color: theme.colors.text.secondary,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.base,
    fontSize: theme.typography.fontSize.base,
  },

  sectionTitle: {
    fontSize: theme.typography.fontSize.xl,
    fontWeight: theme.typography.fontWeight.extrabold,
    color: theme.colors.text.primary,
    marginBottom: theme.space.md,
  },

  formCard: {
    borderColor: theme.colors.border.light,
    marginBottom: theme.space["2xl"],
    ...theme.shadows.sm,
  },

  locationCard: {
    borderColor: theme.colors.border.light,
    marginBottom: theme.space["2xl"],
    ...theme.shadows.sm,
  },

  locationTitle: {
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.primary[800],
    marginBottom: theme.space.xs,
  },

  locationDescription: {
    color: theme.colors.text.tertiary,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.base,
    fontSize: theme.typography.fontSize.base,
    marginBottom: theme.space.lg,
  },

  locationSuccess: {
    backgroundColor: theme.colors.success.light,
    borderRadius: theme.borderRadius.lg,
    padding: theme.space.md,
  },

  locationSuccessRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: theme.space.xs,
  },

  locationSuccessTitle: {
    color: theme.colors.success.main,
    fontWeight: theme.typography.fontWeight.bold,
    marginLeft: theme.space.xs,
  },

  coordinates: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm,
  },

  noticeCard: {
    backgroundColor: theme.colors.info.light,
    borderColor: theme.colors.info.light,
    borderRadius: theme.borderRadius["3xl"],
    marginBottom: theme.space.lg,
  },

  noticeRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },

  noticeIconCircle: {
    width: 36,
    height: 36,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.info.light,
    alignItems: "center",
    justifyContent: "center",
    marginRight: theme.space.md,
    flexShrink: 0,
  },

  noticeText: {
    flex: 1,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.sm,
  },

  footerText: {
    textAlign: "center",
    color: theme.colors.text.quaternary,
    fontSize: theme.typography.fontSize.xs,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.xs,
    marginTop: theme.space.md,
    marginBottom: theme.space.lg,
  },

  submitButton: {
    marginTop: theme.space.md,
  },
});

function DocumentCard({
  title,
  description,
  documentType,
  uri,
  uploading,
  alreadyUploaded,
  onPress,
}: {
  title: string;
  description: string;
  documentType: KycDocumentType;
  uri?: string;
  uploading: boolean;
  alreadyUploaded: boolean;
  onPress: () => void;
}) {
  const isUploaded = Boolean(uri) || alreadyUploaded;

  return (
    <Card style={documentStyles.documentCard}>
      <View style={documentStyles.documentRow}>
        <View style={documentStyles.documentInfo}>
          <View style={documentStyles.documentTitleRow}>
            {isUploaded && (
              <Icon name="checkmark-circle-outline" size="sm" color={theme.colors.success.main} style={documentStyles.uploadedIcon} />
            )}
            <Text style={documentStyles.documentTitle}>
              {title}
            </Text>
          </View>

          <Text style={documentStyles.documentDescription}>
            {description}
          </Text>

          {alreadyUploaded && !uri && !uploading ? (
            <Badge variant="status-available" size="sm" dot>
              Uploaded securely
            </Badge>
          ) : null}

          {uploading ? (
            <View style={documentStyles.uploadingRow}>
              <ActivityIndicator size="small" color={theme.colors.primary[600]} />
              <Text style={documentStyles.uploadingText}>
                Securing document...
              </Text>
            </View>
          ) : (
            <Button
              title={uri ? "Retake" : alreadyUploaded ? "Replace document" : "Capture with camera"}
              variant="outline"
              size="sm"
              leftIcon={<Icon name="camera-outline" size="sm" />}
              onPress={onPress}
              style={documentStyles.documentButton}
            />
          )}
        </View>

        {uri ? (
          <Image
            source={{ uri }}
            style={documentStyles.thumbnail}
          />
        ) : (
          <View style={documentStyles.emptyThumbnail}>
            <Icon
              name={alreadyUploaded ? "checkmark-circle-outline" : "camera-outline"}
              size="xl"
              color={alreadyUploaded ? theme.colors.success.main : theme.colors.text.quaternary}
            />
          </View>
        )}
      </View>
    </Card>
  );
}

const documentStyles = StyleSheet.create({
  documentCard: {
    borderColor: theme.colors.border.light,
    marginBottom: theme.space.md,
    ...theme.shadows.sm,
  },

  documentRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  documentInfo: {
    flex: 1,
    paddingRight: theme.space.md,
  },

  documentTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: theme.space.xs,
  },

  uploadedIcon: {
    marginRight: theme.space.xs,
  },

  documentTitle: {
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
  },

  documentDescription: {
    fontSize: theme.typography.fontSize.sm,
    lineHeight: theme.typography.lineHeight.relaxed * theme.typography.fontSize.sm,
    color: theme.colors.text.tertiary,
    marginBottom: theme.space.md,
  },

  uploadingRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  uploadingText: {
    marginLeft: theme.space.sm,
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs,
  },

  documentButton: {
    alignSelf: "flex-start",
  },

  thumbnail: {
    width: 76,
    height: 76,
    borderRadius: theme.borderRadius.lg,
  },

  emptyThumbnail: {
    width: 76,
    height: 76,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: theme.colors.neutral[100],
    alignItems: "center",
    justifyContent: "center",
  },
});