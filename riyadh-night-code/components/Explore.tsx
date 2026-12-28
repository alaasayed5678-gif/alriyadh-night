'use client';
import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SPOTS } from '@/lib/spots';
import { S } from '@/lib/state';
const STILL: Record<string, number> = { kingdom: 1, faisaliah: 9, kafd: 4, masmak: 6 };

/** Free look: drag to turn, wheel or pinch to come closer, pick a landmark to fly there. */
export default function Explore({ spot, lite, choose }: { spot: string; lite: boolean; choose: (id: string | null) => void }) {
  const s = SPOTS.find(q => q.id === spot)!;
  useEffect(() => { S.yaw = s.yaw; S.pitch = s.pitch; S.zoom = 1; }, [s]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') choose(null); if (e.key === 'ArrowLeft') S.yaw += .18; if (e.key === 'ArrowRight') S.yaw -= .18; }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [choose]);
  const zoom = (f: number) => { S.zoom = Math.min(1.9, Math.max(.55, S.zoom * f)); };
  const P = new Map<number, [number, number]>();
  const move = (e: React.PointerEvent) => { const a = P.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1];
    if (P.size === 2) { const o = [...P.entries()].find(([i]) => i !== e.pointerId)![1]; const d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (d1 > 10) zoom(d0 / d1); }
    else { S.yaw -= dx * .005; S.pitch = Math.min(1.25, Math.max(.02, S.pitch + dy * .003)); } P.set(e.pointerId, [e.clientX, e.clientY]); };
  const up = (e: React.PointerEvent) => P.delete(e.pointerId);
  return <motion.div className="explore" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-label="استكشف المدينة">
    {lite && <img className="ex-still" src={`/still/${STILL[spot]}.webp`} alt="" />}
    <div className="grab" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); }} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={e => zoom(e.deltaY > 0 ? 1.07 : .935)} />
    <button className="ex-close" onClick={() => choose(null)}>رجوع للرحلة</button>
    <AnimatePresence mode="wait"><motion.div key={spot} className="ex-card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: .45 }}><h2>{s.name}</h2><b><bdi>{s.fact}</bdi></b><p>{s.note}</p>{!lite && <small>اسحب لتدور حوله<span className="by-mouse">، وقرّب بالعجلة</span><span className="by-touch">، وقرّب بإصبعين</span>.</small>}</motion.div></AnimatePresence>
    <div className="ex-bar">{SPOTS.map(q => <button key={q.id} aria-pressed={q.id === spot} onClick={() => choose(q.id)}>{q.name}</button>)}<a href="https://www.visitsaudi.com/ar/destinations/riyadh" target="_blank" rel="noreferrer">خطّط لزيارتك</a></div>
  </motion.div>;
}
