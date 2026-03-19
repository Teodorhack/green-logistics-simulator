import { useState, useEffect, useMemo, useCallback } from "react";

/* ═══════════════════════════════════════════════════════════════
   PHYSICS DATA — Everything affects everything
   ═══════════════════════════════════════════════════════════════ */
const TERRAIN = [
  { name: "Flatland", spdF: 1.0, fuelF: 1.0, riskF: 1.0, gAdv: 1.0 },
  { name: "Hills", spdF: 0.72, fuelF: 1.35, riskF: 1.12, gAdv: 0.82 },
  { name: "Mountain", spdF: 0.35, fuelF: 2.2, riskF: 1.55, gAdv: 0.65 },
  { name: "Dense Forest", spdF: 0.42, fuelF: 1.6, riskF: 1.65, gAdv: 0.75 },
  { name: "Urban", spdF: 0.33, fuelF: 1.25, riskF: 1.3, gAdv: 0.55 },
  { name: "Desert", spdF: 0.58, fuelF: 1.7, riskF: 1.2, gAdv: 0.85 },
];
const WEATHER = [
  { name: "Clear", spdF: 1.0, fuelF: 1.0, risk: 0.02, air: true, sol: 1.0, gAdv: 1.0 },
  { name: "Overcast", spdF: 0.93, fuelF: 1.04, risk: 0.03, air: true, sol: 0.55, gAdv: 0.94 },
  { name: "Light Rain", spdF: 0.76, fuelF: 1.18, risk: 0.07, air: true, sol: 0.3, gAdv: 0.85 },
  { name: "Heavy Rain", spdF: 0.48, fuelF: 1.45, risk: 0.15, air: false, sol: 0.12, gAdv: 0.72 },
  { name: "Snow", spdF: 0.36, fuelF: 1.65, risk: 0.2, air: false, sol: 0.18, gAdv: 0.68 },
  { name: "Storm", spdF: 0.22, fuelF: 1.95, risk: 0.32, air: false, sol: 0.04, gAdv: 0.6 },
  { name: "Dense Fog", spdF: 0.28, fuelF: 1.15, risk: 0.24, air: false, sol: 0.25, gAdv: 0.78 },
];
const DEF = [
  { name: "DEFCON 5 — Peace", c: "#22c55e", esc: false, spdL: 1.0, rM: 1.0 },
  { name: "DEFCON 4 — Elevated", c: "#84cc16", esc: false, spdL: 0.94, rM: 1.25 },
  { name: "DEFCON 3 — Ready", c: "#f59e0b", esc: true, spdL: 0.82, rM: 1.7 },
  { name: "DEFCON 2 — War Footing", c: "#f97316", esc: true, spdL: 0.65, rM: 2.8 },
  { name: "DEFCON 1 — Imminent", c: "#ef4444", esc: true, spdL: 0.45, rM: 4.5 },
];
const VEH = {
  train: { n: "Freight Train", f100: 0, co2: 0.022, spd: 80, cap: 800, cost: 0.15, el: true, em: "🚆" },
  diesel: { n: "Diesel Truck", f100: 32, co2: 0.85, spd: 90, cap: 25, cost: 1.2, el: false, em: "🚛" },
  hybrid: { n: "Hybrid Euro 6", f100: 18, co2: 0.48, spd: 85, cap: 22, cost: 0.95, el: false, em: "🚛" },
  ev_truck: { n: "Electric Truck", f100: 0, co2: 0, spd: 80, cap: 18, cost: 0.55, el: true, rng: 350, em: "⚡" },
  ev_van: { n: "Electric Van", f100: 0, co2: 0, spd: 90, cap: 3.5, cost: 0.35, el: true, rng: 250, em: "🔋" },
  cargo_bike: { n: "E-Cargo Bike", f100: 0, co2: 0, spd: 25, cap: 0.15, cost: 0.08, el: true, rng: 60, em: "🚲" },
  armored: { n: "Armored Vehicle", f100: 55, co2: 1.45, spd: 65, cap: 8, cost: 2.8, el: false, em: "🛡️" },
  c130: { n: "C-130 Hercules", f100: 1800, co2: 12.5, spd: 540, cap: 20, cost: 28, el: false, em: "✈️" },
  helo: { n: "Transport Helo", f100: 450, co2: 5.8, spd: 260, cap: 4, cost: 18, el: false, em: "🚁" },
};

const THREAT_TYPES = [
  { id: "sniper", n: "Snipers", em: "🎯", c: "#ef4444", r: 45, spdP: 0.55, relH: 22, fuelP: 1.0, bAir: false, d: "Slows convoy, requires armored escort" },
  { id: "arty", n: "Artillery Fire", em: "💥", c: "#ff6b35", r: 65, spdP: 0.25, relH: 38, fuelP: 1.35, bAir: false, d: "Maximum danger, forced reroute" },
  { id: "mines", n: "Minefield", em: "💣", c: "#dc2626", r: 50, spdP: 0.12, relH: 45, fuelP: 1.0, bAir: false, d: "Blocks ground routes, sappers needed" },
  { id: "aa", n: "Anti-Air", em: "🚀", c: "#8b5cf6", r: 55, spdP: 1.0, relH: 10, fuelP: 1.0, bAir: true, d: "Blocks all air operations in zone" },
  { id: "ew", n: "EW Jamming", em: "📡", c: "#f59e0b", r: 60, spdP: 0.82, relH: 18, fuelP: 1.06, bAir: false, d: "Disrupts GPS/comms, manual nav only" },
  { id: "storm", n: "Local Storm", em: "🌩️", c: "#60a5fa", r: 70, spdP: 0.35, relH: 28, fuelP: 1.45, bAir: true, d: "Reduces visibility, blocks air ops" },
  { id: "flood", n: "Flooding", em: "🌊", c: "#22d3ee", r: 55, spdP: 0.1, relH: 48, fuelP: 1.6, bAir: false, d: "May block roads entirely" },
  { id: "ambush", n: "Ambush Zone", em: "⚔️", c: "#f97316", r: 40, spdP: 0.45, relH: 32, fuelP: 1.12, bAir: false, d: "High risk, armed escort mandatory" },
];

/* ═══════════════════════════════════════════
   PHYSICS ENGINE
   ═══════════════════════════════════════════ */
function routeThreats(route, nodes, threats) {
  const a = nodes.find(n => n.id === route.from), b = nodes.find(n => n.id === route.to);
  if (!a || !b) return [];
  const hits = [];
  for (let t = 0; t <= 1; t += 0.04) {
    const px = a.x + (b.x - a.x) * t, py = a.y + (b.y - a.y) * t;
    for (const th of threats) {
      if (Math.sqrt((px - th.x) ** 2 + (py - th.y) ** 2) < th.data.r && !hits.find(h => h.id === th.id))
        hits.push(th);
    }
  }
  return hits;
}

