
import { useEffect, useMemo, useState } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
} from "firebase/auth";

import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  query,
  orderBy,
  limit,
  where,
  writeBatch,
} from "firebase/firestore";

import { auth, db, enableNotificationsForUser } from "./firebase";
import "./App.css";

const ADMIN_UID = "93Ygo1tVnFZF6DPdZbITmit985x1";

const cookingTeams = [
  { name: "Team 1", members: ["Sithum", "Ashan"] },
  { name: "Team 2", members: ["Amila", "Janana"] },
  { name: "Team 3", members: ["Kaveesha", "Sasanga"] },
  { name: "Team 4", members: ["Anjana", "Virunaka"] },
  { name: "Team 5", members: ["Oshan", "Ajmal", "Malindu"] },
];

const waterMembers = [
  "Oshan", "Sasanga", "Sithum", "Amila", "Janana",
  "Virunaka", "Kaveesha", "Ashan", "Ajmal", "Anjana", "Malindu",
];

const kitchenWasteMembers = [
  "Janana", "Oshan", "Anjana", "Sithum", "Malindu", "Kaveesha",
  "Amila", "Ajmal", "Sasanga", "Virunaka", "Ashan",
];

const polytheneMembers = [
  "Ajmal", "Kaveesha", "Ashan", "Malindu", "Sasanga", "Janana",
  "Virunaka", "Oshan", "Anjana", "Amila", "Sithum",
];

const toiletCleaningMembers = [
  "Virunaka", "Amila", "Sasanga", "Oshan", "Ashan", "Anjana",
  "Sithum", "Malindu", "Janana", "Kaveesha", "Ajmal",
];

const individualDuties = [
  {
    id: "kitchenWaste",
    type: "kitchenWaste",
    page: "kitchenWaste",
    titleEn: "Kitchen Waste",
    titleSi: "ඉඳුල් බාල්දිය ඉවත් කිරීම",
    icon: "🪣",
    members: kitchenWasteMembers,
  },
  {
    id: "polythene",
    type: "polythene",
    page: "polythene",
    titleEn: "Polythene",
    titleSi: "පොලිතීන් අපද්‍රව්‍ය බැහැර කිරීම",
    icon: "♻️",
    members: polytheneMembers,
  },
  {
    id: "toiletCleaning",
    type: "toiletCleaning",
    page: "toiletCleaning",
    titleEn: "Toilet Cleaning",
    titleSi: "වැසිකිළිය පිරිසිදු කිරීම",
    icon: "🚽",
    members: toiletCleaningMembers,
  },
];

const emptyDutyState = {
  currentIndex: 0,
  completedIndices: [],
  cycle: 1,
};

const translations = {
  en: {
    dashboard: "Dashboard",
    cooking: "Cooking Duty",
    water: "Water Duty",
    kitchenWaste: "Kitchen Waste",
    polythene: "Polythene",
    toiletCleaning: "Toilet Cleaning",
    members: "Members",
    history: "History",
    specialNotices: "Special Notices",
    settings: "Settings",

    noticeTitle: "Notice Title",
    noticeMessage: "Notice Message",
    sendNotice: "Send Notice to All Members",
    noNotices: "No special notices yet.",
    noticeSent: "Special notice sent successfully!",
    noticeConfirm: "Send this notice to all members?",
    noticeTitleRequired: "Please enter a notice title.",
    noticeMessageRequired: "Please enter a notice message.",
    noticeTitleLimit: "Notice title cannot exceed 80 characters.",
    noticeMessageLimit: "Notice message cannot exceed 1000 characters.",

    logout: "Logout",
    welcome: "Welcome to Boarding Mate",
    totalMembers: "Total Members",
    cookingTeam: "Next Cooking Team",
    waterPerson: "Next Water Collector",
    currentCycle: "Current Cycle",
    scheduled: "Scheduled",
    actual: "Actually Completed By",
    selectTeam: "Select the team that cooked",
    selectPerson: "Select the person who brought water",
    markCooking: "Mark Cooking Completed",
    markWater: "Mark Water Completed",
    login: "Login",
    email: "Email Address",
    password: "Password",
    forgotPassword: "Forgot Password?",
    sendingReset: "Sending...",
    resetSent: "Password reset link sent! Please check your email inbox.",
    resetEmailRequired: "Please enter your email address first.",
    resetInvalidEmail: "Please enter a valid email address.",
    resetTooMany: "Too many attempts. Please try again later.",
    resetFailed: "Unable to send reset email. Please try again.",
    language: "Language",
    english: "English",
    sinhala: "Sinhala",
    noHistory: "No duty history yet.",
    loading: "Loading...",
    adminOnly: "Only Admin can complete duties.",
    substituteNote: "A substitute can complete the duty. The scheduled turn remains.",
    cycleFinished: "All turns completed. A new cycle has started.",
    alreadyCompleted: "This person or team has already completed this cycle.",
    success: "Duty completed successfully.",
    error: "Something went wrong.",
    noMembers: "No members found.",
    pending: "Pending",
    done: "Done",
    next: "Next scheduled",
    substitute: "Substitute",
    monthChart: "This Month's Duty Chart",
    cookingChart: "Cooking Team Monthly Chart",
    waterChart: "Water Collection Monthly Chart",
    monthlyCount: "Completed this month",
    choose: "Choose...",
    alreadyDone: "Already completed",
  },

  si: {
    dashboard: "ප්‍රධාන පිටුව",
    cooking: "ආහාර පිසීම",
    water: "වතුර ගෙන ඒම",
    kitchenWaste: "ඉඳුල් බාල්දිය ඉවත් කිරීම",
    polythene: "පොලිතීන් අපද්‍රව්‍ය බැහැර කිරීම",
    toiletCleaning: "වැසිකිළිය පිරිසිදු කිරීම",
    members: "සාමාජිකයන්",
    history: "ඉතිහාසය",
    specialNotices: "විශේෂ නිවේදන",
    settings: "සැකසුම්",

    noticeTitle: "නිවේදනයේ මාතෘකාව",
    noticeMessage: "නිවේදනය",
    sendNotice: "සියලුම සාමාජිකයන්ට යවන්න",
    noNotices: "තවමත් විශේෂ නිවේදන නැත.",
    noticeSent: "විශේෂ නිවේදනය සාර්ථකව යැව්වා!",
    noticeConfirm: "මෙම නිවේදනය සියලුම සාමාජිකයන්ට යවන්නද?",
    noticeTitleRequired: "නිවේදනයේ මාතෘකාව ඇතුළත් කරන්න.",
    noticeMessageRequired: "නිවේදනය ඇතුළත් කරන්න.",
    noticeTitleLimit: "මාතෘකාව අකුරු 80කට සීමා විය යුතුයි.",
    noticeMessageLimit: "නිවේදනය අකුරු 1000කට සීමා විය යුතුයි.",

    logout: "ඉවත් වන්න",
    welcome: "Boarding Mate වෙත සාදරයෙන් පිළිගනිමු",
    totalMembers: "මුළු සාමාජිකයන්",
    cookingTeam: "ඊළඟට උයන කණ්ඩායම",
    waterPerson: "ඊළඟට වතුර ගෙන එන පුද්ගලයා",
    currentCycle: "දැනට පවතින වාරය",
    scheduled: "නියමිත",
    actual: "ඇත්තටම කළේ",
    selectTeam: "උයපු කණ්ඩායම තෝරන්න",
    selectPerson: "වතුර ගෙනා පුද්ගලයා තෝරන්න",
    markCooking: "උයලා අවසන්",
    markWater: "වතුර ගෙනැවිත් අවසන්",
    login: "ඇතුළු වන්න",
    email: "Email ලිපිනය",
    password: "මුරපදය",
    forgotPassword: "මුරපදය අමතකද?",
    sendingReset: "යවමින්...",
    resetSent: "මුරපදය වෙනස් කිරීමේ Link එක Email වෙත යැව්වා. Inbox එක පරීක්ෂා කරන්න.",
    resetEmailRequired: "මුලින්ම Email ලිපිනය ඇතුළත් කරන්න.",
    resetInvalidEmail: "නිවැරදි Email ලිපිනයක් ඇතුළත් කරන්න.",
    resetTooMany: "උත්සාහයන් වැඩියි. පසුව නැවත උත්සාහ කරන්න.",
    resetFailed: "Reset Email යැවීමට නොහැකි වුණා. නැවත උත්සාහ කරන්න.",
    language: "භාෂාව",
    english: "ඉංග්‍රීසි",
    sinhala: "සිංහල",
    noHistory: "තවමත් ඉතිහාසයක් නැත.",
    loading: "පූරණය වෙමින්...",
    adminOnly: "රාජකාරිය සම්පූර්ණ කළ හැක්කේ Adminට පමණි.",
    substituteNote: "ආදේශකයෙකු වැඩ කළත් ඊළඟ නියමිත වාරය වෙනස් නොවේ.",
    cycleFinished: "සියලුම වාර අවසන්. අලුත් වාරයක් ආරම්භ විය.",
    alreadyCompleted: "මෙම කණ්ඩායම හෝ පුද්ගලයා මේ වාරයේ දැනටමත් රාජකාරිය කර ඇත.",
    success: "රාජකාරිය සාර්ථකව සම්පූර්ණ කළා.",
    error: "දෝෂයක් ඇති වුණා.",
    noMembers: "සාමාජිකයන් හමු නොවීය.",
    pending: "ඉතිරිව ඇත",
    done: "සම්පූර්ණයි",
    next: "ඊළඟට නියමිතයි",
    substitute: "ආදේශක",
    monthChart: "මෙම මාසයේ රාජකාරි සටහන",
    cookingChart: "ආහාර පිසීමේ මාසික සටහන",
    waterChart: "වතුර ගෙන ඒමේ මාසික සටහන",
    monthlyCount: "මෙම මාසයේ සම්පූර්ණ කළ වාර ගණන",
    choose: "තෝරන්න...",
    alreadyDone: "දැනටමත් සම්පූර්ණයි",
  },
};

