import type { LeadSaveResult } from "./lead-submission";
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore, collection, addDoc, serverTimestamp } from "firebase/firestore";

// Firebase Configuration from environment variables
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "",
};

// Initialize Firebase app only if config exists
const app =
  getApps().length > 0
    ? getApp()
    : firebaseConfig.projectId
    ? initializeApp(firebaseConfig)
    : null;

export const db = app ? getFirestore(app) : null;

export interface LeadData {
  name: string;
  contact: string; // Email or Phone
  projectBrief: string;
  source?: string;
}

/**
 * Saves a prospective client lead to Firebase Firestore ('leads' collection)
 * A missing configuration or failed write must never acknowledge a saved lead.
 */
export async function saveLeadToFirestore(lead: LeadData): Promise<LeadSaveResult> {
  if (!db) return { success: false, reason: "unconfigured" };
  try {
    const docRef = await addDoc(collection(db, "leads"), {
      name: lead.name,
      contact: lead.contact,
      projectBrief: lead.projectBrief,
      source: lead.source || "FLML Website AI Chatbot",
      createdAt: serverTimestamp(),
    });
    return { success: true, id: docRef.id, mode: "firestore" };
  } catch {
    return { success: false, reason: "failed" };
  }
}
