export class Bullet {
    constructor(x, y, direction, stats, isEnemy = false, isUlt = false, targetDist = stats.range) {
        this.x = x; this.y = y;
        this.startX = x; this.startY = y;
        this.dx = direction.x; this.dy = direction.y;
        this.speed = stats.bulletSpeed;
        this.damage = stats.damage;
        this.range = stats.range;
        this.type = stats.type;
        this.isEnemy = isEnemy;
        this.isUlt = isUlt; 
        this.spread = stats.spread || 0; 
        this.hitTargets = new Set(); 
        
        this.owner = stats.owner; 
        this.destroyWall = stats.destroyWall || false;
        this.knockback = stats.knockback || 0;
        this.lifesteal = stats.lifesteal || 0;
        this.bounceCount = stats.bounceCount || 0;
        this.pierce = stats.pierce || false;
        this.radius = stats.radius || (this.type === 'dash' ? 25 : 8);

        if (this.type === 'throw') {
            this.isAirborne = true; 
            this.maxFlightTime = stats.flightTime || 800; 
            this.flightTimer = this.maxFlightTime;
            this.targetX = x + this.dx * Math.min(targetDist, this.range);
            this.targetY = y + this.dy * Math.min(targetDist, this.range);
        } else if (this.type === 'melee') { 
            this.radius = stats.range; this.lifeTime = 150; this.speed = 0; 
        } else if (this.type === 'dash') { 
            this.lifeTime = 300; 
        } else { 
            this.lifeTime = 3000; 
        }
        
        this.active = true;
    }

    update(deltaTime, map) {
        if (this.type === 'throw') {
            this.flightTimer -= deltaTime;
            const progress = 1 - (this.flightTimer / this.maxFlightTime);
            
            if (this.flightTimer <= 0) {
                this.isAirborne = false; 
                this.x = this.targetX; this.y = this.targetY;
                if (this.destroyWall) map.breakWall(this.x, this.y);
            } else {
                this.x = this.startX + (this.targetX - this.startX) * progress;
                this.y = this.startY + (this.targetY - this.startY) * progress;
            }
            return; 
        }

        const moveX = this.dx * this.speed * (deltaTime / 1000);
        const moveY = this.dy * this.speed * (deltaTime / 1000);

        this.x += moveX;
        this.y += moveY;
        this.lifeTime -= deltaTime;
        
        if (this.lifeTime <= 0) this.active = false;
        if (Math.hypot(this.x - this.startX, this.y - this.startY) >= this.range) this.active = false;
        
        if (this.type !== 'melee' && map.checkBulletCollision(this.x, this.y, this.radius)) {
            if (this.destroyWall || map.isWeakWall(this.x, this.y)) {
                if (map.breakWall(this.x, this.y, this.destroyWall)) {
                    this.owner.wallBreakSound = true; 
                }
            } 
            
            if (this.bounceCount > 0) {
                this.bounceCount--;
                this.x -= moveX;
                this.y -= moveY;

                const hitX = map.checkBulletCollision(this.x + moveX, this.y, this.radius);
                const hitY = map.checkBulletCollision(this.x, this.y + moveY, this.radius);

                if (hitX) this.dx *= -1;
                if (hitY) this.dy *= -1;
                if (!hitX && !hitY) { 
                    this.dx *= -1; 
                    this.dy *= -1; 
                }

                this.x += this.dx * this.speed * (deltaTime / 1000);
                this.y += this.dy * this.speed * (deltaTime / 1000);
            } else {
                this.active = false;
            }
        }
    }

    draw(ctx) {
        if (this.type === 'melee') {
            ctx.save(); ctx.globalAlpha = 0.4; ctx.fillStyle = this.isEnemy ? '#e74c3c' : '#fd79a8';
            ctx.beginPath(); ctx.moveTo(this.x, this.y);
            const angle = Math.atan2(this.dy, this.dx);
            ctx.arc(this.x, this.y, this.range, angle - this.spread/2, angle + this.spread/2);
            ctx.closePath(); ctx.fill(); ctx.restore();
            return; 
        }

        if (this.type === 'throw') {
            const progress = 1 - (this.flightTimer / this.maxFlightTime);
            const height = Math.sin(progress * Math.PI) * 150; 
            
            // 🔥 2.5D 보정: P2(180도 회전)일 때는 시각적 Y축이 반대이므로 더해줘야 위로 뜹니다!
            const visualHeight = window.myRole === 'p2' ? -height : height;

            ctx.save();
            ctx.globalAlpha = 0.3;
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.ellipse(this.x, this.y, this.radius * 0.8, this.radius * 0.4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            ctx.fillStyle = this.isEnemy ? '#e74c3c' : (this.isUlt ? '#f1c40f' : '#e67e22');
            ctx.beginPath(); ctx.arc(this.x, this.y - visualHeight, this.radius, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.stroke();
            return;
        }

        ctx.fillStyle = this.isEnemy ? '#e74c3c' : (this.isUlt ? '#f1c40f' : '#3498db');
        ctx.beginPath(); ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.stroke();
    }
}