import { BRAWLER_AUDIO } from './asset.js';

class SoundManager {
    constructor() {
        this.audioCache = {}; 
        this.bgmPlayer = new Audio();
        this.bgmPlayer.loop = true;
        this.currentBgmType = null;
        this.lastVoiceTime = 0;
        this.lastSfxTime = {};
        this.ctx = null; 
    }

    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.ctx.state === 'suspended') this.ctx.resume();
    }

    async loadAudio(key, url) {
        if (!url) return;
        const finalUrl = Array.isArray(url) ? url[0] : url;
        if (!finalUrl || finalUrl === '') return;
        return new Promise((resolve) => {
            const audio = new Audio(finalUrl);
            audio.preload = 'auto'; 
            this.audioCache[key] = audio;
            resolve(); 
        });
    }

    playBGM(type) {
        if (this.currentBgmType === type) return;
        let cached;
        if (type === 'lobby') cached = this.audioCache['bgm_lobby'];
        else if (type === 'loading') cached = this.audioCache['bgm_loading'];
        else if (type === 'win') cached = this.audioCache['bgm_win'];
        else if (type === 'lose') cached = this.audioCache['bgm_lose'];
        else cached = this.audioCache[`bgm_ingame_${Math.floor(Math.random() * 4) + 1}`];
        
        if (cached) {
            this.bgmPlayer.src = cached.src;
            this.bgmPlayer.play().catch(() => {});
            this.currentBgmType = type;
        } else {
            this.bgmPlayer.pause();
            this.currentBgmType = null;
        }
    }

    fallbackTone(freq, type, duration) {
        if (!this.ctx) return;
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type; osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
            osc.connect(gain); gain.connect(this.ctx.destination);
            osc.start(); osc.stop(this.ctx.currentTime + duration);
        } catch(e) {}
    }

    playRaw(key, vol = 1.0) {
        const audio = this.audioCache[key];
        if (!audio || !audio.src) return false;
        try {
            const playAudio = new Audio(audio.src);
            playAudio.volume = Math.max(0, Math.min(1, vol));
            playAudio.play().catch(e => {});
            return true;
        } catch (e) { return false; }
    }

    play3D(key, sourceX, sourceY, listenerX, listenerY, maxDistance = 1200) {
        const dist = Math.hypot(sourceX - listenerX, sourceY - listenerY);
        if (dist > maxDistance) return; 
        let volume = 1.0 - (dist / maxDistance);
        volume = Math.pow(volume, 1.5); 
        this.playRaw(key, volume);
    }

    playBrawlerSFX(brawlerId, category) {
        const now = Date.now();
        if (now - (this.lastSfxTime[category] || 0) < 50) return;
        const count = BRAWLER_AUDIO[brawlerId]?.[category]?.length || 0;
        if (count === 0) return;
        const randIndex = Math.floor(Math.random() * count);
        if (this.playRaw(`${brawlerId}_${category}_${randIndex}`)) {
            this.lastSfxTime[category] = now;
        }
    }

    playBrawlerVoice(brawlerId, category) {
        const now = Date.now();
        const isPriority = (category === 'die' || category === 'ulti_voice');
        if (!isPriority && now - this.lastVoiceTime < 1500) return;
        const count = BRAWLER_AUDIO[brawlerId]?.[category]?.length || 0;
        if (count === 0) return;
        const randIndex = Math.floor(Math.random() * count);
        if (this.playRaw(`${brawlerId}_${category}_${randIndex}`)) {
            this.lastVoiceTime = now;
        }
    }

    playVoice(brawlerId, category, isLocal) {
        const now = Date.now();
        if (now - this.lastVoiceTime < 1500 && category !== 'die') return;
        const count = BRAWLER_AUDIO[brawlerId]?.[category]?.length || 0;
        if (count === 0) return;
        const randIndex = Math.floor(Math.random() * count);
        const key = `${brawlerId}_${category}_${randIndex}`;
        this.playRaw(key, isLocal ? 1.0 : 0.6);
        this.lastVoiceTime = now;
    }

    hit() { this.fallbackTone(150, 'square', 0.1); } 
    heal() { if (!this.playRaw('sfx_heal')) this.fallbackTone(800, 'sine', 0.3); }
    breakWall() { this.fallbackTone(100, 'sawtooth', 0.2); }
    spawn() { this.playRaw('sfx_spawn'); }
    enemySpawn() { this.playRaw('sfx_enemy_spawn'); }
    death() { this.playRaw('sfx_death'); }
    
    kill() { 
        this.playRaw('sfx_kill'); 
        this.playRaw('sfx_hit'); 
    }
    
    matchEnd(isWin) {
        if (isWin) {
            this.playBGM('win'); 
            this.playRaw('announcer_victory');
        } else {
            this.playBGM('lose');
            this.playRaw('announcer_defeat');
        }
    }

    resultPage(isWin) {
        if (isWin) this.playRaw('sfx_win'); 
        else this.playRaw('sfx_lose'); 
    } 
    
    jump() { this.playRaw('sfx_jump'); }
    error() { this.playRaw('sfx_error'); } 
    ultCharge() { this.playRaw('sfx_ult_charge'); }
    gemDrop() { this.playRaw('sfx_gem_drop'); }
    countdown() { this.playRaw('sfx_countdown'); }
    
    goal() { 
        this.playRaw('sfx_goal'); 
        setTimeout(() => this.playRaw('announcer_goal'), 500); 
    }
    
    lowHp() {
        const now = Date.now();
        if (now - (this.lastLowHpTime || 0) > 500) {
            this.playRaw('sfx_low_hp');
            this.lastLowHpTime = now;
        }
    }

    click() { if (!this.playRaw('ui_click')) this.fallbackTone(1200, 'sine', 0.05); }
    cancel() { this.playRaw('ui_cancel'); } 
    back() { this.playRaw('ui_back'); } 
    matchFound() { if (!this.playRaw('ui_match')) this.fallbackTone(400, 'square', 0.1); }
    boxShake() { if (!this.playRaw('ui_box')) this.fallbackTone(200, 'sawtooth', 0.1); }
    boxOpen() { if (!this.playRaw('ui_box_open')) this.fallbackTone(600, 'square', 0.4); }
    nickname() { this.playRaw('ui_nickname'); }
    supercell() { this.playRaw('ui_supercell'); }
    battleStart() { 
        this.playRaw('announcer_brawl'); 
        setTimeout(() => this.playRaw('sfx_battle_start'), 1000); 
    }
}

export const sound = new SoundManager();