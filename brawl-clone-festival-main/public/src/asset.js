import { sound } from './sound.js';

const BASE_URL = 'https://exact-teal-jezwcjjk.edgeone.dev/';

export const AUDIO_URLS = {
    bgm_ingame_1 : 'https://underground-peach-emnah9v5.edgeone.dev/brawl_ingame_01.mp3',
    bgm_ingame_2 : 'https://underground-peach-emnah9v5.edgeone.dev/brawl_ingame_02.mp3',
    bgm_ingame_3 : 'https://underground-peach-emnah9v5.edgeone.dev/brawl_ingame_03.mp3',
    bgm_ingame_4 : 'https://underground-peach-emnah9v5.edgeone.dev/brawl_ingame_04.mp3',
    bgm_lobby: 'https://underground-peach-emnah9v5.edgeone.dev/brawl_stars_menu_01.mp3',
    bgm_loading: BASE_URL + '[SHANA].첫%20로딩.mp3',
    bgm_win: BASE_URL + '[SHANA].승리.mp3',
    bgm_lose: BASE_URL + '[SHANA].패배.mp3',
    
    ui_supercell: BASE_URL + '[SHANA]슈퍼셀~%20띠로리로링.mp3',
    ui_click: BASE_URL + '[SHANA].클릭.mp3',
    ui_cancel: BASE_URL + '[SHANA].취소.mp3',
    ui_back: BASE_URL + '[SHANA].돌아가기.mp3',
    ui_match: BASE_URL + '[SHANA].매칭.mp3',
    ui_box: BASE_URL + '[SHANA].상자등장.mp3',
    ui_box_open: BASE_URL + '[SHANA].상자%20오픈.mp3',
    ui_nickname: BASE_URL + '[SHANA]닉네임을%20써주세요.mp3',
    
    sfx_hit: BASE_URL + '[SHANA].잡힘.mp3',        
    sfx_heal: BASE_URL + '[SHANA].힐.mp3',       
    sfx_spawn: BASE_URL + '[SHANA].리스폰.mp3',      
    sfx_enemy_spawn: BASE_URL + '[SHANA].적%20리스폰.mp3',      
    sfx_win: BASE_URL + '[SHANA].승리%20예에!.mp3',        
    sfx_lose: BASE_URL + '[SHANA].패배%20아ㅜㅠㅜ.mp3',       
    sfx_jump: BASE_URL + '[SHANA].점핑%20패드.mp3',       
    sfx_error: BASE_URL + '[SHANA]튜토중틀린행동.mp3',
    sfx_ult_charge: BASE_URL + '[SHANA]궁충전.mp3',
    sfx_battle_start: BASE_URL + '[SHANA].전투시작.mp3',
    sfx_kill: BASE_URL + '[SHANA].내가%20잡음.mp3',
    sfx_death: BASE_URL + '[SHANA].사망.mp3',
    sfx_goal: BASE_URL + '[SHANA].골.mp3',
    sfx_gem_drop: BASE_URL + '[SHANA].보석등%20드랍.mp3',
    sfx_low_hp: BASE_URL + '[SHANA].딸피.mp3',
    sfx_countdown: BASE_URL + '[SHANA].카운트%20다운.mp3',
    
    announcer_brawl: BASE_URL + '[SHANA].빠른%20전투%20준비.mp3',
    announcer_victory: BASE_URL + '[SHANA].부윅토리!!.mp3',
    announcer_defeat: BASE_URL + '[SHANA].더에피ㅜ잇트.mp3',
    announcer_goal: BASE_URL + '[SHANA].고올~!.mp3',
    
    sfx_30sec: BASE_URL + '[SHANA].30초%20남음.mp3',
    sfx_gadget: BASE_URL + '[SHANA].가젯%20사용.mp3',
    sfx_wind: BASE_URL + '[SHANA].바람소리.mp3',
    sfx_overtime: BASE_URL + '[SHANA].오버타임.mp3',
    sfx_boss_warn: BASE_URL + '[SHANA]보스소환6초%205초에.mp3'
};

