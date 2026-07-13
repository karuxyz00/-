import { Player } from './player.js'; 
import { Camera } from './camera.js'; 
import { MapManager } from './map.js'; 
import { Bullet } from './bullet.js'; 
import { BRAWLERS } from './brawlers.js'; 
import { sound } from './sound.js'; 
import { sendState, sendAttack } from './network.js';

class DamageText {
    constructor(x, y, amount, isHeal = false) {
        this.x = x + (Math.random() * 30 - 15);
        this.y = y - 40;
        this.amount = isHeal ? `+${amount}` : amount;
        this.color = isHeal ? '#2ecc71' : '#ff3333';
        this.life = 1000;
        this.vy = -40;
    }
    update(dt) { 
        const dir = window.myRole === 'p2' ? -1 : 1; 
        this.y += this.vy * dir * (dt / 1000); 
        this.life -= dt; 
    }
    draw(ctx) {
        const alpha = Math.max(0, this.life / 300);
        ctx.save(); ctx.globalAlpha = alpha >= 1 ? 1 : alpha;
        ctx.translate(this.x, this.y);
        if (window.myRole === 'p2') ctx.rotate(Math.PI); 
        ctx.fillStyle = this.color; ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
        ctx.font = "bold 24px 'Black Han Sans', sans-serif"; ctx.textAlign = "center";
        ctx.strokeText(this.amount, 0, 0); ctx.fillText(this.amount, 0, 0);
        ctx.restore();
    }
}

export class Game {
    constructor(canvas, ctx, input) {
        this.canvas = canvas; this.ctx = ctx; this.input = input;
        this.camera = new Camera(canvas.width, canvas.height);
        this.map = new MapManager();
        this.localPlayer = new Player(300, 300, BRAWLERS.Shelly, false);
        this.remotePlayer = null;
        this.dummies = []; this.bullets = []; this.damageTexts = []; this.effects = []; 
        this.attackTasks = [];
        this.isGameOver = false;
        this.damageOverlayAlpha = 0;
    }

    startGame(mode, deckKeys, oppDeckKeys = ['Shelly', 'Colt', 'Sirius']) { 
        window.currentGame = this; 
        this.mode = mode;
        this.isOnline = (mode === 'duels'); 
        
        this.myDuelDeck = deckKeys.map(key => BRAWLERS[key]);
        this.oppDuelDeck = oppDeckKeys.map(key => BRAWLERS[key]); 
        
        this.currentDuelIndex = 0;
        this.oppDuelIndex = 0;
        
        this.localPlayer.changeBrawler(this.myDuelDeck[0]);        
        this.localPlayer.team = 'blue';
        this.localPlayer.totalDamageDealt = 0; 
        this.localPlayer.ultCharge = 0; 
        
        this.remotePlayer = null; 
        this.bullets = []; this.damageTexts = []; this.effects = []; this.dummies = [];
        this.attackTasks = [];
        this.isGameOver = false; 
        this.isRoundResetting = false;
        this.gasTimer = 0; 
        this.gasRadius = 2500; 
        this.fadeAlpha = 0;
        
        this.input.showAttackJoy = true;
        this.input.showSkillJoy = true;
        this.input.allowAutoAim = true;
        this.input.fireAttack = false;
        this.input.fireSkill = false;
        
        this.map.initMap(mode); 

        this.spawnPoints = { ally: [], enemy: [], robot: [] };
        for (let r = 0; r < this.map.rows; r++) {
            for (let c = 0; c < this.map.cols; c++) {
                const tile = this.map.grid[r][c];
                const px = c * this.map.tileSize + this.map.tileSize / 2;
                const py = r * this.map.tileSize + this.map.tileSize / 2;
                
                if (tile === 7) { this.spawnPoints.ally.push({x: px, y: py}); this.map.grid[r][c] = 0; }
                if (tile === 8) { this.spawnPoints.enemy.push({x: px, y: py}); this.map.grid[r][c] = 0; }
                if (tile === 9) { this.spawnPoints.robot.push({x: px, y: py}); this.map.grid[r][c] = 0; }
            }
        }

        let mySpawns = this.spawnPoints.ally;
        if (this.isOnline && window.myRole === 'p2' && this.spawnPoints.enemy.length > 0) {
            mySpawns = this.spawnPoints.enemy;
        }

        if (mySpawns.length > 0) {
            const spawn = mySpawns[Math.floor(Math.random() * mySpawns.length)];
            this.localPlayer.x = spawn.x; this.localPlayer.y = spawn.y;
            this.localPlayer.startX = spawn.x; this.localPlayer.startY = spawn.y;
        } else {
            this.localPlayer.x = 1280; this.localPlayer.y = 800; 
        }

        this.spawnDummies(mode);
        
        const ui = document.getElementById('ingame-ui');
        if (ui) {
            if (mode === 'tutorial' || mode === 'training') ui.classList.add('hidden');
            else ui.classList.remove('hidden');
        }
        
        const exitBtnEl = document.getElementById('exit-practice-btn');
        if (exitBtnEl) {
            if (this.mode === 'training') exitBtnEl.classList.remove('hidden');
            else exitBtnEl.classList.add('hidden');
        }

        this.introTimer = 3500; 
        this.camera.x = this.map.cols * this.map.tileSize; 
        this.camera.y = 0;
        this.camera.lerpFactor = 1.5; 
        this.roborumbleTime = 0; 
        this.introPhase = 0;
    }

    startTutorial() {
        this.mode = 'tutorial';
        this.isOnline = false;
        this.localPlayer.changeBrawler(BRAWLERS.Shelly);
        this.localPlayer.x = 10 * 64 + 32; 
        this.localPlayer.y = 32 * 64; 
        this.localPlayer.ultCharge = 0;
        
        this.bullets = []; this.dummies = []; this.effects = [];
        this.gems = []; this.damageTexts = []; this.attackTasks = [];
        this.ball = null;
        
        this.map.initMap('tutorial');
        
        this.tutorialSpawns = { phase2: [], phase3: [], phase4: [] };
        for (let r = 0; r < this.map.rows; r++) {
            for (let c = 0; c < this.map.cols; c++) {
                const tile = this.map.grid[r][c];
                const px = c * this.map.tileSize + this.map.tileSize / 2;
                const py = r * this.map.tileSize + this.map.tileSize / 2;

                if (tile === 12) { this.gems.push({ x: px, y: py, vy: 0, collected: false }); this.map.grid[r][c] = 0; }
                if (tile === 13) { this.tutorialSpawns.phase2.push({x: px, y: py}); this.map.grid[r][c] = 0; }
                if (tile === 14) { this.tutorialSpawns.phase3.push({x: px, y: py}); this.map.grid[r][c] = 0; }
                if (tile === 15) { this.tutorialSpawns.phase4.push({x: px, y: py}); this.map.grid[r][c] = 0; }
                if (tile === 7) { 
                    this.localPlayer.x = px; this.localPlayer.y = py; 
                    this.localPlayer.startX = px; this.localPlayer.startY = py;
                    this.map.grid[r][c] = 0; 
                }
            }
        }
        
        document.getElementById('ingame-ui').classList.add('hidden');
        document.getElementById('tutorial-ui').classList.add('hidden'); 
        
        this.tutorialPhase = 0; 
        this.introTimer = 2000;
        this.camera.x = (this.map.cols * this.map.tileSize) / 2;
        this.camera.y = (this.map.rows * this.map.tileSize) / 2;
        
        const exitBtn = document.getElementById('exit-practice-btn');
        if (exitBtn) exitBtn.classList.add('hidden');
    }

