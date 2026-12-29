
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";

const ADMIN_UID = "93Ygo1tVnFZF6DPdZbITmit985x1";

const ALLOWED_DUTIES = [
  "cooking",
  "water",
  "kitchenWaste",
  "polythene",
  "toiletCleaning",
];

function getFirebaseAdmin() {
  if (getApps().length) {
    return getApps()[0];
  }

  const serviceAccountText = process.env.FIREBASE_SERVICE_ACCOUNT;

  if (!serviceAccountText) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT is not configured.");
  }

  const serviceAccount = JSON.parse(serviceAccountText);

  return initializeApp({
    credential: cert(serviceAccount),
  });
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    const app = getFirebaseAdmin();
    const db = getFirestore(app);
    const messaging = getMessaging(app);

    // Verify the logged-in user
    const authorization = req.headers.authorization || "";
    const idToken = authorization.startsWith("Bearer ")
      ? authorization.substring(7)
      : "";

    if (!idToken) {
      return res.status(401).json({ error: "Authentication required." });
    }

    const decodedToken = await getAuth(app).verifyIdToken(idToken);

    // Verify admin permission
    let isAdmin = decodedToken.uid === ADMIN_UID;

    if (!isAdmin) {
      const adminDoc = await db
        .collection("admins")
        .doc(decodedToken.uid)
        .get();

      isAdmin = adminDoc.exists;
    }

    if (!isAdmin) {
      return res.status(403).json({ error: "Admin access required." });
    }

    const { type, nextName } = req.body || {};

    if (!ALLOWED_DUTIES.includes(type)) {
      return res.status(400).json({ error: "Invalid duty type." });
    }

    if (typeof nextName !== "string" || !nextName.trim()) {
      return res.status(400).json({ error: "Invalid next assignment." });
    }

    // Cooking assignments contain multiple member names.
    const memberNames =
      type === "cooking"
        ? nextName.split(" + ").map((name) => name.trim())
        : [nextName.trim()];

    if (memberNames.some((name) => !name)) {
      return res.status(400).json({ error: "Invalid member names." });
    }

    // Find the relevant member profiles.
    const usersSnapshot = await db
      .collection("users")
      .where("name", "in", memberNames)
      .get();

    const tokens = [];

    for (const userDoc of usersSnapshot.docs) {
      const userData = userDoc.data();

      if (!userData.authUid) continue;

      const tokenSnapshot = await userDoc.ref
        .collection("fcmTokens")
        .get();

      for (const tokenDoc of tokenSnapshot.docs) {
        const token = tokenDoc.data().token;

        if (typeof token === "string" && token) {
          tokens.push(token);
        }
      }
    }

    const uniqueTokens = [...new Set(tokens)];

    if (uniqueTokens.length === 0) {
      return res.status(200).json({
        success: true,
        sent: 0,
        message: "No registered notification devices found.",
      });
    }

    // Send notifications only to the next assigned member(s).
    const result = await messaging.sendEachForMulticast({
      tokens: uniqueTokens,
      notification: {
        title: "Bodima - New Duty Assignment",
        body: `You have been assigned: ${type}`,
      },
      data: {
        dutyType: type,
        nextName,
      },
    });

    return res.status(200).json({
      success: true,
      sent: result.successCount,
      failed: result.failureCount,
    });
  } catch (error) {
    console.error("Duty notification error:", error);

    return res.status(500).json({
      error: error.message || "Failed to send notification.",
    });
  }
}