export const BRAWLER_AUDIO = {
    Shelly: { 
        attack: ['https://underground-peach-emnah9v5.edgeone.dev/[SHANA]shotgun_fire_01.mp3'], 
        reload: ['https://underground-peach-emnah9v5.edgeone.dev/[SHANA].장전.mp3'], 
        ulti_sfx: ['https://underground-peach-emnah9v5.edgeone.dev/[SHANA]slimey_shotgun_ulti_01.mp3'], 
        start: ['https://underground-peach-emnah9v5.edgeone.dev/[SHANA]shelly_start_03.mp3', 'https://underground-peach-emnah9v5.edgeone.dev/[SHANA]shelly_start_01.mp3'], 
        die: ['https://underground-peach-emnah9v5.edgeone.dev/[SHANA]shelly_die_01.mp3', 'https://underground-peach-emnah9v5.edgeone.dev/[SHANA]shelly_die_02.mp3'], 
        hurt: ['https://underground-peach-emnah9v5.edgeone.dev/[SHANA]shelly_hurt_01.mp3', 'https://underground-peach-emnah9v5.edgeone.dev/[SHANA]shelly_hurt_02.mp3'], 
        kill: ['https://underground-peach-emnah9v5.edgeone.dev/[SHANA]shelly_kill_01.mp3','https://underground-peach-emnah9v5.edgeone.dev/[SHANA]shelly_kill_02.mp3'], 
        ulti_voice: ['https://underground-peach-emnah9v5.edgeone.dev/[SHANA]shelly_ulti_02.mp3','https://underground-peach-emnah9v5.edgeone.dev/[SHANA]shelly_ulti_01.mp3'] 
    },
    Colt: { attack: [''], reload: [''], ulti_sfx: [''], start: ['', ''], die: ['', ''], hurt: ['', ''], kill: ['', ''], ulti_voice: ['', ''] },
    Mortis: { attack: [''], reload: [''], ulti_sfx: [''], start: ['', ''], die: ['', ''], hurt: ['', ''], kill: ['', ''], ulti_voice: ['', ''] },
    Bibi: { attack: [''], reload: [''], ulti_sfx: [''], start: ['', ''], die: ['', ''], hurt: ['', ''], kill: ['', ''], ulti_voice: ['', ''] },
    Dynamike: { attack: [''], reload: [''], ulti_sfx: [''], start: ['', ''], die: ['', ''], hurt: ['', ''], kill: ['', ''], ulti_voice: ['', ''] },
    Surge: { attack: [''], reload: [''], ulti_sfx: [''], start: ['', ''], die: ['', ''], hurt: ['', ''], kill: ['', ''], ulti_voice: ['', ''] },
    Edgar: { attack: [''], reload: [''], ulti_sfx: [''], start: ['', ''], die: ['', ''], hurt: ['', ''], kill: ['', ''], ulti_voice: ['', ''] },
    Melodie: { attack: [''], reload: [''], ulti_sfx: [''], start: ['', ''], die: ['', ''], hurt: ['', ''], kill: ['', ''], ulti_voice: ['', ''] },
    Sirius: { attack: [''], reload: [''], ulti_sfx: [''], start: ['', ''], die: ['', ''], hurt: ['', ''], kill: ['', ''], ulti_voice: ['', ''] }
};

export class AssetManager {
    async loadAll(onProgress) {
        sound.init();
        const tasks = [];
        for (const key in AUDIO_URLS) if (AUDIO_URLS[key]) tasks.push({ key, url: AUDIO_URLS[key] });
        for (const brawler in BRAWLER_AUDIO) {
            for (const category in BRAWLER_AUDIO[brawler]) {
                const urls = BRAWLER_AUDIO[brawler][category];
                for (let i = 0; i < urls.length; i++) if (urls[i]) tasks.push({ key: `${brawler}_${category}_${i}`, url: urls[i] });
            }
        }
        if (tasks.length === 0) { if (onProgress) onProgress(1); return; }
        let completed = 0;
        await Promise.all(tasks.map(async (task) => {
            await sound.loadAudio(task.key, task.url);
            completed++;
            if (onProgress) onProgress(completed / tasks.length);
        }));
        console.log("모든 오디오 에셋 로딩 완료!");
    }
}
export const assets = new AssetManager();