function getMonthKey() {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === "year").value;
  const month = parts.find((p) => p.type === "month").value;

  return `${year}-${month}`;
}

function getMonthName(language) {
  return new Intl.DateTimeFormat(
    language === "si" ? "si-LK" : "en-US",
    {
      month: "long",
      year: "numeric",
      timeZone: "Asia/Colombo",
    }
  ).format(new Date());
}

function normalizeDutyState(data, total) {
  const raw = Array.isArray(data?.completedIndices)
    ? data.completedIndices
    : [];

  const completedIndices = [
    ...new Set(
      raw
        .map(Number)
        .filter((i) => Number.isInteger(i) && i >= 0 && i < total)
    ),
  ];

  const cycle =
    Number.isInteger(Number(data?.cycle)) && Number(data.cycle) > 0
      ? Number(data.cycle)
      : 1;

  const currentIndex =
    Number.isInteger(Number(data?.currentIndex)) &&
    Number(data.currentIndex) >= 0 &&
    Number(data.currentIndex) < total
      ? Number(data.currentIndex)
      : 0;

  return { currentIndex, completedIndices, cycle };
}

function getNextPendingIndex(startIndex, completedIndices, total) {
  const done = new Set(completedIndices);

  for (let step = 0; step < total; step++) {
    const index = (startIndex + step) % total;
    if (!done.has(index)) return index;
  }

  return -1;
}

