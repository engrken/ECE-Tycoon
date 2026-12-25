import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

const SOURCES = {
  ui_tap: require('../../../assets/audio/ui_tap.wav'),
  ui_tab: require('../../../assets/audio/ui_tab.wav'),
  ui_modal_open: require('../../../assets/audio/ui_modal_open.wav'),
  ui_modal_close: require('../../../assets/audio/ui_modal_close.wav'),
  coin_pop: require('../../../assets/audio/coin_pop.wav'),
  upgrade_buy: require('../../../assets/audio/upgrade_buy.wav'),
  station_boost_tap: require('../../../assets/audio/station_boost_tap.wav'),
  batch_dispatch: require('../../../assets/audio/batch_dispatch.wav'),
  error_soft: require('../../../assets/audio/error_soft.wav'),
  facility_unlock: require('../../../assets/audio/facility_unlock.wav'),
  task_claim: require('../../../assets/audio/task_claim.wav'),
  gacha_open: require('../../../assets/audio/gacha_open.wav'),
  gacha_reveal_common: require('../../../assets/audio/gacha_reveal_common.wav'),
  gacha_reveal_rare: require('../../../assets/audio/gacha_reveal_rare.wav'),
  gacha_reveal_epic: require('../../../assets/audio/gacha_reveal_epic.wav'),
  gacha_reveal_legendary: require('../../../assets/audio/gacha_reveal_legendary.wav'),
  level_up: require('../../../assets/audio/level_up.wav'),
  tape_out: require('../../../assets/audio/tape_out.wav')
} as const;

export type SoundId = keyof typeof SOURCES;
type Player = ReturnType<typeof createAudioPlayer>;

class GameAudioAdapter {
  private players: Partial<Record<SoundId, Player>> = {};
  private music: Player | null = null;
  private initialized = false;
  private active = true;
  private settings = { music: 55, sounds: 75, mute: false };
  private lastCoinAt = 0;

  initialize() {
    if (this.initialized) return;
    this.initialized = true;
    void setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).catch(() => undefined);
    try {
      this.music = createAudioPlayer(require('../../../assets/audio/bgm_lab_loop.wav'));
      this.music.loop = true;
      for (const [id, source] of Object.entries(SOURCES) as [SoundId, number][]) {
        this.players[id] = createAudioPlayer(source);
      }
      this.applyVolumes();
    } catch {
      // Audio is optional on unsupported runtimes; gameplay remains fully usable.
      this.initialized = false;
    }
  }

  updateSettings(settings: { music: number; sounds: number; mute: boolean }) {
    this.settings = settings;
    this.applyVolumes();
  }

  setAppActive(active: boolean) {
    this.active = active;
    this.applyVolumes();
  }

  play(id: SoundId) {
    if (!this.initialized || !this.active || this.settings.mute || this.settings.sounds <= 0) return;
    const now = Date.now();
    if (id === 'coin_pop' && now - this.lastCoinAt < 70) return;
    if (id === 'coin_pop') this.lastCoinAt = now;
    const player = this.players[id];
    if (!player) return;
    player.volume = Math.max(0, Math.min(1, this.settings.sounds / 100 * .62));
    player.setPlaybackRate(id === 'coin_pop' ? .95 + Math.random() * .1 : 1);
    void player.seekTo(0).then(() => player.play()).catch(() => undefined);
  }

  private applyVolumes() {
    if (!this.initialized) return;
    const audible = this.active && !this.settings.mute;
    if (this.music) {
      this.music.volume = audible ? Math.max(0, Math.min(1, this.settings.music / 100 * .20)) : 0;
      if (audible && this.settings.music > 0) {
        if (!this.music.playing) this.music.play();
      } else if (this.music.playing) {
        this.music.pause();
      }
    }
  }
}

export const gameAudio = new GameAudioAdapter();
