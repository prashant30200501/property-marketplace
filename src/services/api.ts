import { File } from "expo-file-system";
import * as SecureStore from "expo-secure-store";
import { fetch as expoFetch } from "expo/fetch";
import { Platform } from "react-native";
const API_BASE_URL = "https://nestora-api-378404190429.asia-south1.run.app";

const TOKEN_KEY = "nestora_access_token";

export async function saveToken(token: string) {
  if (Platform.OS === "web") {
    localStorage.setItem(TOKEN_KEY, token);
    return;
  }

  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function getToken() {
  if (Platform.OS === "web") {
    return localStorage.getItem(TOKEN_KEY);
  }

  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function removeToken() {
  if (Platform.OS === "web") {
    localStorage.removeItem(TOKEN_KEY);
    return;
  }

  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export async function loginUser(email: string, password: string) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      password,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Login failed: ${response.status} ${errorText}`
    );
  }

  const data = await response.json();

  await saveToken(data.access_token);

  return data;
}

export async function loginWithGoogle(idToken: string) {
  const response = await fetch(`${API_BASE_URL}/auth/google`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      id_token: idToken,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Google login failed: ${response.status} ${errorText}`
    );
  }

  const data = await response.json();

  await saveToken(data.access_token);

  return data;
}

export async function getCurrentUser() {
  const token = await getToken();

  if (!token) {
    throw new Error("No authentication token found");
  }

  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to get current user: ${response.status}`);
  }

  return response.json();
}

export async function registerUser(data: {
  full_name: string;
  email: string;
  password: string;
  role: "customer" | "broker";
}) {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Registration failed: ${response.status} ${errorText}`
    );
  }

  const result = await response.json();

  await saveToken(result.access_token);

  return result;
}

export type PropertyPhoto = {
  id: string;
  imageUrl: string;
  display_order: number;
};

export async function getPropertyPhotos(
  propertyId: string
): Promise<PropertyPhoto[]> {
  const response = await fetch(
    `${API_BASE_URL}/properties/${encodeURIComponent(propertyId)}/photos`
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch property photos: ${response.status}`);
  }

  const photos = (await response.json()) as {
    id: string;
    url: string;
    display_order: number;
  }[];

  return photos.map((photo) => ({
    id: photo.id,
    imageUrl: photo.url.startsWith("http")
      ? photo.url
      : `${API_BASE_URL}${photo.url}`,
    display_order: photo.display_order,
  }));
}

export async function getProperties() {
  const response = await fetch(`${API_BASE_URL}/properties`);

  if (!response.ok) {
    throw new Error(`Failed to fetch properties: ${response.status}`);
  }

  return response.json();
}

export async function getMyProperties() {
  const token = await getToken();

  if (!token) {
    throw new Error("You must be logged in.");
  }

  const response = await fetch(`${API_BASE_URL}/properties/my`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Failed to fetch your properties: ${response.status} ${errorText}`
    );
  }

  return response.json();
}

export async function updateProperty(
  propertyId: string,
  property: {
    title?: string;
    description?: string;
    property_type?: string;
    price?: number;
    address?: string;
    pincode?: string;
  }
) {
  const token = await getToken();

  if (!token) {
    throw new Error("You must be logged in.");
  }

  const response = await fetch(
    `${API_BASE_URL}/properties/${propertyId}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(property),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `Failed to update property: ${response.status} ${errorText}`
    );
  }

  return response.json();
}

export async function createEnquiry(enquiry: {
  property_id: string;
  customer_message?: string;
}) {
  const token = await getToken();

  if (!token) {
    throw new Error("Please sign in before submitting an enquiry.");
  }

  const response = await fetch(`${API_BASE_URL}/enquiries`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(enquiry),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to submit enquiry: ${response.status} ${errorText}`);
  }

  return response.json();
}

export async function createProperty(property: {
  title: string;
  description?: string;
  property_type: string;
  price: number;
  address: string;
  pincode: string;
}) {
  const token = await getToken();

  if (!token) {
    throw new Error("You must be logged in to create a property.");
  }

  const response = await fetch(`${API_BASE_URL}/properties`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(property),
  });

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `Failed to create property: ${response.status} ${errorText}`
    );
  }

  return response.json();
}


export async function uploadPropertyPhotos(
  propertyId: string,
  uris: string[],
) {
  const token = await getToken();

  if (!token) {
    throw new Error("You must be logged in.");
  }

  const formData = new FormData();

  for (const uri of uris) {
    const file = new File(uri);
    formData.append("files", file);
  }

  const response = await expoFetch(
    `${API_BASE_URL}/properties/${propertyId}/photos`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    },
  );

  if (!response.ok) {
    throw new Error(
      `Photo upload failed: ${response.status} ${await response.text()}`,
    );
  }

  return response.json();
}


export type BrokerVerificationStatus = {
  status:
    | "not_submitted"
    | "under_review"
    | "verified"
    | "rejected"
    | "suspended";

  pan_number: string | null;
  business_name: string | null;
  rera_registration_number: string | null;
  firm_name: string | null;
  latitude: string | null;
  longitude: string | null;

  rejection_reason: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  verified_at: string | null;

  uploaded_documents: (
    | "pan"
    | "aadhaar_front"
    | "aadhaar_back"
    | "selfie"
  )[];
};

