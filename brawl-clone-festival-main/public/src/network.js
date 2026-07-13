import { initializeApp } from "https://www.gstatic.com/firebasejs/10.0.0/firebase-app.js";
import { getDatabase, ref, set, get, onValue, push, onChildAdded, onDisconnect } from "https://www.gstatic.com/firebasejs/10.0.0/firebase-database.js";
import { getAuth, signInAnonymously, GoogleAuthProvider, signInWithPopup, linkWithPopup, onAuthStateChanged, browserLocalPersistence, setPersistence } from "https://www.gstatic.com/firebasejs/10.0.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBPhaO94IZxmP01VHLNdJtuQHnkjeluwKU",
  authDomain: "elementria-hub.firebaseapp.com",
  databaseURL: "https://elementria-hub-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "elementria-hub",
  storageBucket: "elementria-hub.firebasestorage.app",
  messagingSenderId: "803158943944",
  appId: "1:803158943944:web:407ef01e54cc7b4f765dfd",
  measurementId: "G-DV7WW4EQLN"
};

export let db;
export let auth;
export let currentUser = null;
export let userData = null;

export async function initNetwork() {
    try {
        const app = initializeApp(firebaseConfig);
        db = getDatabase(app);
        auth = getAuth(app);
        await setPersistence(auth, browserLocalPersistence);
        return true;
    } catch (e) {
        if(window.debugLog) window.debugLog("Firebase 초기화 에러: " + e.message);
        throw e;
    }
}

export async function loginAndFetchUserData() {
    return new Promise((resolve) => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            unsubscribe(); 
            try {
                if (user) {
                    currentUser = user;
                } else {
                    const cred = await signInAnonymously(auth);
                    currentUser = cred.user;
                }

                const userRef = ref(db, `users/${currentUser.uid}`);
                const snap = await get(userRef);
                const data = snap.exists() ? snap.val() : {};

                const defaultBrawlers = {
                    Shelly: { unlocked: true, power: 1 },
                    Colt: { unlocked: false, power: 1 },
                    Mortis: { unlocked: false, power: 1 },
                    Bibi: { unlocked: false, power: 1 },
                    Dynamike: { unlocked: false, power: 1 },
                    Surge: { unlocked: false, power: 1 },
                    Edgar: { unlocked: false, power: 1 },
                    Melodie: { unlocked: false, power: 1 },
                    Sirius: { unlocked: true, power: 1 }
                };

                userData = {
                    profile: {
                        nickname: (data && data.profile && data.profile.nickname) ? data.profile.nickname : "Brawler",
                        trophies: (data && data.profile && data.profile.trophies) ? data.profile.trophies : 0
                    },
                    wallet: {
                        gold: (data && data.wallet && data.wallet.gold) ? data.wallet.gold : 100,
                        gems: (data && data.wallet && data.wallet.gems) ? data.wallet.gems : 10
                    },
                    brawlers: { ...defaultBrawlers, ...(data && data.brawlers ? data.brawlers : {}) }
                };

                if (currentUser.email === 'yhs090209@gmail.com') {
                    userData.wallet.gold = 999999;
                    userData.wallet.gems = 999999;
                    for(let k in userData.brawlers) userData.brawlers[k].unlocked = true;
                }

                await set(userRef, userData);
                resolve(userData);
            } catch(e) {
                if(window.debugLog) window.debugLog("로그인 에러 무시: " + e.message);
                userData = { 
                    profile: { nickname: "Error", trophies: 0 }, 
                    wallet: { gold: 0, gems: 0 }, 
                    brawlers: { Shelly: { unlocked: true, power: 1 } } 
                };
                resolve(userData);
            }
        });
    });
}

export async function linkGoogleAccount() {
    try {
        const provider = new GoogleAuthProvider();
        let userCred;
        try {
            userCred = await linkWithPopup(currentUser, provider);
        } catch (err) {
            userCred = await signInWithPopup(auth, provider);
        }
        
        currentUser = userCred.user;
        const userRef = ref(db, `users/${currentUser.uid}`);
        let isDirector = false;

        if (!userData || typeof userData !== 'object') userData = {};
        userData.profile = userData.profile || { nickname: currentUser.displayName || `Brawler`, trophies: 0 };
        userData.wallet = userData.wallet || { gold: 100, gems: 10 };
        userData.brawlers = userData.brawlers || { Shelly: { unlocked: true, power: 1 } };
        
        if (currentUser.displayName) userData.profile.nickname = currentUser.displayName;

        if (currentUser.email === 'yhs090209@gmail.com') {
            userData.wallet.gold = 999999;
            userData.wallet.gems = 999999;
            for (const key in userData.brawlers) userData.brawlers[key].unlocked = true;
            isDirector = true;
        } else {
            userData.brawlers['Dynamike'] = userData.brawlers['Dynamike'] || { power: 1 };
            userData.brawlers['Dynamike'].unlocked = true;
        }

        await set(userRef, userData);
        return { success: true, isDirector: isDirector };
    } catch (error) {
        return { success: false };
    }
}

export let currentRoomId = null;
export let myRole = null;

export async function joinMatchmaking(onMatchFound) {
    if (!currentUser) return;
    const userQueueRef = ref(db, `matchmaking/queue/${currentUser.uid}`);
    await set(userQueueRef, { uid: currentUser.uid, status: 'waiting', timestamp: Date.now() });
    onValue(userQueueRef, (snap) => {
        const data = snap.val();
        if (data && data.roomId) {
            currentRoomId = data.roomId;
            myRole = data.role;
            set(userQueueRef, null); 
            onMatchFound();
        }
    }, { onlyOnce: true }); 
}

