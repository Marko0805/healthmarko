import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform, useSpring } from 'framer-motion';
import { HABITS, DAYS, CAT_STYLE, LEVELS, MAX_WEEKLY_XP, DUKE_QUOTES } from './constants.js';
import { getLevel, getNextLevel, weekXP, dayXP, isDayDone, completeDaysCount,
         loadData, saveData, defaultData, formatDate, randomItem } from './store.js';
import { soundCheck, soundUncheck, soundDayComplete, soundLevelUp, soundGodMode,
         soundNewWeek, speakDuke } from './audio.js';

// ─── PARTICLE SYSTEM ─────────────────────────────────────────────────────────
function Particle({ x, y, color, size, angle, speed, onDone }) {
  const dx = Math.cos(angle) * speed;
  const dy = Math.sin(angle) * speed;
  return (
    <motion.div
      style={{ position:'fixed', left:x, top:y, width:size, height:size,
               borderRadius:'50%', background:color, boxShadow:`0 0 ${size*2}px ${color}`,
               pointerEvents:'none', zIndex:9999 }}
      initial={{ opacity:1, scale:1, x:0, y:0 }}
      animate={{ opacity:0, scale:0, x:dx*60, y:dy*60 }}
      transition={{ duration:0.7, ease:'easeOut' }}
      onAnimationComplete={onDone}
    />
  );
}

function ParticleSystem({ bursts, onClear }) {
  return (
    <div style={{ position:'fixed', inset:0, pointerEvents:'none', zIndex:9999 }}>
      {bursts.map(b =>
        Array.from({length:14}).map((_,i) => {
          const angle = (i/14) * Math.PI * 2;
          const speed = 0.5 + Math.random() * 1.5;
          const size  = 4 + Math.random() * 6;
          return (
            <Particle key={`${b.id}-${i}`}
              x={b.x} y={b.y} color={b.color}
              angle={angle} speed={speed} size={size}
              onDone={() => {}}
            />
          );
        })
      )}
    </div>
  );
}

// ─── BACKGROUND ───────────────────────────────────────────────────────────────
function PremiumBackground({ levelColor }) {
  return (
    <div style={{ position:'fixed', inset:0, zIndex:0, overflow:'hidden', pointerEvents:'none' }}>
      {/* Gradient mesh */}
      <motion.div style={{
        position:'absolute', inset:0,
        background:`radial-gradient(ellipse 80% 60% at 20% 10%, ${levelColor}0d 0%, transparent 60%),
                    radial-gradient(ellipse 60% 40% at 80% 80%, rgba(56,189,248,0.06) 0%, transparent 50%),
                    radial-gradient(ellipse 100% 100% at 50% 50%, #020210 0%, #020208 100%)`,
      }}
        animate={{ opacity:[1, 0.85, 1] }}
        transition={{ duration:6, repeat:Infinity, ease:'easeInOut' }}
      />
      {/* Floating orbs */}
      {[
        { x:'15%', y:'20%', size:300, color: levelColor, dur:8  },
        { x:'75%', y:'60%', size:200, color:'#38bdf8',   dur:10 },
        { x:'50%', y:'85%', size:150, color:'#c084fc',   dur:12 },
      ].map((orb,i) => (
        <motion.div key={i} style={{
          position:'absolute', left:orb.x, top:orb.y,
          width:orb.size, height:orb.size, borderRadius:'50%',
          background:`radial-gradient(circle, ${orb.color}12 0%, transparent 70%)`,
          transform:'translate(-50%,-50%)',
          filter:'blur(40px)',
        }}
          animate={{ scale:[1, 1.3, 1], opacity:[0.6, 1, 0.6], x:[0, 20, 0], y:[0, -15, 0] }}
          transition={{ duration:orb.dur, repeat:Infinity, ease:'easeInOut', delay:i*2 }}
        />
      ))}
      {/* Noise grain overlay */}
      <div style={{
        position:'absolute', inset:0,
        backgroundImage:`url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.03'/%3E%3C/svg%3E")`,
        opacity:0.4,
      }}/>
      {/* Subtle grid */}
      <div style={{
        position:'absolute', inset:0,
        backgroundImage:`linear-gradient(rgba(255,255,255,0.015) 1px, transparent 1px),
                         linear-gradient(90deg, rgba(255,255,255,0.015) 1px, transparent 1px)`,
        backgroundSize:'60px 60px',
      }}/>
    </div>
  );
}

