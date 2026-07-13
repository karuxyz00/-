class VirtualJoystick {
    constructor(x, y, radius, color) {
        this.origBaseX = x; this.origBaseY = y; 
        this.baseX = x; this.baseY = y;
        this.radius = radius;
        this.handleX = x; this.handleY = y;
        this.isDragging = false;
        this.aimDir = { x: 0, y: 0 }; 
        this.dragDist = 0; 
        this.lastDragDist = 0; 
        this.color = color;
        this.pointerId = null; 
    }
    updateHandle(mouseX, mouseY, isDynamic) {
        const dx = mouseX - this.baseX;
        const dy = mouseY - this.baseY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        this.dragDist = distance;

        if (distance <= this.radius) {
            this.handleX = mouseX; this.handleY = mouseY;
        } else {
            if (isDynamic) {
                this.baseX = mouseX - (dx / distance) * this.radius;
                this.baseY = mouseY - (dy / distance) * this.radius;
                this.handleX = mouseX; this.handleY = mouseY;
            } else {
                this.handleX = this.baseX + (dx / distance) * this.radius;
                this.handleY = this.baseY + (dy / distance) * this.radius;
            }
        }
        const distForAim = distance === 0 ? 1 : distance;
        this.aimDir = { x: dx / distForAim, y: dy / distForAim };
    }
    reset() {
        this.isDragging = false;
        this.baseX = this.origBaseX; this.baseY = this.origBaseY; 
        this.handleX = this.baseX; this.handleY = this.baseY;
        this.aimDir = { x: 0, y: 0 };
        this.dragDist = 0;
        this.pointerId = null;
    }
    draw(ctx) {
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(this.baseX, this.baseY, this.radius, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = this.color; ctx.beginPath(); ctx.arc(this.handleX, this.handleY, this.radius * 0.4, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1.0;
    }
}

export class InputManager {
    constructor(canvas) {
        this.canvas = canvas;
        this.keys = {};
        
        this.showMoveJoy = true;
        this.showAttackJoy = true; 
        this.showSkillJoy = true;  
        this.allowAutoAim = true;  
        this.dynamicJoy = true;
        this.moveJoy = new VirtualJoystick(200, 600, 90, '#3498db');
        this.attackJoy = new VirtualJoystick(1100, 600, 90, '#e74c3c');
        this.skillJoy = new VirtualJoystick(900, 680, 60, '#f1c40f');

        this.fireAttack = false; this.lastAttackDir = { x: 1, y: 0 }; this.isAutoAim = false;
        this.fireSkill = false; this.lastSkillDir = { x: 1, y: 0 }; this.isUltAutoAim = false;

        window.addEventListener('keydown', (e) => this.keys[e.code] = true);
        window.addEventListener('keyup', (e) => this.keys[e.code] = false);
        this.canvas.addEventListener('contextmenu', e => e.preventDefault());
        this.setupPointerEvents();
    }

    applySettings(config) {
        this.showMoveJoy = config.showMove;
        this.dynamicJoy = config.dynamicJoy;
        const scale = config.size / 100;
        const margin = config.margin / 100;
        
        const setJoy = (joy, bx, by, r) => {
            joy.radius = r * scale; joy.origBaseX = bx; joy.origBaseY = by; joy.reset();
        };
        setJoy(this.moveJoy, 200 * margin, 800 - (200 * margin), 90);
        setJoy(this.attackJoy, 1280 - (180 * margin), 800 - (200 * margin), 90);
        setJoy(this.skillJoy, 1280 - (380 * margin), 800 - (120 * margin), 60);
    }

    getMousePos(e) {
        const rect = this.canvas.getBoundingClientRect();
        return { x: (e.clientX - rect.left) * (this.canvas.width / rect.width), y: (e.clientY - rect.top) * (this.canvas.height / rect.height) };
    }

    setupPointerEvents() {
        const handleDown = (e) => {
            const { x, y } = this.getMousePos(e);
            
            if (this.dynamicJoy) {
                if (x < this.canvas.width / 2 && this.showMoveJoy && !this.moveJoy.isDragging) {
                    this.moveJoy.baseX = x; this.moveJoy.baseY = y;
                    this.moveJoy.isDragging = true; this.moveJoy.pointerId = e.pointerId;
                    this.moveJoy.updateHandle(x, y, true);
                    return;
                }
                if (x >= this.canvas.width / 2) {
                    const dxS = x - this.skillJoy.origBaseX, dyS = y - this.skillJoy.origBaseY;
                    if (this.showSkillJoy && Math.sqrt(dxS*dxS + dyS*dyS) < this.skillJoy.radius * 2 && !this.skillJoy.isDragging) {
                        this.skillJoy.baseX = x; this.skillJoy.baseY = y;
                        this.skillJoy.isDragging = true; this.skillJoy.pointerId = e.pointerId;
                        this.skillJoy.updateHandle(x, y, true);
                    } else if (this.showAttackJoy && !this.attackJoy.isDragging) {
                        this.attackJoy.baseX = x; this.attackJoy.baseY = y;
                        this.attackJoy.isDragging = true; this.attackJoy.pointerId = e.pointerId;
                        this.attackJoy.updateHandle(x, y, true);
                    }
                    return;
                }
            } else {
                const checkJoy = (joy) => {
                    if (!joy.isDragging && this.isInside(x, y, joy)) {
                        joy.isDragging = true; joy.pointerId = e.pointerId; joy.updateHandle(x, y, false);
                    }
                };
                if (this.showMoveJoy) checkJoy(this.moveJoy);
                checkJoy(this.attackJoy); checkJoy(this.skillJoy);
            }
        };
        const handleMove = (e) => {
            const { x, y } = this.getMousePos(e);
            const updateJoy = (joy) => {
                if (joy.isDragging && joy.pointerId === e.pointerId) joy.updateHandle(x, y, this.dynamicJoy);
            };
            updateJoy(this.moveJoy); updateJoy(this.attackJoy); updateJoy(this.skillJoy);
        };
        const handleUp = (e) => {
            const releaseJoy = (joy, isAttack, isSkill) => {
                if (joy.isDragging && joy.pointerId === e.pointerId) {
                    if (isAttack || isSkill) {
                        if (joy.dragDist < 10) {
                            if (isAttack && this.allowAutoAim) { this.fireAttack = true; this.isAutoAim = true; }
                            if (isSkill && this.allowAutoAim) { this.fireSkill = true; this.isUltAutoAim = true; }
                        } else if (joy.dragDist < 25) {
                            // 조준 취소
                        } else {
                            if (isAttack) { this.fireAttack = true; this.isAutoAim = false; this.lastAttackDir = { ...joy.aimDir }; joy.lastDragDist = joy.dragDist; }
                            if (isSkill) { this.fireSkill = true; this.isUltAutoAim = false; this.lastSkillDir = { ...joy.aimDir }; joy.lastDragDist = joy.dragDist; }
                        }
                    }
                    joy.reset();
                }
            };
            releaseJoy(this.moveJoy, false, false);
            releaseJoy(this.attackJoy, true, false);
            releaseJoy(this.skillJoy, false, true);
        };

        this.canvas.addEventListener('pointerdown', handleDown);
        this.canvas.addEventListener('pointermove', handleMove);
        this.canvas.addEventListener('pointerup', handleUp);
        this.canvas.addEventListener('pointercancel', handleUp);
    }
    isInside(x, y, joystick) {
        const dx = x - joystick.baseX, dy = y - joystick.baseY;
        return (dx * dx + dy * dy) <= (joystick.radius * joystick.radius);
    }
}