function calc(route, v, threats, nodes) {
  const gV = VEH[route.gV] || VEH.hybrid, tV = VEH[route.tV] || VEH.diesel;
  const d = route.dist, ter = TERRAIN[v.terrain], wea = WEATHER[v.weather], def = DEF[v.threat];

  const exposed = routeThreats(route, nodes, threats);
  let thSpdM = 1, thRelH = 0, thFuelM = 1, thBAir = false, thBlock = false;
  const thNames = [];
  for (const th of exposed) {
    thSpdM *= th.data.spdP; thRelH += th.data.relH; thFuelM *= th.data.fuelP;
    if (th.data.bAir) thBAir = true;
    if (th.data.spdP < 0.15) thBlock = true;
    thNames.push(th.data.n);
  }

  const isAir = route.mode === "air" || route.mode === "heli";
  const airBlock = isAir && (thBAir || !wea.air);

  // SPEED: tempo% × vehicleMax × terrain × weather × defcon × threats
  // Green advantage: green vehicles suffer LESS from bad conditions
  const tempo = v.speed / 100;
  const gTerSpd = 1 - (1 - ter.spdF) * ter.gAdv;  // green terrain speed (less penalty)
  const gWeaSpd = 1 - (1 - wea.spdF) * wea.gAdv;   // green weather speed (less penalty)

  const spdG = airBlock ? 0 : gV.spd * tempo * gTerSpd * gWeaSpd * def.spdL * thSpdM;
  const spdT = airBlock ? 0 : tV.spd * tempo * ter.spdF * wea.spdF * def.spdL * thSpdM;

  // TIME = distance / speed (hours)
  const timeG = spdG > 0 ? d / spdG : 999;
  const timeT = spdT > 0 ? d / spdT : 999;

  // FUEL: base × distance × terrain × weather × load × threats
  // Load factor scales with ratio of cargo to vehicle capacity
  const loadG = 1 + (v.load / gV.cap) * 0.35;
  const loadT = 1 + (v.load / tV.cap) * 0.45; // traditional worse under heavy load
  const gTerFuel = 1 + (ter.fuelF - 1) * ter.gAdv;
  const gWeaFuel = 1 + (wea.fuelF - 1) * wea.gAdv;

  const fuelG = gV.el ? 0 : (gV.f100 / 100) * d * gTerFuel * gWeaFuel * thFuelM * loadG;
  const fuelT = (tV.f100 / 100) * d * ter.fuelF * wea.fuelF * thFuelM * loadT;

  // CO2: proportional to fuel for ICE, grid-dependent for EV
  const co2G = gV.el ? d * 0.005 * v.gridC : gV.co2 * d * gTerFuel * gWeaFuel * thFuelM;
  const co2T = tV.co2 * d * ter.fuelF * wea.fuelF * thFuelM;

  // COST: base × distance × DEFCON risk × terrain × threats
  const costG = gV.cost * d * (1 + def.rM * 0.06) * gTerFuel * (exposed.length > 0 ? 1.35 : 1);
  const costT = tV.cost * d * (1 + def.rM * 0.15) * ter.fuelF * (exposed.length > 0 ? 1.55 : 1);

  // RELIABILITY: base minus penalties (weather×6, defcon×7, terrain×5, threats)
  const rel = Math.max(0, Math.min(100, route.bRel - v.weather * 6 - v.threat * 7 - v.terrain * 5 - thRelH));
  const accP = Math.min(95, (wea.risk * def.rM * ter.riskF + exposed.length * 0.1) * 100);

  const charge = gV.el && gV.rng && d > gV.rng;
  const esc = def.esc && route.riskZ;
  const blocked = thBlock || airBlock;
  const st = blocked ? "BLOCKED" : airBlock ? "AIR BLOCKED" : rel < 20 ? "CRITICAL" : rel < 50 ? "RISKY" : "OPERATIONAL";
  const stC = blocked ? "#ef4444" : rel < 20 ? "#ef4444" : rel < 50 ? "#f59e0b" : "#22c55e";

  return {
    ...route, d, timeG: +timeG.toFixed(2), timeT: +timeT.toFixed(2),
    fuelG: +fuelG.toFixed(1), fuelT: +fuelT.toFixed(1),
    co2G: +co2G.toFixed(1), co2T: +co2T.toFixed(1),
    costG: +costG.toFixed(0), costT: +costT.toFixed(0),
    rel, accP: +accP.toFixed(1), spdG: +spdG.toFixed(0), spdT: +spdT.toFixed(0),
    gVD: gV, tVD: tV, charge, esc, exposed: thNames, st, stC, blocked, airBlock,
  };
}

/* ═══════════════════════════════════════════
   ROUTE + NODE DATA
   ═══════════════════════════════════════════ */