    setTutorialPhase(phase) {
        this.tutorialPhase = phase;
        const textEl = document.getElementById('tutorial-text');
        
        if (phase === 1) {
            textEl.innerHTML = "안녕, 난 쉘리야!<br>왼쪽 파란색 조이스틱을 드래그해서 길을 따라 이동해봐!";
            this.input.showAttackJoy = false;
            this.input.showSkillJoy = false;
        } 
        else if (phase === 2) {
            textEl.innerHTML = "잘했어! 이제 공격을 배워보자.<br>빨간색 조이스틱을 드래그해서 로봇들을 맞춰봐!";
            this.input.showAttackJoy = true;
            this.input.allowAutoAim = false; 
            
            this.tutorialSpawns.phase2.forEach(c => { 
                const bot = new Player(c.x, c.y, BRAWLERS.Colt, true); 
                bot.team = 'red'; bot.hp = 1000; bot.maxHp = 1000; bot.isBot = false; // AI 비활성화 (고정)
                this.dummies.push({ ref: bot, type: 'dummy' }); 
            });
        }
        else if (phase === 3) {
            textEl.innerHTML = "훌륭해! 이번엔 오토에임이야.<br>적에게 다가간 뒤 빨간 버튼을 그냥 '터치'해봐!";
            this.input.allowAutoAim = true; 
            
            this.tutorialSpawns.phase3.forEach(c => { 
                const bot = new Player(c.x, c.y, BRAWLERS.Colt, true); 
                bot.team = 'red'; bot.hp = 1500; bot.maxHp = 1500; bot.isBot = false; // AI 비활성화 (고정)
                this.dummies.push({ ref: bot, type: 'dummy' }); 
            });
        }
        else if (phase === 4) {
            textEl.innerHTML = "위험해! 거대 보스 로봇이야!<br>노란색 궁극기 버튼을 눌러서 한 방에 날려버려!";
            this.input.showSkillJoy = true;
            this.localPlayer.ultCharge = 100; 
            
            this.tutorialSpawns.phase4.forEach(c => { 
                const boss = new Player(c.x, c.y, BRAWLERS.Colt, true); 
                boss.team = 'red'; boss.hp = 5000; boss.maxHp = 5000; boss.radius = 50;
                boss.isBot = false; boss.config.speed = 80; boss.config.attack.damage = 99; // AI 비활성화 (고정)
                this.dummies.push({ ref: boss, type: 'boss' });
            });
        }
        else if (phase === 5) {
            textEl.innerHTML = "완벽해! 넌 최고의 브롤러가 될 거야!<br>이제 로비로 돌아가자!";
            setTimeout(() => {
                document.getElementById('tutorial-ui').classList.add('hidden');
                window.endTutorial(); 
            }, 3000);
        }
    }

    spawnDummies(mode) {
        this.dummies = []; 
        if (mode === 'training') {
            const boss = new Player(1800, 800, { maxHp: 1000000, speed: 0, ammo: 0, attack: { range: 0, damage: 0 } }, true); boss.radius = 50; boss.team = 'red'; boss.isBot = false;
            this.dummies.push({ ref: boss, type: 'boss' });
            const shooter = new Player(1000, 300, BRAWLERS.Colt, true); shooter.isBot = true; shooter.team = 'red';
            this.dummies.push({ ref: shooter, type: 'shooter' });
            const coords = [{x: 800, y: 1400}, {x: 880, y: 1380}, {x: 840, y: 1450}];
            coords.forEach(c => { 
                const minion = new Player(c.x, c.y, BRAWLERS.Shelly, true); minion.radius = 16; minion.isBot = true; minion.team = 'red';
                this.dummies.push({ ref: minion, type: 'minion' }); 
            });
        } else if (mode === 'roborumble') {
            const safeConfig = {
                id: 'RoboSafe', name: '금고', className: '금고',
                emoji: '🏦', uiColor: '#f1c40f', maxHp: 40000, speed: 0, ammo: 0, reloadTime: 99,
                attack: { type: 'melee', damage: 0, pellets: 1, spread: 0, bulletSpeed: 0, range: 0, color: '#000' }
            };
            const safe = new Player(1280, 800, safeConfig, true);
            safe.team = 'blue';
            safe.isSafe = true;
            this.dummies.push({ ref: safe, type: 'safe' });
            this.roboWaveTimer = 5000; 
            this.roboWaveCount = 1;
        }
    }

    fireBullets(player, dir, isUlt, isEnemy = false) {
        const stats = isUlt ? player.config.ultimate : player.config.attack;
        if (!isEnemy) {
            const burstDuration = (stats.burstCount || 1) * (stats.burstInterval || 0);
            player.attackCooldownTimer = Math.max(player.config.cooldown || 300, burstDuration); 
        }
        player.triggerAttack();

        this.attackTasks.push({
            player: player, dir: dir, isUlt: isUlt, isEnemy: isEnemy, stats: stats,
            timer: stats.castTime || 0,
            burstsLeft: stats.burstCount || 1,
            burstInterval: stats.burstInterval || 0,
            targetDist: player.lastAimDist 
        });
    }

    executeAttack(player, dir, isUlt, isEnemy, originalStats, targetDist) {
        const stats = { ...originalStats, owner: player };
        
        if (isUlt) {
            sound.playBrawlerSFX(player.config.id, 'ulti_sfx');
            sound.playBrawlerVoice(player.config.id, 'ulti_voice');
            if (!isEnemy) this.camera.shake(20, 400); 
        } else {
            sound.playBrawlerSFX(player.config.id, 'attack');
        }

        if (this.isOnline && !isEnemy && player === this.localPlayer) {
            sendAttack(dir, isUlt, targetDist);
        }

        const baseAngle = Math.atan2(dir.y, dir.x);
        
        if (stats.type === 'binary') {
            const straightStats = { ...stats, type: 'straight', isShadowStrike: true };
            this.bullets.push(new Bullet(player.x, player.y, dir, straightStats, isEnemy, false, targetDist));
            const throwStats = { ...stats, type: 'throw', flightTime: 600, radius: 45 };
            this.bullets.push(new Bullet(player.x, player.y, dir, throwStats, isEnemy, false, targetDist));
            return;
        }

        if (stats.type === 'shadow_ping') {
            const pingX = player.x + dir.x * Math.min(targetDist, stats.range);
            const pingY = player.y + dir.y * Math.min(targetDist, stats.range);
            
            if (player.shadows) player.shadows.forEach(s => { s.pingX = pingX; s.pingY = pingY; });
            
            const spawnCount = Math.max(1, player.shadowStacks || 1); 
            const targetBrawler = player.lastHitBrawler || BRAWLERS.Sirius;

            if (!player.shadows) player.shadows = [];
            for (let i = 0; i < spawnCount; i++) {
                if (player.shadows.length >= 6) break; 
                const shadow = new Player(player.x, player.y, targetBrawler, true);
                shadow.isShadow = true; shadow.owner = player;
                shadow.team = player.team; 
                shadow.hp = shadow.maxHp * 0.6;
                shadow.pingX = pingX; shadow.pingY = pingY;
                this.dummies.push({ ref: shadow, type: 'shadow' });
                player.shadows.push(shadow);
            }
            player.shadowStacks = 0; 
            return;
        }

        if (stats.type === 'jump') {
            player.isJumping = true;
            player.jumpTimer = stats.jumpTime || 800;
            player.jumpStats = stats;
            player.jumpStartX = player.x;
            player.jumpStartY = player.y;
            
            const actualDist = Math.min(targetDist, stats.range);
            player.jumpTargetX = player.x + dir.x * actualDist;
            player.jumpTargetY = player.y + dir.y * actualDist;
            return; 
        }

        if (stats.type === 'dash') {
            player.dashDir = dir; 
            player.dashSpeed = stats.bulletSpeed; 
            player.dashTimer = (stats.range / stats.bulletSpeed) * 1000; 
            this.bullets.push(new Bullet(player.x, player.y, dir, stats, isEnemy, isUlt));
        } else if (stats.type === 'shotgun') {
            for (let i = 0; i < stats.pellets; i++) {
                let angle = baseAngle;
                if (stats.pellets > 1) {
                    angle = baseAngle - (stats.spread / 2) + ((stats.spread / (stats.pellets - 1)) * i);
                }
                this.bullets.push(new Bullet(player.x, player.y, {x: Math.cos(angle), y: Math.sin(angle)}, stats, isEnemy, isUlt));
            }
        } else { 
            this.bullets.push(new Bullet(player.x, player.y, dir, stats, isEnemy, isUlt, targetDist));
        }
    }
    
    getAutoAimTarget(player) {
        let closest = null;
        let minD = Infinity;
        
        this.dummies.forEach(d => {
            if (d.ref.isDead) return;
            if (d.ref.team === player.team) return; 
            if (d.ref.isShadow && d.ref.owner === player) return; 

            const inBush = this.map.checkInBush(d.ref.x, d.ref.y);
            if (inBush && d.ref.revealTimer <= 0) return; 

            let dist = Math.hypot(d.ref.x - player.x, d.ref.y - player.y);
            if (dist < minD) { minD = dist; closest = d.ref; }
        });
        
        if (this.remotePlayer && typeof this.remotePlayer.x !== 'undefined' && !this.remotePlayer.isDead) {
            if (this.remotePlayer.team !== player.team) { 
                const inBush = this.map.checkInBush(this.remotePlayer.x, this.remotePlayer.y);
                if (!(inBush && this.remotePlayer.revealTimer <= 0)) {
                    let dist = Math.hypot(this.remotePlayer.x - player.x, this.remotePlayer.y - player.y);
                    if (dist < minD) { minD = dist; closest = this.remotePlayer; }
                }
            }
        }
        
        if (closest && minD < 800) return { target: closest, dist: minD };
        return null;
    }

