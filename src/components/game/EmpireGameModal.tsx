import {forwardRef, useEffect, useRef, useState} from 'react';
import type {CSSProperties, PointerEvent as ReactPointerEvent, ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {
  ArrowLeft,
  ChevronUp,
  Clock3,
  Coins,
  Crosshair,
  Heart,
  Shield,
  Swords,
  X,
  Users,
} from 'lucide-react';
import {EmpireDefenseEngine, type DefenseHud} from './empire/EmpireDefenseEngine';

interface EmpireGameModalProps {
  onClose: () => void;
}

const initialHud: DefenseHud = {
  health: 100,
  gold: 0,
  wave: 0,
  enemies: 0,
  npcCount: 0,
  weapon: 'Longbow',
  weaponLevel: 1,
  kingdom: {totalHours: 0, population: 84, treasury: 240, food: 410, castleTier: 1, defense: 54, season: 'Spring'},
  day: 1,
  month: 1,
  year: 1,
  season: 'Spring',
  message: 'Loading the guard and preparing the castle...',
  modelReady: false,
  gameOver: false,
};

const panelStyle: CSSProperties = {
  border: '1px solid rgba(230, 205, 154, 0.23)',
  background: 'linear-gradient(145deg, rgba(20, 24, 22, 0.91), rgba(10, 13, 12, 0.86))',
  boxShadow: '0 16px 45px rgba(0, 0, 0, 0.32)',
  backdropFilter: 'blur(14px)',
};

export const EmpireGameModal = forwardRef<HTMLDivElement, EmpireGameModalProps>(
  function EmpireGameModal({onClose}, forwardedRef) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const engineRef = useRef<EmpireDefenseEngine | null>(null);
    const [hud, setHud] = useState(initialHud);
    const [screen, setScreen] = useState<'boot' | 'menu' | 'game'>('boot');
    const [launchMode, setLaunchMode] = useState<'new' | 'load'>('load');
    const [hasSave, setHasSave] = useState(false);
    const [notice, setNotice] = useState(initialHud.message);
    const [touchMode, setTouchMode] = useState(false);
    const [landscapeTouch, setLandscapeTouch] = useState(false);
    const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
    const [stickOffset, setStickOffset] = useState({x: 0, y: 0});
    const joystickPointer = useRef<number | null>(null);
    const lookPointer = useRef<{id: number; x: number; y: number} | null>(null);
    const joystickRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
      let active = true;
      const prepareMenu = async () => {
        try {
          await Promise.all([
            document.fonts?.ready ?? Promise.resolve(),
            new Promise<void>((resolve) => {
              const image = new Image();
              image.onload = () => resolve();
              image.onerror = () => resolve();
              image.src = '/assets/aistudio/empire-fortress-preview-400w.webp';
            }),
          ]);
          const stored = window.localStorage.getItem('empire-of-crowns-guard-v1');
          if (active) { setHasSave(Boolean(stored)); setScreen('menu'); }
        } catch {
          if (active) setScreen('menu');
        }
      };
      void prepareMenu();
      return () => { active = false; };
    }, []);

    useEffect(() => {
      if (screen !== 'game') return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      setHud(initialHud);
      const game = new EmpireDefenseEngine(canvas, setHud, setNotice, launchMode);
      engineRef.current = game;
      return () => {
        engineRef.current = null;
        game.dispose();
      };
    }, [screen, launchMode]);

    useEffect(() => {
      const media = window.matchMedia('(pointer: coarse), (max-width: 760px)');
      const updateTouchMode = () => setTouchMode(media.matches);
      updateTouchMode();
      media.addEventListener('change', updateTouchMode);
      return () => media.removeEventListener('change', updateTouchMode);
    }, []);

    useEffect(() => {
      const media = window.matchMedia('(max-height: 460px) and (orientation: landscape)');
      const update = () => setLandscapeTouch(media.matches || (touchMode && window.innerHeight > window.innerWidth));
      update();
      media.addEventListener('change', update);
      window.addEventListener('resize', update);
      return () => { media.removeEventListener('change', update); window.removeEventListener('resize', update); };
    }, [touchMode]);

    useEffect(() => {
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') onClose();
        if (event.code === 'Space' && event.target === document.body) event.preventDefault();
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }, [onClose]);

    const upgradeCost = 100 * hud.weaponLevel;
    const canUpgrade = hud.gold >= upgradeCost && hud.weaponLevel < 5;
    const canRepair = hud.gold >= 60 && hud.kingdom.defense < 100;
    const moveJoystick = (event: ReactPointerEvent<HTMLDivElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      const radius = rect.width * 0.36;
      let x = (event.clientX - (rect.left + rect.width / 2)) / radius;
      let y = (event.clientY - (rect.top + rect.height / 2)) / radius;
      const length = Math.hypot(x, y);
      if (length > 1) { x /= length; y /= length; }
      if (touchMode && window.innerHeight > window.innerWidth) [x, y] = [y, -x];
      setStickOffset({x: x * 30, y: y * 30});
      engineRef.current?.setTouchMove(x, -y);
    };
    const startJoystick = (event: ReactPointerEvent<HTMLDivElement>) => {
      event.preventDefault();
      joystickPointer.current = event.pointerId;
      try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* Continue with pointer events when capture is unavailable. */ }
      moveJoystick(event);
    };
    const stopJoystick = (event: ReactPointerEvent<HTMLDivElement>) => {
      if (joystickPointer.current !== event.pointerId) return;
      joystickPointer.current = null;
      setStickOffset({x: 0, y: 0});
      engineRef.current?.setTouchMove(0, 0);
    };

    const startLook = (event: ReactPointerEvent<HTMLDivElement>) => {
      event.preventDefault();
      lookPointer.current = {id: event.pointerId, x: event.clientX, y: event.clientY};
      try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* Mobile browser may not support capture. */ }
    };
    const moveLook = (event: ReactPointerEvent<HTMLDivElement>) => {
      const pointer = lookPointer.current;
      if (!pointer || pointer.id !== event.pointerId) return;
      const dx = event.clientX - pointer.x;
      const dy = event.clientY - pointer.y;
      lookPointer.current = {id: event.pointerId, x: event.clientX, y: event.clientY};
      const portraitFallback = touchMode && window.innerHeight > window.innerWidth;
      engineRef.current?.lookTouch(portraitFallback ? dy : dx, portraitFallback ? -dx : dy);
    };
    const stopLook = (event: ReactPointerEvent<HTMLDivElement>) => {
      if (lookPointer.current?.id === event.pointerId) lookPointer.current = null;
    };

    const startGame = (mode: 'new' | 'load') => {
      setLaunchMode(mode);
      setNotice('Building the courtyard and loading the guard, residents, and animation clips…');
      setScreen('game');
    };

    return createPortal(
      <div
        ref={forwardedRef}
        className="empire-defense-modal"
        role="dialog"
        aria-label="Empire of Crowns castle defense"
        aria-modal="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 10000,
          overflow: 'hidden',
          color: '#f3e7ca',
          background: '#111713',
          fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
        }}
      >
        <style>{'@media (orientation:portrait) and (max-width:900px){.empire-defense-modal{width:100vh!important;height:100vw!important;width:100dvh!important;left:50%!important;top:50%!important;right:auto!important;bottom:auto!important;transform:translate(-50%,-50%) rotate(90deg)!important;transform-origin:center center!important}}'}</style>
        {screen !== 'game' ? (
          <div style={{position:'absolute',inset:0,display:'grid',placeItems:'center',padding:20,background:'linear-gradient(135deg,rgba(14,20,17,.95),rgba(23,27,23,.9)),url(/assets/aistudio/empire-fortress-preview-400w.webp) center/cover',textAlign:'center'}}>
            <div style={{...panelStyle,width:'min(460px,100%)',padding:'clamp(24px,6vw,42px)',borderRadius:18}}>
              {screen === 'boot' ? <><div style={{fontSize:11,letterSpacing:'.24em',color:'#d4ad69',fontWeight:800}}>EMPIRE OF CROWNS</div><h1 style={{fontSize:28,margin:'14px 0 8px',fontFamily:'Georgia,serif'}}>Preparing the watch</h1><p style={{fontSize:13,color:'rgba(243,231,202,.72)',lineHeight:1.6}}>Loading menu artwork, fonts, and local save data…</p><div style={{height:3,background:'rgba(255,255,255,.12)',marginTop:20,overflow:'hidden'}}><div style={{height:'100%',width:'65%',background:'#d4ad69',animation:'empire-loading 1s ease-in-out infinite alternate'}} /></div></> : <><div style={{fontSize:11,letterSpacing:'.24em',color:'#d4ad69',fontWeight:800}}>THE SOUTHERN WATCH</div><h1 style={{fontSize:34,margin:'12px 0 6px',fontFamily:'Georgia,serif'}}>Empire of Crowns</h1><p style={{fontSize:13,color:'rgba(243,231,202,.7)',margin:'0 0 24px'}}>Serve the realm. Hold the wall.</p><div style={{display:'grid',gap:10}}><button onClick={()=>startGame('new')} style={{...actionButton,minHeight:46,fontSize:13,background:'rgba(169,126,62,.3)'}}>New Game</button><button onClick={()=>startGame('load')} disabled={!hasSave} style={{...actionButton,minHeight:46,fontSize:13,opacity:hasSave?1:.42,cursor:hasSave?'pointer':'not-allowed'}}>Load Game {hasSave?'':'· No save yet'}</button><button onClick={onClose} style={{...actionButton,minHeight:42,fontSize:12}}>Exit to Projects</button></div><p style={{fontSize:10,color:'rgba(243,231,202,.48)',margin:'18px 0 0'}}>Progress is saved in this browser on this device.</p></>}
            </div>
          </div>
        ) : <>
        <canvas
          ref={canvasRef}
          aria-label="Third-person castle defense game"
          style={{position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'none'}}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background: 'linear-gradient(180deg, rgba(5, 8, 7, .58) 0%, transparent 23%, transparent 65%, rgba(5, 8, 7, .66) 100%)',
          }}
        />

        {touchMode && !hud.gameOver && (
          <div
            aria-label="Drag to look around"
            onPointerDown={startLook}
            onPointerMove={moveLook}
            onPointerUp={stopLook}
            onPointerCancel={stopLook}
            style={{position:'absolute',left:landscapeTouch?112:116,right:landscapeTouch?92:96,top:54,bottom:64,zIndex:2,pointerEvents:'auto',touchAction:'none',cursor:'grab'}}
          />
        )}

        <header
          style={{
            ...panelStyle,
            position: 'absolute',
            top: touchMode ? (landscapeTouch ? 5 : 7) : 18,
            left: touchMode ? 6 : 20,
            right: touchMode ? 6 : 20,
            minHeight: touchMode ? (landscapeTouch ? 38 : 44) : 58,
            display: touchMode && !landscapeTouch ? 'grid' : 'flex',
            gridTemplateColumns: touchMode && !landscapeTouch ? '1fr auto' : undefined,
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: touchMode ? 5 : 16,
            padding: touchMode ? '4px 6px' : '9px 14px',
            borderRadius: 13,
            pointerEvents: 'auto',
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', gap: touchMode ? 5 : 11, minWidth: touchMode ? 0 : 170}}>
            <button onClick={onClose} aria-label="Return to projects" style={iconButton}>
              <ArrowLeft size={18} />
            </button>
            <div>
              <div style={{fontSize: touchMode ? 9 : 12, letterSpacing: touchMode ? '.12em' : '.22em', color: '#d4ad69', fontWeight: 800}}>EMPIRE OF CROWNS</div>
              <div style={{fontSize: 11, color: 'rgba(243,231,202,.64)', marginTop: 3, display: touchMode ? 'none' : undefined}}>Castle guard · South wall watch</div>
            </div>
          </div>
          <div style={{display: 'flex', alignItems: 'center', gap: touchMode ? 7 : 16, flexWrap: touchMode ? 'nowrap' : 'wrap', justifyContent: 'center', gridColumn: touchMode && !landscapeTouch ? '1 / -1' : undefined, minWidth: 0, overflow: 'hidden'}}>
            <Stat icon={<Clock3 size={touchMode ? 11 : 15} />} label={touchMode ? `Y${hud.year} · D${hud.day}` : `DAY ${hud.day} · ${hud.season.toUpperCase()} · MONTH ${hud.month} · YEAR ${hud.year}`} />
            {!touchMode && <Stat icon={<Shield size={15} />} label={`CASTLE ${hud.kingdom.castleTier}`} />}
            <Stat icon={<Swords size={touchMode ? 11 : 15} />} label={touchMode ? `W${hud.wave || '—'}` : `WAVE ${hud.wave || '—'}`} />
            <Stat icon={<Heart size={touchMode ? 11 : 15} />} label={`${hud.health}%`} />
            <Stat icon={<Coins size={touchMode ? 11 : 15} />} label={touchMode ? `${hud.gold}g` : `${hud.gold} COINS`} accent />
          </div>
          <button onClick={onClose} aria-label="Close game" style={iconButton}><X size={18} /></button>
        </header>

        <div style={{position: 'absolute', left: 22, top: 96, width: 228, pointerEvents: 'none', display: touchMode ? 'none' : undefined}}>
          <div style={{...panelStyle, borderRadius: 12, padding: 14}}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, letterSpacing: '.13em', color: '#d4ad69', fontWeight: 800}}>
              <span>WATCH STATUS</span><span>WAVE {hud.wave || '—'}</span>
            </div>
            <div style={{display: 'flex', alignItems: 'center', gap: 8, marginTop: 13, fontSize: 12}}>
              <Heart size={15} color="#d8705b" />
              <span>Guard</span><strong style={{marginLeft: 'auto'}}>{hud.health}%</strong>
            </div>
            <Meter value={hud.health} color="#bb5e4b" />
            <div style={{display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, fontSize: 12}}>
              <Shield size={15} color="#d4ad69" />
              <span>Castle defense</span><strong style={{marginLeft: 'auto'}}>{hud.kingdom.defense}%</strong>
            </div>
            <Meter value={hud.kingdom.defense} color="#b18a51" />
            <div style={{display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, fontSize: 12, color: 'rgba(243,231,202,.72)'}}>
              <Swords size={15} />
              <span>{hud.enemies ? `${hud.enemies} threats inside the field` : 'No enemies at the gate'}</span>
            </div>
            <div style={{display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 12, color: 'rgba(243,231,202,.72)'}}>
              <Users size={15} />
              <span>{hud.npcCount} residents on daily duties</span>
            </div>
          </div>
          <div style={{...panelStyle, borderRadius: 12, padding: 13, marginTop: 10, display: touchMode ? 'none' : undefined}}>
            <div style={{fontSize: 10, color: '#d4ad69', letterSpacing: '.15em', fontWeight: 800}}>KINGDOM REPORT</div>
            <div style={reportRow}><span>Population</span><b>{hud.kingdom.population}</b></div>
            <div style={reportRow}><span>Realm treasury</span><b>{hud.kingdom.treasury} g</b></div>
            <div style={reportRow}><span>Food stores</span><b>{hud.kingdom.food}</b></div>
            <div style={{marginTop: 8, fontSize: 10, color: 'rgba(243,231,202,.48)'}}>The realm manages itself while you serve.</div>
          </div>
        </div>

        <div style={{position: 'absolute', right: touchMode ? 6 : 22, top: touchMode ? (landscapeTouch ? 47 : 58) : 96, width: touchMode ? 172 : 224, pointerEvents: 'auto', zIndex: 6}}>
          {touchMode && <button onClick={() => setMobileToolsOpen((open) => !open)} style={{...actionButton,minHeight:32,width:'100%',padding:'5px 9px',background:'rgba(20,24,22,.86)'}} aria-expanded={mobileToolsOpen}>{mobileToolsOpen ? 'CLOSE KIT' : `KIT · ${hud.weapon} Lv.${hud.weaponLevel}`}</button>}
          <div style={{...panelStyle, borderRadius: 12, padding: touchMode ? 8 : 13, display: touchMode && !mobileToolsOpen ? 'none' : undefined, marginTop: touchMode ? 4 : undefined}}>
            <div style={{fontSize: 10, color: '#d4ad69', letterSpacing: '.15em', fontWeight: 800}}>ARMORY · YOUR KIT</div>
            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7, marginTop: 12}}>
              {(['Longbow', 'Crossbow'] as const).map((weapon) => (
                <button
                  key={weapon}
                  onClick={() => engineRef.current?.selectWeapon(weapon)}
                  style={{
                    ...actionButton,
                    borderColor: hud.weapon === weapon ? 'rgba(216, 173, 105, .78)' : 'rgba(230,205,154,.18)',
                    background: hud.weapon === weapon ? 'rgba(173, 123, 53, .25)' : 'rgba(255,255,255,.04)',
                  }}
                >{weapon}</button>
              ))}
            </div>
            <div style={{fontSize: 11, color: 'rgba(243,231,202,.67)', marginTop: 11}}>
              {hud.weapon} · level {hud.weaponLevel}
            </div>
            <button
              onClick={() => engineRef.current?.buyUpgrade()}
              disabled={!canUpgrade}
              style={{...actionButton, width: '100%', marginTop: 8, opacity: canUpgrade ? 1 : .45}}
            >
              <ChevronUp size={15} /> Improve weapon · {upgradeCost}g
            </button>
            <button
              onClick={() => engineRef.current?.repairCastle()}
              disabled={!canRepair}
              style={{...actionButton, width: '100%', marginTop: 7, opacity: canRepair ? 1 : .45}}
            >
              <Shield size={14} /> Help repair wall · 60g
            </button>
          </div>
          <div style={{...panelStyle, borderRadius: 12, padding: '11px 13px', marginTop: 10, fontSize: 11, lineHeight: 1.5, display: touchMode ? 'none' : undefined}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 7, color: '#d4ad69', fontWeight: 800, letterSpacing: '.12em', fontSize: 10}}>
              <Crosshair size={14} /> AIM AND FIRE
            </div>
            <div style={{marginTop: 6, color: 'rgba(243,231,202,.68)'}}>Move: WASD · Run: Shift · Jump: Space · Talk: F · Aim: drag · Fire: click</div>
          </div>
        </div>

        {touchMode && !hud.gameOver && (
          <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 5}}>
            <div
              ref={joystickRef}
              role="application"
              aria-label="Movement joystick"
              onPointerDown={startJoystick}
              onPointerMove={(event) => { if (joystickPointer.current === event.pointerId) moveJoystick(event); }}
              onPointerUp={stopJoystick}
              onPointerCancel={stopJoystick}
              style={{position: 'absolute', left: 8, bottom: 8, width: landscapeTouch ? 78 : 90, height: landscapeTouch ? 78 : 90, borderRadius: '50%', border: '1px solid rgba(243,231,202,.42)', background: 'rgba(12,17,15,.48)', boxShadow: '0 8px 26px rgba(0,0,0,.28)', pointerEvents: 'auto', touchAction: 'none', display: 'grid', placeItems: 'center'}}
            >
              <div style={{width: 48, height: 48, borderRadius: '50%', border: '1px solid rgba(243,231,202,.55)', background: 'rgba(212,173,105,.42)', transform: `translate(${stickOffset.x}px, ${stickOffset.y}px)`, transition: joystickPointer.current === null ? 'transform .12s ease' : 'none'}} />
            </div>
            <div style={{position: 'absolute', right: 8, bottom: 8, display: 'flex', flexDirection: 'row', gap: 5, pointerEvents: 'auto'}}>
              <button aria-label="Jump" onPointerDown={(event) => { event.preventDefault(); engineRef.current?.jump(); }} style={{...actionButton, width: landscapeTouch ? 52 : 58, height: landscapeTouch ? 48 : 54, fontSize: 10, touchAction: 'none', background: 'rgba(20,24,22,.82)'}}>
                <ChevronUp size={18} /> JUMP
              </button>
              <button aria-label="Fire weapon" onPointerDown={(event) => { event.preventDefault(); engineRef.current?.fire(); }} style={{...actionButton, width: landscapeTouch ? 52 : 58, height: landscapeTouch ? 48 : 54, fontSize: 10, touchAction: 'none', background: 'rgba(141,54,39,.84)'}}>
                <Crosshair size={18} /> FIRE
              </button>
              <button aria-label="Talk to nearby resident" onPointerDown={(event) => { event.preventDefault(); engineRef.current?.interactWithNearestNpc(); }} style={{...actionButton, width: landscapeTouch ? 52 : 58, height: landscapeTouch ? 48 : 54, fontSize: 9, touchAction: 'none', background: 'rgba(20,24,22,.82)'}}>
                <Users size={16} /> TALK
              </button>
            </div>
            <div style={{position: 'absolute', right: landscapeTouch ? 200 : 92, bottom: landscapeTouch ? 15 : 25, maxWidth: landscapeTouch ? 140 : 118, display: 'none', padding: '7px 9px', borderRadius: 8, color: 'rgba(243,231,202,.78)', background: 'rgba(12,17,15,.52)', fontSize: 9, lineHeight: 1.35, textAlign: 'right'}}>
              Drag open screen to aim. Tap TALK beside a resident.
            </div>
          </div>
        )}

        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: 26,
            height: 26,
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none',
            opacity: .78,
          }}
        >
          <Crosshair size={26} strokeWidth={1.2} />
        </div>

        <div
          style={{
            ...panelStyle,
            position: 'absolute',
            left: '50%',
            bottom: touchMode ? 62 : 22,
            transform: 'translateX(-50%)',
            maxWidth: 'min(660px, calc(100% - 32px))',
            padding: touchMode ? '5px 9px' : '11px 17px',
            borderRadius: 11,
            textAlign: 'center',
            fontSize: 12,
            lineHeight: 1.45,
            pointerEvents: 'none',
            display: touchMode ? 'none' : undefined,
          }}
        >
          {notice}
        </div>

        {!hud.modelReady && (
          <div style={{position:'absolute',inset:0,display:'grid',placeItems:'center',pointerEvents:'auto',background:'rgba(5,8,7,.42)'}}>
            <div style={{...panelStyle,maxWidth:410,padding:24,borderRadius:15,textAlign:'center'}}>
              <div style={{color:'#d4ad69',letterSpacing:'.2em',fontSize:11,fontWeight:800}}>{notice.includes('could not load') ? 'ASSET LOAD FAILED' : 'LOADING THE WATCH'}</div>
              <div style={{fontSize:13,marginTop:11,lineHeight:1.55,color:'rgba(243,231,202,.75)'}}>{notice}</div>
              {notice.includes('could not load') && <button onClick={()=>setScreen('menu')} style={{...actionButton,marginTop:16,minHeight:40}}>Return to main menu</button>}
            </div>
          </div>
        )}

        {hud.gameOver && (
          <div style={{position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: 'rgba(6,8,8,.66)', pointerEvents: 'auto'}}>
            <div style={{...panelStyle, borderRadius: 16, padding: 25, textAlign: 'center', width: 320}}>
              <div style={{fontSize: 11, letterSpacing: '.2em', color: '#d4ad69', fontWeight: 800}}>WATCH ENDED</div>
              <div style={{fontSize: 14, lineHeight: 1.5, marginTop: 12}}>{notice}</div>
              <button onClick={onClose} style={{...actionButton, marginTop: 16, width: '100%'}}>Return to projects</button>
            </div>
          </div>
        )}
        </>}
      </div>,
      document.body,
    );
  },
);

