import { STAGES } from '../data/catalog';
import { CharacterId, SkinId, StageDefinition } from '../types';
import { buildLevel, EnemySpawn, LevelData, PlatformDef } from './levels';
import { drawPixelCoin, drawPixelHeart, getCharacterCanvas, getEnemyCanvas, SpriteFrameKey } from './sprites';
import { soundService } from '../services/sound';

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  score: number;
  coins: number;
  totalCoins: number;
  progressPct: number;
  shieldActive: boolean;
  doubleCoinTimer: number;
  playTimeSec: number;
  revivalsUsed: number;
  maxRevivals: number;
  bossReached: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onTriggerRevivalQuiz: () => void;
  onTriggerBossQuiz: () => void;
  onStageClear: (summary: { score: number; coins: number; totalCoins: number; playTimeSec: number; revivalsUsed: number }) => void;
  onPauseRequest: () => void;
}

interface RuntimePlatform extends PlatformDef {
  baseX: number;
  baseY: number;
  dx: number;
  dy: number;
}

interface RuntimeEnemy extends EnemySpawn {
  alive: boolean;
  vx: number;
  hitFlash: number;
  bobOffset: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface AttackWave {
  x: number;
  y: number;
  vx: number;
  life: number;
}

export class KoreanQuestEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private stage: StageDefinition;
  private level: LevelData;
  private characterId: CharacterId;
  private skinId: SkinId;
  private callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastTs = 0;
  private animTime = 0;
  private frozen = false;
  private stageEnded = false;

  // Player state
  private px = 90;
  private py = 380;
  private pw = 42;
  private ph = 48;
  private pvx = 0;
  private pvy = 0;
  private facing: 1 | -1 = 1;
  private onGround = false;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private attackTimer = 0;
  private attackCooldown = 0;
  private invulnTimer = 0;
  private hitFlashTimer = 0;
  private shieldActive = false;
  private doubleCoinTimer = 0;

  // Game stats
  private hp = 3;
  private readonly maxHp = 3;
  private score = 0;
  private coinsCollected = 0;
  private totalCoins = 0;
  private playTimeSec = 0;
  private revivalsUsed = 0;
  private readonly maxRevivals = 3;
  private bossTriggered = false;
  private checkpointX = 90;
  private checkpointY = 380;
  private activeCheckpointIdx = -1;

  // Camera & juice
  private camX = 0;
  private shakeTimer = 0;

  // Entities
  private platforms: RuntimePlatform[] = [];
  private enemies: RuntimeEnemy[] = [];
  private coins: { x: number; y: number; collected: boolean }[] = [];
  private hearts: { x: number; y: number; collected: boolean }[] = [];
  private particles: Particle[] = [];
  private floats: FloatingText[] = [];
  private waves: AttackWave[] = [];

  // Inputs
  private keys = {
    left: false,
    right: false,
    jumpHeld: false,
  };
  private hudThrottle = 0;

  constructor(
    canvas: HTMLCanvasElement,
    stageId: string,
    characterId: CharacterId,
    skinId: SkinId,
    callbacks: EngineCallbacks
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.stage = STAGES.find((s) => s.id === stageId) || STAGES[0];
    this.level = buildLevel(this.stage.id);
    this.characterId = characterId;
    this.skinId = skinId;
    this.callbacks = callbacks;

    this.initEntities();
    this.bindKeyboard();
  }

  private initEntities() {
    this.px = this.level.spawnX;
    this.py = this.level.spawnY;
    this.checkpointX = this.level.spawnX;
    this.checkpointY = this.level.spawnY;
    this.activeCheckpointIdx = -1;
    this.pvx = 0;
    this.pvy = 0;
    this.facing = 1;
    this.onGround = false;
    this.hp = this.maxHp;
    this.score = 0;
    this.coinsCollected = 0;
    this.playTimeSec = 0;
    this.revivalsUsed = 0;
    this.bossTriggered = false;
    this.stageEnded = false;
    this.invulnTimer = 0;
    this.shieldActive = false;
    this.doubleCoinTimer = 0;
    this.camX = 0;

    this.platforms = this.level.platforms.map((p) => ({
      ...p,
      baseX: p.x,
      baseY: p.y,
      dx: 0,
      dy: 0,
    }));

    this.enemies = this.level.enemies.map((e, i) => ({
      ...e,
      alive: true,
      vx: -e.speed,
      hitFlash: 0,
      bobOffset: i * 1.1,
    }));

    this.coins = this.level.coins.map((c) => ({ ...c, collected: false }));
    this.hearts = this.level.hearts.map((h) => ({ ...h, collected: false }));
    this.totalCoins = this.coins.length;
    this.particles = [];
    this.floats = [];
    this.waves = [];
    this.emitHud();
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', ' '].includes(e.key)) {
      e.preventDefault();
    }
    if (e.key === 'Escape') {
      this.callbacks.onPauseRequest();
      return;
    }
    if (this.frozen || this.stageEnded) return;

