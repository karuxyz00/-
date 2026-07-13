export class UIManager {
    constructor() {
        this.screens = {
            start: document.getElementById('start-screen'),
            loading: document.getElementById('loading-screen'),
            lobby: document.getElementById('lobby-screen'),
            list: document.getElementById('brawler-list-screen'),
            detail: document.getElementById('brawler-detail-screen'),
            shop: document.getElementById('shop-screen'),
            mode: document.getElementById('mode-select-screen'),
            nickname: document.getElementById('nickname-modal'),
            matchmaking: document.getElementById('matchmaking-screen')
        };
        this.playBtn = document.getElementById('play-btn');
        this.tryBtn = document.getElementById('try-btn');
        this.menuBtns = document.querySelectorAll('.menu-btn');
        this.lobbyVisual = document.getElementById('lobby-character-visual');
        this.gridContainer = document.getElementById('brawler-grid-container');
        this.toastEl = document.getElementById('game-toast'); 
        this.toastTimer = null;
    }

    showToast(message) {
        if (!this.toastEl) return;
        this.toastEl.innerText = message;
        this.toastEl.classList.add('show');
        if (this.toastTimer) clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(() => { this.toastEl.classList.remove('show'); }, 2000);
    }

    showScreen(screenName) {
        Object.keys(this.screens).forEach(key => {
            const el = this.screens[key];
            if (el) el.classList.add('hidden');
        });
        if (screenName && this.screens[screenName]) {
            this.screens[screenName].classList.remove('hidden');
        }
    }   

    updateUserData(userData) {
        if (!userData || !userData.profile || !userData.wallet) {
            console.warn("데이터가 불완전하여 UI 업데이트를 건너뜁니다.");
            return; 
        }
        
        const profileEl = document.getElementById('lobby-profile');
        if (profileEl) {
            profileEl.innerHTML = `⭐ ${userData.profile.trophies} <span style="margin-left: 10px; font-size: 18px; color: #aaa;">${userData.profile.nickname}</span>`;
        }
        
        const lobbyGold = document.getElementById('lobby-gold');
        const lobbyGems = document.getElementById('lobby-gems');
        if (lobbyGold) lobbyGold.innerText = `🟡 ${userData.wallet.gold}`;
        if (lobbyGems) lobbyGems.innerText = `💎 ${userData.wallet.gems}`;

        const shopGold = document.getElementById('shop-gold');
        const shopGems = document.getElementById('shop-gems');
        if (shopGold) shopGold.innerText = `🟡 ${userData.wallet.gold}`;
        if (shopGems) shopGems.innerText = `💎 ${userData.wallet.gems}`;
    }

    updateLobbyDeck(deckArray, brawlersObj, onSlotClick) {
        const container = document.getElementById('lobby-duel-deck');
        if (!container) return;
        container.innerHTML = ''; 

        deckArray.forEach((brawlerKey, index) => {
            const brawler = brawlersObj[brawlerKey];
            const slot = document.createElement('div');
            
            slot.style.width = '110px';
            slot.style.height = '130px';
            slot.style.background = 'rgba(0, 0, 0, 0.4)';
            slot.style.border = '4px solid #000';
            slot.style.borderRadius = '15px';
            slot.style.display = 'flex';
            slot.style.flexDirection = 'column';
            slot.style.alignItems = 'center';
            slot.style.justifyContent = 'center';
            slot.style.cursor = 'pointer';
            slot.style.position = 'relative';
            slot.style.boxShadow = '0 6px 0 rgba(0,0,0,0.5)';
            slot.style.transition = 'transform 0.1s, box-shadow 0.1s';

            slot.onmousedown = () => { slot.style.transform = 'translateY(6px)'; slot.style.boxShadow = '0 0 0 rgba(0,0,0,0.5)'; };
            slot.onmouseup = () => { slot.style.transform = 'translateY(0)'; slot.style.boxShadow = '0 6px 0 rgba(0,0,0,0.5)'; };
            slot.onmouseleave = () => { slot.style.transform = 'translateY(0)'; slot.style.boxShadow = '0 6px 0 rgba(0,0,0,0.5)'; };

            if (brawler) {
                const emojiHtml = (brawler.emoji && brawler.emoji.startsWith('http'))
                    ? `<img src="${brawler.emoji}" style="width:60px; height:60px; object-fit:cover; border-radius:50%; border:3px solid #000; background:#f5cd79;">`
                    : `<div style="font-size:50px; background:#f5cd79; width:60px; height:60px; border-radius:50%; border:3px solid #000; display:flex; justify-content:center; align-items:center;">${brawler.emoji}</div>`;

                slot.innerHTML = `
                    <div style="position:absolute; top:-15px; background:#f1c40f; color:#000; padding:2px 12px; border:3px solid #000; border-radius:10px; font-size:16px; font-weight:bold;">PICK ${index + 1}</div>
                    ${emojiHtml}
                    <div style="margin-top:10px; font-size:18px; color:white; text-shadow:2px 2px 0 #000;">${brawler.name}</div>
                `;
            } else {
                slot.innerHTML = `<div style="font-size:50px; color:#aaa;">+</div>`;
            }

            slot.onclick = () => onSlotClick(index);
            container.appendChild(slot);
        });
    }

    updateLobbyCharacter(brawlerData) {
        const visual = document.getElementById('lobby-character-visual');
        if (!visual || !brawlerData) return;
        
        const emojiHtml = (brawlerData.emoji && brawlerData.emoji.startsWith('http'))
            ? `<img src="${brawlerData.emoji}" style="width:100%; height:100%; object-fit:cover; border-radius:50%;">`
            : (brawlerData.emoji || '🤖');
        
        visual.innerHTML = `
            <div style="width:140px; height:140px; background:#f5cd79; border-radius:50%; border:6px solid #000; display:flex; justify-content:center; align-items:center; font-size:70px; position:relative; box-shadow: 0 10px 0 rgba(0,0,0,0.2);">
                ${emojiHtml}
                <div style="position:absolute; bottom:-10px; background:${brawlerData.uiColor}; padding:5px 15px; border:4px solid #000; border-radius:10px; font-size:20px; color:white; white-space:nowrap;">${brawlerData.name}</div>
            </div>
        `;
        visual.style.background = "none";
        visual.style.border = "none";
        visual.style.boxShadow = "none";
    }

    renderBrawlerList(brawlersObj, userData, onBrawlerClick) {
        const container = document.getElementById('brawler-grid-container');
        if (!container) return;
        container.innerHTML = ''; 

        for (const key in brawlersObj) {
            if (key.startsWith('Robo')) continue; 

            const b = brawlersObj[key];
            const isUnlocked = true;

            const card = document.createElement('div');
            card.className = `brawler-card ${isUnlocked ? '' : 'locked-brawler'}`;
            
            const emojiHtml = (b.emoji && b.emoji.startsWith('http'))
                ? `<img src="${b.emoji}" style="width:100%; height:100%; object-fit:cover; border-radius:50%;">`
                : b.emoji;

            card.innerHTML = `
                <div class="brawler-avatar-head" style="background:#f5cd79; width:100px; height:100px; border-radius:50%; border:5px solid #000; display:flex; justify-content:center; align-items:center; font-size:50px; position:relative;">
                    ${emojiHtml}
                    <div style="position:absolute; bottom:-5px; width:40px; height:15px; background:${b.uiColor}; border:3px solid #000; border-radius:5px;"></div>
                </div>
                <span style="margin-top:15px; font-size:22px; color:white; text-shadow:2px 2px 0 #000;">${b.name}</span>
                ${!isUnlocked ? '<div class="lock-icon" style="top:30%;">🔒</div>' : ''}
            `;

            card.onclick = () => {
                if (isUnlocked) onBrawlerClick(key, b);
                else this.showToast("상자에서 획득하세요!");
            };
            container.appendChild(card);
        }
    }

    renderBrawlerDetail(brawlerData) {
        const visual = document.getElementById('detail-visual');
        if (visual) {
            visual.style.backgroundColor = brawlerData.uiColor;
            visual.style.borderRadius = brawlerData.uiShape;
        }
        
        const nameEl = document.getElementById('detail-name');
        if (nameEl) nameEl.innerText = brawlerData.id.toUpperCase();
        
        const classEl = document.getElementById('detail-class');
        if (classEl) classEl.innerText = brawlerData.className;
        
        const descEl = document.getElementById('detail-desc');
        if (descEl) descEl.innerText = brawlerData.desc;
        
        const renderBars = (elementId, score, colorClass) => {
            const container = document.getElementById(elementId);
            if (!container) return;
            container.innerHTML = '';
            for (let i = 0; i < 5; i++) {
                const seg = document.createElement('div');
                seg.className = `bar-segment ${i < score ? 'filled ' + colorClass : ''}`;
                container.appendChild(seg);
            }
        };

        renderBars('bar-offense', brawlerData.stats.offense, 'red');
        renderBars('bar-defense', brawlerData.stats.defense, 'green');
        renderBars('bar-utility', brawlerData.stats.utility, 'blue');
    }

    onPlayClicked(callback) { if (this.playBtn) this.playBtn.onclick = callback; }
    onTryClicked(callback) { if (this.tryBtn) this.tryBtn.onclick = callback; }
    onMenuClicked(callback) {
        if (this.menuBtns) {
            this.menuBtns.forEach(btn => { btn.onclick = (e) => callback(e.target.dataset.menu); });
        }
    }
}