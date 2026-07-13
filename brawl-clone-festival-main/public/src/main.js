window.debugLog = (msg) => {
    const el = document.getElementById('debug-log');
    if (el) { el.innerHTML += `> ${msg}<br>`; el.scrollTop = el.scrollHeight; }
    console.log(msg);
};
window.onerror = (m, u, l) => window.debugLog(`ERR: ${m} (line:${l})`);

import { Game } from './game.js';
import { InputManager } from './input.js';
import { UIManager } from './ui.js';
import { Player } from './player.js'; 
import { BRAWLERS } from './brawlers.js';
import { sound } from './sound.js';
import { assets } from './asset.js';
import { initNetwork, loginAndFetchUserData, linkGoogleAccount, userData, joinMatchmaking, listenOpponent, sendState, sendAttack, listenOpponentAttacks, trackOnlineUsers, cancelMatchmaking, listenHits } from './network.js';

const appContainer = document.getElementById('app-container');
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function resizeApp() {
    const targetWidth = 1280; const targetHeight = 800;
    const scale = Math.min(window.innerWidth / targetWidth, window.innerHeight / targetHeight);
    appContainer.style.transform = `translate(-50%, -50%) scale(${scale})`;
}
window.addEventListener('resize', resizeApp); 
resizeApp(); 

const input = new InputManager(canvas);
const ui = new UIManager();
const game = new Game(canvas, ctx, input);
window.isGameRunning = false;
let duelDeck = ['Shelly', 'Colt', 'Sirius']; 
let editingSlotIndex = 0; 
let viewingBrawlerKey = null;
let currentSelectedMode = 'duels'; 

document.getElementById('start-screen').addEventListener('click', async () => {
    if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(()=>{});
    }

    try {
        sound.init();
        sound.supercell(); 
        
        ui.showScreen('loading');
        const loadingBar = document.getElementById('loading-bar');
        sound.playBGM('loading');
        
        await new Promise(r => setTimeout(r, 100));

        await Promise.race([
            initNetwork(),
            new Promise((_, reject) => setTimeout(() => reject(new Error("네트워크 타임아웃")), 5000))
        ]);

        const myData = await loginAndFetchUserData();
        if (myData) {
            ui.updateUserData(myData);
            window.userData = myData; 
            
            import('./network.js').then(net => {
                net.trackOnlineUsers(); 
                net.listenForChallenges((challengeData) => {
                    const modal = document.getElementById('challenge-modal');
                    const msg = document.getElementById('challenge-msg');
                    if (modal && msg) {
                        window.currentChallengeData = challengeData; // 🔥 수락을 위해 저장
                        msg.innerText = `${challengeData.fromName}님이 대전을 신청했습니다!`;
                        modal.classList.remove('hidden');
                    }
                });
            });
        }

        await assets.loadAll((progress) => {
            if (loadingBar) loadingBar.style.width = `${progress * 100}%`;
        });

        const loadingContainer = document.getElementById('loading-screen');
        if (loadingContainer) {
            document.getElementById('loading-text').innerText = "로딩 완료!";
            loadingContainer.innerHTML += `<button id="final-start-btn" class="bs-btn text-outline" style="background:#f1c40f; color:#000; font-size:40px; padding:15px 40px; margin-top:30px; z-index: 100; animation: popIn 0.3s ease-out;">게임 시작!</button>`;
            
            document.getElementById('final-start-btn').onclick = () => {
                sound.click();
                const isDone = window.userData && window.userData.profile && window.userData.profile.isTutorialDone;
                if (!isDone) {
                    ui.showScreen(null);
                    game.startTutorial();
                    startGameLoop();
                } else {
                    window.refreshLobbyDeck();
                    ui.showScreen('lobby');
                    sound.playBGM('lobby'); 
                }
            };
        }
    } catch (err) {
        setTimeout(() => ui.showScreen('lobby'), 2000);
    }
}, { once: true });