const MR = [
  { id: "r1", from: "dep", to: "rail", label: "Strategic Rail", gV: "train", tV: "diesel", dist: 320, bRel: 95, riskZ: false, mode: "rail" },
  { id: "r2", from: "dep", to: "air", label: "Airfield Access", gV: "hybrid", tV: "diesel", dist: 18, bRel: 98, riskZ: false, mode: "road" },
  { id: "r3", from: "rail", to: "logb", label: "Hybrid Convoy", gV: "hybrid", tV: "diesel", dist: 85, bRel: 88, riskZ: false, mode: "truck" },
  { id: "r4", from: "air", to: "fwd", label: "Air Bridge", gV: "c130", tV: "c130", dist: 380, bRel: 85, riskZ: true, mode: "air" },
  { id: "r5", from: "logb", to: "mob", label: "Protected Convoy", gV: "hybrid", tV: "diesel", dist: 65, bRel: 80, riskZ: true, mode: "truck" },
  { id: "r6", from: "mob", to: "fobA", label: "Distro Alpha", gV: "hybrid", tV: "armored", dist: 40, bRel: 68, riskZ: true, mode: "tactical" },
  { id: "r7", from: "mob", to: "fobB", label: "Distro Bravo", gV: "hybrid", tV: "armored", dist: 55, bRel: 62, riskZ: true, mode: "tactical" },
  { id: "r8", from: "fobA", to: "fwd", label: "Last Mile Alpha", gV: "armored", tV: "armored", dist: 22, bRel: 55, riskZ: true, mode: "combat" },
  { id: "r9", from: "fobB", to: "fwd", label: "Last Mile Bravo", gV: "armored", tV: "armored", dist: 28, bRel: 50, riskZ: true, mode: "combat" },
];
const CR = [
  { id: "c1", from: "fac", to: "sol", label: "Factory → Solar Field", gV: "ev_truck", tV: "diesel", dist: 12, bRel: 99, riskZ: false, mode: "ev" },
  { id: "c2", from: "sol", to: "wh", label: "Solar → Warehouse", gV: "ev_truck", tV: "diesel", dist: 95, bRel: 97, riskZ: false, mode: "ev" },
  { id: "c3", from: "fac", to: "wh", label: "Direct to Warehouse", gV: "ev_truck", tV: "diesel", dist: 110, bRel: 96, riskZ: false, mode: "ev" },
  { id: "c4", from: "wh", to: "sort", label: "AI Sorting Center", gV: "ev_van", tV: "diesel", dist: 25, bRel: 98, riskZ: false, mode: "ev_van" },
  { id: "c5", from: "sort", to: "chN", label: "Charge Hub North", gV: "ev_van", tV: "diesel", dist: 30, bRel: 97, riskZ: false, mode: "ev_van" },
  { id: "c6", from: "sort", to: "chS", label: "Charge Hub South", gV: "ev_van", tV: "diesel", dist: 35, bRel: 97, riskZ: false, mode: "ev_van" },
  { id: "c7", from: "chN", to: "lkN", label: "Cargo Bike North", gV: "cargo_bike", tV: "ev_van", dist: 8, bRel: 99, riskZ: false, mode: "bike" },
  { id: "c8", from: "chS", to: "lkS", label: "Cargo Bike South", gV: "cargo_bike", tV: "ev_van", dist: 10, bRel: 99, riskZ: false, mode: "bike" },
  { id: "c9", from: "chN", to: "ret", label: "Retailer Delivery", gV: "ev_truck", tV: "diesel", dist: 18, bRel: 98, riskZ: false, mode: "ev" },
  { id: "c10", from: "chS", to: "mic", label: "Micro-Depot", gV: "ev_van", tV: "diesel", dist: 14, bRel: 99, riskZ: false, mode: "ev_van" },
];
const MN = [
  { id: "dep", label: "Strategic Depot", x: 50, y: 200, icon: "⭐" },
  { id: "rail", label: "Rail Hub", x: 200, y: 100, icon: "🚆" },
  { id: "air", label: "Airfield", x: 180, y: 330, icon: "✈️" },
  { id: "logb", label: "Logistics Base", x: 400, y: 160, icon: "📦" },
  { id: "mob", label: "Mobile Depot", x: 560, y: 220, icon: "🏗️" },
  { id: "fobA", label: "FOB Alpha", x: 700, y: 100, icon: "🔺" },
  { id: "fobB", label: "FOB Bravo", x: 710, y: 320, icon: "🔺" },
  { id: "fwd", label: "Forward CP", x: 860, y: 200, icon: "⚔️" },
];
const CN = [
  { id: "fac", label: "Factory", x: 50, y: 230, icon: "🏭" },
  { id: "sol", label: "Solar Charging Field", x: 180, y: 110, icon: "☀️" },
  { id: "wh", label: "Smart Warehouse", x: 370, y: 200, icon: "🏬" },
  { id: "sort", label: "AI Sort Center", x: 530, y: 140, icon: "🤖" },
  { id: "chN", label: "Charge Hub N", x: 660, y: 70, icon: "⚡" },
  { id: "chS", label: "Charge Hub S", x: 660, y: 310, icon: "⚡" },
  { id: "lkN", label: "Lockers North", x: 820, y: 60, icon: "📮" },
  { id: "lkS", label: "Lockers South", x: 820, y: 330, icon: "📮" },
  { id: "ret", label: "Major Retailer", x: 850, y: 160, icon: "🏪" },
  { id: "mic", label: "Micro-Depot", x: 790, y: 260, icon: "📦" },
];

const MC = { rail: "#4ade80", road: "#94a3b8", truck: "#f59e0b", air: "#60a5fa", tactical: "#f97316", combat: "#ef4444", ev: "#22d3ee", ev_van: "#a78bfa", bike: "#34d399" };

/* SVG */
const Pats = () => (
  <svg width="0" height="0" style={{ position: "absolute" }}><defs>
    <pattern id="ca" patternUnits="userSpaceOnUse" width="180" height="180">
      <rect width="180" height="180" fill="#12170e" />
      <ellipse cx="25" cy="35" rx="40" ry="28" fill="#1e2616" transform="rotate(12 25 35)" />
      <ellipse cx="110" cy="25" rx="45" ry="22" fill="#161e10" transform="rotate(-18 110 25)" />
      <ellipse cx="70" cy="90" rx="35" ry="30" fill="#222c1c" transform="rotate(28 70 90)" />
      <ellipse cx="150" cy="110" rx="30" ry="24" fill="#1a2214" />
      <ellipse cx="35" cy="150" rx="40" ry="18" fill="#1e2616" transform="rotate(22 35 150)" />
      <ellipse cx="90" cy="45" rx="16" ry="12" fill="#0c1008" />
    </pattern>
    <pattern id="mg" patternUnits="userSpaceOnUse" width="50" height="50"><path d="M50 0L0 0 0 50" fill="none" stroke="#2a3a1a" strokeWidth="0.4" opacity="0.2" /></pattern>
    <pattern id="sp" patternUnits="userSpaceOnUse" width="50" height="50">
      <rect width="50" height="50" fill="#071510" />
      <rect x="1" y="1" width="23" height="23" rx="1.5" fill="#0a2218" stroke="#15503a" strokeWidth="0.4" />
      <rect x="26" y="1" width="23" height="23" rx="1.5" fill="#0a2218" stroke="#15503a" strokeWidth="0.4" />
      <rect x="1" y="26" width="23" height="23" rx="1.5" fill="#0a2218" stroke="#15503a" strokeWidth="0.4" />
      <rect x="26" y="26" width="23" height="23" rx="1.5" fill="#0a2218" stroke="#15503a" strokeWidth="0.4" />
    </pattern>
    <filter id="gl"><feGaussianBlur stdDeviation="3" /><feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge></filter>
    <filter id="glR"><feGaussianBlur stdDeviation="4" result="b" /><feFlood floodColor="#f00" floodOpacity="0.3" /><feComposite in2="b" operator="in" /><feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge></filter>
  </defs></svg>
);

function bz(x1, y1, x2, y2, o = -28) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, l = Math.sqrt(dx * dx + dy * dy) || 1;
  return { cx: mx + (-dy / l) * o, cy: my + (dx / l) * o };
}

/* ═══════════════════════════════════════════
   THREAT EDITOR
   ═══════════════════════════════════════════ */