    const k = e.key.toLowerCase();
    if (e.key === 'ArrowLeft' || k === 'a') this.keys.left = true;
    if (e.key === 'ArrowRight' || k === 'd') this.keys.right = true;
    if (e.key === ' ' || e.key === 'ArrowUp' || k === 'w') {
      if (!this.keys.jumpHeld) this.jumpBufferTimer = 0.14;
      this.keys.jumpHeld = true;
    }
    if (k === 'j') this.triggerAttack();
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (e.key === 'ArrowLeft' || k === 'a') this.keys.left = false;
    if (e.key === 'ArrowRight' || k === 'd') this.keys.right = false;
    if (e.key === ' ' || e.key === 'ArrowUp' || k === 'w') {
      this.keys.jumpHeld = false;
    }
  };

  private bindKeyboard() {
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
  }

  setInput(control: 'left' | 'right' | 'jump', pressed: boolean) {
    if (control === 'left') this.keys.left = pressed;
    if (control === 'right') this.keys.right = pressed;
    if (control === 'jump') {
      if (pressed && !this.keys.jumpHeld) this.jumpBufferTimer = 0.14;
      this.keys.jumpHeld = pressed;
    }
  }

  triggerAttack() {
    if (this.frozen || this.stageEnded || this.attackCooldown > 0) return;
    this.attackTimer = 0.2;
    this.attackCooldown = 0.34;
    soundService.playAttack();

    this.waves.push({
      x: this.facing === 1 ? this.px + this.pw : this.px - 20,
      y: this.py + 14,
      vx: this.facing * 420,
      life: 0.36,
    });

    // Immediate melee hit check
    const ax = this.facing === 1 ? this.px + this.pw - 4 : this.px - 44;
    const ay = this.py - 4;
    const aw = 48;
    const ah = this.ph + 8;
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      if (this.rectOverlap(ax, ay, aw, ah, enemy.x, enemy.y, 44, 44)) {
        this.damageEnemy(enemy, 1);
      }
    }
  }

  usePotion(): boolean {
    if (this.hp >= this.maxHp) return false;
    this.hp = Math.min(this.maxHp, this.hp + 1);
    this.spawnFloat(this.px + 10, this.py - 12, '❤️ +1', '#FF6B6B');
    this.spawnBurst(this.px + this.pw / 2, this.py + this.ph / 2, '#FFB5B5', 10);
    soundService.playCheckpoint();
    this.emitHud();
    return true;
  }

  activateShield(): boolean {
    if (this.shieldActive) return false;
    this.shieldActive = true;
    this.spawnFloat(this.px, this.py - 12, 'SHIELD!', '#5A9BE6');
    this.spawnBurst(this.px + this.pw / 2, this.py + this.ph / 2, '#A8D8FF', 10);
    soundService.playCheckpoint();
    this.emitHud();
    return true;
  }

  activateDoubleCoin(): boolean {
    this.doubleCoinTimer = 30;
    this.spawnFloat(this.px, this.py - 12, '2x COIN!', '#F5B935');
    soundService.playCheckpoint();
    this.emitHud();
    return true;
  }

  setFrozen(isFrozen: boolean) {
    this.frozen = isFrozen;
    if (isFrozen) {
      this.keys.left = false;
      this.keys.right = false;
      this.keys.jumpHeld = false;
    } else {
      this.lastTs = performance.now();
    }
  }

  revivePlayer() {
    this.revivalsUsed++;
    this.hp = 1;
    this.px = this.checkpointX;
    this.py = this.checkpointY - 58;
    this.pvx = 0;
    this.pvy = 0;
    this.invulnTimer = 3.0; // PRD: 3s invincibility after revival
    this.frozen = false;
    this.lastTs = performance.now();
    this.spawnFloat(this.px, this.py - 14, '부활! +1❤️', '#38A178');
    this.spawnBurst(this.px + this.pw / 2, this.py + this.ph / 2, '#A8E6CF', 18);
    soundService.playRevive();
    this.emitHud();
  }

  completeBossClear() {
    this.stageEnded = true;
    this.frozen = false;
    this.score += 300;
    soundService.playVictory();
    this.spawnBurst(this.px + this.pw / 2, this.py, '#FFE58A', 26);
    this.callbacks.onStageClear({
      score: this.score,
      coins: this.coinsCollected,
      totalCoins: this.totalCoins,
      playTimeSec: Math.round(this.playTimeSec),
      revivalsUsed: this.revivalsUsed,
    });
  }

  restart() {
    this.frozen = false;
    this.initEntities();
    soundService.setBgm('stage');
    this.lastTs = performance.now();
  }

  start() {
    this.lastTs = performance.now();
    const loop = (ts: number) => {
      const rawDt = (ts - this.lastTs) / 1000;
      this.lastTs = ts;
      const dt = Math.min(0.05, Math.max(0, rawDt));

      if (!this.frozen && !this.stageEnded) {
        this.update(dt);
      }
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  destroy() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
  }

  private update(dt: number) {
    this.animTime += dt;
    this.playTimeSec += dt;

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.attackTimer > 0) this.attackTimer = Math.max(0, this.attackTimer - dt);
    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.doubleCoinTimer > 0) this.doubleCoinTimer = Math.max(0, this.doubleCoinTimer - dt);
    if (this.coyoteTimer > 0) this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    // Update moving platforms
    for (const p of this.platforms) {
      if (p.kind !== 'moving') continue;
      const oldX = p.x;
      const oldY = p.y;
      const offset = Math.sin(this.animTime * (p.moveSpeed || 2)) * (p.moveRange || 50);
      if (p.moveAxis === 'x') p.x = p.baseX + offset;
      else p.y = p.baseY + offset;
      p.dx = p.x - oldX;
      p.dy = p.y - oldY;
    }

    // Horizontal movement
    const speed = 265;
    if (this.keys.left && !this.keys.right) {
      this.pvx = -speed;
      this.facing = -1;
    } else if (this.keys.right && !this.keys.left) {
      this.pvx = speed;
      this.facing = 1;
    } else {
      this.pvx *= 0.72;
      if (Math.abs(this.pvx) < 4) this.pvx = 0;
    }

    // Jump with coyote time & jump buffer
    if (this.jumpBufferTimer > 0 && (this.onGround || this.coyoteTimer > 0)) {
      this.pvy = -570;
      this.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      soundService.playJump();
      this.spawnBurst(this.px + this.pw / 2, this.py + this.ph, '#FFF8E7', 6);
    }

    // Variable jump gravity
    const gravity = this.pvy < 0 && !this.keys.jumpHeld ? 1900 : 1380;
    this.pvy = Math.min(820, this.pvy + gravity * dt);

    // Move X + collide
    this.px += this.pvx * dt;
    this.px = Math.max(8, Math.min(this.level.worldWidth - this.pw - 8, this.px));
    for (const p of this.platforms) {
      if (this.rectOverlap(this.px, this.py, this.pw, this.ph, p.x, p.y, p.w, p.h)) {
        if (this.pvx > 0) this.px = p.x - this.pw;
        else if (this.pvx < 0) this.px = p.x + p.w;
      }
    }

    // Move Y + collide
    const wasGrounded = this.onGround;
    this.onGround = false;
    this.py += this.pvy * dt;

    for (const p of this.platforms) {
      if (this.rectOverlap(this.px, this.py, this.pw, this.ph, p.x, p.y, p.w, p.h)) {
        if (this.pvy >= 0 && this.py + this.ph - this.pvy * dt <= p.y + 18) {
          this.py = p.y - this.ph;
          this.pvy = 0;
          this.onGround = true;
          if (p.kind === 'moving') {
            this.px += p.dx;
            this.py += p.dy;
          }
        } else if (this.pvy < 0) {
          this.py = p.y + p.h;
          this.pvy = 0;
        }
      }
    }

    if (wasGrounded && !this.onGround && this.pvy >= 0) {
      this.coyoteTimer = 0.12;
    }

    // Fall into pit
    if (this.py > this.level.worldHeight + 40) {
      this.hurtPlayer(true);
    }

    // Checkpoints
    this.level.checkpoints.forEach((cp, idx) => {
      if (idx > this.activeCheckpointIdx && Math.abs(this.px - cp.x) < 48 && Math.abs(this.py + this.ph - cp.y) < 90) {
        this.activeCheckpointIdx = idx;
        this.checkpointX = cp.x;
        this.checkpointY = cp.y - 4;
        this.score += 50;
        this.spawnFloat(cp.x - 16, cp.y - 72, 'CHECKPOINT!', '#38A178');
        this.spawnBurst(cp.x, cp.y - 36, '#A8E6CF', 12);
        soundService.playCheckpoint();
      }
    });

    // Coins
    const coinMult = this.doubleCoinTimer > 0 ? 2 : 1;
    for (const c of this.coins) {
      if (c.collected) continue;
      if (this.rectOverlap(this.px, this.py, this.pw, this.ph, c.x, c.y, 26, 26)) {
        c.collected = true;
        this.coinsCollected += coinMult;
        this.score += 20 * coinMult;
        soundService.playCoin();
        this.spawnBurst(c.x + 13, c.y + 13, '#FFE58A', 6);
        this.spawnFloat(c.x, c.y - 8, `+${coinMult}`, '#F5B935');
      }
    }

    // Hearts
    for (const h of this.hearts) {
      if (h.collected) continue;
      if (this.rectOverlap(this.px, this.py, this.pw, this.ph, h.x, h.y, 28, 28)) {
        h.collected = true;
        if (this.hp < this.maxHp) {
          this.hp++;
          this.spawnFloat(h.x, h.y - 8, '❤️ +1', '#FF6B6B');
        } else {
          this.score += 100;
          this.spawnFloat(h.x, h.y - 8, '+100', '#FF6B6B');
        }
        soundService.playCheckpoint();
      }
    }

    // Hazards
    for (const hz of this.level.hazards) {
      if (this.rectOverlap(this.px + 4, this.py + 4, this.pw - 8, this.ph - 6, hz.x, hz.y, hz.w, hz.h)) {
        this.hurtPlayer(false);
      }
    }

    // Attack waves
    for (const w of this.waves) {
      w.x += w.vx * dt;
      w.life -= dt;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (this.rectOverlap(w.x, w.y, 24, 24, e.x, e.y, 44, 44)) {
          w.life = 0;
          this.damageEnemy(e, 1);
        }
      }
    }
    this.waves = this.waves.filter((w) => w.life > 0);

    // Enemies
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (e.hitFlash > 0) e.hitFlash -= dt;
      e.x += e.vx * dt;
      if (e.x <= e.patrolMinX) {
        e.x = e.patrolMinX;
        e.vx = Math.abs(e.speed);
      } else if (e.x >= e.patrolMaxX) {
        e.x = e.patrolMaxX;
        e.vx = -Math.abs(e.speed);
      }
      const ey = e.flying ? e.y + Math.sin(this.animTime * 4 + e.bobOffset) * 14 : e.y;

      if (this.rectOverlap(this.px + 4, this.py + 4, this.pw - 8, this.ph - 6, e.x + 4, ey + 4, 38, 38)) {
        // Stomp check
        if (this.pvy > 100 && this.py + this.ph - this.pvy * dt <= ey + 20) {
          this.pvy = -420;
          this.damageEnemy(e, 2);
        } else {
          this.hurtPlayer(false);
        }
      }
    }

    // Boss encounter trigger
    if (!this.bossTriggered && this.px + this.pw >= this.level.bossX - 180) {
      this.bossTriggered = true;
      this.frozen = true;
      soundService.playBossAppear();
      soundService.setBgm('boss');
      this.callbacks.onTriggerBossQuiz();
    }

    // Particles & floating texts
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 420 * dt;
      pt.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    for (const fl of this.floats) {
      fl.y -= 36 * dt;
      fl.life -= dt;
    }
    this.floats = this.floats.filter((f) => f.life > 0);

    // Smooth camera
    const targetCamX = Math.max(
      0,
      Math.min(this.level.worldWidth - this.getViewWidth(), this.px - this.getViewWidth() * 0.34 + this.facing * 40)
    );
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 8);

    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.08) {
      this.hudThrottle = 0;
      this.emitHud();
    }
  }

  private damageEnemy(enemy: RuntimeEnemy, dmg: number) {
    enemy.hp -= dmg;
    enemy.hitFlash = 0.14;
    if (enemy.hp <= 0) {
      enemy.alive = false;
      this.score += 60;
      soundService.playEnemyDefeat();
      this.spawnBurst(enemy.x + 22, enemy.y + 22, '#FFB5B5', 12);
      this.spawnFloat(enemy.x, enemy.y - 6, '+60', '#38A178');
    } else {
      soundService.playHit();
      this.spawnBurst(enemy.x + 22, enemy.y + 22, '#FFE58A', 6);
    }
  }

  private hurtPlayer(fromPit: boolean) {
    if (!fromPit && this.invulnTimer > 0) return;

    if (!fromPit && this.shieldActive) {
      this.shieldActive = false;
      this.invulnTimer = 1.6;
      this.spawnFloat(this.px, this.py - 12, '방어!', '#5A9BE6');
      this.spawnBurst(this.px + this.pw / 2, this.py + this.ph / 2, '#A8D8FF', 12);
      soundService.playCheckpoint();
      this.emitHud();
      return;
    }

    this.hp = Math.max(0, this.hp - 1);
    this.invulnTimer = 2.0; // PRD: 2s invincibility after hit
    this.hitFlashTimer = 0.25;
    this.shakeTimer = 0.22;
    soundService.playHit();
    this.spawnBurst(this.px + this.pw / 2, this.py + this.ph / 2, '#FF7F7F', 12);

    if (fromPit && this.hp > 0) {
      this.px = this.checkpointX;
      this.py = this.checkpointY - 58;
      this.pvx = 0;
      this.pvy = 0;
      this.spawnFloat(this.px, this.py - 12, '체크포인트 복귀', '#FF7F7F');
    } else if (!fromPit) {
      this.pvy = -280;
    }

    if (this.hp <= 0) {
      this.frozen = true;
      this.emitHud();
      this.callbacks.onTriggerRevivalQuiz();
      return;
    }

    this.emitHud();
  }

  private spawnBurst(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 70 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        size: 4 + Math.random() * 4,
        color,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
      });
    }
  }

  private spawnFloat(x: number, y: number, text: string, color: string) {
    this.floats.push({ x, y, text, color, life: 0.85 });
  }

  private rectOverlap(ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  private getViewWidth() {
    const h = this.level.worldHeight;
    const aspect = this.canvas.width / Math.max(1, this.canvas.height);
    return Math.min(1150, Math.max(540, h * aspect));
  }

  private emitHud() {
    const progressPct = Math.max(0, Math.min(100, Math.round((this.px / (this.level.bossX - 180)) * 100)));
    this.callbacks.onHudUpdate({
      hp: this.hp,
      maxHp: this.maxHp,
      score: this.score,
      coins: this.coinsCollected,
      totalCoins: this.totalCoins,
      progressPct,
      shieldActive: this.shieldActive,
      doubleCoinTimer: Math.ceil(this.doubleCoinTimer),
      playTimeSec: Math.round(this.playTimeSec),
      revivalsUsed: this.revivalsUsed,
      maxRevivals: this.maxRevivals,
      bossReached: this.bossTriggered,
    });
  }

  private render() {
    const ctx = this.ctx;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const viewW = this.getViewWidth();
    const scale = cw / viewW;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.scale(scale, ch / this.level.worldHeight);

    const shakeX = this.shakeTimer > 0 ? (Math.random() - 0.5) * 8 : 0;
    const shakeY = this.shakeTimer > 0 ? (Math.random() - 0.5) * 6 : 0;

    // 1. Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, this.level.worldHeight);
    sky.addColorStop(0, this.stage.skyTop);
    sky.addColorStop(1, this.stage.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, viewW, this.level.worldHeight);

    // 2. Parallax background theme
    this.renderParallax(ctx, viewW);

    ctx.save();
    ctx.translate(-Math.round(this.camX) + shakeX, shakeY);

    // 3. Platforms
    for (const p of this.platforms) {
      if (p.x + p.w < this.camX - 60 || p.x > this.camX + viewW + 60) continue;
      this.renderPlatform(ctx, p);
    }

    // 4. Hazards
    for (const hz of this.level.hazards) {
      this.renderHazard(ctx, hz.x, hz.y, hz.w, hz.h);
    }

    // 5. Checkpoints
    this.level.checkpoints.forEach((cp, idx) => {
      const lit = idx <= this.activeCheckpointIdx;
      ctx.fillStyle = '#30304A';
      ctx.fillRect(cp.x - 4, cp.y - 68, 8, 68);
      ctx.fillStyle = lit ? '#A8E6CF' : '#D8DEE9';
      ctx.fillRect(cp.x + 4, cp.y - 64, 34, 22);
      ctx.strokeStyle = '#30304A';
      ctx.lineWidth = 3;
      ctx.strokeRect(cp.x + 4, cp.y - 64, 34, 22);
      if (lit) {
        ctx.fillStyle = '#38A178';
        ctx.fillRect(cp.x + 12, cp.y - 58, 18, 10);
      }
    });

    // 6. Coins & Hearts
    for (const c of this.coins) {
      if (c.collected) continue;
      const bob = Math.sin(this.animTime * 4 + c.x * 0.02) * 4;
      drawPixelCoin(ctx, c.x, c.y + bob, 22, this.animTime * 6 + c.x * 0.05);
    }
    for (const h of this.hearts) {
      if (h.collected) continue;
      const bob = Math.sin(this.animTime * 4 + h.x) * 4;
      drawPixelHeart(ctx, h.x, h.y + bob, 28);
    }

    // 7. Enemies
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const ey = e.flying ? e.y + Math.sin(this.animTime * 4 + e.bobOffset) * 14 : e.y;
      const sprite = getEnemyCanvas(e.sprite, 3);
      ctx.save();
      if (e.vx > 0) {
        ctx.translate(e.x + 48, ey);
        ctx.scale(-1, 1);
        ctx.drawImage(sprite, 0, 0, 48, 48);
      } else {
        ctx.drawImage(sprite, e.x, ey, 48, 48);
      }
      ctx.restore();
      if (e.hitFlash > 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect(e.x + 4, ey + 4, 40, 40);
      }
      if (e.hp > 1) {
        ctx.fillStyle = '#30304A';
        ctx.fillRect(e.x + 6, ey - 10, 36, 7);
        ctx.fillStyle = '#FF7F7F';
        ctx.fillRect(e.x + 8, ey - 8, 32, 3);
      }
    }

    // 8. Boss standing at stage end
    const bossSprite = getEnemyCanvas(this.level.bossSprite, 6);
    const bossBob = Math.sin(this.animTime * 3) * 6;
    ctx.drawImage(bossSprite, this.level.bossX, this.level.bossY + bossBob, 96, 96);
    // Boss nameplate
    ctx.fillStyle = '#30304A';
    ctx.fillRect(this.level.bossX - 10, this.level.bossY - 26 + bossBob, 116, 20);
    ctx.fillStyle = '#FFE58A';
    ctx.font = 'bold 12px "Noto Sans KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BOSS', this.level.bossX + 48, this.level.bossY - 12 + bossBob);

    // 9. Attack waves
    for (const w of this.waves) {
      ctx.fillStyle = '#FFE58A';
      ctx.fillRect(w.x, w.y, 24, 14);
      ctx.strokeStyle = '#30304A';
      ctx.lineWidth = 2;
      ctx.strokeRect(w.x, w.y, 24, 14);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(w.x + 6, w.y + 4, 12, 6);
    }

    // 10. Player
    this.renderPlayer(ctx);

    // 11. Particles
    for (const pt of this.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // 12. Floating texts
    ctx.font = 'bold 16px "Jua", "Noto Sans KR", sans-serif';
    ctx.textAlign = 'center';
    for (const fl of this.floats) {
      ctx.globalAlpha = Math.min(1, fl.life * 1.4);
      ctx.fillStyle = '#30304A';
      ctx.fillText(fl.text, fl.x + 2, fl.y + 2);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
    ctx.restore();
  }

  private renderPlayer(ctx: CanvasRenderingContext2D) {
    // Blink when invincible
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 12) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    let frame: SpriteFrameKey = 'idle0';
    if (this.hitFlashTimer > 0) frame = 'hit';
    else if (this.attackTimer > 0) frame = 'attack';
    else if (!this.onGround) frame = 'jump';
    else if (Math.abs(this.pvx) > 20) frame = Math.floor(this.animTime * 10) % 2 === 0 ? 'walk0' : 'walk1';
    else frame = Math.floor(this.animTime * 2.5) % 2 === 0 ? 'idle0' : 'idle1';

    const sprite = getCharacterCanvas(this.characterId, frame, this.skinId, 4);

    // Soft ground shadow
    if (this.onGround) {
      ctx.fillStyle = 'rgba(48,48,74,0.22)';
      ctx.fillRect(this.px + 6, this.py + this.ph - 3, this.pw - 12, 6);
    }

    ctx.save();
    if (this.facing === -1) {
      ctx.translate(this.px + this.pw + 6, this.py - 8);
      ctx.scale(-1, 1);
      ctx.drawImage(sprite, 0, 0, 56, 56);
    } else {
      ctx.drawImage(sprite, this.px - 6, this.py - 8, 56, 56);
    }
    ctx.restore();

    if (this.shieldActive) {
      ctx.strokeStyle = '#5A9BE6';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.px + this.pw / 2, this.py + this.ph / 2, 32, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
  }

  private renderPlatform(ctx: CanvasRenderingContext2D, p: RuntimePlatform) {
    const theme = this.stage.theme;
    const topColor =
      theme === 'campus' ? '#8BD48E' : theme === 'mart' ? '#FFE58A' : '#FFB085';
    const bodyColor =
      theme === 'campus'
        ? p.kind === 'brick'
          ? '#D4846A'
          : '#B57B52'
        : theme === 'mart'
        ? p.kind === 'brick'
          ? '#6EC1E4'
          : '#E8A87C'
        : p.kind === 'brick'
        ? '#D96B52'
        : '#B87654';

    // Shadow
    ctx.fillStyle = 'rgba(48,48,74,0.18)';
    ctx.fillRect(p.x + 4, p.y + 6, p.w, Math.min(p.h, 30));

    ctx.fillStyle = bodyColor;
    ctx.fillRect(p.x, p.y, p.w, p.h);

    // Top turf/trim
    ctx.fillStyle = p.kind === 'moving' ? '#C8B6FF' : topColor;
    ctx.fillRect(p.x, p.y, p.w, 12);

    // Pixel tile stripes
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let x = p.x + 8; x < p.x + p.w - 16; x += 36) {
      ctx.fillRect(x, p.y + 3, 18, 4);
    }

    // Crisp outline
    ctx.strokeStyle = '#30304A';
    ctx.lineWidth = 3;
    ctx.strokeRect(p.x, p.y, p.w, p.h);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + 12);
    ctx.lineTo(p.x + p.w, p.y + 12);
    ctx.stroke();
  }

  private renderHazard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
    const spikeW = 18;
    const count = Math.floor(w / spikeW);
    for (let i = 0; i < count; i++) {
      const sx = x + i * spikeW;
      ctx.fillStyle = '#FF6B6B';
      ctx.strokeStyle = '#30304A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(sx, y + h);
      ctx.lineTo(sx + spikeW / 2, y);
      ctx.lineTo(sx + spikeW, y + h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  private renderParallax(ctx: CanvasRenderingContext2D, viewW: number) {
    // Drifting clouds
    const cloudOffset = (this.camX * 0.1 + this.animTime * 10) % (viewW + 240);
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 220 - cloudOffset + viewW * 2) % (viewW + 240)) - 100;
      const cy = 50 + (i % 3) * 44;
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fillRect(cx, cy, 80, 22);
      ctx.fillRect(cx + 14, cy - 14, 48, 18);
      ctx.fillStyle = 'rgba(168,216,255,0.35)';
      ctx.fillRect(cx, cy + 16, 80, 6);
    }

    if (this.stage.theme === 'campus') {
      // Distant campus mountains + Namsan hint
      const mx = -(this.camX * 0.12) % 600;
      for (let i = -1; i < 3; i++) {
        const bx = mx + i * 600;
        ctx.fillStyle = '#B8E0C8';
        ctx.fillRect(bx + 40, 280, 260, 220);
        ctx.fillRect(bx + 90, 240, 160, 50);
        // Brick university hall
        ctx.fillStyle = '#E5B0A8';
        ctx.fillRect(bx + 330, 250, 180, 220);
        ctx.fillStyle = '#30304A';
        ctx.fillRect(bx + 320, 238, 200, 14);
        ctx.fillStyle = '#FFF8E7';
        for (let wx = 0; wx < 4; wx++) {
          ctx.fillRect(bx + 350 + wx * 38, 275, 22, 26);
          ctx.fillRect(bx + 350 + wx * 38, 320, 22, 26);
        }
        // Cherry blossom trees
        ctx.fillStyle = '#8D5B3C';
        ctx.fillRect(bx + 260, 345, 16, 110);
        ctx.fillStyle = '#FFC2D1';
        ctx.fillRect(bx + 230, 295, 76, 56);
        ctx.fillStyle = '#FFE0E9';
        ctx.fillRect(bx + 240, 283, 52, 20);
      }
    } else if (this.stage.theme === 'mart') {
      // Seoul convenience mart shelves & neon awning stripes
      const sx = -(this.camX * 0.18) % 440;
      for (let i = -1; i < 4; i++) {
        const bx = sx + i * 440;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(bx + 30, 210, 190, 250);
        ctx.fillStyle = '#38A178';
        ctx.fillRect(bx + 30, 200, 190, 18);
        ctx.fillStyle = '#FF7F7F';
        ctx.fillRect(bx + 30, 218, 190, 8);
        // Colorful shelf items
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 5; c++) {
            ctx.fillStyle = ['#FFE58A', '#FFB5B5', '#A8D8FF', '#C8B6FF', '#A8E6CF'][(c + r) % 5];
            ctx.fillRect(bx + 46 + c * 32, 248 + r * 52, 22, 32);
          }
        }
        // Signpost
        ctx.fillStyle = '#30304A';
        ctx.fillRect(bx + 280, 190, 100, 44);
        ctx.fillStyle = '#FFE58A';
        ctx.font = 'bold 16px "Jua", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('1+1 할인', bx + 330, 218);
      }
    } else {
      // Sunset food alley stalls & lanterns
      const fx = -(this.camX * 0.16) % 460;
      for (let i = -1; i < 4; i++) {
        const bx = fx + i * 460;
        // Distant Hanok roofline
        ctx.fillStyle = '#D9A79C';
        ctx.fillRect(bx + 40, 240, 210, 210);
        ctx.fillStyle = '#4A4458';
        ctx.fillRect(bx + 24, 222, 242, 24);
        // Glowing red lantern string
        for (let l = 0; l < 4; l++) {
          const lx = bx + 275 + l * 42;
          ctx.fillStyle = '#FF7F7F';
          ctx.fillRect(lx, 175 + (l % 2) * 8, 22, 28);
          ctx.fillStyle = '#FFE58A';
          ctx.fillRect(lx + 4, 183 + (l % 2) * 8, 14, 12);
        }
        // Warm food stall awning
        ctx.fillStyle = '#FFF1D6';
        ctx.fillRect(bx + 60, 310, 160, 130);
        ctx.fillStyle = '#FF6B6B';
        ctx.fillRect(bx + 50, 290, 180, 26);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(bx + 80, 290, 24, 26);
        ctx.fillRect(bx + 140, 290, 24, 26);
      }
    }
  }
}