async function playGachaSequence() {
    const overlay = document.getElementById('gacha-overlay');
    const box = document.getElementById('gacha-box');
    const reward = document.getElementById('gacha-reward');
    
    if (!overlay || !box || !reward) return;

    overlay.classList.remove('hidden');
    reward.classList.add('hidden');
    box.classList.remove('open', 'shake');
    box.style.display = 'block';
    
    sound.boxShake(); 
    box.classList.add('shake');
    
    await new Promise(r => setTimeout(r, 1500));
    
    box.classList.remove('shake');
    box.classList.add('open');
    sound.boxOpen(); 
    
    await new Promise(r => setTimeout(r, 500));
    box.style.display = 'none';

    const locked = Object.keys(BRAWLERS).filter(key => !userData.brawlers[key]?.unlocked);
    let rewardText = ""; let rewardEmoji = "💰";

    if (locked.length > 0) {
        const winKey = locked[Math.floor(Math.random() * locked.length)];
        userData.brawlers[winKey].unlocked = true;
        rewardText = `신규 브롤러: ${BRAWLERS[winKey].name}!`;
        rewardEmoji = BRAWLERS[winKey].emoji;
    } else {
        const goldGain = 200;
        userData.wallet.gold += goldGain;
        rewardText = `코인 x${goldGain}`;
    }

    reward.innerHTML = `<div style="font-size:100px;">${rewardEmoji.startsWith('http') ? `<img src="${rewardEmoji}" style="width:100px; border-radius:50%;">` : rewardEmoji}</div><div style="font-size:40px; margin-top:20px;">${rewardText}</div>`;
    reward.classList.remove('hidden');
    ui.updateUserData(userData);
    
    overlay.onclick = () => {
        overlay.classList.add('hidden');
        overlay.onclick = null;
    };
}

window.refreshLobbyDeck = () => {
    ui.updateLobbyDeck(duelDeck, BRAWLERS, (index) => {
        editingSlotIndex = index;
        ui.renderBrawlerList(BRAWLERS, userData, (key, brawlerData) => {
            viewingBrawlerKey = key;
            ui.renderBrawlerDetail(brawlerData);
            ui.showScreen('detail');
        });
        ui.showScreen('list');
    });
};

ui.onTryClicked(() => {
    if (!viewingBrawlerKey) return;
    const canvas = document.getElementById('gameCanvas');
    if (canvas) { canvas.classList.remove('hidden'); canvas.style.display = 'block'; }
    ui.showScreen(null);
    game.startGame('training', [viewingBrawlerKey]);
    startGameLoop();
});

const selectBtn = document.getElementById('select-btn');
if (selectBtn) {
    selectBtn.onclick = () => {
        if (duelDeck.includes(viewingBrawlerKey) && duelDeck.indexOf(viewingBrawlerKey) !== editingSlotIndex) {
            ui.showToast("이미 덱에 포함된 브롤러입니다!");
            sound.error();
            return;
        }
        duelDeck[editingSlotIndex] = viewingBrawlerKey; 
        window.refreshLobbyDeck(); 
        ui.showScreen('lobby');
        ui.showToast(`${BRAWLERS[viewingBrawlerKey].name} 장착 완료!`);
        sound.playBrawlerVoice(viewingBrawlerKey, 'start'); 
    };
}

ui.onMenuClicked((menuName) => {
    if (menuName === '브롤러') {
        ui.renderBrawlerList(BRAWLERS, userData, (key, brawlerData) => {
            viewingBrawlerKey = key;
            ui.renderBrawlerDetail(brawlerData);
            ui.showScreen('detail');
        });
        ui.showScreen('list');
    } else if (menuName === '상점') {
        ui.updateUserData(userData);
        ui.showScreen('shop');
    }
});

const bindBackBtn = (id, targetScreen) => {
    const btn = document.getElementById(id);
    if (btn) btn.onclick = () => { sound.back(); ui.showScreen(targetScreen); };
};
bindBackBtn('list-back-btn', 'lobby');
bindBackBtn('detail-back-btn', 'list');
bindBackBtn('shop-back-btn', 'lobby');
bindBackBtn('mode-back-btn', 'lobby');

const buyBoxBtn = document.getElementById('buy-box-btn');
if (buyBoxBtn) {
    buyBoxBtn.onclick = () => {
        if (userData && userData.wallet.gold >= 100) {
            userData.wallet.gold -= 100;
            ui.updateUserData(userData);
            playGachaSequence();
        } else { ui.showToast("골드가 부족합니다!"); }
    };
}

const googleLinkBtn = document.getElementById('google-link-btn');
if (googleLinkBtn) {
    googleLinkBtn.onclick = async () => {
        ui.showToast("구글 로그인을 진행합니다...");
        const result = await linkGoogleAccount();
        if (result && result.success) {
            ui.updateUserData(userData);
            ui.showToast(result.isDirector ? "디렉터 모드 활성화!" : "다이너마이크 획득 완료!");
            googleLinkBtn.innerText = "연동 완료"; googleLinkBtn.disabled = true; googleLinkBtn.style.background = "#7f8c8d";
        } else { ui.showToast("로그인 취소 또는 실패"); }
    };
}