function Stat({icon, label, accent = false}: {icon: ReactNode; label: string; accent?: boolean}) {
  return <div style={{display: 'flex', alignItems: 'center', gap: 7, fontSize: 10, letterSpacing: '.08em', color: accent ? '#e8c27d' : 'rgba(243,231,202,.76)', fontWeight: 700}}>{icon}{label}</div>;
}

function Meter({value, color}: {value: number; color: string}) {
  return (
    <div style={{height: 4, borderRadius: 8, background: 'rgba(255,255,255,.11)', overflow: 'hidden', marginTop: 6}}>
      <div style={{width: `${Math.max(0, Math.min(100, value))}%`, height: '100%', background: color, transition: 'width .25s ease'}} />
    </div>
  );
}

const iconButton: CSSProperties = {
  width: 34,
  height: 34,
  border: '1px solid rgba(230,205,154,.2)',
  borderRadius: 9,
  color: '#f3e7ca',
  background: 'rgba(255,255,255,.05)',
  display: 'grid',
  placeItems: 'center',
  cursor: 'pointer',
};

const actionButton: CSSProperties = {
  minHeight: 34,
  padding: '7px 9px',
  border: '1px solid rgba(230,205,154,.23)',
  borderRadius: 8,
  color: '#f3e7ca',
  background: 'rgba(255,255,255,.055)',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 6,
  fontSize: 10,
  fontWeight: 700,
  cursor: 'pointer',
};

const reportRow: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: 10,
  marginTop: 8,
  fontSize: 11,
  color: 'rgba(243,231,202,.67)',
};
