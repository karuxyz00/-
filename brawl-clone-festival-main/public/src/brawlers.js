export const BRAWLERS = {
    Shelly: {
        id: 'Shelly', name: '쉘리', className: '파이터',
        desc: '치명적인 산탄총을 사용합니다. 궁극기는 벽을 부수고 적을 밀쳐냅니다.',
        iconUrl: '', emoji: 'https://cdn.phototourl.com/free/2026-07-08-e45eb9d8-05b0-48e8-91ab-feca739358e5.png',
        uiColor: '#f1c40f', uiShape: '50%', maxHp: 7400, 
        speed: 120, ammo: 3, reloadTime: 1.0, cooldown: 300,
        stats: { offense: 4, defense: 3, utility: 2 },
        attack: { type: 'shotgun', damage: 600, pellets: 5, spread: 0.5, bulletSpeed: 450, range: 300, color: '#f1c40f', ultChargePerPellet: 8 },
        ultimate: { type: 'shotgun', damage: 640, pellets: 9, spread: 0.7, bulletSpeed: 600, range: 380, color: '#e74c3c', destroyWall: true, knockback: 800 }
    },
    Colt: {
        id: 'Colt', name: '콜트', className: '저격수',
        desc: '리볼버로 적을 벌집으로 만듭니다. 궁극기는 벽을 관통하며 부숩니다.',
        iconUrl: '', emoji: 'https://cdn.phototourl.com/free/2026-07-08-f43b7f25-43d3-4033-8b1b-8e99852de43e.png',
        uiColor: '#3498db', uiShape: '15px', maxHp: 5600, 
        speed: 120, ammo: 3, reloadTime: 1.1, cooldown: 600,
        stats: { offense: 5, defense: 1, utility: 2 },
        attack: { type: 'straight', damage: 720, pellets: 1, spread: 0, bulletSpeed: 550, range: 450, color: '#3498db', ultChargePerPellet: 10, burstCount: 6, burstInterval: 100 },
        ultimate: { type: 'straight', damage: 720, pellets: 1, spread: 0, bulletSpeed: 700, range: 600, color: '#9b59b6', ultChargePerPellet: 5, burstCount: 12, burstInterval: 80, destroyWall: true }
    },
    Mortis: {
        id: 'Mortis', name: '모티스', className: '어쌔신',
        desc: '전방으로 돌진합니다. 궁극기는 박쥐 떼를 날려 피해량만큼 체력을 회복합니다.',
        iconUrl: '', emoji: '🦇',
        uiColor: '#9b59b6', uiShape: '10px', maxHp: 7600, 
        speed: 130, ammo: 3, reloadTime: 1.6, cooldown: 200,
        stats: { offense: 3, defense: 2, utility: 5 },
        attack: { type: 'dash', damage: 2000, pellets: 1, spread: 0, bulletSpeed: 750, range: 220, color: '#8e44ad', ultChargePerPellet: 34 },
        ultimate: { type: 'straight', damage: 2000, pellets: 1, spread: 0, bulletSpeed: 750, range: 500, color: '#2ecc71', radius: 40, lifesteal: 1.0, pierce: true }
    },
    Bibi: {
        id: 'Bibi', name: '비비', className: '타자',
        desc: '야구빠따를 휘두릅니다. 궁극기는 벽에 튕기는 거대한 풍선껌을 날립니다.',
        iconUrl: '', emoji: '⚾',
        uiColor: '#e84393', uiShape: '25px', maxHp: 9200, 
        speed: 130, ammo: 3, reloadTime: 0.8, cooldown: 600,
        stats: { offense: 4, defense: 4, utility: 3 },
        attack: { type: 'melee', damage: 2800, pellets: 1, spread: Math.PI / 1.8, bulletSpeed: 1000, range: 150, color: '#fd79a8', ultChargePerPellet: 34, castTime: 300 },
        ultimate: { type: 'bounce', damage: 1800, pellets: 1, spread: 0, bulletSpeed: 600, range: 1800, color: '#fd79a8', radius: 45, bounceCount: 3, castTime: 300, pierce: true }
    },
    Dynamike: {
        id: 'Dynamike', name: '다이너마이크', className: '스로워',
        desc: '벽을 넘어가는 다이너마이트를 던집니다.',
        iconUrl: '', emoji: '🧨',
        uiColor: '#e67e22', uiShape: '10px', maxHp: 5600, 
        speed: 120, ammo: 3, reloadTime: 1.2, cooldown: 500,
        stats: { offense: 5, defense: 1, utility: 3 },
        attack: { type: 'throw', damage: 1600, pellets: 2, spread: 0.3, bulletSpeed: 450, range: 450, color: '#e67e22', ultChargePerPellet: 17, flightTime: 1000, radius: 45 },
        ultimate: { type: 'throw', damage: 4400, pellets: 1, spread: 0, bulletSpeed: 500, range: 520, color: '#d35400', radius: 60, destroyWall: true, flightTime: 1200 }
    },
    Surge: {
        id: 'Surge', name: '서지', className: '파이터',
        desc: '특수 공격으로 자신을 최대 3번 업그레이드합니다. 일반 공격은 적에게 적중 시 분열합니다.',
        iconUrl: '', emoji: '🥤',
        uiColor: '#e74c3c', uiShape: '10px', maxHp: 6000, 
        speed: 110, ammo: 3, reloadTime: 2.0, cooldown: 300,
        stats: { offense: 4, defense: 2, utility: 4 },
        attack: { type: 'straight', damage: 2360, pellets: 1, spread: 0, bulletSpeed: 600, range: 350, color: '#e74c3c', ultChargePerPellet: 35, split: true, splitCount: 2, splitDamage: 1180, splitRange: 250 },
        ultimate: { type: 'jump', damage: 2000, range: 150, radius: 150, color: '#f1c40f', knockback: 600, jumpTime: 800 }
    },
    Edgar: {
        id: 'Edgar', name: '에드거', className: '어쌔신',
        desc: '적을 공격할 때마다 체력을 회복합니다. 특수 공격은 시간이 지나면 자동으로 충전되며, 벽을 넘어 도약합니다.',
        iconUrl: '', emoji: '🧣',
        uiColor: '#2c3e50', uiShape: '10px', maxHp: 6600, 
        speed: 130, ammo: 3, reloadTime: 0.7, cooldown: 200,
        stats: { offense: 5, defense: 2, utility: 3 },
        autoChargePerSec: 3.33,
        attack: { type: 'straight', damage: 1080, pellets: 1, spread: 0, bulletSpeed: 1500, range: 180, radius: 30, color: '#8e44ad', ultChargePerPellet: 8, lifesteal: 0.35, burstCount: 2, burstInterval: 100, pierce: true },
        ultimate: { type: 'jump', damage: 2000, range: 350, radius: 150, color: '#9b59b6', jumpTime: 800, speedBuff: 1.25, speedBuffDuration: 2500 }
    },
    Melodie: {
        id: 'Melodie', name: '멜로디', className: '어쌔신',
        desc: '적중 시 주위를 도는 음표를 생성합니다. 특수 공격으로 3번 돌진할 수 있습니다.',
        iconUrl: '', emoji: '🎤',
        uiColor: '#ff9ff3', uiShape: '10px', maxHp: 8200,
        speed: 120, ammo: 3, reloadTime: 1.5, cooldown: 200,
        stats: { offense: 4, defense: 3, utility: 4 },
        attack: { type: 'straight', damage: 920, pellets: 1, spread: 0, bulletSpeed: 1000, range: 600, color: '#ff9ff3', ultChargePerPellet: 20.7, createsNote: true },
        ultimate: { type: 'dash', damage: 0, pellets: 1, spread: 0, bulletSpeed: 1200, range: 400, color: '#feca57', multiDash: 3 }
    },
    Sirius: {
        id: 'Sirius', name: '시리우스', className: '컨트롤러',
        desc: '직사형과 투척형 공격을 동시에 발사합니다. 적을 맞춰 그림자를 모으고, 특수 공격으로 소환 및 조종합니다.',
        iconUrl: '', emoji: '🌟',
        uiColor: '#34495e', uiShape: '10px', maxHp: 7200,
        speed: 120, ammo: 3, reloadTime: 1.6, cooldown: 200,
        autoChargePerSec: 75, 
        stats: { offense: 4, defense: 3, utility: 4 },
        attack: { type: 'binary', damage: 1200, pellets: 1, spread: 0, bulletSpeed: 800, range: 600, radius: 20, color: '#f1c40f', ultChargePerPellet: 0 },
        ultimate: { type: 'shadow_ping', damage: 0, range: 800, color: '#2c3e50' }
    },
    RoboBoxer: {
        id: 'RoboBoxer', name: '복서 로봇', className: '탱커',
        emoji: '🥊', uiColor: '#e74c3c', maxHp: 9600, speed: 100, ammo: 3, reloadTime: 1.0,
        attack: { type: 'melee', damage: 520, pellets: 1, spread: Math.PI/2, bulletSpeed: 0, range: 150, color: '#c0392b', castTime: 200 }
    },
    RoboSniper: {
        id: 'RoboSniper', name: '슈터 로봇', className: '저격수',
        emoji: '🔫', uiColor: '#3498db', maxHp: 4000, speed: 90, ammo: 3, reloadTime: 1.5,
        attack: { type: 'straight', damage: 1260, pellets: 1, spread: 0, bulletSpeed: 600, range: 600, color: '#2980b9' }
    },
    RoboMini: {
        id: 'RoboMini', name: '미니 로봇', className: '어쌔신',
        emoji: '🥚', uiColor: '#f1c40f', maxHp: 6000, speed: 150, ammo: 3, reloadTime: 0.8,
        attack: { type: 'melee', damage: 800, pellets: 1, spread: Math.PI/2, bulletSpeed: 0, range: 120, color: '#f39c12' }
    },
    RoboBoss: {
        id: 'RoboBoss', name: '보스 로봇', className: '보스',
        emoji: 'https://cdn.phototourl.com/free/2026-07-13-8b73ea2f-0732-407a-8207-1a868803c582.png', uiColor: '#8e44ad', maxHp: 90000, speed: 80, ammo: 3, reloadTime: 2.0,
        attack: { type: 'melee', damage: 1600, pellets: 1, spread: Math.PI, bulletSpeed: 0, range: 200, color: '#8e44ad' },
        ultimate: { type: 'straight', damage: 1800, pellets: 1, spread: 0.2, bulletSpeed: 700, range: 800, color: '#e74c3c', burstCount: 6, burstInterval: 150, destroyWall: true }
    },
    RoboSafe: {
        id: 'RoboSafe', name: '금고', className: '금고',
        emoji: '🏦', uiColor: '#f1c40f', maxHp: 80000, speed: 0, ammo: 0, reloadTime: 99,
        attack: { type: 'melee', damage: 0, pellets: 1, spread: 0, bulletSpeed: 0, range: 0, color: '#000' }
    }
};