document.querySelectorAll('.shop-tab').forEach(tab => {
    tab.onclick = (e) => {
        document.querySelectorAll('.shop-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.shop-section').forEach(s => s.classList.remove('active'));
        e.target.classList.add('active');
        const target = document.getElementById(e.target.getAttribute('data-target'));
        if (target) target.classList.add('active');
    };
});

const settingsScreen = document.getElementById('settings-screen');
const settingsBtn = document.getElementById('settings-btn');
if (settingsBtn) settingsBtn.onclick = () => settingsScreen.classList.remove('hidden');

const settingsSaveBtn = document.getElementById('settings-save-btn');
if (settingsSaveBtn) {
    settingsSaveBtn.onclick = () => {
        input.applySettings({
            showMove: document.getElementById('set-show-move').checked,
            dynamicJoy: document.getElementById('set-dynamic-joy').checked,
            size: parseInt(document.getElementById('set-size').value),
            margin: parseInt(document.getElementById('set-margin').value)
        });
        settingsScreen.classList.add('hidden');
    };
}

const lobbyModeBtn = document.getElementById('lobby-mode-btn');
if (lobbyModeBtn) lobbyModeBtn.onclick = () => ui.showScreen('mode');

document.querySelectorAll('.mode-card').forEach(card => {
    card.onclick = () => {
        if (card.classList.contains('locked-mode')) { ui.showToast("준비 중인 모드입니다!"); return; }
        currentSelectedMode = card.getAttribute('data-mode');
        const modeNameEl = document.getElementById('current-mode-name');
        if (modeNameEl) {
            if (currentSelectedMode === 'duels') modeNameEl.innerText = '⚔️ 듀얼';
            else if (currentSelectedMode === 'roborumble') modeNameEl.innerText = '🤖 로보럼블';
        }
        ui.showScreen('lobby'); 
    };
});

function startOnlineGame(oppDeck) {
    sound.playBrawlerVoice(duelDeck[0], 'start');
    const canvas = document.getElementById('gameCanvas');
    if (canvas) { canvas.classList.remove('hidden'); canvas.style.display = 'block'; }
    
    ui.showScreen(null);
    game.isOnline = true;
    game.startGame(currentSelectedMode, duelDeck, oppDeck); 

    import('./network.js').then(net => {
        net.listenOpponent((oppData) => {
            // 🔥 상대방이 나갔거나 데이터가 없으면 게임 강제 종료 (무한 대기 버그 해결)
            if (!oppData) {
                if (!game.isGameOver) {
                    ui.showToast("상대방과 연결이 끊어졌습니다.");
                    game.isGameOver = true;
                    game.isVictory = true; // 상대 탈주 시 승리 처리
                    game.showDuelResultScreen();
                }
                return;
            }

            if (!game.remotePlayer) {
                game.remotePlayer = new Player(oppData.x, oppData.y, BRAWLERS[oppData.brawlerId || oppDeck[0] || 'Shelly'], true);
                game.remotePlayer.team = 'red'; 
                game.dummies.push({ ref: game.remotePlayer, type: 'enemy' });
            }
            
            if (game.remotePlayer.hp <= 0 && oppData.hp > 0 && oppData.brawlerId === game.remotePlayer.config.id) return; 

            if (oppData.brawlerId && game.remotePlayer.config.id !== oppData.brawlerId && BRAWLERS[oppData.brawlerId]) {
                game.remotePlayer.changeBrawler(BRAWLERS[oppData.brawlerId]);
                game.remotePlayer.team = 'red';
            }
            
            // 🔥 좌표 깨짐(NaN) 방어 및 라운드 정보 저장
            if (typeof oppData.x === 'number' && !isNaN(oppData.x)) game.remotePlayer.targetX = oppData.x; 
            if (typeof oppData.y === 'number' && !isNaN(oppData.y)) game.remotePlayer.targetY = oppData.y; 
            
            game.remotePlayer.syncMyDuelIndex = oppData.myDuelIndex;
            game.remotePlayer.syncOppDuelIndex = oppData.oppDuelIndex;

            game.remotePlayer.hp = oppData.hp; game.remotePlayer.upgradeLevel = oppData.upgradeLevel || 1;
            game.remotePlayer.isJumping = oppData.isJumping || false; game.remotePlayer.isDead = oppData.isDead;
            
            // 🔥 멜로디 음표 동기화 적용
            if (oppData.noteCount !== undefined) {
                if (!game.remotePlayer.notes) game.remotePlayer.notes = [];
                while (game.remotePlayer.notes.length < oppData.noteCount) game.remotePlayer.notes.push({ timer: 8000, angle: 0 });
                while (game.remotePlayer.notes.length > oppData.noteCount) game.remotePlayer.notes.shift();
            }

            // 🔥 듀얼 라운드 강제 동기화 (유령화 방지)
            if (oppData.duelIndex !== undefined && game.oppDuelIndex < oppData.duelIndex) {
                game.oppDuelIndex = oppData.duelIndex;
            }
            
            if (window.myRole === 'p2' && oppData.gasRadius !== undefined && oppData.gasRadius !== null) {
                game.gasRadius = oppData.gasRadius;
            }
        });

        net.listenOpponentAttacks((attackData) => {
            if (game.remotePlayer && !game.remotePlayer.isDead) {
                game.fireBullets(game.remotePlayer, attackData.dir, attackData.isUlt, true);
            }
        });

        net.listenHits((hitData) => {
            if (hitData.target === window.myRole) {
                game.localPlayer.receiveHit(hitData.damage, true);
            }
        });
    });
    startGameLoop();
}