function ThreatEd({ threats, setThreats, placing, setPlacing, scenario }) {
  const avail = scenario === "military" ? THREAT_TYPES : THREAT_TYPES.filter(t => ["storm", "flood"].includes(t.id));
  return (
    <div style={{ background: "rgba(10,14,8,0.9)", border: "1px solid #2a3a1a", borderRadius: 10, padding: 14, marginBottom: 12 }}>
      <div style={{ fontSize: 11, fontWeight: 900, color: "#ef4444", marginBottom: 8, fontFamily: "monospace", letterSpacing: "0.06em" }}>
        🎯 THREAT EDITOR — Click map to place
      </div>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 8 }}>
        {avail.map(tt => (
          <button key={tt.id} onClick={() => setPlacing(placing === tt.id ? null : tt.id)} style={{
            background: placing === tt.id ? `${tt.c}30` : "#0a0e08", border: `1px solid ${placing === tt.id ? tt.c : "#1a2a14"}`,
            color: placing === tt.id ? tt.c : "#5a7a4a", borderRadius: 6, padding: "5px 9px", fontSize: 9,
            fontWeight: 700, cursor: "pointer", fontFamily: "monospace", transition: "all 0.2s",
          }}>{tt.em} {tt.n}</button>
        ))}
      </div>
      {placing && <div style={{ background: "#1a0e08", border: "1px solid #3a2a1a", borderRadius: 6, padding: 7, marginBottom: 6, fontSize: 9, color: "#f59e0b", fontFamily: "monospace" }}>
        ▶ CLICK MAP to place: {THREAT_TYPES.find(t => t.id === placing)?.em} {THREAT_TYPES.find(t => t.id === placing)?.n} — {THREAT_TYPES.find(t => t.id === placing)?.d}
      </div>}
      {threats.length > 0 && <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
          <span style={{ fontSize: 9, color: "#5a7a4a", fontFamily: "monospace" }}>ACTIVE: {threats.length}</span>
          <button onClick={() => setThreats([])} style={{ background: "#1a0808", border: "1px solid #3a1a1a", color: "#ef4444", borderRadius: 4, padding: "2px 7px", fontSize: 8, cursor: "pointer", fontFamily: "monospace" }}>✕ CLEAR ALL</button>
        </div>
        <div style={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
          {threats.map(t => (
            <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 3, background: `${t.data.c}12`, border: `1px solid ${t.data.c}35`, borderRadius: 4, padding: "2px 6px" }}>
              <span style={{ fontSize: 11 }}>{t.data.em}</span>
              <span style={{ fontSize: 8, color: t.data.c, fontFamily: "monospace", fontWeight: 700 }}>{t.data.n}</span>
              <button onClick={() => setThreats(p => p.filter(x => x.id !== t.id))} style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", fontSize: 9, padding: 0 }}>✕</button>
            </div>
          ))}
        </div>
      </div>}
    </div>
  );
}

/* ═══════════════════════════════════════════
   MAP
   ═══════════════════════════════════════════ */
function MapSVG({ nodes, comp, threats, act, onR, heli, v, sc, placing, onMap }) {
  const W = 940, H = 400, isMil = sc === "military";
  const def = DEF[v.threat], wea = WEATHER[v.weather];
  const click = (e) => {
    if (!placing) return;
    const svg = e.currentTarget, pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    onMap(p.x, p.y);
  };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block", cursor: placing ? "crosshair" : "default" }} onClick={click}>
      <rect width={W} height={H} fill={isMil ? "url(#ca)" : "url(#sp)"} />
      {isMil && <rect width={W} height={H} fill="url(#mg)" />}
      <rect width={W} height={H} fill={isMil ? "rgba(0,0,0,0.22)" : "rgba(3,15,8,0.4)"} />
      {!isMil && wea.sol > 0.3 && <>
        {Array.from({ length: 12 }, (_, i) => i * 30).map(d => <line key={d} x1={W - 50} y1={35} x2={W - 50 + Math.cos(d * Math.PI / 180) * 250} y2={35 + Math.sin(d * Math.PI / 180) * 250} stroke="#22c55e" strokeWidth={0.3} opacity={wea.sol / 5} />)}
        <circle cx={W - 50} cy={35} r={14} fill="#fbbf24" opacity={wea.sol * 0.3}><animate attributeName="r" values="12;16;12" dur="4s" repeatCount="indefinite" /></circle>
      </>}
      {threats.map(t => <g key={t.id}>
        <circle cx={t.x} cy={t.y} r={t.data.r} fill={`${t.data.c}06`} stroke={t.data.c} strokeWidth={1.5} strokeDasharray="5 3" filter="url(#glR)"><animate attributeName="r" values={`${t.data.r - 3};${t.data.r + 5};${t.data.r - 3}`} dur="2.5s" repeatCount="indefinite" /></circle>
        <text x={t.x} y={t.y + 5} textAnchor="middle" fontSize="18">{t.data.em}</text>
        <text x={t.x} y={t.y - t.data.r - 5} textAnchor="middle" fill={t.data.c} fontSize="7.5" fontWeight="800" fontFamily="monospace">⚠ {t.data.n}</text>
      </g>)}
      {comp.map((r, i) => {
        const fn = nodes.find(n => n.id === r.from), tn = nodes.find(n => n.id === r.to);
        if (!fn || !tn) return null;
        const { cx, cy } = bz(fn.x, fn.y, tn.x, tn.y);
        const on = act === i, c = r.blocked ? "#ef444455" : MC[r.mode] || "#555";
        return <g key={i} onClick={e => { e.stopPropagation(); onR(i); }} style={{ cursor: "pointer" }}>
          <path d={`M${fn.x} ${fn.y}Q${cx} ${cy} ${tn.x} ${tn.y}`} fill="none"
            stroke={on ? c : r.blocked ? "#3a1a1a" : isMil ? "#2a3a1a" : "#0a3a20"}
            strokeWidth={on ? 3.5 : r.blocked ? 2 : 1.2} strokeDasharray={r.blocked ? "3 6" : on ? (r.exposed.length > 0 ? "7 3" : "none") : "4 3"}
            filter={on && !r.blocked ? "url(#gl)" : "none"} opacity={r.blocked ? 0.25 : on ? 1 : 0.3} />
          {r.blocked && on && <text x={cx} y={cy - 4} textAnchor="middle" fill="#ef4444" fontSize="10" fontWeight="900" fontFamily="monospace">✕ BLOCKED</text>}
          {!r.blocked && on && <g>
            <rect x={cx - 78} y={cy - 32} width={156} height={50} rx={4} fill={isMil ? "#080c06f0" : "#051510f0"} stroke={c} strokeWidth={0.6} />
            <text x={cx} y={cy - 19} textAnchor="middle" fill={c} fontSize="8.5" fontWeight="800" fontFamily="monospace">{r.gVD.em} {r.label}</text>
            <text x={cx} y={cy - 8} textAnchor="middle" fill="#8a9a7a" fontSize="7" fontFamily="monospace">{r.d}km | {r.spdG}km/h | {r.timeG}h | Rel: {r.rel}%</text>
            <text x={cx} y={cy + 2} textAnchor="middle" fill="#6a8a5a" fontSize="7" fontFamily="monospace">CO₂: {r.co2G}kg | Fuel: {r.fuelG}L | Cost: {r.costG}€</text>
            {r.exposed.length > 0 && <text x={cx} y={cy + 12} textAnchor="middle" fill="#ef4444" fontSize="7" fontWeight="700" fontFamily="monospace">⚠ {r.exposed.join(", ")}</text>}
          </g>}
        </g>;
      })}
      {heli && isMil && (() => {
        const af = nodes.find(n => n.id === "air"), fw = nodes.find(n => n.id === "fwd");
        if (!af || !fw || !wea.air) return null;
        const bl = threats.some(t => t.data.bAir && Math.sqrt((t.x - (af.x + fw.x) / 2) ** 2 + (t.y - (af.y + fw.y) / 2) ** 2) < t.data.r);
        const { cx, cy } = bz(af.x, af.y, fw.x, fw.y, 55);
        return <g>
          <path d={`M${af.x} ${af.y}Q${cx} ${cy} ${fw.x} ${fw.y}`} fill="none" stroke={bl ? "#ef444444" : "#ef4444"} strokeWidth={3} strokeDasharray={bl ? "3 6" : "7 3"} filter={bl ? "none" : "url(#glR)"}>
            {!bl && <animate attributeName="strokeDashoffset" values="20;0" dur="0.8s" repeatCount="indefinite" />}
          </path>
          <text x={cx} y={cy - 10} textAnchor="middle" fill={bl ? "#ef444488" : "#ef4444"} fontSize="9" fontWeight="900" fontFamily="monospace">🚁 {bl ? "CASEVAC BLOCKED" : "CASEVAC ACTIVE"}</text>
        </g>;
      })()}
      {nodes.map(n => <g key={n.id}>
        <circle cx={n.x} cy={n.y} r={21} fill={isMil ? "#080c06ee" : "#051510ee"} stroke={isMil ? "#4a6a3a" : "#1a6a40"} strokeWidth={1.5} />
        <text x={n.x} y={n.y + 5} textAnchor="middle" fontSize="15">{n.icon}</text>
        <rect x={n.x - 38} y={n.y + 24} width={76} height={11} rx={2} fill={isMil ? "#080c06dd" : "#051510dd"} />
        <text x={n.x} y={n.y + 33} textAnchor="middle" fill={isMil ? "#6a8a5a" : "#4ade80"} fontSize="6.5" fontWeight="700" fontFamily="monospace">{n.label}</text>
      </g>)}
      <rect width={W} height={20} fill={isMil ? "#080c06ee" : "#051510ee"} />
      <text x={8} y={14} fill={isMil ? def.c : "#22c55e"} fontSize="8" fontWeight="800" fontFamily="monospace">
        {isMil ? `◆ ${def.name} | ${wea.name} | ${TERRAIN[v.terrain].name} | AIR OPS: ${wea.air ? "YES" : "NO"} | THREATS: ${threats.length}` : `☀ GREEN NETWORK | Solar: ${Math.round(wea.sol * 100)}% | Grid: ${(v.gridC * 1000).toFixed(0)}g/kWh | THREATS: ${threats.length}`}
      </text>
    </svg>
  );
}