// ─── XP FLASH ─────────────────────────────────────────────────────────────────
function XPFlash({ messages }) {
  return (
    <div style={{ position:'fixed', top:'30%', left:'50%', transform:'translateX(-50%)', zIndex:9998, pointerEvents:'none' }}>
      <AnimatePresence>
        {messages.map(m => (
          <motion.div key={m.id} style={{
            textAlign:'center', whiteSpace:'nowrap',
            fontFamily:"'Bebas Neue', sans-serif",
            fontSize: m.big ? 48 : 32,
            color: m.color || '#F5C842',
            textShadow:`0 0 30px ${m.color || '#F5C842'}, 0 0 60px ${m.color || '#F5C842'}80`,
            letterSpacing:3,
          }}
            initial={{ opacity:0, y:20, scale:0.7 }}
            animate={{ opacity:1, y:0, scale:1 }}
            exit={{ opacity:0, y:-60, scale:1.3 }}
            transition={{ type:'spring', stiffness:400, damping:20 }}
          >
            {m.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

// ─── DUKE QUOTE ───────────────────────────────────────────────────────────────
function DukeQuote({ quote, onDone }) {
  return (
    <AnimatePresence>
      {quote && (
        <motion.div style={{
          position:'fixed', bottom:90, left:'50%', zIndex:9990,
          maxWidth:380, width:'90vw',
        }}
          initial={{ x:'-50%', y:30, opacity:0, scale:0.9 }}
          animate={{ x:'-50%', y:0, opacity:1, scale:1 }}
          exit={{ x:'-50%', y:-20, opacity:0, scale:0.95 }}
          transition={{ type:'spring', stiffness:300, damping:25 }}
        >
          <div style={{
            background:'rgba(5,5,20,0.95)',
            border:'1px solid rgba(245,200,66,0.3)',
            borderRadius:16,
            padding:'16px 20px',
            backdropFilter:'blur(20px)',
            boxShadow:'0 20px 60px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.06)',
          }}>
            <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
              <motion.span style={{ fontSize:18 }}
                animate={{ rotate:[0, -10, 10, 0] }}
                transition={{ duration:0.5, delay:0.2 }}
              >🎮</motion.span>
              <span style={{ fontSize:9, color:'#F5C842', letterSpacing:4, fontWeight:700 }}>DUKE SAYS</span>
            </div>
            <p style={{ fontSize:14, color:'#e2e8f0', lineHeight:1.5, fontWeight:500 }}>{quote}</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─── ANIMATED COUNTER ─────────────────────────────────────────────────────────
function AnimCounter({ value, style }) {
  const spring = useSpring(value, { stiffness:100, damping:25 });
  const display = useTransform(spring, v => Math.round(v));
  const [disp, setDisp] = useState(value);
  useEffect(() => { spring.set(value); }, [value]);
  useEffect(() => { const u = display.on('change', v => setDisp(v)); return u; }, []);
  return <motion.span style={style}>{disp}</motion.span>;
}

// ─── STAT PILL ────────────────────────────────────────────────────────────────
function StatPill({ value, label, color, icon, delay=0 }) {
  return (
    <motion.div
      initial={{ opacity:0, y:20, scale:0.9 }}
      animate={{ opacity:1, y:0, scale:1 }}
      transition={{ delay, type:'spring', stiffness:200 }}
      whileHover={{ scale:1.05, y:-2 }}
      style={{
        background:'rgba(255,255,255,0.03)',
        border:'1px solid rgba(255,255,255,0.07)',
        borderRadius:16, padding:'14px 18px',
        textAlign:'center', minWidth:80, flex:1,
        backdropFilter:'blur(10px)',
        cursor:'default',
        boxShadow:`0 4px 24px rgba(0,0,0,0.3)`,
      }}
    >
      {icon && <div style={{ fontSize:20, marginBottom:4 }}>{icon}</div>}
      <div style={{ fontSize:20, fontWeight:800, color, fontFamily:"'DM Mono', monospace" }}>{value}</div>
      <div style={{ fontSize:9, color:'#475569', letterSpacing:2, marginTop:3, fontWeight:600 }}>{label}</div>
    </motion.div>
  );
}

// ─── LEVEL BADGE ──────────────────────────────────────────────────────────────
function LevelBadge({ level, size='md' }) {
  const s = size === 'sm' ? { outer:36, font:9 } : { outer:56, font:11 };
  return (
    <motion.div whileHover={{ rotate:360 }} transition={{ duration:0.6 }}
      style={{
        width:s.outer, height:s.outer, borderRadius:'50%',
        background:`conic-gradient(${level.color}, ${level.color}44, ${level.color})`,
        display:'flex', alignItems:'center', justifyContent:'center',
        boxShadow:`0 0 20px ${level.glow}`,
        cursor:'default',
      }}
    >
      <div style={{
        width:s.outer-4, height:s.outer-4, borderRadius:'50%',
        background:'#0a0a18',
        display:'flex', alignItems:'center', justifyContent:'center',
        fontSize:s.font, fontWeight:900, color:level.color,
        fontFamily:"'DM Mono', monospace", letterSpacing:0,
      }}>
        {level.level}
      </div>
    </motion.div>
  );
}

// ─── XP PROGRESS BAR ─────────────────────────────────────────────────────────
function XPBar({ totalXP, level, nextLvl, xpPct }) {
  return (
    <div style={{ width:'100%' }}>
      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
        <span style={{ fontSize:11, color:level.color, fontWeight:700, fontFamily:"'DM Mono',monospace" }}>
          {totalXP} XP
        </span>
        <span style={{ fontSize:10, color:'#475569' }}>
          {nextLvl ? `${nextLvl.min - totalXP} to ${nextLvl.title}` : '⚡ MAX LEVEL'}
        </span>
      </div>
      <div style={{ position:'relative', height:8, background:'rgba(255,255,255,0.05)', borderRadius:6, overflow:'hidden', border:'1px solid rgba(255,255,255,0.06)' }}>
        <motion.div
          style={{
            position:'absolute', inset:'0 auto 0 0',
            background:`linear-gradient(90deg, ${level.color}88, ${level.color}, #fff4)`,
            borderRadius:6,
            boxShadow:`0 0 12px ${level.glow}`,
          }}
          initial={{ width:0 }}
          animate={{ width:`${xpPct}%` }}
          transition={{ duration:1, ease:[0.34,1.56,0.64,1] }}
        />
        {/* shimmer */}
        <motion.div style={{
          position:'absolute', top:0, bottom:0, width:40,
          background:'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
        }}
          animate={{ x:[-40, 300] }}
          transition={{ duration:2.5, repeat:Infinity, ease:'linear', repeatDelay:1 }}
        />
      </div>
      {/* milestone dots */}
      <div style={{ display:'flex', justifyContent:'space-between', marginTop:5, padding:'0 2px' }}>
        {LEVELS.map(l => (
          <motion.div key={l.level}
            title={l.title}
            animate={{ scale: totalXP >= l.min ? [1,1.5,1] : 1 }}
            transition={{ duration:0.3 }}
            style={{ fontSize:8, color: totalXP >= l.min ? l.color : '#1e293b', cursor:'help' }}
          >●</motion.div>
        ))}
      </div>
    </div>
  );
}

// ─── HABIT CHECKBOX ───────────────────────────────────────────────────────────
function HabitCheck({ done, accent, glow, onClick }) {
  return (
    <motion.button
      onClick={onClick}
      whileTap={{ scale:0.75 }}
      whileHover={{ scale:1.12 }}
      style={{
        width:'100%', aspectRatio:'1',
        border:`1.5px solid ${done ? accent : 'rgba(255,255,255,0.08)'}`,
        borderRadius:10,
        background: done ? `${accent}18` : 'rgba(255,255,255,0.02)',
        cursor:'pointer',
        display:'flex', alignItems:'center', justifyContent:'center',
        fontSize:16, color:accent, fontWeight:900,
        boxShadow: done ? `0 0 16px ${glow}, inset 0 0 10px ${accent}18` : 'none',
        transition:'border-color 0.2s, background 0.2s, box-shadow 0.2s',
        position:'relative', overflow:'hidden',
      }}
    >
      <AnimatePresence>
        {done && (
          <motion.span
            key="check"
            initial={{ scale:0, rotate:-30 }}
            animate={{ scale:1, rotate:0 }}
            exit={{ scale:0, rotate:30 }}
            transition={{ type:'spring', stiffness:500, damping:20 }}
          >✓</motion.span>
        )}
      </AnimatePresence>
      {/* ripple on check */}
      {done && (
        <motion.div style={{
          position:'absolute', inset:0, borderRadius:10,
          background:`radial-gradient(circle, ${accent}30, transparent)`,
        }}
          initial={{ opacity:1 }}
          animate={{ opacity:0, scale:2 }}
          transition={{ duration:0.5 }}
        />
      )}
    </motion.button>
  );
}

// ─── DAY PILL ─────────────────────────────────────────────────────────────────
function DayPill({ day, xp, done, idx }) {
  return (
    <motion.div
      initial={{ opacity:0, y:20 }}
      animate={{ opacity:1, y:0 }}
      transition={{ delay: idx * 0.05, type:'spring', stiffness:200 }}
      whileHover={{ scale:1.08, y:-3 }}
      style={{
        background: done ? 'rgba(245,200,66,0.08)' : 'rgba(255,255,255,0.02)',
        border:`1px solid ${done ? '#F5C842' : 'rgba(255,255,255,0.06)'}`,
        borderRadius:14, padding:'10px 12px', textAlign:'center', minWidth:54,
        boxShadow: done ? '0 0 24px rgba(245,200,66,0.25)' : 'none',
        transition:'all 0.3s',
        backdropFilter:'blur(8px)',
      }}
    >
      <div style={{ fontSize:9, color: done ? '#F5C842' : '#334155', letterSpacing:1.5, fontWeight:700 }}>{day}</div>
      <AnimatePresence mode="wait">
        {done ? (
          <motion.div key="fire"
            initial={{ scale:0, rotate:-20 }} animate={{ scale:1, rotate:0 }} exit={{ scale:0 }}
            transition={{ type:'spring', stiffness:400 }}
            style={{ fontSize:18, marginTop:3 }}
          >🔥</motion.div>
        ) : (
          <motion.div key="xp"
            style={{ fontSize:15, fontWeight:800, color: xp > 0 ? '#e2e8f0' : '#1e293b',
                     marginTop:3, fontFamily:"'DM Mono',monospace" }}
          >{xp > 0 ? xp : '—'}</motion.div>
        )}
      </AnimatePresence>
      {!done && xp > 0 && <div style={{ fontSize:8, color:'#334155', marginTop:1 }}>xp</div>}
    </motion.div>
  );
}

// ─── HABIT ROW ────────────────────────────────────────────────────────────────
function HabitRow({ habit, checked, weekNum, onToggle, rowIndex }) {
  const cs       = CAT_STYLE[habit.category];
  const weekDone = DAYS.filter((_,i) => checked[`${habit.id}-${i}`]).length;
  const allDone  = weekDone === 7;

  return (
    <motion.div
      initial={{ opacity:0, x:-20 }}
      animate={{ opacity:1, x:0 }}
      transition={{ delay: rowIndex * 0.04, type:'spring', stiffness:200 }}
      style={{ display:'grid', gridTemplateColumns:'160px repeat(7,1fr)', gap:4, marginBottom:5, alignItems:'center' }}
    >
      {/* Label */}
      <motion.div
        whileHover={{ x:3 }}
        style={{
          display:'flex', alignItems:'center', gap:8,
          background: allDone ? 'rgba(245,200,66,0.06)' : 'rgba(255,255,255,0.02)',
          borderLeft:`3px solid ${allDone ? '#F5C842' : cs.accent}`,
          borderRadius:10, padding:'9px 12px',
          boxShadow: allDone ? '0 0 20px rgba(245,200,66,0.15)' : 'none',
          transition:'all 0.3s',
          overflow:'hidden',
          cursor:'default',
        }}
      >
        <motion.span
          style={{ fontSize:18, display:'block' }}
          animate={allDone ? { y:[0,-3,0], rotate:[0,10,-10,0] } : {}}
          transition={{ duration:1.5, repeat:Infinity, repeatDelay:2 }}
        >{habit.emoji}</motion.span>
        <div style={{ minWidth:0 }}>
          <div style={{ fontSize:11, color: allDone ? '#F5C842' : '#cbd5e1', fontWeight:700, letterSpacing:0.3, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
            {habit.label}
          </div>
          <div style={{ fontSize:8, color: allDone ? 'rgba(245,200,66,0.5)' : '#334155', marginTop:1, fontFamily:"'DM Mono',monospace" }}>
            +{habit.xp}xp · {weekDone}/7
          </div>
        </div>
      </motion.div>

      {/* Checkboxes */}
      {DAYS.map((_,i) => (
        <HabitCheck key={i}
          done={!!checked[`${habit.id}-${i}`]}
          accent={cs.accent} glow={cs.glow}
          onClick={(e) => onToggle(habit.id, i, e)}
        />
      ))}
    </motion.div>
  );
}

// ─── CURRENT VIEW ─────────────────────────────────────────────────────────────
function CurrentView({ data, onToggle, onNewWeek }) {
  const { checked, currentWeek, totalStreak } = data;
  const totalXP   = weekXP(checked);
  const level     = getLevel(totalXP);
  const nextLvl   = getNextLevel(totalXP);
  const xpPct     = nextLvl ? ((totalXP-level.min)/(nextLvl.min-level.min))*100 : 100;
  const doneDays  = completeDaysCount(checked);
  const totalPct  = Math.round((totalXP/MAX_WEEKLY_XP)*100);
  const godMode   = totalXP === MAX_WEEKLY_XP;

  return (
    <motion.div
      key="current"
      initial={{ opacity:0, y:30 }}
      animate={{ opacity:1, y:0 }}
      exit={{ opacity:0, y:-30 }}
      transition={{ type:'spring', stiffness:200, damping:25 }}
      style={{ maxWidth:740, margin:'0 auto', padding:'24px 16px 80px' }}
    >
      {/* God Mode banner */}
      <AnimatePresence>
        {godMode && (
          <motion.div
            initial={{ height:0, opacity:0 }}
            animate={{ height:'auto', opacity:1 }}
            exit={{ height:0, opacity:0 }}
            style={{
              marginBottom:24, overflow:'hidden',
              background:'linear-gradient(135deg, rgba(245,200,66,0.08), rgba(251,146,60,0.06))',
              border:'1px solid rgba(245,200,66,0.4)',
              borderRadius:20,
              textAlign:'center', padding:'28px 20px',
              boxShadow:'0 0 60px rgba(245,200,66,0.2)',
            }}
          >
            <motion.div
              animate={{ rotate:360 }}
              transition={{ duration:4, repeat:Infinity, ease:'linear' }}
              style={{ fontSize:48, display:'inline-block' }}
            >👑</motion.div>
            <motion.div
              animate={{ opacity:[0.7,1,0.7] }}
              transition={{ duration:2, repeat:Infinity }}
              style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:28, color:'#F5C842',
                       letterSpacing:6, marginTop:8,
                       textShadow:'0 0 30px #F5C842, 0 0 60px rgba(245,200,66,0.5)' }}
            >PERFECT WEEK — GOD MODE</motion.div>
            <div style={{ fontSize:12, color:'rgba(245,200,66,0.6)', marginTop:4, letterSpacing:2 }}>
              {MAX_WEEKLY_XP} XP · YOU ABSOLUTE UNIT
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Day pills */}
      <div style={{ display:'flex', gap:6, justifyContent:'center', marginBottom:24, flexWrap:'wrap' }}>
        {DAYS.map((d,i) => (
          <DayPill key={d} day={d} xp={dayXP(checked,i)} done={isDayDone(checked,i)} idx={i}/>
        ))}
      </div>

      {/* Stats row */}
      <div style={{ display:'flex', gap:8, marginBottom:28, flexWrap:'wrap' }}>
        <StatPill value={`${totalPct}%`} label="WEEK" color={level.color} icon="📅" delay={0}/>
        <StatPill value={`${doneDays}/7`} label="DAYS" color="#4ade80" icon="🗓" delay={0.05}/>
        <StatPill value={totalXP} label="XP" color="#38bdf8" icon="⚡" delay={0.1}/>
        <StatPill value={`🔥${totalStreak}`} label="STREAK" color="#fb923c" icon={null} delay={0.15}/>
      </div>

      {/* GRID */}
      <div style={{
        background:'rgba(255,255,255,0.015)',
        border:'1px solid rgba(255,255,255,0.06)',
        borderRadius:20, padding:'20px 16px',
        backdropFilter:'blur(20px)',
        boxShadow:'0 24px 80px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)',
        overflowX:'auto',
      }}>
        <div style={{ minWidth:500 }}>
          {/* Column headers */}
          <div style={{ display:'grid', gridTemplateColumns:'160px repeat(7,1fr)', gap:4, marginBottom:12 }}>
            <div/>
            {DAYS.map(d => (
              <div key={d} style={{ textAlign:'center', fontSize:9, fontWeight:800, color:'#334155', letterSpacing:1.5 }}>{d}</div>
            ))}
          </div>

          {/* Habit categories */}
          {['morning','day','evening','night'].map((cat,ci) => {
            const habits = HABITS.filter(h => h.category === cat);
            const cs     = CAT_STYLE[cat];
            return (
              <motion.div key={cat}
                initial={{ opacity:0 }}
                animate={{ opacity:1 }}
                transition={{ delay: ci * 0.08 }}
                style={{ marginBottom:16 }}
              >
                <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                  <span style={{ fontSize:12 }}>{cs.icon}</span>
                  <span style={{ fontSize:9, letterSpacing:4, color:cs.accent, fontWeight:700 }}>{cs.label}</span>
                  <div style={{ flex:1, height:1, background:`linear-gradient(90deg, ${cs.accent}33, transparent)` }}/>
                </div>
                {habits.map((h,ri) => (
                  <HabitRow key={h.id} habit={h} checked={checked} weekNum={currentWeek}
                    onToggle={onToggle} rowIndex={ci*3+ri}/>
                ))}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* New week button */}
      <div style={{ textAlign:'center', marginTop:36 }}>
        <motion.button
          whileHover={{ scale:1.04, boxShadow:'0 0 50px rgba(245,200,66,0.3)' }}
          whileTap={{ scale:0.97 }}
          onClick={onNewWeek}
          style={{
            background:'linear-gradient(135deg, rgba(245,200,66,0.12), rgba(251,146,60,0.08))',
            border:'1px solid rgba(245,200,66,0.3)',
            color:'#F5C842', padding:'14px 40px',
            borderRadius:50, cursor:'pointer',
            fontSize:12, letterSpacing:4, fontWeight:800,
            fontFamily:"'DM Sans',sans-serif",
            boxShadow:'0 0 30px rgba(245,200,66,0.1)',
          }}
        >
          COMPLETE WEEK {currentWeek} →
        </motion.button>
        <div style={{ fontSize:9, color:'#1e293b', letterSpacing:2, marginTop:8 }}>SAVES TO HISTORY</div>
      </div>
    </motion.div>
  );
}

// ─── HISTORY VIEW ─────────────────────────────────────────────────────────────
function HistoryView({ data }) {
  const [expanded, setExpanded] = useState(null);
  const weeks = Object.values(data.history).sort((a,b) => b.weekNum - a.weekNum);

  return (
    <motion.div
      key="history"
      initial={{ opacity:0, x:40 }}
      animate={{ opacity:1, x:0 }}
      exit={{ opacity:0, x:-40 }}
      transition={{ type:'spring', stiffness:200, damping:25 }}
      style={{ maxWidth:740, margin:'0 auto', padding:'24px 16px 80px' }}
    >
      <ViewTitle icon="📅" title="WEEK HISTORY" sub={`Started ${formatDate(data.startDate)}`}/>

      {weeks.length === 0 && (
        <motion.div
          initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.2 }}
          style={{ textAlign:'center', padding:'60px 20px', color:'#334155', fontSize:14 }}
        >
          <div style={{ fontSize:40, marginBottom:12 }}>📭</div>
          <div>No history yet. Finish a week to see it here.</div>
        </motion.div>
      )}

      <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
        {weeks.map((w, wi) => {
          const pct  = Math.round((w.totalXP/MAX_WEEKLY_XP)*100);
          const lv   = getLevel(w.totalXP);
          const isEx = expanded === w.weekNum;
          return (
            <motion.div key={w.weekNum}
              initial={{ opacity:0, y:20 }}
              animate={{ opacity:1, y:0 }}
              transition={{ delay: wi*0.06, type:'spring', stiffness:200 }}
            >
              {/* Week card header */}
              <motion.div
                whileHover={{ scale:1.01 }}
                onClick={() => setExpanded(isEx ? null : w.weekNum)}
                style={{
                  background:'rgba(255,255,255,0.025)',
                  border:`1px solid ${isEx ? lv.color+'44' : 'rgba(255,255,255,0.06)'}`,
                  borderLeft:`3px solid ${lv.color}`,
                  borderRadius: isEx ? '16px 16px 0 0' : 16,
                  padding:'16px 20px', cursor:'pointer',
                  boxShadow: isEx ? `0 0 30px ${lv.glow}` : 'none',
                  backdropFilter:'blur(10px)',
                  transition:'all 0.3s',
                }}
              >
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:12 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                    <LevelBadge level={lv} size="sm"/>
                    <div>
                      <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:18, color:lv.color, letterSpacing:2 }}>
                        WEEK {w.weekNum} {w.totalXP === MAX_WEEKLY_XP ? '👑' : ''}
                      </div>
                      <div style={{ fontSize:10, color:'#475569', marginTop:1 }}>
                        {formatDate(w.startDate)} → {formatDate(w.endDate)}
                      </div>
                    </div>
                  </div>
                  <div style={{ display:'flex', gap:16, alignItems:'center' }}>
                    {[
                      { v:`${pct}%`, l:'DONE', c:lv.color },
                      { v:w.totalXP, l:'XP', c:'#e2e8f0' },
                      { v:`${w.completeDays}/7`, l:'DAYS', c:'#fb923c' },
                    ].map(s => (
                      <div key={s.l} style={{ textAlign:'center' }}>
                        <div style={{ fontSize:17, fontWeight:800, color:s.c, fontFamily:"'DM Mono',monospace" }}>{s.v}</div>
                        <div style={{ fontSize:8, color:'#475569', letterSpacing:2 }}>{s.l}</div>
                      </div>
                    ))}
                    <motion.div
                      animate={{ rotate: isEx ? 180 : 0 }}
                      transition={{ duration:0.3 }}
                      style={{ color:'#334155', fontSize:12 }}
                    >▼</motion.div>
                  </div>
                </div>
                {/* mini bar */}
                <div style={{ height:3, background:'rgba(255,255,255,0.04)', borderRadius:2, marginTop:12, overflow:'hidden' }}>
                  <motion.div
                    initial={{ width:0 }}
                    animate={{ width:`${pct}%` }}
                    transition={{ duration:1, delay:wi*0.06+0.2, ease:'easeOut' }}
                    style={{ height:'100%', background:lv.color, borderRadius:2, boxShadow:`0 0 8px ${lv.glow}` }}
                  />
                </div>
              </motion.div>

              {/* Expanded detail */}
              <AnimatePresence>
                {isEx && (
                  <motion.div
                    initial={{ height:0, opacity:0 }}
                    animate={{ height:'auto', opacity:1 }}
                    exit={{ height:0, opacity:0 }}
                    transition={{ duration:0.35, ease:[0.4,0,0.2,1] }}
                    style={{ overflow:'hidden' }}
                  >
                    <div style={{
                      background:'rgba(255,255,255,0.015)',
                      border:`1px solid ${lv.color}22`,
                      borderTop:'none', borderRadius:'0 0 16px 16px',
                      padding:'16px 20px',
                      backdropFilter:'blur(10px)',
                    }}>
                      <div style={{ overflowX:'auto' }}>
                        <div style={{ minWidth:380 }}>
                          <div style={{ display:'grid', gridTemplateColumns:'130px repeat(7,1fr)', gap:3, marginBottom:6 }}>
                            <div/>
                            {DAYS.map(d => <div key={d} style={{ textAlign:'center', fontSize:8, color:'#2a3a4a', fontWeight:700 }}>{d}</div>)}
                          </div>
                          {HABITS.map((habit,hi) => {
                            const cs = CAT_STYLE[habit.category];
                            return (
                              <motion.div key={habit.id}
                                initial={{ opacity:0, x:-10 }}
                                animate={{ opacity:1, x:0 }}
                                transition={{ delay:hi*0.03 }}
                                style={{ display:'grid', gridTemplateColumns:'130px repeat(7,1fr)', gap:3, marginBottom:3, alignItems:'center' }}
                              >
                                <div style={{ fontSize:9, color:'#475569', display:'flex', gap:4, alignItems:'center' }}>
                                  <span>{habit.emoji}</span><span style={{ overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{habit.label}</span>
                                </div>
                                {DAYS.map((_,i) => {
                                  const done = !!w.checked?.[`${habit.id}-${i}`];
                                  return (
                                    <div key={i} style={{
                                      aspectRatio:'1', borderRadius:6,
                                      background: done ? `${cs.accent}18` : 'rgba(255,255,255,0.02)',
                                      border:`1px solid ${done ? cs.accent : 'rgba(255,255,255,0.05)'}`,
                                      display:'flex', alignItems:'center', justifyContent:'center',
                                      fontSize:10, color:cs.accent, fontWeight:700,
                                    }}>
                                      {done ? '✓' : ''}
                                    </div>
                                  );
                                })}
                              </motion.div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}

// ─── STATS VIEW ───────────────────────────────────────────────────────────────
function StatsView({ data, onReset }) {
  const allWeeks     = [...Object.values(data.history), { checked: data.checked, weekNum: data.currentWeek }];
  const allTimeXP    = data.lifetimeXP + weekXP(data.checked);
  const allTimeLvl   = getLevel(allTimeXP);
  const totalWeeks   = allWeeks.length;
  const perfectWeeks = Object.values(data.history).filter(w => w.totalXP === MAX_WEEKLY_XP).length;
  const totalHabits  = allWeeks.reduce((a,w) => a + Object.values(w.checked||{}).filter(Boolean).length, 0);
  const consistency  = totalWeeks > 0 ? Math.round((allTimeXP/(MAX_WEEKLY_XP*totalWeeks))*100) : 0;

  return (
    <motion.div
      key="stats"
      initial={{ opacity:0, x:-40 }}
      animate={{ opacity:1, x:0 }}
      exit={{ opacity:0, x:40 }}
      transition={{ type:'spring', stiffness:200, damping:25 }}
      style={{ maxWidth:740, margin:'0 auto', padding:'24px 16px 80px' }}
    >
      <ViewTitle icon="📊" title="ALL TIME STATS" sub={`Since ${formatDate(data.startDate)}`}/>

      {/* Big XP display */}
      <motion.div
        initial={{ scale:0.9, opacity:0 }}
        animate={{ scale:1, opacity:1 }}
        transition={{ type:'spring', stiffness:150, delay:0.1 }}
        style={{
          textAlign:'center', marginBottom:28,
          background:'linear-gradient(135deg, rgba(245,200,66,0.06), rgba(251,146,60,0.04))',
          border:'1px solid rgba(245,200,66,0.2)',
          borderRadius:24, padding:'32px 24px',
          boxShadow:'0 24px 80px rgba(0,0,0,0.4)',
          backdropFilter:'blur(20px)',
        }}
      >
        <div style={{ fontSize:10, color:'#475569', letterSpacing:5, marginBottom:8 }}>LIFETIME XP</div>
        <div style={{
          fontFamily:"'Bebas Neue',sans-serif", fontSize:72, lineHeight:1,
          background:'linear-gradient(135deg, #F5C842, #fb923c)',
          WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent',
          filter:'drop-shadow(0 0 20px rgba(245,200,66,0.4))',
        }}>
          <AnimCounter value={allTimeXP}/>
        </div>
        <div style={{ fontSize:13, color:'#475569', marginTop:8, fontWeight:600 }}>
          {allTimeLvl.title} · Level {allTimeLvl.level}
        </div>
      </motion.div>

      {/* Stats grid */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:10, marginBottom:28 }}>
        {[
          { icon:'📅', label:'TOTAL WEEKS',   value:totalWeeks,               color:'#38bdf8', delay:0    },
          { icon:'👑', label:'PERFECT WEEKS', value:perfectWeeks,             color:'#F5C842', delay:0.05 },
          { icon:'🔥', label:'BEST STREAK',   value:`${data.totalStreak}d`,   color:'#fb923c', delay:0.1  },
          { icon:'✅', label:'HABITS DONE',   value:totalHabits,              color:'#4ade80', delay:0.15 },
          { icon:'⚡', label:'AVG XP/WEEK',   value: totalWeeks>1 ? Math.round(allTimeXP/totalWeeks) : weekXP(data.checked), color:'#c084fc', delay:0.2 },
          { icon:'📈', label:'CONSISTENCY',   value:`${consistency}%`,        color:'#38bdf8', delay:0.25 },
        ].map(s => (
          <motion.div key={s.label}
            initial={{ opacity:0, y:20, scale:0.95 }}
            animate={{ opacity:1, y:0, scale:1 }}
            transition={{ delay:s.delay, type:'spring', stiffness:200 }}
            whileHover={{ scale:1.03, y:-2 }}
            style={{
              background:'rgba(255,255,255,0.025)',
              border:'1px solid rgba(255,255,255,0.06)',
              borderLeft:`3px solid ${s.color}`,
              borderRadius:16, padding:'18px 20px',
              backdropFilter:'blur(10px)',
              cursor:'default',
            }}
          >
            <div style={{ fontSize:24, marginBottom:6 }}>{s.icon}</div>
            <div style={{ fontSize:26, fontWeight:800, color:s.color, fontFamily:"'DM Mono',monospace" }}>
              {typeof s.value === 'number' ? <AnimCounter value={s.value}/> : s.value}
            </div>
            <div style={{ fontSize:9, color:'#475569', letterSpacing:2, marginTop:4, fontWeight:700 }}>{s.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Per-habit bars */}
      <motion.div
        initial={{ opacity:0, y:20 }}
        animate={{ opacity:1, y:0 }}
        transition={{ delay:0.3 }}
        style={{
          background:'rgba(255,255,255,0.02)',
          border:'1px solid rgba(255,255,255,0.06)',
          borderRadius:20, padding:'20px',
          backdropFilter:'blur(10px)',
        }}
      >
        <div style={{ fontSize:10, color:'#475569', letterSpacing:4, fontWeight:700, marginBottom:16 }}>HABIT CONSISTENCY</div>
        {HABITS.map((habit, hi) => {
          const cs        = CAT_STYLE[habit.category];
          const totalDone = allWeeks.reduce((acc,w) =>
            acc + DAYS.filter((_,i) => w.checked?.[`${habit.id}-${i}`]).length, 0);
          const totalPoss = allWeeks.length * 7;
          const pct       = Math.round((totalDone/totalPoss)*100);
          return (
            <motion.div key={habit.id}
              initial={{ opacity:0, x:-20 }}
              animate={{ opacity:1, x:0 }}
              transition={{ delay: 0.35 + hi*0.04, type:'spring', stiffness:200 }}
              style={{ marginBottom:12 }}
            >
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:5 }}>
                <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                  <span style={{ fontSize:16 }}>{habit.emoji}</span>
                  <span style={{ fontSize:12, color:'#94a3b8', fontWeight:600 }}>{habit.label}</span>
                </div>
                <span style={{ fontSize:11, color:cs.accent, fontWeight:700, fontFamily:"'DM Mono',monospace" }}>{pct}%</span>
              </div>
              <div style={{ height:5, background:'rgba(255,255,255,0.04)', borderRadius:3, overflow:'hidden' }}>
                <motion.div
                  initial={{ width:0 }}
                  animate={{ width:`${pct}%` }}
                  transition={{ duration:1.2, delay:0.4+hi*0.04, ease:[0.34,1.56,0.64,1] }}
                  style={{
                    height:'100%',
                    background:`linear-gradient(90deg, ${cs.accent}88, ${cs.accent})`,
                    borderRadius:3,
                    boxShadow:`0 0 8px ${cs.glow}`,
                  }}
                />
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Reset */}
      <div style={{ textAlign:'center', marginTop:40 }}>
        <motion.button
          whileHover={{ scale:1.03 }}
          whileTap={{ scale:0.97 }}
          onClick={onReset}
          style={{
            background:'transparent', border:'1px solid rgba(239,68,68,0.2)',
            color:'rgba(239,68,68,0.4)', padding:'10px 28px',
            borderRadius:50, cursor:'pointer', fontSize:10,
            letterSpacing:3, fontFamily:"'DM Sans',sans-serif",
          }}
        >
          RESET ALL DATA
        </motion.button>
      </div>
    </motion.div>
  );
}

// ─── VIEW TITLE ───────────────────────────────────────────────────────────────
function ViewTitle({ icon, title, sub }) {
  return (
    <motion.div
      initial={{ opacity:0, y:-10 }}
      animate={{ opacity:1, y:0 }}
      style={{ textAlign:'center', marginBottom:28 }}
    >
      <div style={{ fontSize:28, marginBottom:6 }}>{icon}</div>
      <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:24, letterSpacing:6, color:'#e2e8f0' }}>{title}</div>
      {sub && <div style={{ fontSize:10, color:'#475569', letterSpacing:3, marginTop:4 }}>{sub}</div>}
    </motion.div>
  );
}

// ─── HEADER ───────────────────────────────────────────────────────────────────
function Header({ level, totalXP, nextLvl, xpPct, currentWeek, streak, view, setView, muted, setMuted }) {
  const navItems = [
    { key:'current', label:'NOW',     icon:'⚡' },
    { key:'history', label:'HISTORY', icon:'📅' },
    { key:'stats',   label:'STATS',   icon:'📊' },
  ];

  return (
    <motion.header
      initial={{ y:-80 }}
      animate={{ y:0 }}
      transition={{ type:'spring', stiffness:200, damping:25 }}
      style={{
        position:'sticky', top:0, zIndex:100,
        background:'rgba(2,2,8,0.85)',
        backdropFilter:'blur(30px)',
        borderBottom:'1px solid rgba(255,255,255,0.06)',
        boxShadow:'0 4px 30px rgba(0,0,0,0.5)',
      }}
    >
      <div style={{ maxWidth:740, margin:'0 auto', padding:'14px 16px' }}>
        {/* Top row */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:12, gap:12 }}>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <LevelBadge level={level}/>
            <div>
              <div style={{ fontSize:9, color:'#334155', letterSpacing:4, marginBottom:2 }}>
                WEEK {currentWeek} · 🔥{streak}
              </div>
              <motion.div
                key={level.title}
                initial={{ opacity:0, x:-10 }}
                animate={{ opacity:1, x:0 }}
                style={{
                  fontFamily:"'Bebas Neue',sans-serif",
                  fontSize:22, letterSpacing:4,
                  color: level.color,
                  textShadow:`0 0 20px ${level.glow}`,
                }}
              >
                {level.title}
              </motion.div>
            </div>
          </div>

          {/* Nav + mute */}
          <div style={{ display:'flex', gap:6, alignItems:'center' }}>
            {navItems.map(n => (
              <motion.button key={n.key}
                whileHover={{ scale:1.05 }}
                whileTap={{ scale:0.95 }}
                onClick={() => setView(n.key)}
                style={{
                  padding:'7px 14px', borderRadius:30,
                  border:`1px solid ${view===n.key ? level.color+'66' : 'rgba(255,255,255,0.08)'}`,
                  background: view===n.key
                    ? `linear-gradient(135deg, ${level.color}20, ${level.color}10)`
                    : 'transparent',
                  color: view===n.key ? level.color : '#475569',
                  fontSize:10, letterSpacing:1.5, fontWeight:700,
                  cursor:'pointer',
                  boxShadow: view===n.key ? `0 0 20px ${level.glow}` : 'none',
                  transition:'color 0.2s, border-color 0.2s',
                }}
              >
                <span style={{ display:'none' }}>{n.icon} </span>{n.label}
              </motion.button>
            ))}
            <motion.button
              whileHover={{ scale:1.1 }} whileTap={{ scale:0.9 }}
              onClick={() => setMuted(m => !m)}
              style={{ fontSize:18, background:'transparent', border:'none', cursor:'pointer',
                       opacity: muted ? 0.3 : 1, transition:'opacity 0.2s' }}
            >{muted ? '🔇' : '🔊'}</motion.button>
          </div>
        </div>

        {/* XP bar */}
        <XPBar totalXP={totalXP} level={level} nextLvl={nextLvl} xpPct={xpPct}/>
      </div>
    </motion.header>
  );
}

// ─── ROOT APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [data, setData]     = useState(() => loadData() || defaultData());
  const [view, setView]     = useState('current');
  const [flashes, setFlashes] = useState([]);
  const [quote, setQuote]   = useState(null);
  const [bursts, setBursts] = useState([]);
  const [muted, setMuted]   = useState(false);
  const quoteTimer          = useRef(null);
  const prevLevelRef        = useRef(null);

  const { checked, currentWeek, totalStreak } = data;
  const totalXP  = weekXP(checked);
  const level    = getLevel(totalXP);
  const nextLvl  = getNextLevel(totalXP);
  const xpPct    = nextLvl ? ((totalXP-level.min)/(nextLvl.min-level.min))*100 : 100;

  useEffect(() => { saveData(data); }, [data]);

  const addFlash = useCallback((text, color='#F5C842', big=false) => {
    const id = Date.now() + Math.random();
    setFlashes(f => [...f, { id, text, color, big }]);
    setTimeout(() => setFlashes(f => f.filter(x => x.id !== id)), 1500);
  }, []);

  const showQuote = useCallback((text) => {
    clearTimeout(quoteTimer.current);
    setQuote(text);
    if (!muted) speakDuke(text);
    quoteTimer.current = setTimeout(() => setQuote(null), 4500);
  }, [muted]);

  const addBurst = useCallback((x, y, color) => {
    const id = Math.random();
    setBursts(b => [...b, { id, x, y, color }]);
    setTimeout(() => setBursts(b => b.filter(p => p.id !== id)), 800);
  }, []);

  const handleToggle = useCallback((hId, dIdx, e) => {
    const k     = `${hId}-${dIdx}`;
    const nowOn = !checked[k];
    const habit = HABITS.find(h => h.id === hId);
    const cs    = CAT_STYLE[habit.category];

    const newChecked = { ...checked, [k]: nowOn };
    const newXP      = weekXP(newChecked);
    const newLvl     = getLevel(newXP);

    setData(d => ({ ...d, checked: newChecked }));

    if (e?.currentTarget) {
      const r = e.currentTarget.getBoundingClientRect();
      addBurst(r.left + r.width/2, r.top + r.height/2, cs.accent);
    }

    if (nowOn) {
      if (!muted) soundCheck();
      addFlash(`+${habit.xp} XP`, cs.accent);

      if (newLvl.level > (prevLevelRef.current?.level || level.level)) {
        prevLevelRef.current = newLvl;
        if (!muted) soundLevelUp();
        setTimeout(() => addFlash(`🏆 ${newLvl.title}!`, newLvl.color, true), 700);
        setTimeout(() => showQuote(randomItem(DUKE_QUOTES)), 1300);
      }

      const dayNowDone = HABITS.every(h => newChecked[`${h.id}-${dIdx}`]);
      if (dayNowDone) {
        if (!muted) soundDayComplete();
        setTimeout(() => addFlash(`🔥 ${DAYS[dIdx]} COMPLETE!`, '#fb923c'), 600);
        setTimeout(() => showQuote(randomItem(DUKE_QUOTES)), 1200);
      }

      if (newXP === MAX_WEEKLY_XP) {
        if (!muted) soundGodMode();
        setTimeout(() => addFlash('👑 GOD MODE', '#F5C842', true), 800);
        setTimeout(() => showQuote('PERFECT WEEK. You absolute unit. Duke is proud.'), 1800);
      }
    } else {
      if (!muted) soundUncheck();
    }
  }, [checked, level, muted, addFlash, addBurst, showQuote]);

  const handleNewWeek = useCallback(() => {
    const wk      = `week-${currentWeek}`;
    const doneDays= completeDaysCount(checked);
    setData(d => ({
      ...d,
      checked:      {},
      currentWeek:  currentWeek + 1,
      totalStreak:  d.totalStreak + doneDays,
      lifetimeXP:   d.lifetimeXP + totalXP,
      history: {
        ...d.history,
        [wk]: {
          checked:      { ...checked },
          totalXP,
          completeDays: doneDays,
          startDate:    d.history[wk]?.startDate || new Date().toISOString(),
          endDate:      new Date().toISOString(),
          weekNum:      currentWeek,
        },
      },
    }));
    if (!muted) soundNewWeek();
    addFlash(`WEEK ${currentWeek} SAVED 🔥`, '#4ade80');
  }, [checked, currentWeek, totalXP, muted, addFlash]);

  const handleReset = useCallback(() => {
    if (window.confirm('Reset ALL data? This cannot be undone.')) {
      const fresh = defaultData();
      setData(fresh);
      saveData(fresh);
      setView('current');
    }
  }, []);

  return (
    <div style={{ minHeight:'100vh', position:'relative' }}>
      <PremiumBackground levelColor={level.color}/>
      <ParticleSystem bursts={bursts}/>
      <XPFlash messages={flashes}/>
      <DukeQuote quote={quote} onDone={() => setQuote(null)}/>

      <div style={{ position:'relative', zIndex:10 }}>
        <Header
          level={level} totalXP={totalXP} nextLvl={nextLvl} xpPct={xpPct}
          currentWeek={currentWeek} streak={totalStreak}
          view={view} setView={setView}
          muted={muted} setMuted={setMuted}
        />

        <AnimatePresence mode="wait">
          {view === 'current' && (
            <CurrentView key="current" data={data} onToggle={handleToggle} onNewWeek={handleNewWeek}/>
          )}
          {view === 'history' && (
            <HistoryView key="history" data={data}/>
          )}
          {view === 'stats' && (
            <StatsView key="stats" data={data} onReset={handleReset}/>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