    update(deltaTime) {
        if (deltaTime > 50) deltaTime = 50;

        if (this.isGameOver && this.mode === 'roborumble') return;

        if (this.introTimer > 0) {
            this.introTimer -= deltaTime;
            this.camera.update(this.localPlayer, deltaTime);
            
            if (this.introTimer <= 0) {
                import('./sound.js').then(s => s.sound.playBGM('ingame'));
                if (this.mode === 'tutorial') {
                    const uiEl = document.getElementById('tutorial-ui');
                    if (uiEl) uiEl.classList.remove('hidden');
                    this.setTutorialPhase(1);
                }
            }
            return; 
        }
        
        if (this.mode === 'tutorial') {
            if (this.tutorialPhase === 1) {
                if (this.localPlayer.y < 1150) this.setTutorialPhase(2);
            } 
            else if (this.tutorialPhase >= 2 && this.tutorialPhase <= 4) {
                this.dummies = this.dummies.filter(d => !d.ref.isDead);
                if (this.dummies.length === 0 && !this.phaseTransitioning) {
                    this.phaseTransitioning = true; 
                    const nextPhase = this.tutorialPhase + 1;
                    setTimeout(() => {
                        this.setTutorialPhase(nextPhase);
                        this.phaseTransitioning = false;
                    }, 1500); 
                }
                if (this.tutorialPhase === 4) this.localPlayer.ultCharge = 100;
            }
        }

        if (this.isOnline && !this.localPlayer.isDead) {
            this.networkTimer = (this.networkTimer || 0) + deltaTime;
            if (this.networkTimer > 50) { 
                if (isNaN(this.localPlayer.x) || isNaN(this.localPlayer.y)) return; // 🔥 좌표 깨짐(NaN) 전송 완벽 차단
                sendState({
                    x: this.localPlayer.x,
                    y: this.localPlayer.y,
                    hp: this.localPlayer.hp,
                    isDead: this.localPlayer.isDead,
                    brawlerId: this.localPlayer.config.id,
                    upgradeLevel: this.localPlayer.upgradeLevel || 1,
                    isJumping: this.localPlayer.isJumping || false,
                    gasRadius: window.myRole === 'p1' ? this.gasRadius : null,
                    noteCount: this.localPlayer.notes ? this.localPlayer.notes.length : 0,
                    myDuelIndex: this.currentDuelIndex, // 🔥 내 라운드 상태
                    oppDuelIndex: this.oppDuelIndex     // 🔥 내가 아는 상대방 라운드 상태
                });
                this.networkTimer = 0;
            }
        }

        if (this.mode === 'duels') {
            // 🔥 라운드 강제 동기화: 상대방이 내가 죽었다고 판단하고 라운드를 넘겼다면, 나도 강제로 죽고 라운드를 넘김!
            if (this.remotePlayer) {
                if (this.remotePlayer.syncMyDuelIndex > this.oppDuelIndex && !this.isRoundResetting && !this.isGameOver) {
                    this.remotePlayer.hp = 0; 
                }
                if (this.remotePlayer.syncOppDuelIndex > this.currentDuelIndex && !this.isRoundResetting && !this.isGameOver) {
                    this.localPlayer.hp = 0; 
                }
            }

            const isLocalDead = this.localPlayer.hp <= 0;
            const isRemoteDead = this.remotePlayer && this.remotePlayer.hp <= 0;

            if ((isLocalDead || isRemoteDead) && !this.isRoundResetting && !this.isGameOver) {
                this.isRoundResetting = true;
                this.roundResetTimer = 3000; 
                this.input.fireAttack = false; this.input.fireSkill = false;
                this.input.moveJoy.reset(); this.input.attackJoy.reset();
            }

            if (!this.isRoundResetting && !this.isGameOver && this.introTimer <= 0) {
                this.gasTimer = (this.gasTimer || 0) + deltaTime;
                if (this.gasTimer > 20000) { 
                    this.gasRadius = Math.max(100, (this.gasRadius || 2500) - (deltaTime / 1000) * 35); 
                    
                    const cx = (this.map.cols * this.map.tileSize) / 2;
                    const cy = (this.map.rows * this.map.tileSize) / 2;
                    
                    [this.localPlayer, this.remotePlayer].forEach(p => {
                        if (p && !p.isDead) {
                            const dist = Math.hypot(p.x - cx, p.y - cy);
                            if (dist > this.gasRadius) {
                                p.gasDamageTimer = (p.gasDamageTimer || 0) + deltaTime;
                                if (p.gasDamageTimer >= 1000) { 
                                    p.receiveHit(1000, true); 
                                    p.gasDamageTimer = 0;
                                }
                            } else { p.gasDamageTimer = 0; }
                        }
                    });
                }
            }

            if (this.isRoundResetting) {
                this.roundResetTimer -= deltaTime;
                
                this.fadeAlpha = 0;
                if (this.roundResetTimer < 800) {
                    this.fadeAlpha = 1 - (this.roundResetTimer / 800);
                }

                if (this.roundResetTimer <= 0) {
                    this.isRoundResetting = false;
                    this.fadeAlpha = 0;

                    if (isLocalDead) this.currentDuelIndex++;
                    if (isRemoteDead) this.oppDuelIndex++;

                    if (this.currentDuelIndex >= 3 || this.oppDuelIndex >= 3) {
                        this.isGameOver = true;
                        this.isVictory = this.oppDuelIndex >= 3;
                        import('./sound.js').then(s => s.sound.matchEnd(this.isVictory));
                        this.showDuelResultScreen(); 
                    } else {
                        this.bullets = []; this.effects = [];
                        this.gasTimer = 0; this.gasRadius = 2500;
                        this.dummies = this.dummies.filter(d => d.type === 'enemy'); 
                        this.localPlayer.shadows = [];
                        if (this.remotePlayer) this.remotePlayer.shadows = [];

                        if (isLocalDead) {
                            const savedUlt = this.localPlayer.ultCharge;
                            this.localPlayer.changeBrawler(this.myDuelDeck[this.currentDuelIndex]);
                            this.localPlayer.ultCharge = savedUlt;
                        } else {
                            this.localPlayer.hp = this.localPlayer.maxHp; 
                            this.localPlayer.ammo = this.localPlayer.maxAmmo;
                        }

                        if (this.remotePlayer) {
                            if (isRemoteDead) {
                                this.remotePlayer.changeBrawler(this.oppDuelDeck[this.oppDuelIndex]);
                                this.remotePlayer.team = 'red';
                            } else {
                                this.remotePlayer.hp = this.remotePlayer.maxHp;
                                this.remotePlayer.ammo = this.remotePlayer.maxAmmo;
                            }
                            this.remotePlayer.x = this.remotePlayer.startX;
                            this.remotePlayer.y = this.remotePlayer.startY;
                            this.remotePlayer.targetX = this.remotePlayer.startX;
                            this.remotePlayer.targetY = this.remotePlayer.startY;
                            this.remotePlayer.isDead = false;
                        }

                        this.localPlayer.x = this.localPlayer.startX;
                        this.localPlayer.y = this.localPlayer.startY;
                        this.localPlayer.isDead = false;
                        this.localPlayer.invincibleTimer = 2000; 
                        if(this.remotePlayer) this.remotePlayer.invincibleTimer = 2000;

                        this.camera.x = this.localPlayer.x - this.canvas.width / 2;
                        this.camera.y = this.localPlayer.y - this.canvas.height / 2;

                        this.camera.shake(10, 300);
                        import('./sound.js').then(s => s.sound.spawn());
                    }
                }
                return; 
            }
            if (this.isGameOver) return; 
        }

        if (this.mode === 'roborumble') {
            if (this.isGameOver) {
                this.localPlayer.isDead = true;
                this.localPlayer.respawnTimer = 9999999; 
                this.input.fireAttack = false; this.input.fireSkill = false;
                this.input.moveJoy.reset(); this.input.attackJoy.reset(); this.input.skillJoy.reset();
                return; 
            }

            this.roborumbleTime += deltaTime;
            this.roboWaveTimer -= deltaTime;
            
            const phase = Math.floor(this.roborumbleTime / 90000);
            
            if ((this.roboWaveCount) % 5 === 0 && this.roboWaveTimer <= 5000 && this.roboWaveTimer > 4950) {
                import('./sound.js').then(s => s.sound.playRaw('sfx_boss_warn'));
            }

            if (this.roboWaveTimer <= 0) {
                this.roboWaveCount++;
                this.roboWaveTimer = Math.max(2500, 7500 - (this.roboWaveCount * 120) - (phase * 300)); 
                
                const spawnCount = 1 + Math.floor(phase / 2);
                
                for(let i=0; i<spawnCount; i++) {
                    const spawn = this.spawnPoints.robot[Math.floor(Math.random() * this.spawnPoints.robot.length)];
                    let baseConfig = BRAWLERS.RoboBoxer;
                    
                    if (this.roboWaveCount % 5 === 0) baseConfig = BRAWLERS.RoboBoss; 
                    else if (this.roboWaveCount % 3 === 0) baseConfig = BRAWLERS.RoboSniper;
                    else if (this.roboWaveCount % 2 === 0) baseConfig = BRAWLERS.RoboMini;

                    const botConfig = JSON.parse(JSON.stringify(baseConfig));
                    const bot = new Player(spawn.x, spawn.y, botConfig, true);
                    bot.team = 'red'; bot.isBot = true;
                    
                    const statMult = 1 + (this.roboWaveCount * 0.02);
                    bot.maxHp *= statMult; bot.hp = bot.maxHp;
                    bot.config.attack.damage *= statMult;
                    bot.config.speed += phase * 5; 
                    bot.config.reloadTime = Math.max(0.6, bot.config.reloadTime - (phase * 0.1));
                    
                    if(phase >= 3) bot.phaseColor = '#8e44ad'; 
                    else if(phase === 2) bot.phaseColor = '#c0392b'; 
                    else if(phase === 1) bot.phaseColor = '#e67e22'; 
                    else bot.phaseColor = bot.config.uiColor;

                    this.dummies.push({ ref: bot, type: 'robot' });
                }
                import('./sound.js').then(s => s.sound.enemySpawn());
            }

            const safe = this.dummies.find(d => d.type === 'safe');
            if (safe && safe.ref.hp <= 0 && !this.isGameOver) {
                this.isGameOver = true;
                this.localPlayer.isDead = true; 
                this.localPlayer.respawnTimer = 9999999; 
                import('./sound.js').then(s => s.sound.matchEnd(false));
                
                const exitBtnEl = document.getElementById('exit-practice-btn');
                if (exitBtnEl) {
                    exitBtnEl.classList.remove('hidden');
                    exitBtnEl.innerText = "로비로 돌아가기";
                }
            }
        }

        this.localPlayer.update(deltaTime, this.input, this.map);
        this.camera.update(this.localPlayer, deltaTime);
        this.dummies.forEach(d => d.ref.update(deltaTime, null, this.map));

        const checkPads = (p) => {
            if (p.isDead || p.isJumping) return;
            p.padCooldown = (p.padCooldown || 0) - deltaTime;
            if (p.padCooldown > 0) return;

            const c = Math.floor(p.x / this.map.tileSize);
            const r = Math.floor(p.y / this.map.tileSize);
            if (this.map.grid[r] && this.map.grid[r][c] === 10) {
                p.isJumping = true;
                p.jumpTimer = 800;
                p.jumpStats = { jumpTime: 800, damage: 0, radius: 0 }; 
                p.jumpStartX = p.x;
                p.jumpStartY = p.y;
                
                const dir = { x: 0, y: -1 };
                p.jumpTargetX = p.x + dir.x * 400;
                p.jumpTargetY = p.y + dir.y * 400;
                p.padCooldown = 2000; 
                import('./sound.js').then(s => s.sound.jump());
            }
        };
        checkPads(this.localPlayer);
        this.dummies.forEach(d => checkPads(d.ref));

        this.dummies.forEach(d => {
            const bot = d.ref;
            if (bot.isDead || (!bot.isBot && !bot.isShadow)) return;

                        // 🔥 에러 방어: 연습장 보스처럼 attack 속성이 없는 깡통 봇일 경우 기본값 부여
            if (!bot.config.attack) bot.config.attack = { range: 0, damage: 0 };

            let target = null;
            let minD = Infinity;
            
            let potentialTargets = [];
            if (bot.isShadow) {
                potentialTargets = this.dummies.map(x=>x.ref).filter(x=>x.isBot);
            } else {
                potentialTargets = [this.localPlayer, ...this.dummies.map(x=>x.ref).filter(x=>x.isShadow || x.isSafe)];
            }
            
            potentialTargets.forEach(pt => {
                if (pt.isDead || pt.isStealth) return; 
                const dist = Math.hypot(pt.x - bot.x, pt.y - bot.y);
                if (dist < minD && dist <= 900) { minD = dist; target = pt; }
            });

            let moveX = 0; let moveY = 0;

            if (bot.isShadow && bot.pingX && bot.pingY) {
                const pdx = bot.pingX - bot.x; const pdy = bot.pingY - bot.y;
                const pDist = Math.hypot(pdx, pdy);
                if (pDist > 50) {
                    moveX = pdx / pDist; moveY = pdy / pDist;
                }
                if (target && minD <= bot.config.attack.range && bot.ammo >= 1) {
                    bot.aiAttackTimer = (bot.aiAttackTimer || 0) - deltaTime;
                    if (bot.aiAttackTimer <= 0) {
                        this.fireBullets(bot, { x: (target.x - bot.x)/minD, y: (target.y - bot.y)/minD }, false, false);
                        bot.ammo--; bot.aiAttackTimer = bot.config.reloadTime * 1000;
                    }
                }
            } else if (target) {
                const dx = target.x - bot.x;
                const dy = target.y - bot.y;
                const dist = Math.max(Math.hypot(dx, dy), 0.001); 
                const attackRange = bot.config.attack.range;

                if (bot.hp / bot.maxHp < 0.3) {
                    moveX = -dx / dist; moveY = -dy / dist; 
                } else if (dist > attackRange * 0.8) {
                    moveX = dx / dist; moveY = dy / dist; 
                } else if (dist < attackRange * 0.4 && (bot.config.className === '저격수' || bot.config.className === '스로워')) {
                    moveX = -dx / dist; moveY = -dy / dist; 
                } else {
                    if (Math.random() < 0.03) bot.aiStrafeDir = Math.random() > 0.5 ? 1 : -1;
                    const strafe = bot.aiStrafeDir || 1;
                    moveX = (-dy / dist) * strafe; moveY = (dx / dist) * strafe; 
                }

                bot.aiAttackTimer = (bot.aiAttackTimer || 0) - deltaTime;

                if (dist <= attackRange && bot.aiAttackTimer <= 0 && bot.hp / bot.maxHp >= 0.3) {
                    if (!bot.aiAiming) {
                        bot.aiAiming = true;
                        bot.aiAttackTimer = 300; 
                        return; 
                    }
                    bot.aiAiming = false; 

                    const errorX = (Math.random() - 0.5) * 0.35;
                    const errorY = (Math.random() - 0.5) * 0.35;
                    const aimDir = { x: (dx / dist) + errorX, y: (dy / dist) + errorY };

                    if (bot.ultCharge >= 100) {
                        this.fireBullets(bot, aimDir, true, !bot.isShadow);
                        bot.ultCharge = 0;
                        bot.aiAttackTimer = bot.config.reloadTime * 1000 + 800 + Math.random() * 500;
                    } 
                    else if (bot.ammo >= 1) {
                        this.fireBullets(bot, aimDir, false, !bot.isShadow);
                        bot.ammo--;
                        bot.aiAttackTimer = bot.config.reloadTime * 1000 + 800 + Math.random() * 500;
                    }
                }
            } else {
                bot.aiMoveTimer = (bot.aiMoveTimer || 0) - deltaTime;
                if (bot.aiMoveTimer <= 0) {
                    const angle = Math.random() * Math.PI * 2;
                    bot.aiWanderDir = { x: Math.cos(angle), y: Math.sin(angle) };
                    bot.aiMoveTimer = 1000 + Math.random() * 2000;
                }
                if (bot.aiWanderDir) {
                    moveX = bot.aiWanderDir.x; moveY = bot.aiWanderDir.y;
                }
            }

            if (moveX !== 0 || moveY !== 0) {
                const speed = bot.config.speed * 0.7; 
                const moveDist = speed * (deltaTime / 1000);
                
                let canMoveX = !this.map.checkCollision(bot.x + moveX * moveDist, bot.y, bot.radius);
                let canMoveY = !this.map.checkCollision(bot.x, bot.y + moveY * moveDist, bot.radius);
                
                if (!canMoveX && canMoveY) moveX = 0; 
                if (!canMoveY && canMoveX) moveY = 0; 
                if (!canMoveX && !canMoveY) { moveX = 0; moveY = 0; } 

                bot.x += moveX * moveDist;
                bot.y += moveY * moveDist;
                
                bot.targetX = bot.x; 
                bot.targetY = bot.y;
            }
        });

        if (this.damageOverlayAlpha > 0) this.damageOverlayAlpha -= deltaTime / 500;

        for (let i = this.attackTasks.length - 1; i >= 0; i--) {
            let task = this.attackTasks[i];
            task.timer -= deltaTime;
            if (task.timer <= 0) {
                this.executeAttack(task.player, task.dir, task.isUlt, task.isEnemy, task.stats, task.targetDist);
                if (task.burstsLeft > 1) {
                    task.burstsLeft--;
                    task.timer = task.burstInterval; 
                } else {
                    this.attackTasks.splice(i, 1); 
                }
            }
        }

        if (this.input.fireAttack) {
            if (this.mode === 'tutorial') {
                if (this.tutorialPhase === 3 && !this.input.isAutoAim) {
                    this.input.fireAttack = false;
                    import('./sound.js').then(s => s.sound.error());
                    return; 
                }
                if (this.tutorialPhase === 4) {
                    this.input.fireAttack = false;
                    import('./sound.js').then(s => s.sound.error());
                    return; 
                }
            }

            if (!this.localPlayer.isDead && this.localPlayer.attackCooldownTimer <= 0) {
                if (this.localPlayer.ammo >= 1) {
                    this.localPlayer.ammo--; this.localPlayer.reloadTimer = 0; 
                    
                    let dir = this.input.lastAttackDir;
                    if (!this.input.isAutoAim && window.myRole === 'p2') {
                        dir = { x: -dir.x, y: -dir.y };
                    }
                    let aimDist = (this.input.attackJoy.lastDragDist / this.input.attackJoy.radius) * this.localPlayer.config.attack.range;
                    
                    if (this.input.isAutoAim) {
                        const aimData = this.getAutoAimTarget(this.localPlayer);
                        if (aimData) {
                            const safeDist = Math.max(aimData.dist, 0.001);
                            dir = { x: (aimData.target.x - this.localPlayer.x) / safeDist, y: (aimData.target.y - this.localPlayer.y) / safeDist };
                            aimDist = Math.min(aimData.dist, this.localPlayer.config.attack.range);
                        } else {
                            dir = this.localPlayer.lastMoveDir || { x: 1, y: 0 }; 
                            aimDist = this.localPlayer.config.attack.range;
                        }
                    }
                    this.localPlayer.lastAimDist = aimDist;
                    this.fireBullets(this.localPlayer, dir, false, false);
                } else { 
                    this.localPlayer.triggerEmptyAmmo(); 
                }
            }
            this.input.fireAttack = false; 
        }

        if (this.input.fireSkill) {
            if (!this.localPlayer.isDead && this.localPlayer.attackCooldownTimer <= 0) {
                let canFire = false;
                
                if (this.localPlayer.config.id === 'Melodie') {
                    if (this.localPlayer.ultCharge >= 100 && (this.localPlayer.melodieDashes || 0) === 0) {
                        this.localPlayer.melodieDashes = 3;
                        this.localPlayer.ultCharge = 0;
                    }
                    if (this.localPlayer.melodieDashes > 0) {
                        canFire = true;
                        this.localPlayer.melodieDashes--;
                    }
                } else if (this.localPlayer.ultCharge >= 100) {
                    canFire = true;
                    this.localPlayer.ultCharge = 0;
                }

                if (canFire) {
                    let dir = this.input.lastSkillDir;
                    if (!this.input.isUltAutoAim && window.myRole === 'p2') {
                        dir = { x: -dir.x, y: -dir.y };
                    }
                    let aimDist = (this.input.skillJoy.lastDragDist / this.input.skillJoy.radius) * this.localPlayer.config.ultimate.range;
                    
                    if (this.input.isUltAutoAim) {
                        const aimData = this.getAutoAimTarget(this.localPlayer);
                        if (aimData) {
                            const safeDist = Math.max(aimData.dist, 0.001);
                            dir = { x: (aimData.target.x - this.localPlayer.x) / safeDist, y: (aimData.target.y - this.localPlayer.y) / safeDist };
                            aimDist = Math.min(aimData.dist, this.localPlayer.config.ultimate.range);
                        } else {
                            dir = this.localPlayer.lastMoveDir || { x: 1, y: 0 }; 
                            aimDist = this.localPlayer.config.ultimate.range;
                        }
                    }
                    this.localPlayer.lastAimDist = aimDist;
                    this.fireBullets(this.localPlayer, dir, true, false);
                }
            }
            this.input.fireSkill = false; 
        }
        
        this.bullets.forEach(b => {
            if (!b.active) return;
            b.update(deltaTime, this.map);
            
            const checkHit = (target) => {
                if (target.isDead) return false;
                if (target === b.owner) return false; 
                if (target.team && b.owner.team && target.team === b.owner.team) return false;
                if (target.isShadow && target.owner === b.owner) return false;
                
                if (b.pierce) {
                    if (!b.hitCooldowns) b.hitCooldowns = new Map();
                    const lastHit = b.hitCooldowns.get(target) || 0;
                    if (Date.now() - lastHit < 500) return false; 
                } else if (b.hitTargets.has(target)) {
                    return false; 
                }

                if (b.type === 'throw') return false; 

                const dist = Math.hypot(b.x - target.x, b.y - target.y);
                if (b.type === 'melee') {
                    if (dist > b.range) return false;
                    const angleToTarget = Math.atan2(target.y - b.y, target.x - b.x);
                    const bulletAngle = Math.atan2(b.dy, b.dx);
                    let diff = Math.abs(angleToTarget - bulletAngle);
                    if (diff > Math.PI) diff = Math.PI * 2 - diff;
                    return diff <= b.spread / 2; 
                }
                return dist < b.radius + target.radius;
            };

            const allTargets = [this.localPlayer, ...this.dummies.map(d => d.ref)];
            allTargets.forEach(target => {
                if (checkHit(target)) {
                    if (b.type !== 'melee' && !b.pierce) b.active = false;
                    b.hitTargets.add(target); 
                    
                    if (this.isOnline && b.owner === this.localPlayer && target === this.remotePlayer) {
                        target.receiveHit(b.damage, true, this.localPlayer); 
                        const enemyRole = window.myRole === 'p1' ? 'p2' : 'p1';
                        import('./network.js').then(net => net.sendHit(enemyRole, b.damage));
                    } else if (!this.isOnline || target === this.localPlayer || target.isBot || target.isSafe || target.isShadow) {
                        target.receiveHit(b.damage, true, b.owner);
                    }

                    sound.hit();
                    
                    if (b.knockback > 0) target.applyKnockback(b.dx, b.dy, b.knockback);

                    if (target === this.localPlayer) {
                        this.damageOverlayAlpha = 1.0;
                    }

                    if (!b.isEnemy) {
                        if (target.hp <= 0 && !target.isDead) {
                            sound.playBrawlerVoice(b.owner.config.id, 'kill'); 
                        }
                        if (b.lifesteal > 0) {
                            b.owner.hp = Math.min(b.owner.maxHp, b.owner.hp + (b.damage * b.lifesteal));
                            b.owner.lastHealAmount = b.damage * b.lifesteal;
                            sound.heal();
                        }
                        if (b.owner.ultCharge < 100) {
                            let chargeAmount = b.isUlt ? (b.owner.config.ultimate.ultChargePerPellet || 5) : (b.owner.config.attack.ultChargePerPellet || 15);
                            if (this.mode === 'roborumble') chargeAmount *= 0.3;
                            b.owner.ultCharge = Math.min(100, b.owner.ultCharge + chargeAmount);
                        }
                        if (b.owner.config.id === 'Melodie' && !b.isUlt) {
                            if (!b.owner.notes) b.owner.notes = [];
                            if (b.owner.notes.length >= 3) b.owner.notes.shift();
                            b.owner.notes.push({ timer: 8000, angle: 0 });
                        }
                        if (b.isShadowStrike) {
                            b.owner.lastHitBrawler = target.config; 
                            b.owner.shadowHits = (b.owner.shadowHits || 0) + 1;
                            if (b.owner.shadowHits >= 4) {
                                b.owner.shadowStacks = Math.min(3, (b.owner.shadowStacks || 0) + 1);
                                b.owner.shadowHits = 0;
                            }
                        }
                        if (b.pierce) b.hitCooldowns.set(target, Date.now()); 
                        if (b.split && !b.isSplitBullet) {
                            const splitCount = b.owner.upgradeLevel === 4 ? 6 : 2;
                            const baseAngle = Math.atan2(b.dy, b.dx);
                            for (let i = 0; i < splitCount; i++) {
                                let angle = baseAngle;
                                if (splitCount === 2) {
                                    angle += (i === 0 ? Math.PI/2 : -Math.PI/2);
                                } else {
                                    angle += (Math.PI * 2 / splitCount) * i;
                                }
                                const splitDir = { x: Math.cos(angle), y: Math.sin(angle) };
                                const splitStats = { ...b.owner.config.attack, damage: b.owner.config.attack.splitDamage, range: b.owner.config.attack.splitRange, split: false };
                                const splitBullet = new Bullet(b.x, b.y, splitDir, splitStats, b.isEnemy, false);
                                splitBullet.isSplitBullet = true;
                                splitBullet.hitTargets.add(target); 
                                this.bullets.push(splitBullet);
                            }
                        }
                        if (b.createsNote && !b.isEnemy) {
                            if (!b.owner.notes) b.owner.notes = [];
                            if (b.owner.notes.length >= 3) b.owner.notes.shift(); 
                            b.owner.notes.push({ timer: 8000, angle: 0 }); 
                        }
                    }
                }
            });
        });
        
        this.bullets.forEach(b => {
            if (b.type === 'throw' && !b.isAirborne && b.active) {
                this.effects.push({ x: b.x, y: b.y, radius: b.radius, color: b.color, life: 300, maxLife: 300 });
                
                const allTargets = [this.localPlayer, ...this.dummies.map(d=>d.ref)];
                allTargets.forEach(target => {
                    if (target.isDead) return;
                    if (target.team && b.owner.team && target.team === b.owner.team) return; 

                    if (Math.hypot(b.x - target.x, b.y - target.y) <= b.radius + target.radius) {
                        if (this.isOnline && b.owner === this.localPlayer && target === this.remotePlayer) {
                            target.receiveHit(b.damage, true, this.localPlayer); 
                            const enemyRole = window.myRole === 'p1' ? 'p2' : 'p1';
                            import('./network.js').then(net => net.sendHit(enemyRole, b.damage));
                        } else if (!this.isOnline || target === this.localPlayer || target.isBot || target.isSafe || target.isShadow) {
                            target.receiveHit(b.damage, true, b.owner);
                        }

                        if (!b.isEnemy && b.owner.ultCharge < 100) {
                            b.owner.ultCharge = Math.min(100, b.owner.ultCharge + (b.owner.config.attack.ultChargePerPellet || 15));
                        }
                    }
                });
                b.active = false; 
            }
        });

        this.bullets = this.bullets.filter(b => b.active);
        if (this.localPlayer.wallBreakSound) {
            sound.breakWall();
            this.localPlayer.wallBreakSound = false;
        }

        if (this.localPlayer.justLanded) {
            this.localPlayer.justLanded = false;
            
            this.dummies.forEach(d => {
                if (d.ref.isDead || d.ref.team === this.localPlayer.team) return; 
                const dist = Math.hypot(this.localPlayer.x - d.ref.x, this.localPlayer.y - d.ref.y);
                if (dist <= (this.localPlayer.jumpStats.radius || 0)) {
                    d.ref.receiveHit(this.localPlayer.jumpStats.damage, true);
                    if (this.localPlayer.jumpStats.knockback) {
                        const angle = Math.atan2(d.ref.y - this.localPlayer.y, d.ref.x - this.localPlayer.x);
                        d.ref.applyKnockback(Math.cos(angle), Math.sin(angle), this.localPlayer.jumpStats.knockback);
                    }
                }
            });

            if (this.localPlayer.jumpStats.radius > 0) {
                this.effects.push({ x: this.localPlayer.x, y: this.localPlayer.y, radius: this.localPlayer.jumpStats.radius, color: this.localPlayer.jumpStats.color || '#fff', life: 300, maxLife: 300 });
            }

            if (this.localPlayer.config.id === 'Surge' && this.localPlayer.upgradeLevel < 4) {
                this.localPlayer.upgradeLevel++;
                if (this.localPlayer.upgradeLevel === 2) this.localPlayer.speed = 130;
                if (this.localPlayer.upgradeLevel === 3) this.localPlayer.config.attack.range = 500; 
                if (this.localPlayer.upgradeLevel === 4) this.localPlayer.config.attack.splitCount = 6;
                import('./sound.js').then(s => s.sound.heal()); 
            }

            if (this.localPlayer.jumpStats.speedBuff) {
                this.localPlayer.speedMultiplier = this.localPlayer.jumpStats.speedBuff;
                this.localPlayer.speedBuffTimer = this.localPlayer.jumpStats.speedBuffDuration;
            }
        }

        const allPlayers = [this.localPlayer, ...this.dummies.map(d=>d.ref)];
        allPlayers.forEach(player => {
            if (player.notes && player.notes.length > 0 && !player.isDead) {
                const noteRadius = 60; 
                player.notes.forEach(note => {
                    const nx = player.x + Math.cos(note.angle) * noteRadius;
                    const ny = player.y + Math.sin(note.angle) * noteRadius;
                    
                    allPlayers.forEach(target => {
                        if (target.isDead || player === target || player.team === target.team) return; 
                        
                        const dist = Math.hypot(nx - target.x, ny - target.y);
                        if (dist < 30 + target.radius) { 
                            if (!note.hitCooldowns) note.hitCooldowns = new Map();
                            const lastHit = note.hitCooldowns.get(target) || 0;
                            if (Date.now() - lastHit > 500) { 
                                target.receiveHit(1840, !player.isRemote); // 음표 데미지 2배 상향
                                note.hitCooldowns.set(target, Date.now());
                                if (player === this.localPlayer && player.ultCharge < 100) {
                                    player.ultCharge = Math.min(100, player.ultCharge + 20.7);
                                }
                            }
                        }
                    });
                });
            }
        });

        if (this.mode === 'roborumble') {
            const safe = this.dummies.find(d => d.type === 'safe');
            const phase = Math.floor(this.roborumbleTime / 90000);
            let phaseStr = "일반"; let pColor = "#fff";
            if (phase === 1) { phaseStr = "분노한"; pColor = "#e67e22"; }
            else if (phase === 2) { phaseStr = "격분한"; pColor = "#e74c3c"; }
            else if (phase >= 3) { phaseStr = "크레이지"; pColor = "#8e44ad"; }

            document.getElementById('blue-score').innerHTML = `🌊 웨이브: ${this.roboWaveCount}<br><span style="font-size:20px; color:${pColor};">${phaseStr} 적들까지: ${90 - (Math.floor(this.roborumbleTime/1000)%90)}초</span>`;
            document.getElementById('red-score').innerText = `🏦 금고: ${safe ? Math.ceil(safe.ref.hp) : 0}`;
            document.getElementById('mode-status').innerText = `다음 적: ${Math.ceil(this.roboWaveTimer/1000)}초`;
        } else if (this.mode === 'duels') {
            document.getElementById('blue-score').innerText = '';
            document.getElementById('red-score').innerText = '';
            document.getElementById('mode-status').innerText = '⚔️ 듀얼';
        } else {
            document.getElementById('blue-score').innerText = '';
            document.getElementById('red-score').innerText = '';
            document.getElementById('mode-status').innerText = '';
        }

        const localPop = this.localPlayer.checkDamagePop(deltaTime);
        if (localPop > 0) this.damageTexts.push(new DamageText(this.localPlayer.x, this.localPlayer.y, localPop, false));
        this.dummies.forEach(d => {
            const pop = d.ref.checkDamagePop(deltaTime);
            if (pop > 0) this.damageTexts.push(new DamageText(d.ref.x, d.ref.y, pop, false));
        });

        if (this.localPlayer.lastHealAmount > 0) {
            this.damageTexts.push(new DamageText(this.localPlayer.x, this.localPlayer.y, this.localPlayer.lastHealAmount, true));
            this.localPlayer.lastHealAmount = 0;
        }

        this.damageTexts.forEach(t => t.update(deltaTime));
        this.damageTexts = this.damageTexts.filter(t => t.life > 0);

        this.effects.forEach(e => e.life -= deltaTime);
        this.effects = this.effects.filter(e => e.life > 0);
    }
    