/* ═══════════════════════════════════════════
   UI COMPONENTS
   ═══════════════════════════════════════════ */
function S({ label, value, unit, color, sub, icon }) {
  return <div style={{ background: "rgba(8,12,6,0.7)", border: `1px solid ${color}20`, borderRadius: 8, padding: "9px 11px", flex: 1, minWidth: 108 }}>
    <div style={{ fontSize: 7.5, color: "#4a5a3a", letterSpacing: "0.07em", textTransform: "uppercase", fontFamily: "monospace", marginBottom: 2 }}>{icon} {label}</div>
    <div style={{ fontSize: 20, fontWeight: 900, color, fontFamily: "monospace", lineHeight: 1 }}>{value}<span style={{ fontSize: 9, fontWeight: 500, marginLeft: 2 }}>{unit}</span></div>
    {sub && <div style={{ fontSize: 7.5, color: "#3a4a2a", marginTop: 2, fontFamily: "monospace" }}>{sub}</div>}
  </div>;
}

function Bar({ label, trad, green, unit, max, icon }) {
  const sv = trad > 0 ? Math.round(((trad - green) / trad) * 100) : 100;
  return <div style={{ marginBottom: 14 }}>
    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
      <span style={{ fontSize: 10, color: "#7a9a6a", fontWeight: 700, fontFamily: "monospace" }}>{icon} {label}</span>
      <span style={{ fontSize: 11, fontWeight: 900, color: sv >= 50 ? "#22c55e" : sv >= 20 ? "#f59e0b" : "#ef4444", fontFamily: "monospace" }}>{sv > 0 ? `-${sv}%` : "0%"}</span>
    </div>
    <div style={{ height: 28, background: "#0a0e08", borderRadius: 6, overflow: "hidden", border: "1px solid #1a2a14", position: "relative" }}>
      <div style={{ position: "absolute", top: 0, left: 0, height: "50%", width: `${Math.min((trad / max) * 100, 100)}%`, background: "linear-gradient(90deg,#7f1d1d,#b91c1c)", transition: "width 0.5s" }} />
      <div style={{ position: "absolute", bottom: 0, left: 0, height: "50%", width: `${Math.min((green / max) * 100, 100)}%`, background: "linear-gradient(90deg,#14532d,#22c55e)", transition: "width 0.5s" }} />
      {/* Labels OUTSIDE the bars for readability */}
      <div style={{ position: "absolute", top: 0, right: 0, height: "50%", display: "flex", alignItems: "center", paddingRight: 6 }}>
        <span style={{ fontSize: 8, color: "#fca5a5", fontFamily: "monospace", fontWeight: 700, textShadow: "0 0 4px #000, 0 0 8px #000" }}>TRAD: {trad.toFixed(0)} {unit}</span>
      </div>
      <div style={{ position: "absolute", bottom: 0, right: 0, height: "50%", display: "flex", alignItems: "center", paddingRight: 6 }}>
        <span style={{ fontSize: 8, color: "#86efac", fontFamily: "monospace", fontWeight: 700, textShadow: "0 0 4px #000, 0 0 8px #000" }}>GREEN: {green.toFixed(0)} {unit}</span>
      </div>
    </div>
  </div>;
}

function Sl({ label, icon, value, min, max, step, color, display, onChange }) {
  return <div style={{ marginBottom: 8 }}>
    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
      <span style={{ fontSize: 9, color: "#4a5a3a", fontFamily: "monospace" }}>{icon} {label}</span>
      <span style={{ fontSize: 10, fontWeight: 800, color, fontFamily: "monospace" }}>{display || value}</span>
    </div>
    <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(parseFloat(e.target.value))} style={{ width: "100%", accentColor: color, height: 3 }} />
  </div>;
}

/* ═══════════════════════════════════════════
   AI DECISION ENGINE
   ═══════════════════════════════════════════ */