const playBtn = document.getElementById('play-btn');
if (playBtn) {
    playBtn.onclick = async () => { 
        if (currentSelectedMode === 'roborumble') {
            sound.playBGM('ingame');
            const canvas = document.getElementById('gameCanvas');
            if (canvas) { canvas.classList.remove('hidden'); canvas.style.display = 'block'; }
            ui.showScreen(null);
            game.isOnline = false;
            game.startGame('roborumble', duelDeck); 
            startGameLoop();
            ui.showToast("로보럼블 시작!");
            return;
        }

        if (currentSelectedMode === 'duels') {
            const modal = document.getElementById('player-list-modal');
            const container = document.getElementById('online-players-container');
            modal.classList.remove('hidden');
            container.innerHTML = '<p style="color: white; font-size: 24px; text-align: center; margin-top: 50px;">플레이어 목록 불러오는 중...</p>';

            import('./network.js').then(async net => {
                net.trackOnlineUsers(); 
                import('https://www.gstatic.com/firebasejs/10.0.0/firebase-database.js').then(async fb => {
                    const presenceSnap = await fb.get(fb.ref(net.db, 'presence'));
                    const users = presenceSnap.exists() ? presenceSnap.val() : {};

                    container.innerHTML = ''; let count = 0;
                    for (const uid in users) {
                        if (uid === net.currentUser.uid) continue; 
                        if (Date.now() - users[uid].timestamp > 600000) continue; 

                        count++; const user = users[uid];
                        const div = document.createElement('div');
                        div.style = "background: #34495e; padding: 15px; border-radius: 10px; display: flex; justify-content: space-between; align-items: center; border: 3px solid #000;";
                        div.innerHTML = `
                            <span style="color: white; font-size: 24px;">${user.nickname}</span>
                            <button class="bs-btn text-outline" style="background: #f1c40f; font-size: 20px; padding: 10px 20px;">대전 신청</button>
                        `;
                        div.querySelector('button').onclick = () => {
                            net.sendChallenge(uid, currentSelectedMode, duelDeck);
                            ui.showToast(`${user.nickname}님에게 대전을 신청했습니다!`);
                            modal.classList.add('hidden');
                            
                            ui.showScreen('matchmaking');
                            document.getElementById('match-status-text').innerText = "상대방의 수락 대기 중...";
                            document.getElementById('online-count-text').innerText = "";

                            net.listenForChallengeResponse((res) => {
                                if (res.status === 'accepted') {
                                    window.myRole = 'p1'; 
                                    ui.showToast("상대방이 수락했습니다! 전투 시작!");
                                    startOnlineGame(res.targetDeck); 
                                } else {
                                    ui.showToast("상대방이 거절했습니다.");
                                    ui.showScreen('lobby');
                                }
                            });
                        };
                        container.appendChild(div);
                    }
                    if (count === 0) {
                        container.innerHTML = '<p style="color: #bdc3c7; font-size: 24px; text-align: center; margin-top: 50px;">현재 접속 중인 다른 플레이어가 없습니다.</p>';
                    }
                });
            });
        }
    };
}

const acceptBtn = document.getElementById('accept-challenge-btn');
if (acceptBtn) {
    acceptBtn.onclick = async () => {
        const modal = document.getElementById('challenge-modal');
        modal.classList.add('hidden');
        ui.showToast("수락했습니다! 게임을 준비합니다...");
        window.myRole = 'p2'; 
        
        import('./network.js').then(async net => {
            await net.acceptChallenge(window.currentChallengeData, duelDeck);
            startOnlineGame(window.currentChallengeData.deck);
        });
    };
}

