import { useEffect, useRef } from 'react';
import { CharacterId, SkinId } from '../types';
import { EnemySpriteKey, getCharacterCanvas, getEnemyCanvas, SpriteFrameKey } from '../game/sprites';

interface CharProps {
  characterId: CharacterId;
  skinId?: SkinId;
  frame?: SpriteFrameKey;
  animate?: boolean;
  size?: number;
  className?: string;
}

export function CharacterSprite({
  characterId,
  skinId = 'default',
  frame = 'idle0',
  animate = false,
  size = 64,
  className = '',
}: CharProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let frameIdx = 0;

    const render = (f: SpriteFrameKey) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      const src = getCharacterCanvas(characterId, f, skinId, 4);
      ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
    };

    render(frame);
    if (!animate) return;

    const id = window.setInterval(() => {
      frameIdx = (frameIdx + 1) % 2;
      render(frameIdx === 0 ? 'idle0' : 'idle1');
    }, 420);

    return () => window.clearInterval(id);
  }, [characterId, skinId, frame, animate]);

  return (
    <canvas
      ref={ref}
      width={64}
      height={64}
      style={{ width: size, height: size }}
      className={`pixelated shrink-0 ${className}`}
    />
  );
}

interface EnemyProps {
  spriteKey: EnemySpriteKey;
  size?: number;
  className?: string;
}

export function EnemySprite({ spriteKey, size = 64, className = '' }: EnemyProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    const src = getEnemyCanvas(spriteKey, 4);
    ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
  }, [spriteKey]);

  return (
    <canvas
      ref={ref}
      width={64}
      height={64}
      style={{ width: size, height: size }}
      className={`pixelated shrink-0 ${className}`}
    />
  );
}