export async function getBrokerVerificationStatus(): Promise<BrokerVerificationStatus> {
  const token = await getToken();

  if (!token) {
    throw new Error("You must be logged in.");
  }

  const response = await fetch(
    `${API_BASE_URL}/broker/verification/status`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `Failed to fetch verification status: ${response.status} ${errorText}`,
    );
  }

  return response.json();
}



export type BrokerVerificationSubmit = {
  pan_number: string;
  business_name: string;
  rera_registration_number?: string;
  firm_name?: string;
  latitude?: string;
  longitude?: string;
};

export async function submitBrokerVerification(
  data: BrokerVerificationSubmit,
) {
  const token = await getToken();

  if (!token) {
    throw new Error("You must be logged in.");
  }

  const response = await fetch(
    `${API_BASE_URL}/broker/verification/submit`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    },
  );

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `Failed to submit verification: ${response.status} ${errorText}`,
    );
  }

  return response.json();
}

export type KycDocumentType =
  | "pan"
  | "aadhaar_front"
  | "aadhaar_back"
  | "selfie";
export async function uploadKycDocument(
  documentType: KycDocumentType,
  uri: string,
) {
  const token = await getToken();

  if (!token) {
    throw new Error("You must be logged in.");
  }

  const file = new File(uri);

  const formData = new FormData();
  formData.append("file", file);

  const response = await expoFetch(
    `${API_BASE_URL}/broker/verification/documents/${documentType}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    },
  );

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `Failed to upload ${documentType}: ${response.status} ${errorText}`,
    );
  }

  return response.json();
}

export async function getAdminEnquiries() {
  const token = await getToken();

  if (!token) {
    throw new Error("Please sign in as an admin.");
  }

  const response = await fetch(`${API_BASE_URL}/admin/enquiries`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(
      `Failed to load enquiries: ${response.status} ${await response.text()}`
    );
  }

  return response.json();
}

export async function getAdminBrokers() {
  const token = await getToken();

  if (!token) {
    throw new Error("Please sign in as an admin.");
  }

  const response = await fetch(`${API_BASE_URL}/admin/verifications`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(
      `Failed to load brokers: ${response.status} ${await response.text()}`
    );
  }

  const records = await response.json();

  return records.filter(
    (broker: { status: string }) => broker.status === "verified"
  );
}


/**
 * Enquiry statuses that are still awaiting the broker's response
 * (the broker can Accept or Reject). `new` = customer created it, not
 * assigned yet; `assigned` = an admin attached a broker. Both mean the
 * same thing to the broker: "action needed".
 */
export const AWAITING_BROKER_RESPONSE_STATUSES = ["new", "assigned"] as const;

export function isAwaitingBrokerResponse(enquiry: {
  status: string;
}): boolean {
  const s = (enquiry.status ?? "").toLowerCase();
  return (AWAITING_BROKER_RESPONSE_STATUSES as readonly string[]).includes(s);
}

export type BrokerEnquiryResponse = {
  id: string;
  customer_id: string;
  property_id: string;
  assigned_broker_id: string | null;
  status: string;
  customer_message: string | null;
};

export async function getBrokerEnquiries(): Promise<BrokerEnquiryResponse[]> {
  const token = await getToken();

  if (!token) {
    throw new Error("Please log in to view your enquiries.");
  }

  const response = await fetch(`${API_BASE_URL}/broker/enquiries`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Failed to load broker enquiries: ${response.status} ${errorText}`
    );
  }

  return response.json();
}

export type CustomerEnquiryResponse = {
  id: string;
  customer_id: string;
  property_id: string;
  assigned_broker_id: string | null;
  status: string;
  customer_message: string | null;
  created_at: string | null;
  closed_at: string | null;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  property_title: string | null;
  property_type: string | null;
  property_price: number | string | null;
  property_address: string | null;
  property_pincode: string | null;
  property_status: string | null;
  assigned_broker_name: string | null;
  assigned_broker_business_name: string | null;
};

/**
 * The signed-in customer's own enquiries, newest first. Read-only on the
 * client side; status changes are driven by the broker workflow.
 */
export async function getMyEnquiries(): Promise<CustomerEnquiryResponse[]> {
  const token = await getToken();

  if (!token) {
    throw new Error("Please sign in to view your enquiries.");
  }

  const response = await fetch(`${API_BASE_URL}/enquiries/my`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Failed to load your enquiries: ${response.status} ${errorText}`
    );
  }

  return response.json();
}



export async function getBrokerEnquiry(
  enquiryId: string
): Promise<BrokerEnquiryResponse> {
  const token = await getToken();

  if (!token) {
    throw new Error("Please log in to view this enquiry.");
  }

  const response = await fetch(
    `${API_BASE_URL}/broker/enquiries/${encodeURIComponent(enquiryId)}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Failed to load enquiry: ${response.status} ${errorText}`
    );
  }

  return response.json();
}

export type UpdateEnquiryStatusInput = {
  status: "accepted" | "rejected" | "in_progress" | "closed";
};

export async function updateBrokerEnquiryStatus(
  enquiryId: string,
  input: UpdateEnquiryStatusInput
): Promise<BrokerEnquiryResponse> {
  const token = await getToken();

  if (!token) {
    throw new Error("Please log in to update this enquiry.");
  }

  const response = await fetch(
    `${API_BASE_URL}/broker/enquiries/${encodeURIComponent(enquiryId)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(input),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Failed to update enquiry status: ${response.status} ${errorText}`
    );
  }

  return response.json();
}