    draw() {
        this.ctx.fillStyle = '#1a1a2e'; 
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.camera.apply(this.ctx);
        
        this.map.drawFloor(this.ctx);
        
        if (this.mode === 'duels' && this.gasRadius < 2500) {
            this.ctx.save();
            const cx = (this.map.cols * this.map.tileSize) / 2;
            const cy = (this.map.rows * this.map.tileSize) / 2;
            this.ctx.fillStyle = 'rgba(46, 204, 113, 0.4)'; 
            this.ctx.beginPath(); this.ctx.rect(-2000, -2000, 8000, 8000); 
            this.ctx.arc(cx, cy, this.gasRadius, 0, Math.PI * 2, true); this.ctx.fill();
            this.ctx.strokeStyle = 'rgba(46, 204, 113, 0.8)'; this.ctx.lineWidth = 15;
            this.ctx.beginPath(); this.ctx.arc(cx, cy, this.gasRadius, 0, Math.PI * 2); this.ctx.stroke();
            this.ctx.restore();
        }

        this.effects.forEach(e => {
            const progress = 1 - (e.life / e.maxLife); 
            this.ctx.save(); this.ctx.globalAlpha = 1 - progress; 
            this.ctx.beginPath(); this.ctx.arc(e.x, e.y, e.radius * progress, 0, Math.PI * 2);
            this.ctx.strokeStyle = e.color; this.ctx.lineWidth = 6; this.ctx.stroke();
            this.ctx.fillStyle = e.color; this.ctx.globalAlpha = (1 - progress) * 0.3; this.ctx.fill();
            this.ctx.restore();
        });

        let renderList = [];
        this.map.walls.forEach(w => { if (w.active) renderList.push(w); });
        renderList.push(this.localPlayer);
        
        this.dummies.forEach(d => { 
            if (!d.ref.isDead) {
                const dist = Math.hypot(d.ref.x - this.localPlayer.x, d.ref.y - this.localPlayer.y);
                const enemyInBush = this.map.checkInBush(d.ref.x, d.ref.y);
                if (!enemyInBush || d.ref.revealTimer > 0 || dist <= 150 || this.localPlayer.isDead) {
                    renderList.push(d.ref);
                }
            }
        });
        
        this.bullets.forEach(b => renderList.push(b));

        renderList.sort((a, b) => window.myRole === 'p2' ? b.y - a.y : a.y - b.y);
        renderList.forEach(obj => obj.draw(this.ctx));

        this.map.drawBushOverlays(this.ctx, this.localPlayer); 

        if (!this.localPlayer.isDead && (this.input.attackJoy.isDragging || this.input.skillJoy.isDragging)) {
            const isSkill = this.input.skillJoy.isDragging;
            const activeJoy = isSkill ? this.input.skillJoy : this.input.attackJoy;
            
            if (activeJoy.dragDist >= 15) { 
                const stats = isSkill ? this.localPlayer.config.ultimate : this.localPlayer.config.attack;
                const hasAmmo = isSkill ? (this.localPlayer.ultCharge >= 100) : (this.localPlayer.ammo >= 1);
                let dir = activeJoy.aimDir;
                if (window.myRole === 'p2') dir = { x: -dir.x, y: -dir.y };
                const angle = Math.atan2(dir.y, dir.x);
                
                const dragRatio = Math.min(1, activeJoy.dragDist / activeJoy.radius);
                const aimDist = (stats.type === 'throw' || stats.type === 'jump' || stats.type === 'shadow_ping' || stats.type === 'binary') ? stats.range * dragRatio : stats.range;
                
                this.ctx.save(); 
                this.ctx.globalAlpha = 0.5; 
                this.ctx.fillStyle = hasAmmo ? '#ecf0f1' : '#e74c3c';
                this.ctx.strokeStyle = hasAmmo ? '#bdc3c7' : '#c0392b';
                this.ctx.lineWidth = 3;
                
                this.ctx.beginPath();
                
                if (stats.type === 'throw' || stats.type === 'jump' || stats.type === 'shadow_ping') {
                    const targetX = this.localPlayer.x + dir.x * aimDist;
                    const targetY = this.localPlayer.y + dir.y * aimDist;
                    this.ctx.arc(targetX, targetY, stats.radius || 40, 0, Math.PI * 2);
                    this.ctx.fill(); this.ctx.stroke();
                    this.ctx.beginPath();
                    this.ctx.moveTo(this.localPlayer.x, this.localPlayer.y);
                    this.ctx.lineTo(targetX, targetY);
                    this.ctx.setLineDash([10, 10]);
                    this.ctx.stroke();
                } 
                else if (stats.type === 'binary') {
                    const targetX = this.localPlayer.x + dir.x * aimDist;
                    const targetY = this.localPlayer.y + dir.y * aimDist;
                    this.ctx.arc(targetX, targetY, stats.radius || 40, 0, Math.PI * 2);
                    this.ctx.fill(); this.ctx.stroke();
                    this.ctx.beginPath();
                    this.ctx.lineWidth = 24;
                    this.ctx.moveTo(this.localPlayer.x, this.localPlayer.y);
                    this.ctx.lineTo(this.localPlayer.x + dir.x * stats.range, this.localPlayer.y + dir.y * stats.range);
                    this.ctx.stroke();
                } 
                else if (stats.type === 'shotgun' || stats.type === 'melee') {
                    this.ctx.moveTo(this.localPlayer.x, this.localPlayer.y);
                    this.ctx.arc(this.localPlayer.x, this.localPlayer.y, stats.range, angle - stats.spread/2, angle + stats.spread/2);
                    this.ctx.closePath();
                    this.ctx.fill();
                    this.ctx.globalAlpha = 0.8;
                    this.ctx.stroke(); 
                } 
                else {
                    this.ctx.lineCap = 'round';
                    this.ctx.lineWidth = stats.type === 'dash' ? 45 : 24;
                    this.ctx.moveTo(this.localPlayer.x, this.localPlayer.y);
                    this.ctx.lineTo(this.localPlayer.x + dir.x * stats.range, this.localPlayer.y + dir.y * stats.range);
                    this.ctx.stroke();
                }
                this.ctx.restore(); 
            }
        }

        this.damageTexts.forEach(t => t.draw(this.ctx));
        this.camera.reset(this.ctx);

        if (this.mode === 'duels' && !this.introTimer) {
            const drawDeckUI = (deck, currentIndex, isEnemy) => {
                const startX = isEnemy ? 20 : this.canvas.width - (3 * 60) - 20;
                const startY = 20;
                
                deck.forEach((brawler, i) => {
                    const bx = startX + (i * 60);
                    this.ctx.save();
                    
                    if (i < currentIndex) {
                        this.ctx.globalAlpha = 0.3;
                        this.ctx.filter = 'grayscale(100%)';
                    } else if (i > currentIndex) {
                        this.ctx.globalAlpha = 0.6;
                        this.ctx.filter = 'brightness(50%)';
                    }
                    
                    this.ctx.fillStyle = i === currentIndex ? (isEnemy ? '#e74c3c' : '#3498db') : '#34495e';
                    this.ctx.fillRect(bx, startY, 50, 50);
                    this.ctx.strokeStyle = '#000'; this.ctx.lineWidth = 3;
                    this.ctx.strokeRect(bx, startY, 50, 50);
                    
                    this.ctx.fillStyle = '#fff';
                    this.ctx.textAlign = 'center'; this.ctx.textBaseline = 'middle';
                    if (brawler.emoji.startsWith('http')) {
                        this.ctx.font = "bold 20px Arial";
                        this.ctx.fillText("B", bx + 25, startY + 25);
                    } else {
                        this.ctx.font = "bold 30px Arial";
                        this.ctx.fillText(brawler.emoji, bx + 25, startY + 25);
                    }
                    
                    if (i < currentIndex) {
                        this.ctx.strokeStyle = 'red'; this.ctx.lineWidth = 4;
                        this.ctx.beginPath(); this.ctx.moveTo(bx, startY); this.ctx.lineTo(bx+50, startY+50); this.ctx.stroke();
                        this.ctx.beginPath(); this.ctx.moveTo(bx+50, startY); this.ctx.lineTo(bx, startY+50); this.ctx.stroke();
                    }
                    this.ctx.restore();
                });
            };

            drawDeckUI(this.oppDuelDeck, this.oppDuelIndex, true); 
            drawDeckUI(this.myDuelDeck, this.currentDuelIndex, false); 
            
            if (this.isRoundResetting) {
                this.ctx.fillStyle = 'rgba(0,0,0,0.6)'; this.ctx.fillRect(0,0,this.canvas.width, this.canvas.height);
                this.ctx.fillStyle = '#f1c40f'; this.ctx.font = "bold 80px 'Black Han Sans'";
                this.ctx.textAlign = 'center';
                this.ctx.fillText("다음 라운드 준비...", this.canvas.width/2, this.canvas.height/2);
            }
        }

        if (this.damageOverlayAlpha > 0) {
            const grad = this.ctx.createRadialGradient(
                this.canvas.width/2, this.canvas.height/2, this.canvas.height * 0.4,
                this.canvas.width/2, this.canvas.height/2, this.canvas.height
            );
            grad.addColorStop(0, 'rgba(255, 0, 0, 0)');
            grad.addColorStop(1, `rgba(255, 0, 0, ${this.damageOverlayAlpha * 0.75})`);
            this.ctx.fillStyle = grad;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        }

        if (this.fadeAlpha > 0) {
            this.ctx.save();
            this.ctx.setTransform(1, 0, 0, 1, 0, 0);
            this.ctx.fillStyle = `rgba(0, 0, 0, ${this.fadeAlpha})`;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            this.ctx.restore();
        }

        if (this.localPlayer.isDead || this.isGameOver) {
            this.ctx.save();
            this.ctx.setTransform(1, 0, 0, 1, 0, 0); 
            this.ctx.fillStyle = 'rgba(200, 0, 0, 0.4)'; 
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            
            this.ctx.fillStyle = '#fff';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            
            if (this.mode === 'duels' || this.isGameOver) {
                this.ctx.font = "bold 100px 'Black Han Sans'";
                this.ctx.fillText("DEFEATED", this.canvas.width/2, this.canvas.height/2);
                
                if (this.mode === 'roborumble') {
                    this.ctx.font = "bold 40px 'Black Han Sans'";
                    this.ctx.fillStyle = '#f1c40f';
                    const minutes = Math.floor(this.roborumbleTime / 60000);
                    const seconds = Math.floor((this.roborumbleTime % 60000) / 1000);
                    this.ctx.fillText(`버틴 시간: ${minutes}분 ${seconds}초 (Wave ${this.roboWaveCount})`, this.canvas.width/2, this.canvas.height/2 + 80);
                }
            } else {
                this.ctx.font = "bold 60px 'Black Han Sans'";
                this.ctx.fillText(`부활 대기 중... ${Math.ceil(this.localPlayer.respawnTimer/1000)}`, this.canvas.width/2, this.canvas.height/2);
            }
            this.ctx.restore();
        }

        if (this.introTimer > 0) {
            this.ctx.save();
            this.ctx.setTransform(1, 0, 0, 1, 0, 0);
            
            const cx = this.canvas.width / 2;
            const cy = this.canvas.height / 2;
            
            if (this.introTimer > 1500 && this.introPhase === 0) {
                import('./sound.js').then(s => s.sound.playRaw('announcer_brawl'));
                this.introPhase = 1;
                this.camera.lerpFactor = 5.0; 
            } else if (this.introTimer <= 1500 && this.introPhase === 1) {
                import('./sound.js').then(s => s.sound.playRaw('sfx_battle_start'));
                this.introPhase = 2;
            }

            if (this.introTimer > 1500) {
                this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'; 
                this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
                this.ctx.filter = 'grayscale(100%)';
                
                this.ctx.textAlign = 'center'; this.ctx.textBaseline = 'middle';
                
                if (this.isOnline && this.introTimer > 2500) {
                    this.ctx.fillStyle = '#fff'; this.ctx.font = "bold 50px 'Black Han Sans'";
                    this.ctx.fillText("전투를 준비하세요!", cx, cy - 150);

                    this.ctx.fillStyle = '#3498db'; this.ctx.fillRect(cx - 350, cy - 60, 250, 120);
                    this.ctx.fillStyle = '#fff'; this.ctx.font = "bold 30px 'Black Han Sans'";
                    this.ctx.fillText(this.localPlayer.config.name, cx - 225, cy);

                    this.ctx.fillStyle = '#e74c3c'; this.ctx.fillRect(cx + 100, cy - 60, 250, 120);
                    this.ctx.fillStyle = '#fff';
                    if (this.remotePlayer) this.ctx.fillText(this.remotePlayer.config.name, cx + 225, cy);

                    this.ctx.font = "italic bold 70px 'Black Han Sans'";
                    this.ctx.fillText("VS", cx, cy);
                } else {
                    this.ctx.fillStyle = '#f1c40f'; this.ctx.font = "bold 60px 'Black Han Sans'";
                    this.ctx.fillText("LET'S", cx, cy);
                }
            } 
            else {
                this.ctx.filter = 'none'; 
                this.ctx.textAlign = 'center'; this.ctx.textBaseline = 'middle';
                
                const scale = Math.min(1.5, 1 + (1500 - this.introTimer)/500);
                this.ctx.translate(cx, cy);
                this.ctx.scale(scale, scale);
                
                this.ctx.fillStyle = '#e74c3c'; 
                this.ctx.strokeStyle = '#000';
                this.ctx.lineWidth = 10;
                this.ctx.font = "italic bold 120px 'Black Han Sans'";
                this.ctx.strokeText("BRAWL!", 0, 0);
                this.ctx.fillText("BRAWL!", 0, 0);
            }
            this.ctx.restore();
        }

        if (this.input.showMoveJoy && this.input.moveJoy.isDragging) this.input.moveJoy.draw(this.ctx); 
        if (this.input.showAttackJoy) this.input.attackJoy.draw(this.ctx);
        if (this.input.showSkillJoy) this.input.skillJoy.draw(this.ctx);
    }

