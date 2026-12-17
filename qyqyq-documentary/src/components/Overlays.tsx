import React from 'react';
import { AbsoluteFill, Img, random, staticFile, useCurrentFrame } from 'remotion';
import { C, clamp01 } from '../theme';

/** Organic 35mm-style grain: 8 pre-baked tiles, re-positioned every frame (deterministic). */
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.075 }) => {
  const f = useCurrentFrame();
  const i = f % 8;
  const ox = Math.floor(random('gx' + f) * 512), oy = Math.floor(random('gy' + f) * 512);
  return (
    <AbsoluteFill style={{
      backgroundImage: `url(${staticFile(`fx/grain${i}.png`)})`, backgroundPosition: `${ox}px ${oy}px`,
      backgroundSize: '512px 512px', mixBlendMode: 'overlay', opacity, pointerEvents: 'none',
    }} />
  );
};

export const Vignette: React.FC<{ strength?: number; color?: string }> = ({ strength = 0.55, color = '4,11,22' }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse 78% 72% at 50% 48%, rgba(${color},0) 52%, rgba(${color},${strength}) 100%)`, pointerEvents: 'none' }} />
);

/** Soft directional scrim to seat typography (never a hard box). side: bottom|left|top|right|center */
export const Scrim: React.FC<{ side: 'bottom' | 'left' | 'top' | 'right' | 'bottomLeft' | 'bottomRight'; strength?: number; size?: number; opacity?: number }> = ({ side, strength = 0.72, size = 46, opacity = 1 }) => {
  const c = `rgba(5,13,26,`;
  const g: Record<string, string> = {
    bottom: `linear-gradient(0deg, ${c}${strength}) 0%, ${c}${strength * 0.55}) ${size * 0.45}%, ${c}0) ${size}%)`,
    top: `linear-gradient(180deg, ${c}${strength}) 0%, ${c}${strength * 0.5}) ${size * 0.45}%, ${c}0) ${size}%)`,
    left: `linear-gradient(90deg, ${c}${strength}) 0%, ${c}${strength * 0.55}) ${size * 0.5}%, ${c}0) ${size}%)`,
    right: `linear-gradient(270deg, ${c}${strength}) 0%, ${c}${strength * 0.55}) ${size * 0.5}%, ${c}0) ${size}%)`,
    bottomLeft: `radial-gradient(ellipse 70% 62% at 12% 100%, ${c}${strength}) 0%, ${c}${strength * 0.5}) 45%, ${c}0) 100%)`,
    bottomRight: `radial-gradient(ellipse 70% 62% at 88% 100%, ${c}${strength}) 0%, ${c}${strength * 0.5}) 45%, ${c}0) 100%)`,
  };
  return <AbsoluteFill style={{ background: g[side], opacity, pointerEvents: 'none' }} />;
};

/** Cinematic light sweep: a broad soft band of light crossing the frame (screen blend). */
export const LightSweep: React.FC<{ p: number; angle?: number; color?: string; intensity?: number; width?: number }> = ({ p, angle = 112, color = '255,226,170', intensity = 0.22, width = 16 }) => {
  if (p <= 0 || p >= 1) return null;
  const pos = -30 + p * 160;
  const a = Math.sin(Math.PI * p) * intensity;
  return (
    <AbsoluteFill style={{
      background: `linear-gradient(${angle}deg, rgba(${color},0) ${pos - width}%, rgba(${color},${a}) ${pos}%, rgba(${color},0) ${pos + width}%)`,
      mixBlendMode: 'screen', pointerEvents: 'none',
    }} />
  );
};

/** Warm optical glow (sun bloom / ceremonial light), positioned in % */
export const Glow: React.FC<{ x: number; y: number; r?: number; a?: number; color?: string }> = ({ x, y, r = 40, a = 0.3, color = '255,200,130' }) => (
  <AbsoluteFill style={{ background: `radial-gradient(circle at ${x}% ${y}%, rgba(${color},${a}) 0%, rgba(${color},${a * 0.35}) ${r * 0.4}%, rgba(${color},0) ${r}%)`, mixBlendMode: 'screen', pointerEvents: 'none' }} />
);

/** Scope (2.39:1) letterbox bars; amount 0..1 animates them in. */
export const Letterbox: React.FC<{ amount: number }> = ({ amount }) => {
  const h = (1080 - 1920 / 2.39) / 2 * clamp01(amount);
  if (h <= 0.5) return null;
  return (
    <>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: h, background: C.bar }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: h, background: C.bar }} />
    </>
  );
};
export const SCOPE_H = Math.round(1920 / 2.39 / 2) * 2; // 804
export const SCOPE_TOP = (1080 - SCOPE_H) / 2;

/** Atmospheric haze layer drifting slowly (city / industrial air). */
export const Haze: React.FC<{ color?: string; a?: number; y?: number }> = ({ color = '255,214,170', a = 0.12, y = 62 }) => {
  const f = useCurrentFrame();
  const dx = Math.sin(f / 90) * 4;
  return <AbsoluteFill style={{ background: `radial-gradient(ellipse 90% 26% at ${50 + dx}% ${y}%, rgba(${color},${a}) 0%, rgba(${color},0) 100%)`, mixBlendMode: 'screen', pointerEvents: 'none' }} />;
};
