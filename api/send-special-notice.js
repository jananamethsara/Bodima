
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";

const ADMIN_UID = "93Ygo1tVnFZF6DPdZbITmit985x1";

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

    // Verify logged-in user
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

    // Validate notice content
    const { title, message } = req.body || {};

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 80
    ) {
      return res.status(400).json({
        error: "Title is required (maximum 80 characters).",
      });
    }

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.trim().length > 1000
    ) {
      return res.status(400).json({
        error: "Message is required (maximum 1000 characters).",
      });
    }

    const cleanTitle = title.trim();
    const cleanMessage = message.trim();

    // Save notice in Firestore
    const noticeRef = await db.collection("specialNotices").add({
      title: cleanTitle,
      message: cleanMessage,
      createdBy: decodedToken.uid,
      createdAt: FieldValue.serverTimestamp(),
    });

    // Get all registered notification tokens
    const tokenSnapshot = await db
      .collectionGroup("fcmTokens")
      .get();

    // Map unique tokens to their Firestore document references
    const tokenMap = new Map();

    for (const tokenDoc of tokenSnapshot.docs) {
      const token = tokenDoc.data().token;

      if (typeof token === "string" && token.trim()) {
        const cleanToken = token.trim();

        if (!tokenMap.has(cleanToken)) {
          tokenMap.set(cleanToken, []);
        }

        tokenMap.get(cleanToken).push(tokenDoc.ref);
      }
    }

    const uniqueTokens = [...tokenMap.keys()];

    let sent = 0;
    let failed = 0;
    let removedTokens = 0;

    const failureDetails = [];

    // Send notifications in batches of 500
    for (let i = 0; i < uniqueTokens.length; i += 500) {
      const tokenBatch = uniqueTokens.slice(i, i + 500);

      const result = await messaging.sendEachForMulticast({
        tokens: tokenBatch,

        notification: {
          title: cleanTitle,
          body: cleanMessage,
        },

        data: {
          type: "special_notice",
          noticeId: noticeRef.id,
        },

        webpush: {
          notification: {
            title: cleanTitle,
            body: cleanMessage,
            icon: "/icons/icon-192.png",
            badge: "/icons/icon-192.png",
          },

          fcmOptions: {
            link: "https://bodima-six.vercel.app/",
          },
        },
      });

      sent += result.successCount;
      failed += result.failureCount;

      // Check individual failed tokens
      for (let j = 0; j < result.responses.length; j++) {
        const response = result.responses[j];

        if (!response.success) {
          const errorCode =
            response.error?.code || "unknown";

          failureDetails.push({
            code: errorCode,
          });

          // Remove only confirmed invalid tokens
          if (
            errorCode ===
              "messaging/registration-token-not-registered" ||
            errorCode ===
              "messaging/invalid-registration-token"
          ) {
            const token = tokenBatch[j];
            const refs = tokenMap.get(token) || [];

            for (const ref of refs) {
              await ref.delete();
              removedTokens++;
            }
          }
        }
      }
    }

    return res.status(200).json({
      success: true,
      noticeId: noticeRef.id,
      sent,
      failed,
      totalDevices: uniqueTokens.length,
      removedTokens,
      failureDetails,
    });

  } catch (error) {
    console.error("Special notice error:", error);

    return res.status(500).json({
      error: error.message || "Failed to send special notice.",
    });
  }
}