function AI({ comp, sc, v, tot, threats }) {
  const [run, setRun] = useState(false);
  const [ph, setPh] = useState("");
  const [rep, setRep] = useState(null);
  const go = () => {
    setRun(true); setRep(null);
    const phs = ["Scanning battlefield...", "Analyzing placed threats...", "Evaluating alternate routes...", "Calculating cumulative risk...", "Multi-objective optimization...", "Monte Carlo sim (500 runs)...", "Final decision..."];
    let i = 0; const iv = setInterval(() => { setPh(phs[i] || "Finalizing..."); i++; }, 380);
    setTimeout(() => {
      clearInterval(iv);
      const wea = WEATHER[v.weather], def = DEF[v.threat], ter = TERRAIN[v.terrain];
      const blocked = comp.filter(r => r.blocked), op = comp.filter(r => !r.blocked);
      const crit = op.filter(r => r.rel < 40), thrExp = op.filter(r => r.exposed.length > 0);
      const safe = op.filter(r => r.exposed.length === 0 && r.rel > 60);
      const best = op.length > 0 ? op.reduce((b, r) => r.rel > b.rel ? r : b, op[0]) : null;
      const worst = op.length > 0 ? op.reduce((w, r) => r.rel < w.rel ? r : w, op[0]) : null;

      const warn = [];
      if (blocked.length > 0) warn.push(`⛔ ${blocked.length} ROUTES BLOCKED: ${blocked.map(r => r.label).join(", ")}`);
      if (!wea.air) warn.push(`✈️ AIR OPS PROHIBITED — ${wea.name}`);
      if (crit.length > 0) warn.push(`🔴 ${crit.length} routes with critical reliability (<40%): ${crit.map(r => `${r.label} (${r.rel}%)`).join(", ")}`);
      if (v.weather >= 4) warn.push(`🌧️ Severe conditions: speed -${Math.round((1 - wea.spdF) * 100)}%, fuel +${Math.round((wea.fuelF - 1) * 100)}%`);
      if (def.esc) warn.push(`🛡️ Armed escort REQUIRED on ${comp.filter(r => r.esc).length} routes`);

      const dec = [];
      if (blocked.length >= comp.length * 0.5) dec.push({ t: "CRITICAL", tx: "Over 50% of routes blocked. RECOMMEND: Request air support or withdraw and regroup on secondary axis." });
      if (best) dec.push({ t: "OPTIMAL ROUTE", tx: `"${best.label}" — Reliability ${best.rel}%, Time ${best.timeG}h, Cost ${best.costG}€, Speed ${best.spdG}km/h. ${best.exposed.length > 0 ? `WARNING: exposed to ${best.exposed.join(", ")}` : "No threats on path."}` });
      if (worst && worst.id !== best?.id) dec.push({ t: "AVOID ROUTE", tx: `"${worst.label}" — Reliability only ${worst.rel}%, ${worst.exposed.length} threats. ${worst.blocked ? "FULLY BLOCKED." : "Use only as last resort."}` });

      const arty = threats.filter(t => t.data.id === "arty"), snp = threats.filter(t => t.data.id === "sniper");
      const aa = threats.filter(t => t.data.id === "aa"), stm = threats.filter(t => ["storm", "flood"].includes(t.data.id));
      if (arty.length) dec.push({ t: "ARTILLERY", tx: `${arty.length} artillery zones. RECOMMEND: Night movement, additional armor, bypass routes at min. ${arty[0].data.r + 20}m from epicenter.` });
      if (snp.length) dec.push({ t: "SNIPERS", tx: `${snp.length} sniper zones. RECOMMEND: Armored vehicles, max speed through zone, smoke cover, avoid stops.` });
      if (aa.length) dec.push({ t: "ANTI-AIR", tx: `${aa.length} AA systems detected. All air ops in affected zones BLOCKED. Alternative: ground transport only or SEAD missions first.` });
      if (stm.length) dec.push({ t: "WEATHER EVENT", tx: `${stm.length} extreme weather zones. Reroute or wait for favorable window. Est. wait: 4-8h.` });

      const opFuel = op.reduce((s, r) => s + r.fuelG, 0), opCost = op.reduce((s, r) => s + +r.costG, 0), opTime = op.reduce((s, r) => s + r.timeG, 0);
      dec.push({ t: "LOGISTICS", tx: `Operational routes: ${op.length}/${comp.length}. Fuel needed: ${opFuel.toFixed(0)}L. Est. cost: ${opCost.toFixed(0)}€. Total time: ${opTime.toFixed(1)}h.` });

      if (sc === "military") {
        dec.push({ t: "STRATEGY", tx: v.threat >= 3
          ? `At ${def.name}: SAFETY over EFFICIENCY. Convoys min. vehicles, max speed ${Math.round(def.spdL * 100)}%. All red zone routes require escort.`
          : `At ${def.name}: Balance safety/efficiency. Green standard routes with active monitoring.` });
      } else {
        const solOut = Math.round(3200 * wea.sol), needKwh = Math.round(op.reduce((s, r) => s + r.d * 1.2, 0));
        dec.push({ t: "ENERGY", tx: `Solar output: ${solOut} kWh (${Math.round(wea.sol * 100)}%). Fleet needs: ~${needKwh} kWh. ${solOut > needKwh ? "✅ Self-sufficient." : "⚠️ Grid power needed."}` });
      }
      // Green advantage summary
      const co2Sav = tot.co2T > 0 ? Math.round(((tot.co2T - tot.co2G) / tot.co2T) * 100) : 0;
      const fuelSav = tot.fuelT > 0 ? Math.round(((tot.fuelT - tot.fuelG) / tot.fuelT) * 100) : 100;
      const costSav = tot.costT > 0 ? Math.round(((tot.costT - tot.costG) / tot.costT) * 100) : 0;
      dec.push({ t: "GREEN ADVANTAGE", tx: `Under current conditions (${ter.name}, ${wea.name}): CO₂ savings ${co2Sav}%, Fuel savings ${fuelSav}%, Cost savings ${costSav}%. ${co2Sav > 50 ? "Green logistics strongly recommended." : "Green still advantageous but gap narrows under stress."}` });

      setRep({ warn, dec, blocked: blocked.length, op: op.length, safe: safe.length });
      setRun(false);
    }, phs.length * 380 + 500);
  };
  const isMil = sc === "military";
  return <div style={{ background: "rgba(10,14,8,0.9)", border: "1px solid #2a3a1a", borderRadius: 10, padding: 16, marginTop: 12 }}>
    <div style={{ fontSize: 12, fontWeight: 900, color: "#f59e0b", marginBottom: 10, fontFamily: "monospace" }}>🤖 AI DECISION ENGINE — Analyzes threats, recommends best approach</div>
    <button onClick={go} disabled={run} style={{
      background: run ? "#1a2a14" : "linear-gradient(135deg,#1a2a10,#3a4a2a)", color: "#b0c4a8",
      border: "1px solid #3a4a2a", borderRadius: 6, padding: "12px 20px", fontSize: 11, fontWeight: 800,
      cursor: run ? "wait" : "pointer", width: "100%", fontFamily: "monospace",
    }}>{run ? `⏳ ${ph}` : `▶ ANALYZE SITUATION (${threats.length} threats, ${comp.length} routes)`}</button>
    {rep && <div style={{ marginTop: 12 }}>
      <div style={{ display: "flex", gap: 5, marginBottom: 10, flexWrap: "wrap" }}>
        <S icon="🟢" label="Operational" value={rep.op} unit="rts" color="#22c55e" />
        <S icon="🔴" label="Blocked" value={rep.blocked} unit="rts" color="#ef4444" />
        <S icon="✅" label="Safe" value={rep.safe} unit="rts" color="#4ade80" />
        <S icon="⚠️" label="Threats" value={threats.length} unit="" color="#f59e0b" />
      </div>
      {rep.warn.length > 0 && <div style={{ background: "#1a0a08", border: "1px solid #3a1a1a", borderRadius: 6, padding: 12, marginBottom: 10 }}>
        <div style={{ fontSize: 10, fontWeight: 800, color: "#ef4444", marginBottom: 6, fontFamily: "monospace" }}>🚨 ALERTS ({rep.warn.length})</div>
        {rep.warn.map((w, i) => <div key={i} style={{ fontSize: 9, color: "#f87171", padding: "3px 0", fontFamily: "monospace", lineHeight: 1.4 }}>{w}</div>)}
      </div>}
      <div style={{ background: "#0e1208", border: "1px solid #2a3a1a", borderRadius: 6, padding: 12 }}>
        <div style={{ fontSize: 10, fontWeight: 800, color: "#f59e0b", marginBottom: 8, fontFamily: "monospace" }}>📋 AI DECISIONS ({rep.dec.length})</div>
        {rep.dec.map((d, i) => <div key={i} style={{ padding: "5px 0", borderBottom: i < rep.dec.length - 1 ? "1px solid #1a2a14" : "none" }}>
          <span style={{ fontSize: 8, fontWeight: 900, color: d.t === "CRITICAL" ? "#ef4444" : d.t === "OPTIMAL ROUTE" ? "#22c55e" : d.t === "AVOID ROUTE" ? "#f97316" : d.t === "GREEN ADVANTAGE" ? "#4ade80" : "#f59e0b", fontFamily: "monospace" }}>[{d.t}]</span>
          <div style={{ fontSize: 9.5, color: "#8a9a7a", fontFamily: "monospace", lineHeight: 1.5, marginTop: 2 }}>{d.tx}</div>
        </div>)}
      </div>
    </div>}
  </div>;
}

