import { useEffect, useRef } from 'react';
import { CharacterId, SkinId } from '../types';
import { getCharacterCanvas } from './sprites';

interface Props {
  characterId: CharacterId;
  skinId: SkinId;
}

export function MainSceneCanvas({ characterId, skinId }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;
    let t = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      t += 0.016;
      const w = canvas.width;
      const h = canvas.height;
      ctx.imageSmoothingEnabled = false;

      // Sky gradient (warm pastel Seoul daytime)
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
      sky.addColorStop(0, '#7EC4FF');
      sky.addColorStop(0.55, '#BCE4FF');
      sky.addColorStop(1, '#FFF6E5');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Soft pixel sun
      const sx = w * 0.82;
      const sy = h * 0.16;
      ctx.fillStyle = 'rgba(255,229,138,0.45)';
      ctx.fillRect(sx - 44, sy - 44, 88, 88);
      ctx.fillStyle = '#FFE58A';
      ctx.fillRect(sx - 28, sy - 28, 56, 56);

      // Drifting pixel clouds
      for (let i = 0; i < 6; i++) {
        const cx = ((i * 290 + t * (14 + (i % 3) * 6)) % (w + 260)) - 130;
        const cy = 60 + (i % 3) * 58;
        ctx.fillStyle = '#FFFDF8';
        ctx.fillRect(cx, cy, 92, 22);
        ctx.fillRect(cx + 18, cy - 14, 52, 18);
        ctx.fillStyle = '#DDF0FF';
        ctx.fillRect(cx, cy + 16, 92, 6);
      }

      const horizonY = h * 0.62;

      // Namsan mountain silhouette
      ctx.fillStyle = '#89C5A8';
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(w * 0.18, horizonY - 120);
      ctx.lineTo(w * 0.42, horizonY - 105);
      ctx.lineTo(w * 0.58, horizonY - 175);
      ctx.lineTo(w * 0.78, horizonY - 95);
      ctx.lineTo(w, horizonY - 40);
      ctx.lineTo(w, horizonY);
      ctx.closePath();
      ctx.fill();

      // Namsan Seoul Tower on peak
      const tx = Math.round(w * 0.58);
      const ty = Math.round(horizonY - 175);
      ctx.fillStyle = '#30304A';
      ctx.fillRect(tx - 5, ty - 78, 10, 82);
      ctx.fillStyle = '#FFF8E7';
      ctx.fillRect(tx - 3, ty - 76, 6, 78);
      ctx.fillStyle = '#30304A';
      ctx.fillRect(tx - 16, ty - 56, 32, 18);
      ctx.fillStyle = '#FFB5B5';
      ctx.fillRect(tx - 13, ty - 53, 26, 12);
      ctx.fillStyle = '#30304A';
      ctx.fillRect(tx - 2, ty - 110, 4, 34);
      // Blinking beacon
      if (Math.floor(t * 2) % 2 === 0) {
        ctx.fillStyle = '#FF6B6B';
        ctx.fillRect(tx - 4, ty - 114, 8, 8);
      }

      // Seoul pastel city skyline
      const buildings = [
        { x: 0.04, bw: 58, bh: 110, c: '#E5ECF6' },
        { x: 0.09, bw: 44, bh: 145, c: '#D6E4F0' },
        { x: 0.14, bw: 66, bh: 96, c: '#F5E1DA' },
        { x: 0.22, bw: 50, bh: 132, c: '#E8DFF5' },
        { x: 0.30, bw: 72, bh: 88, c: '#E2F0CB' },
        { x: 0.42, bw: 54, bh: 118, c: '#FFE5D9' },
        { x: 0.68, bw: 62, bh: 124, c: '#D8E2DC' },
        { x: 0.74, bw: 48, bh: 160, c: '#DCE8F7' },
        { x: 0.80, bw: 74, bh: 102, c: '#FDE2E4' },
        { x: 0.89, bw: 56, bh: 138, c: '#E2ECE9' },
        { x: 0.94, bw: 48, bh: 98, c: '#EAE4E9' },
      ];
      for (const b of buildings) {
        const bx = Math.round(b.x * w);
        const by = Math.round(horizonY - b.bh);
        ctx.fillStyle = b.c;
        ctx.fillRect(bx, by, b.bw, b.bh);
        ctx.fillStyle = 'rgba(48,48,74,0.16)';
        ctx.fillRect(bx + b.bw - 8, by, 8, b.bh);
        ctx.fillStyle = '#FFF8E7';
        for (let wy = by + 12; wy < horizonY - 18; wy += 22) {
          for (let wx = bx + 10; wx < bx + b.bw - 14; wx += 18) {
            ctx.fillRect(wx, wy, 8, 10);
          }
        }
      }

      // Han River water band
      const riverH = h * 0.16;
      const riverGrad = ctx.createLinearGradient(0, horizonY, 0, horizonY + riverH);
      riverGrad.addColorStop(0, '#72B8F2');
      riverGrad.addColorStop(1, '#589CD9');
      ctx.fillStyle = riverGrad;
      ctx.fillRect(0, horizonY, w, riverH);

      // Shimmering water pixels
      ctx.fillStyle = 'rgba(255,255,255,0.52)';
      for (let i = 0; i < 18; i++) {
        const rx = ((i * 110 + t * 24) % (w + 60)) - 30;
        const ry = horizonY + 12 + (i % 4) * (riverH / 5);
        ctx.fillRect(rx, ry, 28 + (i % 2) * 14, 4);
      }

      // Bridge silhouette
      ctx.fillStyle = '#FFF8E7';
      ctx.fillRect(0, horizonY + 18, w, 6);
      for (let px = 40; px < w; px += 120) {
        ctx.fillStyle = '#DCE8F7';
        ctx.fillRect(px, horizonY + 24, 12, 26);
      }

      // Foreground Han River Park promenade
      const groundY = Math.round(horizonY + riverH - 6);
      ctx.fillStyle = '#8AD496';
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.fillStyle = '#68B478';
      ctx.fillRect(0, groundY, w, 10);

      // Cream brick walking path
      ctx.fillStyle = '#F5E7CE';
      ctx.fillRect(0, groundY + 22, w, 34);
      ctx.fillStyle = '#E2CCA8';
      for (let px = 0; px < w; px += 48) {
        ctx.fillRect(px, groundY + 22, 4, 34);
      }

      // Swaying cherry blossom & ginkgo trees on sides
      const sway = Math.sin(t * 2.1) * 4;
      const trees = [
        { x: w * 0.08, crown: '#FFB5C8', top: '#FFE0E9' },
        { x: w * 0.17, crown: '#FFE082', top: '#FFF3BF' },
        { x: w * 0.84, crown: '#FFB5C8', top: '#FFE0E9' },
        { x: w * 0.93, crown: '#A8E6CF', top: '#D8F5EA' },
      ];
      for (const tr of trees) {
        ctx.fillStyle = '#8D5B3C';
        ctx.fillRect(tr.x - 10, groundY - 32, 20, 56);
        ctx.fillStyle = '#30304A';
        ctx.fillRect(tr.x - 44 + sway, groundY - 96, 88, 68);
        ctx.fillStyle = tr.crown;
        ctx.fillRect(tr.x - 40 + sway, groundY - 92, 80, 60);
        ctx.fillStyle = tr.top;
        ctx.fillRect(tr.x - 28 + sway, groundY - 102, 56, 20);
      }

      // Little pixel flowers along lawn
      for (let i = 0; i < 14; i++) {
        const fx = (i * (w / 13) + 18) % w;
        const fy = groundY + 66 + (i % 2) * 14;
        ctx.fillStyle = i % 2 === 0 ? '#FFB5B5' : '#FFE58A';
        ctx.fillRect(fx, fy, 8, 8);
        ctx.fillStyle = '#FFFDF8';
        ctx.fillRect(fx + 2, fy + 2, 4, 4);
      }

      // Ambient drifting character preview walking softly on bottom path
      const charFrame = Math.floor(t * 2.2) % 2 === 0 ? 'idle0' : 'idle1';
      const sprite = getCharacterCanvas(characterId, charFrame, skinId, 4);
      const bob = Math.abs(Math.sin(t * 2.6)) * 6;
      const charX = Math.round(w * 0.24);
      const charY = Math.round(groundY - 46 - bob);
      ctx.fillStyle = 'rgba(48,48,74,0.18)';
      ctx.fillRect(charX + 12, groundY + 26, 48, 8);
      if (w > 860) {
        ctx.drawImage(sprite, charX, charY, 72, 72);
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [characterId, skinId]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none pixelated"
      aria-hidden="true"
    />
  );
}
