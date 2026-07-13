export class Camera {
    constructor(width, height) {
        this.x = 0;
        this.y = 0;
        this.width = width;
        this.height = height;
        this.lerpFactor = 5.0; 
        
        this.shakeX = 0;
        this.shakeY = 0;
        this.shakeTimer = 0;
        this.shakeIntensity = 0;
    }

    shake(intensity, duration) {
        this.shakeIntensity = intensity;
        this.shakeTimer = duration;
    }

    update(target, deltaTime) {
        const dt = deltaTime / 1000;
        const targetX = target.x - this.width / 2;
        const targetY = target.y - this.height / 2;
        
        this.x += (targetX - this.x) * this.lerpFactor * dt;
        this.y += (targetY - this.y) * this.lerpFactor * dt;

        if (this.shakeTimer > 0) {
            this.shakeTimer -= deltaTime;
            this.shakeX = (Math.random() - 0.5) * this.shakeIntensity;
            this.shakeY = (Math.random() - 0.5) * this.shakeIntensity;
        } else {
            this.shakeX = 0; this.shakeY = 0;
        }
    }

    apply(ctx) {
        ctx.save();
        // 🔥 2.5D 카메라의 핵심: 내가 P2(위쪽 스폰)라면 Canvas 자체를 180도 돌려버립니다!
        if (window.myRole === 'p2') {
            ctx.translate(this.width / 2, this.height / 2);
            ctx.rotate(Math.PI);
            ctx.translate(-this.width / 2, -this.height / 2);
        }
        ctx.translate(-(this.x + this.shakeX), -(this.y + this.shakeY));
    }

    reset(ctx) {
        ctx.restore();
    }
}