const declineBtn = document.getElementById('decline-challenge-btn');
if (declineBtn) {
    declineBtn.onclick = () => {
        document.getElementById('challenge-modal').classList.add('hidden');
        import('./network.js').then(net => net.declineChallenge(window.currentChallengeData));
    };
}

const cancelMatchBtn = document.getElementById('cancel-match-btn');
if (cancelMatchBtn) {
    cancelMatchBtn.onclick = () => {
        sound.playBGM('lobby');
        import('./network.js').then(async net => {
            await net.cancelMatchmaking();
            ui.showScreen('lobby');
            ui.showToast("매칭을 취소했습니다.");
        });
    };
}

const skipBtn = document.getElementById('skip-tutorial-btn');
if (skipBtn) {
    skipBtn.onclick = () => {
        document.getElementById('tutorial-ui').classList.add('hidden');
        window.endTutorial();
    };
}

window.endTutorial = () => {
    window.isGameRunning = false; 
    const canvas = document.getElementById('gameCanvas');
    if (canvas) canvas.classList.add('hidden'); 

    sound.playBGM('lobby');
    
    if (!userData || !userData.profile || !userData.profile.isTutorialDone) {
        ui.showScreen('nickname'); 
        sound.nickname(); 
    } else {
        window.refreshLobbyDeck();
        ui.showScreen('lobby');
    }
};

const saveNickBtn = document.getElementById('save-nickname-btn');
if (saveNickBtn) {
    saveNickBtn.onclick = async () => {
        const inputVal = document.getElementById('nickname-input').value.trim();
        if (inputVal.length < 1) { ui.showToast("닉네임을 입력해주세요!"); sound.error(); return; }
        
        if (!userData) window.userData = { profile: {} };
        if (!userData.profile) userData.profile = {};
        
        userData.profile.nickname = inputVal;
        userData.profile.isTutorialDone = true;
        
        import('https://www.gstatic.com/firebasejs/10.0.0/firebase-database.js').then(fb => {
            import('./network.js').then(net => {
                if (net.currentUser && net.db) {
                    fb.set(fb.ref(net.db, `users/${net.currentUser.uid}/profile`), userData.profile);
                }
            });
        });

        ui.updateUserData(userData);
        document.getElementById('nickname-modal').classList.add('hidden');
        
        const canvas = document.getElementById('gameCanvas');
        if (canvas) canvas.style.display = 'block'; 

        window.refreshLobbyDeck();
        ui.showScreen('lobby');
    };
}

const replayBtn = document.getElementById('replay-tutorial-btn');
if (replayBtn) {
    replayBtn.onclick = () => {
        document.getElementById('settings-screen').classList.add('hidden');
        const canvas = document.getElementById('gameCanvas');
        if (canvas) { canvas.classList.remove('hidden'); canvas.style.display = 'block'; }
        ui.showScreen(null);
        game.startTutorial();
        startGameLoop();
    };
}

let animationId = null;
let hasLoopError = false; 
function startGameLoop() {
    if (window.isGameRunning) return;
    window.isGameRunning = true;
    hasLoopError = false;
    let lastTime = performance.now();
    
    function loop(timestamp) {
        if (!window.isGameRunning || hasLoopError) return; 
        const deltaTime = timestamp - lastTime;
        lastTime = timestamp;
        
        try {
            game.update(deltaTime);
            game.draw();
        } catch (e) {
            hasLoopError = true; 
            if(window.debugLog) window.debugLog("🔥 치명적 에러: " + e.message);
            console.error(e);
        }
        
        if (!hasLoopError) animationId = requestAnimationFrame(loop);
    }
    animationId = requestAnimationFrame(loop);
}

const exitPracticeBtn = document.getElementById('exit-practice-btn');
if (exitPracticeBtn) {
    exitPracticeBtn.onclick = () => {
        window.isGameRunning = false; 
        sound.playBGM('lobby');
        ui.showScreen('lobby');
        
        const canvas = document.getElementById('gameCanvas');
        if (canvas) canvas.classList.add('hidden');
        document.getElementById('ingame-ui').classList.add('hidden');
        ui.showToast("로비로 돌아왔습니다.");
    };
}

document.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'close-player-list-btn') {
        document.getElementById('player-list-modal').classList.add('hidden');
        sound.cancel();
    }
});