function App() {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [resetMessage, setResetMessage] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  const [language, setLanguage] = useState("en");
  const t = translations[language];

  const [page, setPage] = useState("dashboard");

  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(true);

  const [cookingState, setCookingState] = useState(emptyDutyState);
  const [waterState, setWaterState] = useState(emptyDutyState);
  const [kitchenWasteState, setKitchenWasteState] = useState(emptyDutyState);
  const [polytheneState, setPolytheneState] = useState(emptyDutyState);
  const [toiletCleaningState, setToiletCleaningState] = useState(emptyDutyState);

  const [selectedCookingName, setSelectedCookingName] = useState("");
  const [selectedWaterName, setSelectedWaterName] = useState("");
  const [selectedKitchenWasteName, setSelectedKitchenWasteName] = useState("");
  const [selectedPolytheneName, setSelectedPolytheneName] = useState("");
  const [selectedToiletCleaningName, setSelectedToiletCleaningName] = useState("");

  const [history, setHistory] = useState([]);
  const [monthlyHistory, setMonthlyHistory] = useState([]);
  const [historyDeleting, setHistoryDeleting] = useState(false);

  // Special Notices states
  const [specialNotices, setSpecialNotices] = useState([]);
  const [noticesLoading, setNoticesLoading] = useState(true);
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeMessage, setNoticeMessage] = useState("");
  const [noticeSending, setNoticeSending] = useState(false);

  const [monthKey, setMonthKey] = useState(getMonthKey);
  const [dutyLoading, setDutyLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationStatus, setNotificationStatus] = useState("");

  useEffect(() => {
    const timer = setInterval(() => {
      const now = getMonthKey();
      setMonthKey((old) => old === now ? old : now);
    }, 30000);

    return () => clearInterval(timer);
  }, []);

  // Authentication
  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!active) return;

      setUser(currentUser);
      setIsAdmin(false);

      if (!currentUser) {
        setAuthLoading(false);
        setSpecialNotices([]);
        setNoticesLoading(false);
        return;
      }

      setAuthLoading(true);

      if (currentUser.uid === ADMIN_UID) {
        setIsAdmin(true);
        setAuthLoading(false);
        return;
      }

      try {
        const adminDoc = await getDoc(doc(db, "admins", currentUser.uid));
        if (active) setIsAdmin(adminDoc.exists());
      } catch (err) {
        console.error("Admin check:", err);
        if (active) setIsAdmin(false);
      } finally {
        if (active) setAuthLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Firestore listeners
  useEffect(() => {
    if (!user) return;

    setMembersLoading(true);
    setNoticesLoading(true);

    const unsubMembers = onSnapshot(
      collection(db, "users"),
      (snapshot) => {
        setMembers(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }))
        );
        setMembersLoading(false);
      },
      (err) => {
        console.error(err);
        setMembersLoading(false);
        setError(err.message);
      }
    );

    const unsubCooking = onSnapshot(
      doc(db, "duties", "cooking"),
      (snapshot) => {
        setCookingState(
          snapshot.exists()
            ? normalizeDutyState(snapshot.data(), cookingTeams.length)
            : emptyDutyState
        );
      },
      (err) => setError(err.message)
    );

    const unsubWater = onSnapshot(
      doc(db, "duties", "water"),
      (snapshot) => {
        setWaterState(
          snapshot.exists()
            ? normalizeDutyState(snapshot.data(), waterMembers.length)
            : emptyDutyState
        );
      },
      (err) => setError(err.message)
    );

    const unsubKitchenWaste = onSnapshot(
      doc(db, "duties", "kitchenWaste"),
      (snapshot) => setKitchenWasteState(
        snapshot.exists()
          ? normalizeDutyState(snapshot.data(), waterMembers.length)
          : emptyDutyState
      ),
      (err) => setError(err.message)
    );

    const unsubPolythene = onSnapshot(
      doc(db, "duties", "polythene"),
      (snapshot) => setPolytheneState(
        snapshot.exists()
          ? normalizeDutyState(snapshot.data(), waterMembers.length)
          : emptyDutyState
      ),
      (err) => setError(err.message)
    );

    const unsubToiletCleaning = onSnapshot(
      doc(db, "duties", "toiletCleaning"),
      (snapshot) => setToiletCleaningState(
        snapshot.exists()
          ? normalizeDutyState(snapshot.data(), waterMembers.length)
          : emptyDutyState
      ),
      (err) => setError(err.message)
    );

    const historyQuery = query(
      collection(db, "history"),
      orderBy("createdAt", "desc"),
      limit(100)
    );

    const unsubHistory = onSnapshot(
      historyQuery,
      (snapshot) => {
        setHistory(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }))
        );
      },
      (err) => {
        console.error(err);
        setError(err.message);
      }
    );

    // Special Notices listener
    const noticesQuery = query(
      collection(db, "specialNotices"),
      orderBy("createdAt", "desc"),
      limit(50)
    );

    const unsubNotices = onSnapshot(
      noticesQuery,
      (snapshot) => {
        setSpecialNotices(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }))
        );
        setNoticesLoading(false);
      },
      (err) => {
        console.error("Special notices listener error:", err);
        setNoticesLoading(false);
        setError(err.message);
      }
    );

    return () => {
      unsubMembers();
      unsubCooking();
      unsubWater();
      unsubKitchenWaste();
      unsubPolythene();
      unsubToiletCleaning();
      unsubHistory();
      unsubNotices();
    };
  }, [user]);

  // Monthly History
  useEffect(() => {
    if (!user) return;

    const monthlyQuery = query(
      collection(db, "history"),
      where("monthKey", "==", monthKey)
    );

    return onSnapshot(
      monthlyQuery,
      (snapshot) => {
        setMonthlyHistory(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }))
        );
      },
      (err) => {
        console.error(err);
        setError(err.message);
      }
    );
  }, [user, monthKey]);

  // Current scheduled positions
  const cookingCurrentIndex = useMemo(
    () => getNextPendingIndex(
      cookingState.currentIndex,
      cookingState.completedIndices,
      cookingTeams.length
    ),
    [cookingState]
  );

  const waterCurrentIndex = useMemo(
    () => getNextPendingIndex(
      waterState.currentIndex,
      waterState.completedIndices,
      waterMembers.length
    ),
    [waterState]
  );

  const kitchenWasteCurrentIndex = useMemo(
    () => getNextPendingIndex(
      kitchenWasteState.currentIndex,
      kitchenWasteState.completedIndices,
      kitchenWasteMembers.length
    ),
    [kitchenWasteState]
  );

  const polytheneCurrentIndex = useMemo(
    () => getNextPendingIndex(
      polytheneState.currentIndex,
      polytheneState.completedIndices,
      polytheneMembers.length
    ),
    [polytheneState]
  );

  const toiletCleaningCurrentIndex = useMemo(
    () => getNextPendingIndex(
      toiletCleaningState.currentIndex,
      toiletCleaningState.completedIndices,
      toiletCleaningMembers.length
    ),
    [toiletCleaningState]
  );

  const cookingCurrentTeam =
    cookingCurrentIndex >= 0 ? cookingTeams[cookingCurrentIndex] : null;

  const waterCurrentPerson =
    waterCurrentIndex >= 0 ? waterMembers[waterCurrentIndex] : null;

  useEffect(() => {
    setSelectedCookingName(cookingCurrentTeam?.name || "");
  }, [cookingCurrentTeam]);

  useEffect(() => {
    setSelectedWaterName(waterCurrentPerson || "");
  }, [waterCurrentPerson]);

  useEffect(() => {
    setSelectedKitchenWasteName(
      kitchenWasteCurrentIndex >= 0
        ? kitchenWasteMembers[kitchenWasteCurrentIndex]
        : ""
    );
  }, [kitchenWasteCurrentIndex]);

  useEffect(() => {
    setSelectedPolytheneName(
      polytheneCurrentIndex >= 0
        ? polytheneMembers[polytheneCurrentIndex]
        : ""
    );
  }, [polytheneCurrentIndex]);

  useEffect(() => {
    setSelectedToiletCleaningName(
      toiletCleaningCurrentIndex >= 0
        ? toiletCleaningMembers[toiletCleaningCurrentIndex]
        : ""
    );
  }, [toiletCleaningCurrentIndex]);

  useEffect(() => {
    const index = cookingTeams.findIndex(
      (team) => team.name === selectedCookingName
    );

    if (index >= 0 && cookingState.completedIndices.includes(index)) {
      setSelectedCookingName(cookingCurrentTeam?.name || "");
    }
  }, [
    cookingState.completedIndices,
    cookingCurrentTeam,
    selectedCookingName,
  ]);

  // Monthly counts
  const cookingMonthlyCounts = useMemo(() => {
    const counts = cookingTeams.map(() => 0);

    monthlyHistory.forEach((item) => {
      if (item.type !== "cooking") return;

      const index = cookingTeams.findIndex(
        (team) => team.name === item.actualName
      );

      if (index >= 0) counts[index] += 1;
    });

    return counts;
  }, [monthlyHistory]);

  const waterMonthlyCounts = useMemo(() => {
    const counts = waterMembers.map(() => 0);

    monthlyHistory.forEach((item) => {
      if (item.type !== "water") return;

      const index = waterMembers.indexOf(item.actualName);
      if (index >= 0) counts[index] += 1;
    });

    return counts;
  }, [monthlyHistory]);

  const totalCookingCount = cookingMonthlyCounts.reduce(
    (sum, value) => sum + value,
    0
  );

  const totalWaterCount = waterMonthlyCounts.reduce(
    (sum, value) => sum + value,
    0
  );

  const kitchenWasteMonthlyCounts = useMemo(
    () => kitchenWasteMembers.map((person) =>
      monthlyHistory.filter(
        (item) => item.type === "kitchenWaste" && item.actualName === person
      ).length
    ),
    [monthlyHistory]
  );

  const polytheneMonthlyCounts = useMemo(
    () => polytheneMembers.map((person) =>
      monthlyHistory.filter(
        (item) => item.type === "polythene" && item.actualName === person
      ).length
    ),
    [monthlyHistory]
  );

  const toiletCleaningMonthlyCounts = useMemo(
    () => toiletCleaningMembers.map((person) =>
      monthlyHistory.filter(
        (item) => item.type === "toiletCleaning" && item.actualName === person
      ).length
    ),
    [monthlyHistory]
  );

  async function handleLogin(event) {
    event.preventDefault();
    setLoginError("");
    setResetMessage("");
    setResetError("");

    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      console.error(err);
      setLoginError("Email or password is incorrect.");
    }
  }

  async function handleForgotPassword() {
    setResetMessage("");
    setResetError("");
    setLoginError("");

    const userEmail = email.trim();

    if (!userEmail) {
      setResetError(t.resetEmailRequired);
      return;
    }

    setResetLoading(true);

    try {
      await sendPasswordResetEmail(auth, userEmail);
      setResetMessage(t.resetSent);
    } catch (err) {
      console.error("Password reset error:", err);

      if (err.code === "auth/invalid-email") {
        setResetError(t.resetInvalidEmail);
      } else if (err.code === "auth/too-many-requests") {
        setResetError(t.resetTooMany);
      } else {
        setResetError(t.resetFailed);
      }
    } finally {
      setResetLoading(false);
    }
  }

  // Send Special Notice - Admin only
  async function handleSendSpecialNotice(event) {
    event.preventDefault();

    if (!user || !isAdmin || noticeSending) return;

    const cleanTitle = noticeTitle.trim();
    const cleanMessage = noticeMessage.trim();

    if (!cleanTitle) {
      setError(t.noticeTitleRequired);
      return;
    }

    if (!cleanMessage) {
      setError(t.noticeMessageRequired);
      return;
    }

    if (cleanTitle.length > 80) {
      setError(t.noticeTitleLimit);
      return;
    }

    if (cleanMessage.length > 1000) {
      setError(t.noticeMessageLimit);
      return;
    }

    const confirmed = window.confirm(t.noticeConfirm);
    if (!confirmed) return;

    setNoticeSending(true);
    setError("");
    setMessage("");
    setNotificationStatus("");

    try {
      const idToken = await user.getIdToken();

      const response = await fetch("/api/send-special-notice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          title: cleanTitle,
          message: cleanMessage,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Failed to send special notice."
        );
      }

      setNoticeTitle("");
      setNoticeMessage("");
      setMessage(t.noticeSent);

      setNotificationStatus(
        language === "si"
          ? `Notification යැවූ Devices: ${result.sent} / ${result.totalDevices}. අසාර්ථක: ${result.failed}`
          : `Notifications sent: ${result.sent} / ${result.totalDevices}. Failed: ${result.failed}`
      );
    } catch (err) {
      console.error("Special notice sending error:", err);
      setError(err.message || t.error);
    } finally {
      setNoticeSending(false);
    }
  }

  async function handleEnableNotifications() {
    if (!user || notificationLoading) return;

    setNotificationLoading(true);
    setNotificationStatus("");
    setError("");
    setMessage("");

    try {
      await enableNotificationsForUser(user);

      setNotificationStatus(
        language === "si"
          ? "Notifications සාර්ථකව සක්‍රීය කළා!"
          : "Notifications enabled successfully!"
      );
    } catch (err) {
      console.error("Notification setup error:", err);

      setError(
        err.message ||
        "Unable to enable notifications. Please try again."
      );
    } finally {
      setNotificationLoading(false);
    }
  }

  async function handleLogout() {
    try {
      await signOut(auth);
      setPage("dashboard");
      setSelectedCookingName("");
      setSelectedWaterName("");
      setSelectedKitchenWasteName("");
      setSelectedPolytheneName("");
      setSelectedToiletCleaningName("");
      setSpecialNotices([]);
      setNoticeTitle("");
      setNoticeMessage("");
      setNotificationStatus("");
    } catch (err) {
      setError(err.message);
    }
  }

  // Complete duty and notify the next assigned member(s).
  async function completeDuty(type) {
    if (!user || !isAdmin) {
      setError(t.adminOnly);
      return;
    }

    if (dutyLoading) return;

    const isCooking = type === "cooking";

    const dutyMembers =
      type === "kitchenWaste"
        ? kitchenWasteMembers
        : type === "polythene"
          ? polytheneMembers
          : type === "toiletCleaning"
            ? toiletCleaningMembers
            : waterMembers;

    const total = isCooking ? cookingTeams.length : dutyMembers.length;

    const stateByType = {
      cooking: {
        selected: selectedCookingName,
        setSelected: setSelectedCookingName,
        collectionId: "cooking",
      },
      water: {
        selected: selectedWaterName,
        setSelected: setSelectedWaterName,
        collectionId: "water",
      },
      kitchenWaste: {
        selected: selectedKitchenWasteName,
        setSelected: setSelectedKitchenWasteName,
        collectionId: "kitchenWaste",
      },
      polythene: {
        selected: selectedPolytheneName,
        setSelected: setSelectedPolytheneName,
        collectionId: "polythene",
      },
      toiletCleaning: {
        selected: selectedToiletCleaningName,
        setSelected: setSelectedToiletCleaningName,
        collectionId: "toiletCleaning",
      },
    };

    const config = stateByType[type];
    if (!config) return;

    const selectedName = config.selected;

    const actualIndex = isCooking
      ? cookingTeams.findIndex((team) => team.name === selectedName)
      : dutyMembers.indexOf(selectedName);

    if (!selectedName || actualIndex < 0) {
      setError("Please select a valid team or person.");
      return;
    }

    const dutyRef = doc(db, "duties", config.collectionId);
    const historyRef = doc(collection(db, "history"));
    const recordedMonth = getMonthKey();

    setDutyLoading(true);
    setError("");
    setMessage("");
    setNotificationStatus("");

    try {
      const result = await runTransaction(db, async (transaction) => {
        const snapshot = await transaction.get(dutyRef);

        const saved = normalizeDutyState(
          snapshot.exists() ? snapshot.data() : emptyDutyState,
          total
        );

        const completed = [...saved.completedIndices];

        const scheduledIndex = getNextPendingIndex(
          saved.currentIndex,
          completed,
          total
        );

        if (scheduledIndex === -1) {
          throw new Error("All duties in this cycle are already completed.");
        }

        if (completed.includes(actualIndex)) {
          throw new Error(t.alreadyCompleted);
        }

        const scheduledName = isCooking
          ? cookingTeams[scheduledIndex].name
          : dutyMembers[scheduledIndex];

        const actualName = isCooking
          ? cookingTeams[actualIndex].name
          : dutyMembers[actualIndex];

        const isSubstitute = actualIndex !== scheduledIndex;

        const newCompleted = [...completed, actualIndex];

        let nextIndex = isSubstitute
          ? scheduledIndex
          : getNextPendingIndex(
              (scheduledIndex + 1) % total,
              newCompleted,
              total
            );

        let nextCycle = saved.cycle;
        let cycleFinished = false;

        if (newCompleted.length === total) {
          cycleFinished = true;
          nextIndex = 0;
          nextCycle = saved.cycle + 1;
        }

        transaction.set(
          dutyRef,
          {
            currentIndex: nextIndex,
            completedIndices: cycleFinished ? [] : newCompleted,
            cycle: nextCycle,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );

        transaction.set(historyRef, {
          type,
          scheduledName,
          actualName,
          isSubstitute,
          cycle: saved.cycle,
          monthKey: recordedMonth,
          adminUid: user.uid,
          adminEmail: user.email || "",
          createdAt: serverTimestamp(),
        });

        const nextName = isCooking
          ? cookingTeams[nextIndex]?.name || ""
          : dutyMembers[nextIndex] || "";

        const notificationName = isCooking
          ? cookingTeams[nextIndex]?.members.join(" + ") || ""
          : nextName;

        return {
          cycleFinished,
          nextName,
          notificationName,
          isSubstitute,
        };
      });

      setMessage(result.cycleFinished ? t.cycleFinished : t.success);

      config.setSelected(result.nextName);

      if (!result.isSubstitute && result.notificationName) {
        try {
          const idToken = await user.getIdToken();

          const response = await fetch("/api/send-duty-notification", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              type,
              nextName: result.notificationName,
            }),
          });

          const notificationResult = await response.json();

          if (!response.ok) {
            throw new Error(
              notificationResult.error || "Notification sending failed."
            );
          }

          setNotificationStatus(
            language === "si"
              ? `Notification යැවූ devices ගණන: ${notificationResult.sent}`
              : `Notification sent: ${notificationResult.sent} device(s).`
          );
        } catch (notificationError) {
          console.error("Notification sending error:", notificationError);

          setNotificationStatus(
            language === "si"
              ? "Duty එක සම්පූර්ණයි. නමුත් Notification යැවීමට නොහැකි වුණා."
              : "Duty completed, but notification could not be sent."
          );
        }
      } else if (result.isSubstitute) {
        setNotificationStatus(
          language === "si"
            ? "ආදේශකයෙකු රාජකාරිය කළ නිසා අලුත් Notification එකක් යැව්වේ නැහැ."
            : "No new notification sent because a substitute completed the duty."
        );
      }
    } catch (err) {
      console.error(`${type} completion error:`, err);
      setError(err.message || t.error);
    } finally {
      setDutyLoading(false);
    }
  }

  // Clear all history - Admin only.
  async function clearAllHistory() {
    if (!user || !isAdmin || historyDeleting) return;

    const confirmed = window.confirm(
      language === "si"
        ? "ඔයාට සියලුම History Records මකා දැමීමට අවශ්‍යද? මෙම ක්‍රියාව නැවත ලබාගත නොහැකියි."
        : "Are you sure you want to permanently delete ALL history records? This cannot be undone."
    );

    if (!confirmed) return;

    setHistoryDeleting(true);
    setError("");
    setMessage("");

    try {
      const snapshot = await getDocs(collection(db, "history"));

      if (snapshot.empty) {
        setMessage(
          language === "si"
            ? "මැකීමට History Records නැත."
            : "There are no history records to delete."
        );
        return;
      }

      const documents = snapshot.docs;

      for (let i = 0; i < documents.length; i += 500) {
        const batch = writeBatch(db);
        const chunk = documents.slice(i, i + 500);

        chunk.forEach((historyDoc) => {
          batch.delete(historyDoc.ref);
        });

        await batch.commit();
      }

      setMessage(
        language === "si"
          ? "සියලුම History Records සාර්ථකව මකා දැමුවා."
          : "All history records deleted successfully."
      );
    } catch (err) {
      console.error("Clear history error:", err);
      setError(
        language === "si"
          ? "History මැකීමට නොහැකි වුණා. Firestore permissions පරීක්ෂා කරන්න."
          : "Failed to delete history. Please check Firestore permissions."
      );
    } finally {
      setHistoryDeleting(false);
    }
  }

  if (authLoading) {
    return (
      <div style={styles.centerScreen}>
        <h2>Boarding Mate</h2>
        <p>{t.loading}</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div style={styles.loginScreen}>
        <form onSubmit={handleLogin} style={styles.loginCard}>
          <h1 style={styles.logo}>🏠 Boarding Mate</h1>
          <p style={styles.muted}>{t.welcome}</p>

          <label style={styles.label}>{t.email}</label>
          <input
            style={styles.input}
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setResetMessage("");
              setResetError("");
            }}
            required
          />

          <label style={styles.label}>{t.password}</label>
          <input
            style={styles.input}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <div style={styles.forgotPasswordRow}>
            <button
              type="button"
              onClick={handleForgotPassword}
              disabled={resetLoading}
              style={styles.forgotPasswordButton}
            >
              {resetLoading ? t.sendingReset : t.forgotPassword}
            </button>
          </div>

          {resetMessage && (
            <p style={styles.successText}>{resetMessage}</p>
          )}

          {resetError && (
            <p style={styles.errorText}>{resetError}</p>
          )}

          {loginError && (
            <p style={styles.errorText}>{loginError}</p>
          )}

          <button style={styles.primaryButton} type="submit">
            {t.login}
          </button>
        </form>
      </div>
    );
  }

  const navigation = [
    { id: "dashboard", label: t.dashboard, icon: "🏠" },
    { id: "cooking", label: t.cooking, icon: "🍳" },
    { id: "water", label: t.water, icon: "💧" },
    { id: "kitchenWaste", label: t.kitchenWaste, icon: "🪣" },
    { id: "polythene", label: t.polythene, icon: "♻️" },
    { id: "toiletCleaning", label: t.toiletCleaning, icon: "🚽" },
    { id: "members", label: t.members, icon: "👥" },
    { id: "history", label: t.history, icon: "📜" },
    { id: "specialNotices", label: t.specialNotices, icon: "📢" },
    { id: "settings", label: t.settings, icon: "⚙️" },
  ];

  return (
    <div style={styles.app}>
      <aside style={styles.sidebar}>
        <div style={styles.brand}>
          <span style={{ fontSize: 30 }}>🏠</span>
          <div>
            <strong>Boarding Mate</strong>
            <small style={styles.brandSubtitle}>Management System</small>
          </div>
        </div>

        <nav style={styles.navigation}>
          {navigation.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setPage(item.id);
                setMessage("");
                setError("");
              }}
              style={{
                ...styles.navButton,
                ...(page === item.id ? styles.activeNav : {}),
              }}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div style={styles.sidebarBottom}>
          <div style={styles.userInfo}>
            <strong>{user.email}</strong>
            <small>{isAdmin ? "Administrator" : "Member"}</small>
          </div>

          <button style={styles.logoutButton} onClick={handleLogout}>
            ↪ {t.logout}
          </button>
        </div>
      </aside>

      <main style={styles.main}>
        <header style={styles.topbar}>
          <div>
            <h2 style={{ margin: 0 }}>
              {navigation.find((item) => item.id === page)?.label}
            </h2>
            <small style={styles.muted}>{t.welcome}</small>
          </div>

          <select
            style={styles.languageSelect}
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            <option value="en">English</option>
            <option value="si">සිංහල</option>
          </select>
        </header>

        {(message || error) && (
          <div
            style={{
              ...styles.notice,
              background: error ? "#fff0ed" : "#eaf8ee",
              color: error ? "#b42318" : "#18743a",
            }}
          >
            <span>{error || message}</span>
            <button
              onClick={() => {
                setMessage("");
                setError("");
              }}
              style={styles.closeNotice}
            >
              ×
            </button>
          </div>
        )}

        {page === "dashboard" && (
          <section>
            <h2>{t.welcome}</h2>

            <div style={styles.statsGrid}>
              <StatCard
                title={t.cookingTeam}
                value={cookingCurrentTeam?.name ?? "-"}
                members={cookingCurrentTeam?.members ?? []}
                icon="🍳"
              />

              <StatCard
                title={t.waterPerson}
                value={waterCurrentPerson ?? "-"}
                icon="💧"
              />

              <StatCard
                title={t.kitchenWaste}
                value={kitchenWasteMembers[kitchenWasteCurrentIndex] ?? "-"}
                icon="🪣"
              />

              <StatCard
                title={t.polythene}
                value={polytheneMembers[polytheneCurrentIndex] ?? "-"}
                icon="♻️"
              />

              <StatCard
                title={t.toiletCleaning}
                value={toiletCleaningMembers[toiletCleaningCurrentIndex] ?? "-"}
                icon="🚽"
              />
            </div>

            <div style={styles.monthHeading}>
              <div>
                <h2>{t.monthChart}</h2>
                <p style={styles.muted}>{getMonthName(language)}</p>
              </div>
            </div>

            <div style={styles.contentCard}>
              <div style={styles.chartTitleRow}>
                <h3>🍳 {t.cookingChart}</h3>
                <strong style={styles.totalCount}>
                  {totalCookingCount}
                </strong>
              </div>

              <div style={styles.chartGrid}>
                {cookingTeams.map((team, index) => (
                  <MonthlyDutyCard
                    key={team.name}
                    title={team.name}
                    members={team.members}
                    count={cookingMonthlyCounts[index]}
                    t={t}
                  />
                ))}
              </div>
            </div>

            <div style={styles.contentCard}>
              <div style={styles.chartTitleRow}>
                <h3>💧 {t.waterChart}</h3>
                <strong style={styles.totalCount}>
                  {totalWaterCount}
                </strong>
              </div>

              <div style={styles.chartGrid}>
                {waterMembers.map((person, index) => (
                  <MonthlyDutyCard
                    key={person}
                    title={person}
                    count={waterMonthlyCounts[index]}
                    t={t}
                  />
                ))}
              </div>
            </div>

            {individualDuties.map((duty) => {
              const counts =
                duty.id === "kitchenWaste"
                  ? kitchenWasteMonthlyCounts
                  : duty.id === "polythene"
                    ? polytheneMonthlyCounts
                    : toiletCleaningMonthlyCounts;

              return (
                <div style={styles.contentCard} key={`${duty.id}-monthly`}>
                  <div style={styles.chartTitleRow}>
                    <h3>{duty.icon} {t[duty.id]}</h3>
                    <strong style={styles.totalCount}>
                      {counts.reduce((sum, value) => sum + value, 0)}
                    </strong>
                  </div>

                  <div style={styles.chartGrid}>
                    {duty.members.map((person, index) => (
                      <MonthlyDutyCard
                        key={person}
                        title={person}
                        count={counts[index]}
                        t={t}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {page === "cooking" && (
          <section>
            <div style={styles.contentCard}>
              <h2>🍳 {t.cooking}</h2>
              <p style={styles.muted}>{t.substituteNote}</p>

              <div style={styles.highlightCard}>
                <small>{t.scheduled}</small>
                <h1>{cookingCurrentTeam?.name ?? "-"}</h1>

                <div style={styles.highlightNames}>
                  {cookingCurrentTeam?.members.map((name) => (
                    <span key={name} style={styles.memberHighlight}>
                      {name}
                    </span>
                  ))}
                </div>

                <small>
                  {t.currentCycle}: {cookingState.cycle}
                </small>
              </div>

              {isAdmin ? (
                <>
                  <h3>{t.selectTeam}</h3>

                  <select
                    style={styles.input}
                    value={selectedCookingName}
                    onChange={(e) => setSelectedCookingName(e.target.value)}
                    disabled={dutyLoading || cookingCurrentIndex === -1}
                  >
                    <option value="">{t.choose}</option>

                    {cookingTeams.map((team, index) => {
                      const done =
                        cookingState.completedIndices.includes(index);

                      return (
                        <option
                          key={team.name}
                          value={team.name}
                          disabled={done}
                        >
                          {team.name} - {team.members.join(", ")}
                          {index === cookingCurrentIndex ? " (Scheduled)" : ""}
                          {done ? ` - ${t.alreadyDone}` : ""}
                        </option>
                      );
                    })}
                  </select>

                  <p style={styles.smallText}>
                    {t.actual}: {selectedCookingName || "-"}
                  </p>

                  <button
                    style={{
                      ...styles.primaryButton,
                      opacity:
                        dutyLoading ||
                        cookingCurrentIndex === -1 ||
                        !selectedCookingName ||
                        cookingState.completedIndices.includes(
                          cookingTeams.findIndex(
                            (team) => team.name === selectedCookingName
                          )
                        )
                          ? 0.55
                          : 1,
                    }}
                    disabled={
                      dutyLoading ||
                      cookingCurrentIndex === -1 ||
                      !selectedCookingName ||
                      cookingTeams.findIndex(
                        (team) => team.name === selectedCookingName
                      ) < 0 ||
                      cookingState.completedIndices.includes(
                        cookingTeams.findIndex(
                          (team) => team.name === selectedCookingName
                        )
                      )
                    }
                    onClick={() => completeDuty("cooking")}
                  >
                    {dutyLoading ? t.loading : t.markCooking}
                  </button>
                </>
              ) : (
                <p style={styles.muted}>{t.adminOnly}</p>
              )}
            </div>

            <div style={styles.contentCard}>
              <h3>{t.cooking}</h3>

              {cookingTeams.map((team, index) => (
                <DutyRow
                  key={team.name}
                  name={team.name}
                  detail={team.members.join(", ")}
                  completed={cookingState.completedIndices.includes(index)}
                  current={cookingCurrentIndex === index}
                  t={t}
                />
              ))}
            </div>
          </section>
        )}

        {page === "water" && (
          <section>
            <div style={styles.contentCard}>
              <h2>💧 {t.water}</h2>
              <p style={styles.muted}>{t.substituteNote}</p>

              <div style={styles.highlightCard}>
                <small>{t.scheduled}</small>
                <h1>{waterCurrentPerson ?? "-"}</h1>
                <small>
                  {t.currentCycle}: {waterState.cycle}
                </small>
              </div>

              {isAdmin ? (
                <>
                  <h3>{t.selectPerson}</h3>

                  <select
                    style={styles.input}
                    value={selectedWaterName}
                    onChange={(e) => setSelectedWaterName(e.target.value)}
                    disabled={dutyLoading || waterCurrentIndex === -1}
                  >
                    <option value="">{t.choose}</option>

                    {waterMembers.map((person, index) => {
                      const done =
                        waterState.completedIndices.includes(index);

                      return (
                        <option
                          key={person}
                          value={person}
                          disabled={done}
                        >
                          {person}
                          {index === waterCurrentIndex ? " (Scheduled)" : ""}
                          {done ? ` - ${t.alreadyDone}` : ""}
                        </option>
                      );
                    })}
                  </select>

                  <p style={styles.smallText}>
                    {t.actual}: {selectedWaterName || "-"}
                  </p>

                  <button
                    style={{
                      ...styles.primaryButton,
                      opacity:
                        dutyLoading ||
                        waterCurrentIndex === -1 ||
                        !selectedWaterName ||
                        waterMembers.indexOf(selectedWaterName) < 0 ||
                        waterState.completedIndices.includes(
                          waterMembers.indexOf(selectedWaterName)
                        )
                          ? 0.55
                          : 1,
                    }}
                    disabled={
                      dutyLoading ||
                      waterCurrentIndex === -1 ||
                      !selectedWaterName ||
                      waterMembers.indexOf(selectedWaterName) < 0 ||
                      waterState.completedIndices.includes(
                        waterMembers.indexOf(selectedWaterName)
                      )
                    }
                    onClick={() => completeDuty("water")}
                  >
                    {dutyLoading ? t.loading : t.markWater}
                  </button>
                </>
              ) : (
                <p style={styles.muted}>{t.adminOnly}</p>
              )}
            </div>

            <div style={styles.contentCard}>
              <h3>{t.water}</h3>

              {waterMembers.map((person, index) => (
                <DutyRow
                  key={person}
                  name={`${index + 1}. ${person}`}
                  completed={waterState.completedIndices.includes(index)}
                  current={waterCurrentIndex === index}
                  t={t}
                />
              ))}
            </div>
          </section>
        )}

        {individualDuties.map((duty) => {
          const dutyState =
            duty.id === "kitchenWaste"
              ? kitchenWasteState
              : duty.id === "polythene"
                ? polytheneState
                : toiletCleaningState;

          const currentIndex =
            duty.id === "kitchenWaste"
              ? kitchenWasteCurrentIndex
              : duty.id === "polythene"
                ? polytheneCurrentIndex
                : toiletCleaningCurrentIndex;

          const selectedName =
            duty.id === "kitchenWaste"
              ? selectedKitchenWasteName
              : duty.id === "polythene"
                ? selectedPolytheneName
                : selectedToiletCleaningName;

          const setSelectedName =
            duty.id === "kitchenWaste"
              ? setSelectedKitchenWasteName
              : duty.id === "polythene"
                ? setSelectedPolytheneName
                : setSelectedToiletCleaningName;

          const title = t[duty.id];
          const dutyMembers = duty.members;

          return page === duty.page ? (
            <section key={duty.id}>
              <div style={styles.contentCard}>
                <h2>{duty.icon} {title}</h2>
                <p style={styles.muted}>{t.substituteNote}</p>

                <div style={styles.highlightCard}>
                  <small>{t.scheduled}</small>
                  <h1>
                    {currentIndex >= 0 ? dutyMembers[currentIndex] : "-"}
                  </h1>
                  <small>{t.currentCycle}: {dutyState.cycle}</small>
                </div>

                {isAdmin ? (
                  <>
                    <h3>{t.selectPerson}</h3>

                    <select
                      style={styles.input}
                      value={selectedName}
                      onChange={(e) => setSelectedName(e.target.value)}
                      disabled={dutyLoading || currentIndex === -1}
                    >
                      <option value="">{t.choose}</option>

                      {dutyMembers.map((person, index) => {
                        const done =
                          dutyState.completedIndices.includes(index);

                        return (
                          <option
                            key={person}
                            value={person}
                            disabled={done}
                          >
                            {person}
                            {index === currentIndex ? " (Scheduled)" : ""}
                            {done ? ` - ${t.alreadyDone}` : ""}
                          </option>
                        );
                      })}
                    </select>

                    <p style={styles.smallText}>
                      {t.actual}: {selectedName || "-"}
                    </p>

                    <button
                      style={{
                        ...styles.primaryButton,
                        opacity:
                          dutyLoading ||
                          currentIndex === -1 ||
                          !selectedName ||
                          dutyState.completedIndices.includes(
                            dutyMembers.indexOf(selectedName)
                          )
                            ? 0.55
                            : 1,
                      }}
                      disabled={
                        dutyLoading ||
                        currentIndex === -1 ||
                        !selectedName ||
                        dutyMembers.indexOf(selectedName) < 0 ||
                        dutyState.completedIndices.includes(
                          dutyMembers.indexOf(selectedName)
                        )
                      }
                      onClick={() => completeDuty(duty.type)}
                    >
                      {dutyLoading
                        ? t.loading
                        : language === "si"
                          ? "රාජකාරිය සම්පූර්ණයි"
                          : `Mark ${duty.titleEn} Completed`}
                    </button>
                  </>
                ) : (
                  <p style={styles.muted}>{t.adminOnly}</p>
                )}
              </div>

              <div style={styles.contentCard}>
                <h3>{title}</h3>

                {dutyMembers.map((person, index) => (
                  <DutyRow
                    key={person}
                    name={`${index + 1}. ${person}`}
                    completed={dutyState.completedIndices.includes(index)}
                    current={currentIndex === index}
                    t={t}
                  />
                ))}
              </div>
            </section>
          ) : null;
        })}

        {page === "members" && (
          <section style={styles.contentCard}>
            <h2>👥 {t.members}</h2>

            {membersLoading ? (
              <p>{t.loading}</p>
            ) : members.length === 0 ? (
              <p>{t.noMembers}</p>
            ) : (
              members.map((member) => (
                <div key={member.id} style={styles.listRow}>
                  <div>
                    <strong>
                      {member.name ||
                        member.displayName ||
                        member.email ||
                        member.id}
                    </strong>
                    <p style={styles.smallText}>{member.email || ""}</p>
                  </div>

                  <span style={styles.status}>
                    {member.role || "member"}
                  </span>
                </div>
              ))
            )}
          </section>
        )}

        {page === "history" && (
          <section style={styles.contentCard}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 15,
                marginBottom: 15,
              }}
            >
              <h2 style={{ margin: 0 }}>📜 {t.history}</h2>

              {isAdmin && (
                <button
                  onClick={clearAllHistory}
                  disabled={historyDeleting}
                  style={{
                    background: historyDeleting ? "#999" : "#dc3545",
                    color: "#fff",
                    border: "none",
                    borderRadius: 10,
                    padding: "12px 18px",
                    fontWeight: "bold",
                    cursor: historyDeleting ? "not-allowed" : "pointer",
                    opacity: historyDeleting ? 0.7 : 1,
                  }}
                >
                  {historyDeleting
                    ? language === "si"
                      ? "මකමින්..."
                      : "Deleting..."
                    : language === "si"
                      ? "🗑 සියලුම History මකන්න"
                      : "🗑 Clear All History"}
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <p>{t.noHistory}</p>
            ) : (
              history.map((item) => (
                <div key={item.id} style={styles.historyCard}>
                  <strong>
                    {item.type === "cooking"
                      ? "🍳 Cooking"
                      : item.type === "water"
                        ? "💧 Water"
                        : item.type === "kitchenWaste"
                          ? "🪣 Kitchen Waste"
                          : item.type === "polythene"
                            ? "♻️ Polythene"
                            : item.type === "toiletCleaning"
                              ? "🚽 Toilet Cleaning"
                              : item.type}
                  </strong>

                  <p>{t.scheduled}: {item.scheduledName}</p>
                  <p>{t.actual}: {item.actualName}</p>

                  {item.isSubstitute && (
                    <span style={styles.substituteBadge}>
                      {t.substitute}
                    </span>
                  )}

                  <p style={styles.smallText}>
                    Cycle: {item.cycle ?? 1}
                  </p>

                  <p style={styles.smallText}>
                    Admin: {item.adminEmail || item.adminUid || "-"}
                  </p>

                  <p style={styles.smallText}>
                    {item.createdAt?.toDate
                      ? item.createdAt.toDate().toLocaleString()
                      : ""}
                  </p>
                </div>
              ))
            )}
          </section>
        )}

        {/* SPECIAL NOTICES PAGE */}
        {page === "specialNotices" && (
          <section>
            {/* Admin Notice Composer */}
            {isAdmin && (
              <div style={styles.contentCard}>
                <h2>📢 {t.specialNotices}</h2>

                <form onSubmit={handleSendSpecialNotice}>
                  <label style={styles.label}>
                    {t.noticeTitle}
                  </label>

                  <input
                    type="text"
                    style={styles.input}
                    value={noticeTitle}
                    onChange={(e) => setNoticeTitle(e.target.value)}
                    maxLength={80}
                    placeholder={t.noticeTitle}
                    required
                  />

                  <p style={styles.smallText}>
                    {noticeTitle.length}/80
                  </p>

                  <label style={styles.label}>
                    {t.noticeMessage}
                  </label>

                  <textarea
                    value={noticeMessage}
                    onChange={(e) => setNoticeMessage(e.target.value)}
                    maxLength={1000}
                    rows={6}
                    required
                    placeholder={t.noticeMessage}
                    style={{
                      ...styles.input,
                      resize: "vertical",
                      fontFamily: "inherit",
                      lineHeight: 1.6,
                    }}
                  />

                  <p style={styles.smallText}>
                    {noticeMessage.length}/1000
                  </p>

                  <button
                    type="submit"
                    style={{
                      ...styles.primaryButton,
                      opacity: noticeSending ? 0.6 : 1,
                      cursor: noticeSending ? "not-allowed" : "pointer",
                    }}
                    disabled={noticeSending}
                  >
                    {noticeSending
                      ? language === "si"
                        ? "යවමින්..."
                        : "Sending..."
                      : `📢 ${t.sendNotice}`}
                  </button>
                </form>

                {notificationStatus && (
                  <p style={styles.successText}>
                    {notificationStatus}
                  </p>
                )}
              </div>
            )}

            {/* Notices visible to all logged-in members */}
            <div style={styles.contentCard}>
              <h2>📢 {t.specialNotices}</h2>

              {noticesLoading ? (
                <p>{t.loading}</p>
              ) : specialNotices.length === 0 ? (
                <p style={styles.muted}>{t.noNotices}</p>
              ) : (
                specialNotices.map((notice) => (
                  <div
                    key={notice.id}
                    style={styles.noticeCard}
                  >
                    <div style={styles.noticeCardHeader}>
                      <h3 style={styles.noticeCardTitle}>
                        📢 {notice.title}
                      </h3>
                    </div>

                    <p style={styles.noticeCardMessage}>
                      {notice.message}
                    </p>

                    <p style={styles.smallText}>
                      {notice.createdAt?.toDate
                        ? notice.createdAt.toDate().toLocaleString()
                        : ""}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {page === "settings" && (
          <section style={styles.contentCard}>
            <h2>⚙️ {t.settings}</h2>

            <label style={styles.label}>{t.language}</label>

            <select
              style={styles.input}
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option value="en">{t.english}</option>
              <option value="si">{t.sinhala}</option>
            </select>

            <div style={styles.infoBox}>
              <strong>Account</strong>
              <p>{user.email}</p>
              <p>{isAdmin ? "Administrator" : "Member"}</p>
            </div>

            <div style={styles.infoBox}>
              <strong>Notifications</strong>
              <p>Enable notifications to receive new duty assignments and special notices.</p>

              <button
                style={styles.primaryButton}
                onClick={handleEnableNotifications}
                disabled={notificationLoading}
              >
                {notificationLoading
                  ? "Enabling..."
                  : "🔔 Enable Notifications"}
              </button>

              {notificationStatus && (
                <p style={styles.successText}>
                  {notificationStatus}
                </p>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function StatCard({ title, value, members = [], icon }) {
  return (
    <div style={styles.statCard}>
      <span style={{ fontSize: 26 }}>{icon}</span>
      <p style={styles.smallText}>{title}</p>
      <h2 style={{ marginBottom: members.length ? 12 : 0 }}>{value}</h2>

      {members.length > 0 && (
        <div style={styles.statDetailHighlight}>
          {members.map((name) => (
            <span key={name} style={styles.memberHighlight}>
              {name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function MonthlyDutyCard({ title, members = [], count, t }) {
  const completed = count > 0;

  return (
    <div
      style={{
        ...styles.monthlyCard,
        ...(completed ? styles.monthlyCardDone : {}),
      }}
    >
      <div style={styles.monthlyCardTop}>
        <div style={{ minWidth: 0 }}>
          <strong style={styles.monthlyCardName}>{title}</strong>

          {members.length > 0 && (
            <div style={styles.teamMemberNames}>
              {members.map((name) => (
                <span key={name}>{name}</span>
              ))}
            </div>
          )}
        </div>

        <div
          style={{
            ...styles.checkBox,
            ...(completed ? styles.checkBoxDone : {}),
          }}
        >
          {completed ? "✓" : ""}
        </div>
      </div>

      <div style={styles.monthlyCardBottom}>
        <span>{t.monthlyCount}</span>
        <strong>{count}</strong>
      </div>

      {completed && (
        <div style={styles.monthlyProgressTrack}>
          <div
            style={{
              ...styles.monthlyProgress,
              width: `${Math.min(count * 20, 100)}%`,
            }}
          />
        </div>
      )}
    </div>
  );
}

function DutyRow({ name, detail, completed, current, t }) {
  return (
    <div
      style={{
        ...styles.listRow,
        ...(current ? styles.currentRow : {}),
      }}
    >
      <div>
        <strong>{name}</strong>
        {detail && <p style={styles.smallText}>{detail}</p>}
        {current && (
          <small style={{ color: "#c76a18" }}>{t.next}</small>
        )}
      </div>

      <span
        style={{
          ...styles.status,
          background: completed ? "#dff5e5" : "#fff0d9",
          color: completed ? "#18743a" : "#9a5b00",
        }}
      >
        {completed ? t.done : t.pending}
      </span>
    </div>
  );
}

const styles = {
  app: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    background: "#fffaf4",
    color: "#493b31",
    fontFamily: '"DM Sans", "Noto Sans Sinhala", sans-serif',
    width: "100%",
  },

  sidebar: {
    width: "100%",
    minHeight: "auto",
    height: "auto",
    background: "#fff",
    borderRight: "none",
    borderBottom: "1px solid #eee5da",
    padding: "18px 35px 14px",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    gap: 12,
  },

  brand: {
    display: "flex",
    alignItems: "center",
    gap: 13,
    padding: "0 5px 12px",
    borderBottom: "1px solid #eee5da",
    fontSize: 28,
  },

  brandSubtitle: {
    display: "block",
    fontSize: 12,
    color: "#968679",
    marginTop: 3,
  },

  navigation: {
  display: "flex",
  flexDirection: "row",
  flexWrap: "wrap",
  alignItems: "center",
  gap: 9,
  marginTop: 0,
  overflowX: "visible",
  overflowY: "visible",
  padding: "3px 0 7px",
  scrollbarWidth: "thin",
},

  navButton: {
    border: "none",
    background: "transparent",
    padding: "12px 17px",
    textAlign: "center",
    borderRadius: 12,
    cursor: "pointer",
    fontSize: 13,
    display: "flex",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    color: "#837467",
    whiteSpace: "nowrap",
    flexShrink: 0,
    minHeight: 43,
  },

  activeNav: {
    background: "#fff0df",
    color: "#cf7830",
    fontWeight: "bold",
  },

  sidebarBottom: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 15,
    marginTop: 5,
    paddingTop: 10,
    borderTop: "1px solid #eee5da",
  },

  userInfo: {
    display: "grid",
    gap: 3,
    overflowWrap: "anywhere",
    fontSize: 12,
  },

  logoutButton: {
    padding: "9px 17px",
    border: "1px solid #eaded2",
    background: "#fff",
    borderRadius: 9,
    cursor: "pointer",
    flexShrink: 0,
  },

  main: {
    flex: 1,
    padding: "25px 35px",
    minWidth: 0,
    maxWidth: 1500,
    margin: "0 auto",
    width: "100%",
    boxSizing: "border-box",
  },

  topbar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 15,
    marginBottom: 28,
    paddingBottom: 15,
    borderBottom: "1px solid #eee5da",
  },

  languageSelect: {
    padding: 10,
    border: "1px solid #ddd5c9",
    borderRadius: 8,
    background: "#fff",
  },

  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: 16,
    margin: "25px 0",
  },

  statCard: {
    background: "#fff",
    border: "1px solid #eee8df",
    borderRadius: 18,
    padding: 22,
    boxShadow: "0 4px 18px rgba(87, 60, 35, .055)",
    minWidth: 0,
  },

  statDetailHighlight: {
    display: "flex",
    flexWrap: "wrap",
    gap: 7,
    marginTop: 10,
  },

  memberHighlight: {
    display: "inline-block",
    background: "#fff0df",
    color: "#b85d12",
    border: "1px solid #f3d1ad",
    borderRadius: 8,
    padding: "7px 11px",
    fontSize: 13,
    fontWeight: "bold",
  },

  contentCard: {
    background: "#fff",
    border: "1px solid #eee5da",
    borderRadius: 18,
    padding: 25,
    marginBottom: 20,
    boxShadow: "0 4px 18px rgba(87, 60, 35, .055)",
    minWidth: 0,
  },

  highlightCard: {
    background: "linear-gradient(115deg, #fff0dc, #fff8ee)",
    border: "1px solid #f4dfc7",
    borderRadius: 16,
    padding: 23,
    margin: "20px 0",
  },

  highlightNames: {
    display: "flex",
    flexWrap: "wrap",
    gap: 8,
    margin: "12px 0",
  },

  primaryButton: {
    background: "linear-gradient(135deg, #f4ad63, #e68a36)",
    color: "#fff",
    border: "none",
    borderRadius: 12,
    padding: "14px 20px",
    marginTop: 12,
    cursor: "pointer",
    fontWeight: "bold",
    width: "100%",
    minHeight: 49,
  },

  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: 14,
    border: "1px solid #ddd5c9",
    borderRadius: 11,
    background: "#fff",
    margin: "8px 0 15px",
    fontSize: 14,
  },

  label: {
    display: "block",
    fontWeight: "bold",
    fontSize: 13,
    marginTop: 15,
  },

  forgotPasswordRow: {
    textAlign: "right",
    marginTop: -8,
    marginBottom: 12,
  },

  forgotPasswordButton: {
    border: "none",
    background: "transparent",
    color: "#d47b32",
    fontWeight: "bold",
    cursor: "pointer",
    fontSize: 13,
    padding: "5px 0",
  },

  successText: {
    color: "#18743a",
    fontSize: 13,
    lineHeight: 1.6,
    overflowWrap: "anywhere",
  },

  listRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    padding: "15px 8px",
    borderBottom: "1px solid #f0ede7",
  },

  currentRow: {
    background: "#fff7ec",
    borderRadius: 10,
  },

  status: {
    padding: "7px 11px",
    borderRadius: 20,
    background: "#fff0d9",
    color: "#9a5b00",
    fontSize: 12,
    whiteSpace: "nowrap",
  },

  smallText: {
    color: "#968679",
    fontSize: 12,
    margin: "5px 0",
  },

  muted: {
    color: "#968679",
    fontSize: 13,
  },

  notice: {
    padding: 14,
    borderRadius: 12,
    marginBottom: 20,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },

  closeNotice: {
    border: "none",
    background: "transparent",
    fontSize: 20,
    cursor: "pointer",
  },

  historyCard: {
    borderBottom: "1px solid #eee5da",
    padding: "16px 5px",
    overflowWrap: "anywhere",
  },

  noticeCard: {
    background: "#fffaf4",
    border: "1px solid #f0e4d6",
    borderRadius: 14,
    padding: 18,
    marginTop: 15,
    overflowWrap: "anywhere",
  },

  noticeCardHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },

  noticeCardTitle: {
    margin: "0 0 10px",
    color: "#b85d12",
    overflowWrap: "anywhere",
  },

  noticeCardMessage: {
    whiteSpace: "pre-wrap",
    lineHeight: 1.7,
    fontSize: 14,
    margin: "5px 0 15px",
  },

  substituteBadge: {
    display: "inline-block",
    background: "#fff0d9",
    color: "#9a5b00",
    padding: "5px 10px",
    borderRadius: 15,
    fontSize: 11,
  },

  infoBox: {
    background: "#fff8ee",
    border: "1px solid #eee5da",
    borderRadius: 12,
    padding: 17,
    marginTop: 20,
  },

  loginScreen: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #fff8ee, #f6ebdc)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    boxSizing: "border-box",
  },

  loginCard: {
    width: "100%",
    maxWidth: 420,
    padding: 35,
    background: "#fff",
    borderRadius: 20,
    boxShadow: "0 8px 35px rgba(0,0,0,0.07)",
    border: "1px solid #eee5da",
  },

  logo: {
    color: "#c76a18",
    marginBottom: 8,
  },

  errorText: {
    color: "#b42318",
    fontSize: 13,
    lineHeight: 1.6,
    overflowWrap: "anywhere",
  },

  centerScreen: {
    minHeight: "100vh",
    display: "grid",
    placeContent: "center",
    textAlign: "center",
  },

  monthHeading: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 12,
    margin: "30px 0 15px",
  },

  chartTitleRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    marginBottom: 18,
  },

  totalCount: {
    background: "#eaf8ee",
    color: "#18743a",
    borderRadius: 10,
    padding: "8px 13px",
    fontSize: 18,
  },

  chartGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: 12,
  },

  monthlyCard: {
    background: "#faf9f6",
    border: "1px solid #eee8df",
    borderRadius: 14,
    padding: 15,
    minWidth: 0,
  },

  monthlyCardDone: {
    background: "#eaf8ee",
    border: "1px solid #b8e2c3",
  },

  monthlyCardTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
  },

  monthlyCardName: {
    display: "block",
    fontSize: 15,
    overflowWrap: "anywhere",
  },

  teamMemberNames: {
    display: "grid",
    gap: 4,
    marginTop: 8,
    color: "#68746c",
    fontSize: 12,
  },

  checkBox: {
    width: 27,
    height: 27,
    minWidth: 27,
    border: "2px solid #d8d4ca",
    borderRadius: 7,
    display: "grid",
    placeItems: "center",
    color: "#fff",
    fontWeight: "bold",
    background: "#fff",
  },

  checkBoxDone: {
    background: "#269653",
    borderColor: "#269653",
  },

  monthlyCardBottom: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    marginTop: 17,
    fontSize: 11,
    color: "#788078",
  },

  monthlyProgressTrack: {
    height: 5,
    background: "#d9eadc",
    borderRadius: 10,
    overflow: "hidden",
    marginTop: 10,
  },

  monthlyProgress: {
    height: "100%",
    background: "#269653",
    borderRadius: 10,
    transition: "width 0.2s ease",
  },
};

export default App;
