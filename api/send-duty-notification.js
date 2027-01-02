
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

  return initializeApp({
    credential: cert(JSON.parse(serviceAccountText)),
  });
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed.",
    });
  }

  try {
    const app = getFirebaseAdmin();
    const db = getFirestore(app);
    const messaging = getMessaging(app);

    // Verify authentication
    const authorization = req.headers.authorization || "";

    const idToken = authorization.startsWith("Bearer ")
      ? authorization.substring(7)
      : "";

    if (!idToken) {
      return res.status(401).json({
        error: "Authentication required.",
      });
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
      return res.status(403).json({
        error: "Admin access required.",
      });
    }

    const { type, nextName } = req.body || {};

    if (!ALLOWED_DUTIES.includes(type)) {
      return res.status(400).json({
        error: "Invalid duty type.",
      });
    }

    if (typeof nextName !== "string" || !nextName.trim()) {
      return res.status(400).json({
        error: "Invalid next assignment.",
      });
    }

    // Get assigned member names
    const memberNames =
      type === "cooking"
        ? nextName.split(" + ").map((name) => name.trim())
        : [nextName.trim()];

    if (memberNames.some((name) => !name)) {
      return res.status(400).json({
        error: "Invalid member names.",
      });
    }

    // Find assigned members
    const usersSnapshot = await db
      .collection("users")
      .where("name", "in", memberNames)
      .get();

    const tokens = [];
    const matchedMembers = [];

    for (const userDoc of usersSnapshot.docs) {
      const userData = userDoc.data();

      matchedMembers.push(userData.name || userDoc.id);

      // Read tokens directly from the member document.
      // authUid is not required when the FCM token exists here.
      const tokenSnapshot = await userDoc.ref
        .collection("fcmTokens")
        .get();

      for (const tokenDoc of tokenSnapshot.docs) {
        const token = tokenDoc.data().token;

        if (typeof token === "string" && token.trim()) {
          tokens.push(token.trim());
        }
      }
    }

    const uniqueTokens = [...new Set(tokens)];

    if (uniqueTokens.length === 0) {
      return res.status(200).json({
        success: true,
        sent: 0,
        failed: 0,
        matchedMembers,
        message: "No notification tokens found for assigned members.",
      });
    }

    // Send only to assigned members
    let sent = 0;
    let failed = 0;

    for (let i = 0; i < uniqueTokens.length; i += 500) {
      const batch = uniqueTokens.slice(i, i + 500);

      const result = await messaging.sendEachForMulticast({
        tokens: batch,

        notification: {
  title: "🏠 Bodima | අලුත් රාජකාරියක්",
  body: `ආයුබෝවන් ${memberNames.join(" සහ ")}! 👋 ඔබට අලුත් ${
  type === "cooking" ? "ආහාර පිසීමේ" :
  type === "water" ? "ජල" :
  type === "kitchenWaste" ? "මුළුතැන්ගෙයි අපද්‍රව්‍ය බැහැර කිරීමේ" :
  type === "polythene" ? "පොලිතීන් බැහැර කිරීමේ" :
  "වැසිකිළි පිරිසිදු කිරීමේ"
} රාජකාරියක් පැවරී ඇත. කරුණාකර නියමිත වේලාවට එය අවසන් කරන්න. ස්තුතියි! ❤️`,
},

        data: {
          dutyType: type,
          nextName,
        },
      });

      sent += result.successCount;
      failed += result.failureCount;
    }

    return res.status(200).json({
      success: true,
      sent,
      failed,
      matchedMembers,
      totalDevices: uniqueTokens.length,
    });

  } catch (error) {
    console.error("Duty notification error:", error);

    return res.status(500).json({
      error: error.message || "Failed to send notification.",
    });
  }
}