export async function cancelMatchmaking() {
    if (!currentUser) return;
    await set(ref(db, `matchmaking/queue/${currentUser.uid}`), null);
}

export function sendState(state) {
    if (!currentRoomId || !myRole) return;
    set(ref(db, `rooms/${currentRoomId}/${myRole}`), state).catch(()=>{});
}

export function sendAttack(dir, isUlt, targetDist) {
    if (!currentRoomId || !myRole) return;
    const attackRef = push(ref(db, `rooms/${currentRoomId}/attacks`));
    set(attackRef, { role: myRole, dir: dir, isUlt: isUlt, targetDist: targetDist || 0, timestamp: Date.now() });
}

export let onlineUsers = {};
export function trackOnlineUsers(onUpdate) {
    if (!currentUser) return;
    const myPresenceRef = ref(db, `presence/${currentUser.uid}`);
    const connectedRef = ref(db, '.info/connected');
    
    onValue(connectedRef, (snap) => {
        if (snap.val() === true) {
            set(myPresenceRef, { uid: currentUser.uid, nickname: userData?.profile?.nickname || 'Brawler', timestamp: Date.now() });
            onDisconnect(myPresenceRef).remove();
        }
    });

    onValue(ref(db, 'presence'), (snap) => {
        onlineUsers = snap.exists() ? snap.val() : {};
        if (onUpdate) onUpdate(onlineUsers);
    });
}

export function sendChallenge(targetUid, mode, deck) {
    if (!currentUser) return;
    set(ref(db, `challenges/${targetUid}`), {
        fromUid: currentUser.uid, fromName: userData.profile.nickname, mode: mode, deck: deck, timestamp: Date.now()
    });
}

export function listenForChallenges(onChallenge) {
    if (!currentUser) return;
    onValue(ref(db, `challenges/${currentUser.uid}`), (snap) => {
        if (snap.exists()) onChallenge(snap.val());
    });
}

export function clearChallenge() {
    if (!currentUser) return;
    set(ref(db, `challenges/${currentUser.uid}`), null);
}

export async function acceptChallenge(challengeData, myDeck) {
    const roomId = `room_${Date.now()}_${Math.floor(Math.random()*1000)}`;
    currentRoomId = roomId;
    myRole = 'p2'; 
    await set(ref(db, `rooms/${roomId}`), { status: 'playing', mode: challengeData.mode });
    await set(ref(db, `challenge_responses/${challengeData.fromUid}`), { status: 'accepted', roomId: roomId, targetDeck: myDeck });
    clearChallenge();
    return roomId;
}

export function declineChallenge(challengeData) {
    set(ref(db, `challenge_responses/${challengeData.fromUid}`), { status: 'declined' });
    clearChallenge();
}

export function listenForChallengeResponse(onResponse) {
    if (!currentUser) return;
    const responseRef = ref(db, `challenge_responses/${currentUser.uid}`);
    onValue(responseRef, (snap) => {
        const data = snap.val();
        if (data) {
            if (data.status === 'accepted') { currentRoomId = data.roomId; myRole = 'p1'; }
            onResponse(data);
            set(responseRef, null);
        }
    });
}

// 🔥 리스너 중복 방지를 위한 전역 변수 선언
let unsubOpp, unsubAttacks, unsubHits;

export function listenOpponent(onUpdate) {
    if (!currentRoomId || !myRole) return;
    const oppRole = myRole === 'p1' ? 'p2' : 'p1';
    import('https://www.gstatic.com/firebasejs/10.0.0/firebase-database.js').then(fb => {
        if (unsubOpp) unsubOpp(); 
        unsubOpp = fb.onValue(fb.ref(db, `rooms/${currentRoomId}/${oppRole}`), (snap) => {
            if (snap.exists()) onUpdate(snap.val());
        });
    });
}

export function listenOpponentAttacks(onAttack) {
    if (!currentRoomId || !myRole) return;
    const joinTime = Date.now();
    import('https://www.gstatic.com/firebasejs/10.0.0/firebase-database.js').then(fb => {
        if (unsubAttacks) unsubAttacks(); 
        unsubAttacks = fb.onChildAdded(fb.ref(db, `rooms/${currentRoomId}/attacks`), (snap) => {
            const data = snap.val();
            if (data && data.role !== myRole && data.timestamp >= joinTime - 2000) {
                onAttack(data);
            }
        });
    });
}

export function sendHit(targetRole, damage) {
    if (!currentRoomId || !myRole) return;
    import('https://www.gstatic.com/firebasejs/10.0.0/firebase-database.js').then(fb => {
        fb.push(fb.ref(db, `rooms/${currentRoomId}/hits`), { target: targetRole, damage: damage, timestamp: Date.now() });
    });
}

export function listenHits(onHit) {
    if (!currentRoomId || !myRole) return;
    import('https://www.gstatic.com/firebasejs/10.0.0/firebase-database.js').then(fb => {
        if (unsubHits) unsubHits(); 
        unsubHits = fb.onChildAdded(fb.ref(db, `rooms/${currentRoomId}/hits`), (snap) => {
            onHit(snap.val());
        });
    });
}