    showDuelResultScreen() {
        setTimeout(() => {
            document.getElementById('gameCanvas').style.display = 'none';
            document.getElementById('ingame-ui').classList.add('hidden');
            
            const vicScreen = document.getElementById('victory-screen');
            vicScreen.classList.remove('hidden');
            
            const title = document.getElementById('victory-title');
            title.innerText = this.isVictory ? "VICTORY!" : "DEFEATED...";
            title.style.color = this.isVictory ? "#f1c40f" : "#e74c3c";
            
            const myAlive = 3 - this.currentDuelIndex;
            const oppAlive = 3 - this.oppDuelIndex;
            
            const deckContainer = document.getElementById('victory-deck');
            deckContainer.innerHTML = `
                <div style="background: rgba(0,0,0,0.5); padding: 30px; border-radius: 20px; border: 4px solid #000; text-align: center; color: white;">
                    <h2 style="font-size: 40px; margin-bottom: 20px;">전투 결과</h2>
                    <p style="font-size: 30px; color: #3498db;">나의 생존 브롤러: ${myAlive}명</p>
                    <p style="font-size: 30px; color: #e74c3c;">적의 생존 브롤러: ${oppAlive}명</p>
                    <hr style="margin: 20px 0; border: 2px solid #fff;">
                    <p style="font-size: 25px;">내가 입힌 총 피해량: ${Math.floor(this.localPlayer.totalDamageDealt)}</p>
                </div>
            `;

            document.getElementById('victory-proceed-btn').onclick = () => {
                vicScreen.classList.add('hidden');
                document.getElementById('lobby-screen').classList.remove('hidden');
                import('./sound.js').then(s => s.sound.playBGM('lobby'));
                window.isGameRunning = false;
            };
        }, 1500); 
    }
}