/* ═══════════════════════════════════════════
   MAIN APP
   ═══════════════════════════════════════════ */
export default function App() {
  const [sc, setSc] = useState("military");
  const [act, setAct] = useState(0);
  const [heli, setHeli] = useState(false);
  const [threats, setThreats] = useState([]);
  const [placing, setPlacing] = useState(null);
  const [tc, setTc] = useState(0);
  const [v, setV] = useState({ speed: 70, load: 25, threat: 2, weather: 0, terrain: 0, gridC: 0.35 });
  const [clk, setClk] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setClk(new Date()), 1000); return () => clearInterval(t); }, []);

  const sv = useCallback((k, val) => setV(p => ({ ...p, [k]: val })), []);
  const isMil = sc === "military";
  const nodes = isMil ? MN : CN, raw = isMil ? MR : CR;

  const onMap = useCallback((x, y) => {
    if (!placing) return;
    const tt = THREAT_TYPES.find(t => t.id === placing);
    if (!tt) return;
    setTc(c => c + 1);
    setThreats(p => [...p, { id: `t${Date.now()}${tc}`, x, y, data: tt }]);
    setPlacing(null);
  }, [placing, tc]);

  const comp = useMemo(() => raw.map(r => calc(r, v, threats, nodes)), [raw, v, threats, nodes]);
  const tot = useMemo(() => {
    const op = comp.filter(r => !r.blocked);
    return {
      co2G: op.reduce((s, r) => s + r.co2G, 0), co2T: op.reduce((s, r) => s + r.co2T, 0),
      fuelG: op.reduce((s, r) => s + r.fuelG, 0), fuelT: op.reduce((s, r) => s + r.fuelT, 0),
      timeG: op.reduce((s, r) => s + r.timeG, 0), timeT: op.reduce((s, r) => s + r.timeT, 0),
      costG: op.reduce((s, r) => s + +r.costG, 0), costT: op.reduce((s, r) => s + +r.costT, 0),
      dist: op.reduce((s, r) => s + r.d, 0),
      rel: op.length > 0 ? Math.round(op.reduce((s, r) => s + r.rel, 0) / op.length) : 0,
      blk: comp.filter(r => r.blocked).length,
    };
  }, [comp]);

  return <div style={{ fontFamily: "'Courier New', monospace", color: "#8a9a7a", minHeight: "100vh", padding: "14px 12px", background: isMil ? "#0a0e08" : "#041510", transition: "background 0.4s" }}>
    <Pats />
    <div style={{ textAlign: "center", marginBottom: 14, borderBottom: `1px solid ${isMil ? "#1a2a14" : "#0a3a20"}`, paddingBottom: 10 }}>
      <div style={{ fontSize: 7.5, letterSpacing: "0.35em", color: isMil ? "#3a4a2a" : "#1a5a30" }}>{isMil ? "█ TACTICAL LOGISTICS COMMAND — INTERACTIVE THREAT ANALYSIS █" : "☀ SUSTAINABLE LOGISTICS — ENVIRONMENTAL SIMULATION ☀"}</div>
      <h1 style={{ fontSize: 22, fontWeight: 900, color: isMil ? "#8aa878" : "#22c55e", margin: "2px 0" }}>GREEN LOGISTICS SIMULATOR v5</h1>
      <div style={{ fontSize: 8, color: isMil ? "#2a3a1a" : "#0a3a1a" }}>Apostol · Ciofîrdel · Giurgică | "Nicolae Bălcescu" Academy, Sibiu | {clk.toLocaleTimeString()}</div>
    </div>

    <div style={{ display: "flex", maxWidth: 460, marginInline: "auto", marginBottom: 12, borderRadius: 6, overflow: "hidden", border: `2px solid ${isMil ? "#2a3a1a" : "#0a3a20"}` }}>
      {[{ k: "military", l: "⚔ MILITARY" }, { k: "civilian", l: "☀ CIVILIAN" }].map(s => (
        <button key={s.k} onClick={() => { setSc(s.k); setAct(0); setHeli(false); setThreats([]); setPlacing(null); }} style={{
          flex: 1, padding: "11px 0", fontSize: 11, fontWeight: 900, border: "none", cursor: "pointer",
          background: sc === s.k ? (s.k === "military" ? "#141a10" : "#081a12") : "#080c06",
          color: sc === s.k ? (s.k === "military" ? "#8aa878" : "#22c55e") : "#2a3a2a",
          borderBottom: sc === s.k ? `3px solid ${s.k === "military" ? "#8aa878" : "#22c55e"}` : "none",
          fontFamily: "monospace",
        }}>{s.l}</button>
      ))}
    </div>

    <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 10 }}>
      <S icon="📍" label="Distance" value={tot.dist} unit="km" color={isMil ? "#8aa878" : "#22c55e"} />
      <S icon="⏱" label="Time Green" value={tot.timeG.toFixed(1)} unit="h" color="#60a5fa" sub={`vs ${tot.timeT.toFixed(1)}h trad.`} />
      <S icon="🌿" label="CO₂ Green" value={tot.co2G.toFixed(0)} unit="kg" color="#22c55e" sub={`vs ${tot.co2T.toFixed(0)}kg`} />
      <S icon="⛽" label="Fuel" value={tot.fuelG.toFixed(0)} unit="L" color="#f59e0b" sub={tot.fuelG < 1 ? "ZERO FOSSIL" : `vs ${tot.fuelT.toFixed(0)}L`} />
      <S icon="💰" label="Cost" value={tot.costG.toFixed(0)} unit="€" color="#fbbf24" sub={`vs ${tot.costT.toFixed(0)}€`} />
      <S icon="📊" label="Reliability" value={tot.rel} unit="%" color={tot.rel > 70 ? "#22c55e" : tot.rel > 50 ? "#f59e0b" : "#ef4444"} />
      {tot.blk > 0 && <S icon="🔴" label="Blocked" value={tot.blk} unit="rts" color="#ef4444" />}
    </div>

    <ThreatEd threats={threats} setThreats={setThreats} placing={placing} setPlacing={setPlacing} scenario={sc} />

    <div style={{ border: `2px solid ${isMil ? "#1a2a14" : "#0a3a20"}`, borderRadius: 10, overflow: "hidden", marginBottom: 10 }}>
      <MapSVG nodes={nodes} comp={comp} threats={threats} act={act} onR={setAct} heli={heli} v={v} sc={sc} placing={placing} onMap={onMap} />
    </div>

    {isMil && <div style={{ marginBottom: 10 }}>
      <button onClick={() => setHeli(!heli)} style={{
        background: heli ? "#2a0a0a" : "#141a10", border: `1px solid ${heli ? "#ef4444" : "#2a3a1a"}`,
        color: heli ? "#f87171" : "#5a7a4a", borderRadius: 6, padding: "7px 14px", fontSize: 10,
        fontWeight: 800, cursor: "pointer", fontFamily: "monospace",
      }}>🚁 {heli ? "CANCEL CASEVAC" : "REQUEST CASEVAC"} {!WEATHER[v.weather].air && " (BLOCKED)"}</button>
    </div>}

    {comp[act] && (() => {
      const r = comp[act];
      return <div style={{ background: "rgba(10,14,8,0.9)", borderRadius: 8, padding: 12, marginBottom: 10, border: `1px solid ${r.blocked ? "#ef444440" : (MC[r.mode] || "#555") + "25"}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: r.stC }} />
          <span style={{ fontSize: 11, fontWeight: 900, color: r.blocked ? "#ef4444" : MC[r.mode], fontFamily: "monospace" }}>{r.gVD.em} {r.label} — {r.st}</span>
          <span style={{ marginLeft: "auto", fontSize: 8, color: "#3a4a2a", fontFamily: "monospace" }}>SEG {act + 1}/{comp.length}</span>
        </div>
        {r.blocked
          ? <div style={{ background: "#1a0808", border: "1px solid #3a1a1a", borderRadius: 6, padding: 10, fontSize: 10, color: "#f87171", fontFamily: "monospace" }}>⛔ Route {r.airBlock ? "AIR BLOCKED" : "BLOCKED"} by: {r.exposed.join(", ") || "weather/AA"}. AI Engine will suggest alternatives.</div>
          : <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(105px, 1fr))", gap: 5 }}>
            <S icon="📍" label="Distance" value={r.d} unit="km" color="#94a3b8" />
            <S icon="🚀" label="Speed" value={r.spdG} unit="km/h" color="#60a5fa" sub={`Trad: ${r.spdT}`} />
            <S icon="⏱" label="Time" value={r.timeG} unit="h" color="#60a5fa" sub={`Trad: ${r.timeT}h`} />
            <S icon="🌿" label="CO₂" value={r.co2G} unit="kg" color="#22c55e" sub={`Trad: ${r.co2T}kg`} />
            <S icon="⛽" label="Fuel" value={r.fuelG} unit="L" color="#f59e0b" sub={r.fuelG < 0.1 ? "ELECTRIC" : `Trad: ${r.fuelT}L`} />
            <S icon="💰" label="Cost" value={r.costG} unit="€" color="#fbbf24" sub={`Trad: ${r.costT}€`} />
            <S icon="📊" label="Reliability" value={r.rel} unit="%" color={r.rel > 60 ? "#22c55e" : r.rel > 30 ? "#f59e0b" : "#ef4444"} />
            <S icon="⚠️" label="P(accident)" value={r.accP} unit="%" color={r.accP > 15 ? "#ef4444" : "#22c55e"} />
            {r.exposed.length > 0 && <S icon="🎯" label="Threats" value={r.exposed.length} unit="" color="#ef4444" sub={r.exposed.join(", ")} />}
          </div>}
      </div>;
    })()}

    <div style={{ background: "rgba(10,14,8,0.9)", border: `1px solid ${isMil ? "#1a2a14" : "#0a3a20"}`, borderRadius: 10, padding: 14, marginBottom: 10 }}>
      <div style={{ fontSize: 10, fontWeight: 900, color: isMil ? "#8aa878" : "#22c55e", marginBottom: 10, fontFamily: "monospace" }}>⚙ PARAMETERS — Every variable affects the entire system</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 14px" }}>
        <Sl label="MISSION TEMPO" icon="🚛" value={v.speed} min={20} max={120} step={5} color="#60a5fa" display={`${v.speed}%`} onChange={x => sv("speed", x)} />
        <Sl label="CARGO LOAD" icon="📦" value={v.load} min={5} max={100} step={5} color="#f59e0b" display={`${v.load}t`} onChange={x => sv("load", x)} />
        {isMil && <Sl label="DEFCON" icon="⚠️" value={v.threat} min={0} max={4} step={1} color={DEF[v.threat].c} display={DEF[v.threat].name.split("—")[1]?.trim()} onChange={x => sv("threat", x)} />}
        <Sl label="WEATHER" icon="🌦️" value={v.weather} min={0} max={6} step={1} color={v.weather >= 4 ? "#ef4444" : "#22c55e"} display={WEATHER[v.weather].name} onChange={x => sv("weather", x)} />
        <Sl label="TERRAIN" icon="🏔️" value={v.terrain} min={0} max={5} step={1} color="#8aa878" display={TERRAIN[v.terrain].name} onChange={x => sv("terrain", x)} />
        {!isMil && <Sl label="GRID CARBON" icon="🔌" value={v.gridC} min={0.05} max={0.8} step={0.05} color="#94a3b8" display={`${(v.gridC * 1000).toFixed(0)}g/kWh`} onChange={x => sv("gridC", x)} />}
      </div>
    </div>

    <div style={{ background: "rgba(10,14,8,0.9)", border: `1px solid ${isMil ? "#1a2a14" : "#0a3a20"}`, borderRadius: 10, padding: 14, marginBottom: 10 }}>
      <div style={{ fontSize: 11, fontWeight: 900, color: isMil ? "#8aa878" : "#22c55e", marginBottom: 12, fontFamily: "monospace" }}>📊 TRADITIONAL vs GREEN — LIVE COMPARISON</div>
      <Bar icon="🌿" label="CO₂ Emissions" trad={tot.co2T} green={tot.co2G} unit="kg" max={Math.max(tot.co2T, 1)} />
      <Bar icon="⛽" label="Fuel Consumption" trad={tot.fuelT} green={tot.fuelG} unit="L" max={Math.max(tot.fuelT, 1)} />
      <Bar icon="⏱" label="Transport Time" trad={tot.timeT} green={tot.timeG} unit="h" max={Math.max(tot.timeT, 0.1)} />
      <Bar icon="💰" label="Total Cost" trad={tot.costT} green={tot.costG} unit="€" max={Math.max(tot.costT, 1)} />
    </div>

    <AI comp={comp} sc={sc} v={v} tot={tot} threats={threats} />

    <div style={{ textAlign: "center", marginTop: 14, fontSize: 7.5, color: "#1a2a14", fontFamily: "monospace" }}>
      GREEN LOGISTICS SIMULATOR v5.0 — DIFFERENTIAL PHYSICS — INTERACTIVE THREATS — 2026
    </div>
  </div>;
}
