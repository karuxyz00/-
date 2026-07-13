export class Player {
    constructor(x, y, brawlerConfig, isRemote = false) {
        this.x = x; this.y = y;
        this.startX = x; this.startY = y; 
        this.targetX = x; this.targetY = y;
        this.radius = 20;
        this.isRemote = isRemote;
        
        this.isDead = false;
        this.respawnTimer = 0;
        this.invincibleTimer = 0; // 🔥 부활 무적 타이머
        
        this.ultCharge = 0; 
        this.accumDamage = 0;
        this.damageTimer = 0;
        this.totalDamageDealt = 0; // 🔥 내가 입힌 총 피해량 (결과창용)
        
        this.combatTimer = 0; 
        this.healTickTimer = 0; 
        this.lastHealAmount = 0; 
        
        this.isStealth = false; 
        this.revealTimer = 0; 

        this.upgradeLevel = 1;
        this.isJumping = false;
        this.jumpTimer = 0;
        this.jumpStats = null;
        
        this.speedBuffTimer = 0;
        this.speedMultiplier = 1.0;

        this.hitFlashTimer = 0;
        this.ammoShakeTimer = 0;
        this.dashTimer = 0;
        this.dashDir = { x: 0, y: 0 };
        this.kbX = 0; this.kbY = 0; this.kbTimer = 0;
        this.alpha = 1.0; 

        this.changeBrawler(brawlerConfig);
    }

    changeBrawler(newConfig) {
        this.config = newConfig;
        this.cachedImg = null; // 🔥 외형(이미지) 캐시 초기화! (쉘리로 고정되는 버그 완벽 해결)
        this.speed = newConfig.speed;
        this.maxHp = newConfig.maxHp;
        this.hp = this.maxHp;
        this.maxAmmo = newConfig.ammo;
        this.ammo = this.maxAmmo;
        this.reloadTimer = 0;
        this.ultCharge = 0; 
        this.isDead = false;
        this.attackCooldownTimer = 0;
    }

    triggerEmptyAmmo() { this.ammoShakeTimer = 200; }

    receiveHit(amount, isLocal, attacker = null) {
        // 🔥 무적 타이머(2초)가 남아있거나, 점프 중이거나, 죽어있으면 데미지 완전 무시!
        if (this.isDead || this.isJumping || this.invincibleTimer > 0) return;
        
        this.accumDamage += amount;
        this.damageTimer = 0;
        this.combatTimer = 0; 
        this.healTickTimer = 0;
        this.hitFlashTimer = 150; 
        
        // 🔥 공격자가 나(localPlayer)라면 총 누적 데미지에 추가!
        if (attacker && attacker === window.currentGame?.localPlayer) {
            attacker.totalDamageDealt += amount;
        }
        
        if (isLocal) {
            this.hp = Math.max(0, this.hp - amount);
            if (this.hp === 0 && !this.isDead) { // 0이 되는 순간 딱 한 번만 실행
                this.isDead = true;
                this.respawnTimer = 3000; // 🔥 즉시 부활 버그 해결! (3초 대기 복구)
                
                // 🔥 사망 즉시 검은 연기로 펑! 터지며 사라짐 (시체 안 남음)
                if (window.currentGame) {
                    window.currentGame.effects.push({ x: this.x, y: this.y, radius: 50, color: '#2c3e50', life: 600, maxLife: 600 });
                }
                
                if (this.gems > 0 && window.currentGame && window.currentGame.mode === 'gemgrab') {
                    for(let i=0; i<this.gems; i++) window.currentGame.gems.push({ x: this.x + Math.random()*60-30, y: this.y + Math.random()*60-30, vy: -200 });
                    this.gems = 0;
                }
                if (window.currentGame && window.currentGame.ball && window.currentGame.ball.owner === this) {
                    window.currentGame.ball.owner = null;
                }
                
                if (!this.isRemote && !this.isBot) {
                    import('./sound.js').then(s => {
                        if(s.sound.playBrawlerVoice) s.sound.playBrawlerVoice(this.config.id, 'die');
                    });
                }
            } else if (this.hp > 0) {
                if (!this.isRemote && !this.isBot) {
                    import('./sound.js').then(s => {
                        if(s.sound.playBrawlerVoice) s.sound.playBrawlerVoice(this.config.id, 'hurt');
                    });
                }
            }
        }
    }

    triggerAttack() {
        this.combatTimer = 0;
        this.healTickTimer = 0;
        this.revealTimer = 1300; 
    }
    
    applyKnockback(dx, dy, power) {
        this.kbX = dx * power; this.kbY = dy * power;
        this.kbTimer = 150; 
        this.dashTimer = 0; 
    }

    checkDamagePop(deltaTime) {
        if (this.accumDamage > 0) {
            this.damageTimer += deltaTime;
            if (this.damageTimer >= 200) {
                const pop = this.accumDamage;
                this.accumDamage = 0;
                return pop;
            }
        }
        return 0;
    }

    update(deltaTime, input, map) {
        if (this.isDead) {
            this.respawnTimer -= deltaTime;
            if (this.respawnTimer <= 0) {
                this.isDead = false; this.hp = this.maxHp; this.ammo = this.maxAmmo;
                this.invincibleTimer = 2000; // 🔥 부활 시 2초 무적 부여!
                this.x = this.startX; this.y = this.startY;
                if (this.config.id === 'Surge') {
                    this.upgradeLevel = 1;
                    this.speed = this.config.speed;
                    this.config.attack.range = 350;
                    this.config.attack.splitCount = 2;
                }
            }
            return;
        }

        if (this.attackCooldownTimer > 0) this.attackCooldownTimer -= deltaTime;
        if (this.hitFlashTimer > 0) this.hitFlashTimer -= deltaTime;
        if (this.ammoShakeTimer > 0) this.ammoShakeTimer -= deltaTime;
        if (this.revealTimer > 0) this.revealTimer -= deltaTime;
        if (this.invincibleTimer > 0) this.invincibleTimer -= deltaTime; // 무적 쿨타임 감소

        if (this.config.autoChargePerSec && this.ultCharge < 100 && !this.isDead) {
            this.ultCharge = Math.min(100, this.ultCharge + this.config.autoChargePerSec * (deltaTime / 1000));
        }

        if (this.speedBuffTimer > 0) {
            this.speedBuffTimer -= deltaTime;
            if (this.speedBuffTimer <= 0) {
                this.speedMultiplier = 1.0; 
            }
        }

        if (this.notes && this.notes.length > 0) {
            let speedBonus = 0;
            this.noteBaseAngle = (this.noteBaseAngle || 0) + (Math.PI * 2.5) * (deltaTime / 1000);
            
            for (let i = this.notes.length - 1; i >= 0; i--) {
                let note = this.notes[i];
                note.timer -= deltaTime;
                if (note.timer <= 0) {
                    this.notes.splice(i, 1);
                } else {
                    speedBonus += 0.06; 
                    note.angle = this.noteBaseAngle + (i * (Math.PI * 2) / this.notes.length);
                }
            }
            if (this.config.id === 'Melodie') {
                this.speedMultiplier = 1.0 + speedBonus;
            }
        }

        if (this.ultCharge >= 100 && (this.prevUltCharge || 0) < 100) {
            if (!this.isRemote) import('./sound.js').then(s => s.sound.ultCharge());
        }
        this.prevUltCharge = this.ultCharge;

        if (!this.isDead && !this.isRemote) {
            if (this.hp / this.maxHp <= 0.3 && this.healTickTimer === 0) {
                import('./sound.js').then(s => s.sound.lowHp());
            }
        }

        this.combatTimer += deltaTime;

        if (this.combatTimer > 3000 && this.hp < this.maxHp) {
            this.healTickTimer += deltaTime;
            if (this.healTickTimer >= 1000) {
                // 🔥 힐량도 소수점 완벽 제거
                let healAmount = Math.round(this.maxHp * 0.13);
                if (this.hp + healAmount > this.maxHp) healAmount = Math.round(this.maxHp - this.hp);
                
                this.hp = Math.round(this.hp + healAmount); 
                this.lastHealAmount = healAmount; 
                this.healTickTimer = 0;
                if (!this.isRemote) import('./sound.js').then(s => s.sound.heal());
            }
        }

        const inBush = map && map.checkInBush(this.x, this.y);
        this.isStealth = inBush && (this.revealTimer <= 0);
        this.alpha = this.isStealth ? 0.5 : 1.0;

        if (this.isJumping) {
            this.jumpTimer -= deltaTime;
            const progress = Math.min(1, 1 - (this.jumpTimer / this.jumpStats.jumpTime));
            this.x = this.jumpStartX + (this.jumpTargetX - this.jumpStartX) * progress;
            this.y = this.jumpStartY + (this.jumpTargetY - this.jumpStartY) * progress;
            
            if (this.isRemote) {
                this.targetX = this.x;
                this.targetY = this.y;
            }
            
            if (this.jumpTimer <= 0) {
                this.isJumping = false;
                if (map && map.checkCollision(this.x, this.y, this.radius)) {
                    let found = false;
                    for (let r = 10; r < 300; r += 10) {
                        for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 4) {
                            let nx = this.x + Math.cos(angle) * r;
                            let ny = this.y + Math.sin(angle) * r;
                            if (!map.checkCollision(nx, ny, this.radius)) {
                                this.x = nx; this.y = ny;
                                found = true; break;
                            }
                        }
                        if (found) break;
                    }
                }
                this.justLanded = true; 
            }
            
            if (this.ammo < this.maxAmmo) {
                this.reloadTimer += deltaTime / 1000;
                if (this.reloadTimer >= this.config.reloadTime) {
                    this.ammo++; this.reloadTimer = 0;
                }
            }
            return; 
        }

        if (this.kbTimer > 0) {
            this.kbTimer -= deltaTime;
            const nextX = this.x + this.kbX * (deltaTime / 1000);
            const nextY = this.y + this.kbY * (deltaTime / 1000);
            if (map && !map.checkCollision(nextX, this.y, this.radius)) {
                this.x = nextX;
                if (this.isRemote) this.targetX = nextX; 
            }
            if (map && !map.checkCollision(this.x, nextY, this.radius)) {
                this.y = nextY;
                if (this.isRemote) this.targetY = nextY; 
            }
            return; 
        }

        if (this.dashTimer > 0) {
            const speed = this.dashSpeed || 1400; 
            const nextX = this.x + this.dashDir.x * speed * (deltaTime / 1000);
            const nextY = this.y + this.dashDir.y * speed * (deltaTime / 1000);
            
            let hitWall = false;
            if (map && !map.checkCollision(nextX, this.y, this.radius)) {
                this.x = nextX;
                if (this.isRemote) this.targetX = nextX;
            } else hitWall = true;

            if (map && !map.checkCollision(this.x, nextY, this.radius)) {
                this.y = nextY;
                if (this.isRemote) this.targetY = nextY;
            } else hitWall = true;

            if (hitWall) this.dashTimer = 0; 
            else this.dashTimer -= deltaTime;
            return;
        }

        if (this.ammo < this.maxAmmo) {
            this.reloadTimer += deltaTime / 1000;
            if (this.reloadTimer >= this.config.reloadTime) {
                this.ammo++; 
                this.reloadTimer = 0;
                if (!this.isRemote) { 
                    import('./sound.js').then(s => s.sound.playBrawlerSFX(this.config.id, 'reload'));
                }
            }
        }

        if (this.isRemote) {
            const dt = deltaTime / 1000;
            this.x += (this.targetX - this.x) * 15.0 * dt;
            this.y += (this.targetY - this.y) * 15.0 * dt;
            return;
        }

        let moveX = 0; let moveY = 0;
        if (input.keys['KeyW']) moveY -= 1;
        if (input.keys['KeyS']) moveY += 1;
        if (input.keys['KeyA']) moveX -= 1;
        if (input.keys['KeyD']) moveX += 1;
        
        if (input.moveJoy && input.moveJoy.isDragging) {
            moveX = input.moveJoy.aimDir.x;
            moveY = input.moveJoy.aimDir.y;
        }

        // 🔥 2.5D 보정: 키보드(WASD)든 조이스틱이든 내가 P2라면 최종 이동 방향을 무조건 180도 반전!
        if (window.myRole === 'p2') { 
            moveX = -moveX; 
            moveY = -moveY; 
        }

        if (moveX !== 0 || moveY !== 0) {
            const length = Math.hypot(moveX, moveY);
            if (length > 0.001) {
                moveX /= length; moveY /= length;
                this.lastMoveDir = { x: moveX, y: moveY }; 
            }
        }

        const currentSpeed = this.speed * this.speedMultiplier;
        const nextX = this.x + moveX * currentSpeed * (deltaTime / 1000);
        const nextY = this.y + moveY * currentSpeed * (deltaTime / 1000);

        if (map) {
            if (!map.checkCollision(nextX, this.y, this.radius)) this.x = nextX;
            if (!map.checkCollision(this.x, nextY, this.radius)) this.y = nextY;
        } else {
            this.x = nextX; 
            this.y = nextY;
        }
    }

    draw(ctx) {
        if (this.isDead) return; 

        const isEnemy = this.team === 'red';
        const isSafe = this.config.id === 'RoboSafe'; // 🔥 금고 여부 확인

        let jumpHeight = 0;
        if (this.isJumping) {
            if (!this.jumpStats) this.isJumping = false; // 네트워크 지연 방어
            else {
                const progress = 1 - (this.jumpTimer / this.jumpStats.jumpTime);
                jumpHeight = Math.sin(progress * Math.PI) * 150; 
            }
        }

        // 1. 바닥 그림자 (금고는 그림자 생략)
        if (!isSafe) {
            ctx.save();
            ctx.translate(this.x, this.y);
            if (window.myRole === 'p2') ctx.rotate(Math.PI);
            ctx.globalAlpha = this.alpha * 0.4;
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.ellipse(0, this.radius * 0.6, this.radius * 1.2, this.radius * 0.6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // 2. 캐릭터 전체
        ctx.save();
        ctx.translate(this.x, this.y - jumpHeight);
        if (window.myRole === 'p2') ctx.rotate(Math.PI);

        // 부활 무적 오라
        if (this.invincibleTimer > 0) {
            ctx.globalAlpha = 0.5 + Math.sin(Date.now() / 100) * 0.3; 
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(0, 0, this.radius + 15, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#f1c40f'; ctx.lineWidth = 3; ctx.stroke();
            ctx.globalAlpha = 1.0;
        }

        // 궁극기 오라 (적군/아군 모두 보이게 수정!)
        ctx.globalAlpha = this.alpha;
        ctx.lineWidth = 4;
        if (this.ultCharge >= 100) {
            ctx.save(); ctx.rotate(Date.now() / 200);
            ctx.strokeStyle = '#f1c40f'; ctx.setLineDash([15, 10]);
            ctx.beginPath(); ctx.arc(0, 0, this.radius + 8, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
        } else {
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
            ctx.beginPath(); ctx.arc(0, 0, this.radius + 8, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#f1c40f';
            ctx.beginPath(); ctx.arc(0, 0, this.radius + 8, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * (this.ultCharge / 100))); ctx.stroke();
        }

        let moveDirX = this.x - (this.lastX || this.x);
        let moveDirY = this.y - (this.lastY || this.y);
        this.lastX = this.x; this.lastY = this.y;
        const isMoving = Math.abs(moveDirX) > 0.1 || Math.abs(moveDirY) > 0.1;
        
        this.walkAnimTime = (this.walkAnimTime || 0) + (isMoving ? 16 : 0);
        const wobbleAngle = isMoving ? Math.sin(this.walkAnimTime / 60) * 0.25 : 0; 
        const bobHeight = isMoving ? Math.abs(Math.sin(this.walkAnimTime / 60)) * 4 : 0;

        // 몸통
        const isSafe = this.config.id === 'RoboSafe';
        const headSize = isSafe ? this.radius * 4 : this.radius * 2.5; 
        const headY = isSafe ? -30 : -20 - bobHeight; 
        const emoji = (this.config && this.config.emoji) ? this.config.emoji : '🤖';

        if (!isSafe) {
            // 일반 브롤러 몸통
            ctx.save();
            ctx.rotate(wobbleAngle);
            let baseColor = this.phaseColor || (this.config && this.config.uiColor ? this.config.uiColor : (isEnemy ? '#e74c3c' : '#3498db'));
            ctx.fillStyle = this.hitFlashTimer > 0 ? '#ffffff' : baseColor;
            ctx.fillRect(-12, -5, 24, 20); 
            ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.strokeRect(-12, -5, 24, 20);
            ctx.restore();
        }

        if (this.config.id === 'Surge') {
            ctx.fillStyle = '#f1c40f'; ctx.font = "bold 16px 'Black Han Sans'";
            ctx.fillText(`Lv.${this.upgradeLevel}`, 0, headY - headSize/2 - 10);
        }

        if (emoji.startsWith('http')) {
            if (!this.cachedImg) { this.cachedImg = new Image(); this.cachedImg.src = emoji; }
            if (this.cachedImg.complete) {
                ctx.save();
                if (this.hitFlashTimer > 0) ctx.globalAlpha = 0.5;
                const imgSize = headSize * 1.8; 
                ctx.drawImage(this.cachedImg, -imgSize/2, headY - imgSize/1.7, imgSize, imgSize);
                ctx.restore();
            }
        } else {
            ctx.fillStyle = this.hitFlashTimer > 0 ? '#ffcccc' : '#f5cd79'; 
            ctx.beginPath(); ctx.arc(0, headY, headSize / 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#111'; ctx.font = `bold ${headSize * 0.6}px 'Black Han Sans', sans-serif`;
            ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(emoji, 0, headY + 2);
        }

        // ==========================================
        // 📊 UI 요소 (원점이 이미 플레이어이므로 좌표 0 사용)
        // ==========================================
        ctx.globalAlpha = 1.0; 
        let uiOffsetX = 0; let ammoColor = '#f39c12';
        if (this.ammoShakeTimer > 0 && !this.isRemote) { uiOffsetX = Math.sin(this.ammoShakeTimer / 10) * 6; ammoColor = '#e74c3c'; }

        const barWidth = 64;
        const hpBarY = isSafe ? -110 : -90; // 🔥 체력바 위치 대폭 상향!
        
        ctx.fillStyle = '#000000'; ctx.fillRect(-barWidth/2 + uiOffsetX - 2, hpBarY - 2, barWidth + 4, 18);
        ctx.fillStyle = 'rgba(44, 62, 80, 1.0)'; ctx.fillRect(-barWidth/2 + uiOffsetX, hpBarY, barWidth, 14);
        ctx.fillStyle = isEnemy ? '#e74c3c' : '#2ecc71'; 
        ctx.fillRect(-barWidth/2 + uiOffsetX, hpBarY, barWidth * (this.hp / this.maxHp), 14);
        
        ctx.fillStyle = '#ffffff'; ctx.font = "bold 11px 'Black Han Sans', sans-serif";
        ctx.textAlign = "center"; ctx.strokeStyle = '#000000'; ctx.lineWidth = 3;
        ctx.strokeText(Math.ceil(this.hp), uiOffsetX, hpBarY + 11); ctx.fillText(Math.ceil(this.hp), uiOffsetX, hpBarY + 11);

        if (!this.isRemote && this.maxAmmo > 0) { 
            const slotWidth = barWidth / this.maxAmmo;
            for(let i = 0; i < this.maxAmmo; i++) {
                ctx.fillStyle = '#000000';
                ctx.fillRect(-barWidth/2 + (i * slotWidth) + uiOffsetX - 1, hpBarY + 17, slotWidth, 10);
                if (i < Math.floor(this.ammo)) {
                    ctx.fillStyle = ammoColor;
                    ctx.fillRect(-barWidth/2 + (i * slotWidth) + uiOffsetX + 1, hpBarY + 19, slotWidth - 3, 6);
                } else if (i === Math.floor(this.ammo) && this.ammo < this.maxAmmo) {
                    const progress = this.reloadTimer / this.config.reloadTime;
                    ctx.fillStyle = '#f39c12'; ctx.globalAlpha = 0.6; 
                    ctx.fillRect(-barWidth/2 + (i * slotWidth) + uiOffsetX + 1, hpBarY + 19, (slotWidth - 3) * progress, 6);
                    ctx.globalAlpha = 1.0;
                }
            }
        }

        if (this.config.id === 'Melodie' && this.melodieDashes > 0) {
            ctx.fillStyle = '#feca57'; ctx.font = "bold 14px 'Black Han Sans'";
            ctx.fillText(`대시: ${this.melodieDashes}`, uiOffsetX, hpBarY - 15);
        }

        if (this.notes && this.notes.length > 0) {
            const noteRadius = 60;
            this.notes.forEach(note => {
                const nx = Math.cos(note.angle) * noteRadius;
                const ny = Math.sin(note.angle) * noteRadius; 
                ctx.fillStyle = '#ff9ff3';
                ctx.beginPath(); ctx.arc(nx, ny, 12, 0, Math.PI*2); ctx.fill();
                ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.stroke();
                ctx.fillStyle = '#000'; ctx.font = "12px Arial";
                ctx.textAlign = "center"; ctx.textBaseline = "middle";
                ctx.fillText("🎵", nx, ny);
            });
        }
        ctx.restore();
    }
}