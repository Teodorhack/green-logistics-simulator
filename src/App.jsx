import { useState, useEffect, useMemo, useCallback } from "react";

/* ═══════════════════════════════════════════════════════════════
   PHYSICS ENGINE — Real calculations, everything interconnected
   ═══════════════════════════════════════════════════════════════ */
const TERRAIN_DATA = [
  { name: "Câmpie", speedFactor: 1.0, fuelFactor: 1.0, riskFactor: 1.0 },
  { name: "Deal/Colină", speedFactor: 0.8, fuelFactor: 1.25, riskFactor: 1.1 },
  { name: "Munte", speedFactor: 0.55, fuelFactor: 1.6, riskFactor: 1.3 },
  { name: "Pădure Densă", speedFactor: 0.6, fuelFactor: 1.3, riskFactor: 1.4 },
  { name: "Urban", speedFactor: 0.5, fuelFactor: 1.15, riskFactor: 1.2 },
  { name: "Deșert", speedFactor: 0.75, fuelFactor: 1.35, riskFactor: 1.15 },
];
const WEATHER_DATA = [
  { name: "Senin", speedFactor: 1.0, fuelFactor: 1.0, accidentRisk: 0.02, airOps: true, solarEff: 1.0 },
  { name: "Înnorat", speedFactor: 0.95, fuelFactor: 1.02, accidentRisk: 0.03, airOps: true, solarEff: 0.6 },
  { name: "Ploaie Ușoară", speedFactor: 0.85, fuelFactor: 1.08, accidentRisk: 0.06, airOps: true, solarEff: 0.35 },
  { name: "Ploaie Torențială", speedFactor: 0.6, fuelFactor: 1.2, accidentRisk: 0.12, airOps: false, solarEff: 0.15 },
  { name: "Ninsoare", speedFactor: 0.5, fuelFactor: 1.35, accidentRisk: 0.15, airOps: false, solarEff: 0.2 },
  { name: "Furtună", speedFactor: 0.35, fuelFactor: 1.5, accidentRisk: 0.25, airOps: false, solarEff: 0.05 },
  { name: "Ceață Densă", speedFactor: 0.4, fuelFactor: 1.1, accidentRisk: 0.18, airOps: false, solarEff: 0.3 },
];
const DEFCON = [
  { name: "DEFCON 5 — Pace", color: "#22c55e", escort: false, convoyMin: 1, speedLimit: 1.0, riskMult: 1.0 },
  { name: "DEFCON 4 — Alertă", color: "#84cc16", escort: false, convoyMin: 2, speedLimit: 0.95, riskMult: 1.2 },
  { name: "DEFCON 3 — Pregătire", color: "#f59e0b", escort: true, convoyMin: 3, speedLimit: 0.85, riskMult: 1.6 },
  { name: "DEFCON 2 — Război", color: "#f97316", escort: true, convoyMin: 5, speedLimit: 0.7, riskMult: 2.5 },
  { name: "DEFCON 1 — Iminent", color: "#ef4444", escort: true, convoyMin: 8, speedLimit: 0.5, riskMult: 4.0 },
];
const VEHICLE_DB = {
  tren_marfa: { name: "Tren Marfă", fuelPer100km: 0, co2PerKm: 0.022, speedMax: 80, cap: 800, cost: 0.15, elec: true, emoji: "🚆" },
  camion_diesel: { name: "Camion Diesel", fuelPer100km: 32, co2PerKm: 0.85, speedMax: 90, cap: 25, cost: 1.2, elec: false, emoji: "🚛" },
  camion_hibrid: { name: "Camion Hibrid E6", fuelPer100km: 18, co2PerKm: 0.48, speedMax: 85, cap: 22, cost: 0.95, elec: false, emoji: "🚛" },
  camion_electric: { name: "Camion Electric", fuelPer100km: 0, co2PerKm: 0, speedMax: 80, cap: 18, cost: 0.55, elec: true, range: 350, emoji: "⚡" },
  van_electric: { name: "Van Electric", fuelPer100km: 0, co2PerKm: 0, speedMax: 90, cap: 3.5, cost: 0.35, elec: true, range: 250, emoji: "🔋" },
  cargo_bike: { name: "Cargo Bike", fuelPer100km: 0, co2PerKm: 0, speedMax: 25, cap: 0.15, cost: 0.08, elec: true, range: 60, emoji: "🚲" },
  blindat: { name: "Blindat", fuelPer100km: 55, co2PerKm: 1.45, speedMax: 65, cap: 8, cost: 2.8, elec: false, emoji: "🛡️" },
  c130: { name: "C-130 Hercules", fuelPer100km: 1800, co2PerKm: 12.5, speedMax: 540, cap: 20, cost: 28, elec: false, emoji: "✈️" },
  elicopter: { name: "Elicopter", fuelPer100km: 450, co2PerKm: 5.8, speedMax: 260, cap: 4, cost: 18, elec: false, emoji: "🚁" },
};

// Threat type definitions
const THREAT_TYPES = [
  { id: "sniper", name: "Lunetiști", emoji: "🎯", color: "#ef4444", radius: 45, speedPenalty: 0.6, reliabilityHit: 20, fuelPenalty: 1.0, blockAir: false, desc: "Reduce viteza convoiului, necesită blindare" },
  { id: "artillery", name: "Foc Artilerie", emoji: "💥", color: "#ff6b35", radius: 65, speedPenalty: 0.3, reliabilityHit: 35, fuelPenalty: 1.3, blockAir: false, desc: "Pericol maxim, redirecționare obligatorie" },
  { id: "mines", name: "Câmp Minat", emoji: "💣", color: "#dc2626", radius: 50, speedPenalty: 0.2, reliabilityHit: 40, fuelPenalty: 1.0, blockAir: false, desc: "Blocare completă rute terestre, necesită geniști" },
  { id: "aa", name: "Apărare AA", emoji: "🚀", color: "#8b5cf6", radius: 55, speedPenalty: 1.0, reliabilityHit: 10, fuelPenalty: 1.0, blockAir: true, desc: "Blochează operațiuni aeriene în zonă" },
  { id: "ew", name: "EW Jamming", emoji: "📡", color: "#f59e0b", radius: 60, speedPenalty: 0.85, reliabilityHit: 15, fuelPenalty: 1.05, blockAir: false, desc: "Perturbă GPS și comunicații, navigare manuală" },
  { id: "storm", name: "Furtună Locală", emoji: "🌩️", color: "#60a5fa", radius: 70, speedPenalty: 0.4, reliabilityHit: 25, fuelPenalty: 1.4, blockAir: true, desc: "Reduce vizibilitate și viteză, blochează aeriene" },
  { id: "flood", name: "Inundație", emoji: "🌊", color: "#22d3ee", radius: 55, speedPenalty: 0.15, reliabilityHit: 45, fuelPenalty: 1.5, blockAir: false, desc: "Poate bloca drumuri, necesită rute alternative" },
  { id: "ambush", name: "Zonă Ambuscadă", emoji: "⚔️", color: "#f97316", radius: 40, speedPenalty: 0.5, reliabilityHit: 30, fuelPenalty: 1.1, blockAir: false, desc: "Risc ridicat, escortă armată obligatorie" },
];

/* Check if a route segment passes through a threat zone */
function routeThreatExposure(route, nodes, threats) {
  const fn = nodes.find(n => n.id === route.from);
  const tn = nodes.find(n => n.id === route.to);
  if (!fn || !tn) return [];
  const hits = [];
  // Sample 20 points along the route and check proximity to each threat
  for (let t = 0; t <= 1; t += 0.05) {
    const px = fn.x + (tn.x - fn.x) * t;
    const py = fn.y + (tn.y - fn.y) * t;
    for (const threat of threats) {
      const dx = px - threat.x, dy = py - threat.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < threat.data.radius && !hits.find(h => h.id === threat.id)) {
        hits.push(threat);
      }
    }
  }
  return hits;
}

function computeRoute(route, vars, threats, nodes) {
  const vG = VEHICLE_DB[route.vGreen] || VEHICLE_DB.camion_hibrid;
  const vT = VEHICLE_DB[route.vTrad] || VEHICLE_DB.camion_diesel;
  const dist = route.baseDist;
  const ter = TERRAIN_DATA[vars.terrain];
  const wea = WEATHER_DATA[vars.weather];
  const def = DEFCON[vars.threatLevel];

  // Calculate threat effects on this route
  const exposedThreats = routeThreatExposure(route, nodes, threats);
  let threatSpeedMult = 1.0;
  let threatReliabilityHit = 0;
  let threatFuelMult = 1.0;
  let threatBlocksAir = false;
  let threatBlocked = false;
  const threatNames = [];

  for (const th of exposedThreats) {
    threatSpeedMult *= th.data.speedPenalty;
    threatReliabilityHit += th.data.reliabilityHit;
    threatFuelMult *= th.data.fuelPenalty;
    if (th.data.blockAir) threatBlocksAir = true;
    if (th.data.speedPenalty < 0.2) threatBlocked = true;
    threatNames.push(th.data.name);
  }

  const isAir = route.mode === "air" || route.mode === "heli";
  const airBlocked = isAir && (threatBlocksAir || !wea.airOps);

  const effSpeedG = airBlocked ? 0 : Math.min(vG.speedMax, vars.speed) * ter.speedFactor * wea.speedFactor * def.speedLimit * threatSpeedMult;
  const effSpeedT = airBlocked ? 0 : Math.min(vT.speedMax, vars.speed) * ter.speedFactor * wea.speedFactor * def.speedLimit * threatSpeedMult;

  const timeG = effSpeedG > 0 ? dist / effSpeedG : 999;
  const timeT = effSpeedT > 0 ? dist / effSpeedT : 999;

  const loadFactor = 1 + vars.loadTons / vG.cap * 0.3;
  const fuelG = vG.elec ? 0 : (vG.fuelPer100km / 100) * dist * ter.fuelFactor * wea.fuelFactor * threatFuelMult * loadFactor;
  const fuelT = (vT.fuelPer100km / 100) * dist * ter.fuelFactor * wea.fuelFactor * threatFuelMult * loadFactor;

  const co2G = vG.elec ? dist * 0.005 * vars.gridCarbon : vG.co2PerKm * dist * ter.fuelFactor * wea.fuelFactor * threatFuelMult;
  const co2T = vT.co2PerKm * dist * ter.fuelFactor * wea.fuelFactor * threatFuelMult;

  const costG = vG.cost * dist * (1 + def.riskMult * 0.05) * (exposedThreats.length > 0 ? 1.3 : 1);
  const costT = vT.cost * dist * (1 + def.riskMult * 0.05) * (exposedThreats.length > 0 ? 1.3 : 1);

  const baseRel = route.baseRel - vars.weather * 4 - vars.threatLevel * 5 - vars.terrain * 2 - threatReliabilityHit;
  const reliability = Math.max(0, Math.min(100, baseRel));
  const accidentP = Math.min(95, (wea.accidentRisk * def.riskMult * ter.riskFactor + exposedThreats.length * 0.08) * 100);

  const needsCharge = vG.elec && vG.range && dist > vG.range;
  const escortReq = def.escort && route.riskZone;
  const status = threatBlocked ? "BLOCAT" : airBlocked ? "AERIAN BLOCAT" : reliability < 20 ? "CRITIC" : reliability < 50 ? "RISCANT" : "OPERAȚIONAL";
  const statusColor = threatBlocked || airBlocked ? "#ef4444" : reliability < 20 ? "#ef4444" : reliability < 50 ? "#f59e0b" : "#22c55e";

  return {
    ...route, dist, timeG: +timeG.toFixed(2), timeT: +timeT.toFixed(2),
    fuelG: +fuelG.toFixed(1), fuelT: +fuelT.toFixed(1),
    co2G: +co2G.toFixed(1), co2T: +co2T.toFixed(1),
    costG: +costG.toFixed(0), costT: +costT.toFixed(0),
    reliability, accidentP: +accidentP.toFixed(1),
    effSpeedG: +effSpeedG.toFixed(0), effSpeedT: +effSpeedT.toFixed(0),
    vGData: vG, vTData: vT, needsCharge, escortReq,
    exposedThreats: threatNames, status, statusColor,
    blocked: threatBlocked || airBlocked, airBlocked,
  };
}

/* ═══════════════════════════════════════════
   RAW ROUTE + NODE DATA
   ═══════════════════════════════════════════ */
const MIL_ROUTES_RAW = [
  { id: "r1", from: "depot", to: "rail", label: "Feroviar Strategic", vGreen: "tren_marfa", vTrad: "camion_diesel", baseDist: 320, baseRel: 95, riskZone: false, mode: "rail" },
  { id: "r2", from: "depot", to: "air", label: "Acces Aerodrom", vGreen: "camion_hibrid", vTrad: "camion_diesel", baseDist: 18, baseRel: 98, riskZone: false, mode: "road" },
  { id: "r3", from: "rail", to: "logbase", label: "Convoi Hibrid", vGreen: "camion_hibrid", vTrad: "camion_diesel", baseDist: 85, baseRel: 88, riskZone: false, mode: "truck" },
  { id: "r4", from: "air", to: "fwd", label: "Punte Aeriană", vGreen: "c130", vTrad: "c130", baseDist: 380, baseRel: 85, riskZone: true, mode: "air" },
  { id: "r5", from: "logbase", to: "mobdep", label: "Convoi Protejat", vGreen: "camion_hibrid", vTrad: "camion_diesel", baseDist: 65, baseRel: 80, riskZone: true, mode: "truck" },
  { id: "r6", from: "mobdep", to: "fobA", label: "Distribuție Alpha", vGreen: "camion_hibrid", vTrad: "blindat", baseDist: 40, baseRel: 68, riskZone: true, mode: "tactical" },
  { id: "r7", from: "mobdep", to: "fobB", label: "Distribuție Bravo", vGreen: "camion_hibrid", vTrad: "blindat", baseDist: 55, baseRel: 62, riskZone: true, mode: "tactical" },
  { id: "r8", from: "fobA", to: "fwd", label: "Last Mile Alpha", vGreen: "blindat", vTrad: "blindat", baseDist: 22, baseRel: 55, riskZone: true, mode: "combat" },
  { id: "r9", from: "fobB", to: "fwd", label: "Last Mile Bravo", vGreen: "blindat", vTrad: "blindat", baseDist: 28, baseRel: 50, riskZone: true, mode: "combat" },
];
const CIV_ROUTES_RAW = [
  { id: "c1", from: "fac", to: "solar", label: "Fabrică → Câmp Solar", vGreen: "camion_electric", vTrad: "camion_diesel", baseDist: 12, baseRel: 99, riskZone: false, mode: "ev" },
  { id: "c2", from: "solar", to: "wh", label: "Solar → Depozit", vGreen: "camion_electric", vTrad: "camion_diesel", baseDist: 95, baseRel: 97, riskZone: false, mode: "ev" },
  { id: "c3", from: "fac", to: "wh", label: "Direct Depozit", vGreen: "camion_electric", vTrad: "camion_diesel", baseDist: 110, baseRel: 96, riskZone: false, mode: "ev" },
  { id: "c4", from: "wh", to: "sort", label: "Sortare AI", vGreen: "van_electric", vTrad: "camion_diesel", baseDist: 25, baseRel: 98, riskZone: false, mode: "ev_van" },
  { id: "c5", from: "sort", to: "chN", label: "Reîncărcare Nord", vGreen: "van_electric", vTrad: "camion_diesel", baseDist: 30, baseRel: 97, riskZone: false, mode: "ev_van" },
  { id: "c6", from: "sort", to: "chS", label: "Reîncărcare Sud", vGreen: "van_electric", vTrad: "camion_diesel", baseDist: 35, baseRel: 97, riskZone: false, mode: "ev_van" },
  { id: "c7", from: "chN", to: "lkN", label: "Cargo Bike Nord", vGreen: "cargo_bike", vTrad: "van_electric", baseDist: 8, baseRel: 99, riskZone: false, mode: "bike" },
  { id: "c8", from: "chS", to: "lkS", label: "Cargo Bike Sud", vGreen: "cargo_bike", vTrad: "van_electric", baseDist: 10, baseRel: 99, riskZone: false, mode: "bike" },
  { id: "c9", from: "chN", to: "ret", label: "Livrare Retailer", vGreen: "camion_electric", vTrad: "camion_diesel", baseDist: 18, baseRel: 98, riskZone: false, mode: "ev" },
  { id: "c10", from: "chS", to: "micro", label: "Micro-Depozit", vGreen: "van_electric", vTrad: "camion_diesel", baseDist: 14, baseRel: 99, riskZone: false, mode: "ev_van" },
];
const MIL_NODES = [
  { id: "depot", label: "Depozit Strategic", x: 50, y: 200, icon: "⭐" },
  { id: "rail", label: "Nod Feroviar", x: 200, y: 100, icon: "🚆" },
  { id: "air", label: "Aerodrom", x: 180, y: 330, icon: "✈️" },
  { id: "logbase", label: "Baza Logistică", x: 400, y: 160, icon: "📦" },
  { id: "mobdep", label: "Depozit Mobil", x: 560, y: 220, icon: "🏗️" },
  { id: "fobA", label: "FOB Alpha", x: 700, y: 100, icon: "🔺" },
  { id: "fobB", label: "FOB Bravo", x: 710, y: 320, icon: "🔺" },
  { id: "fwd", label: "Punct Comandă", x: 860, y: 200, icon: "⚔️" },
];
const CIV_NODES = [
  { id: "fac", label: "Fabrică", x: 50, y: 230, icon: "🏭" },
  { id: "solar", label: "Câmp Solar", x: 180, y: 110, icon: "☀️" },
  { id: "wh", label: "Depozit Smart", x: 370, y: 200, icon: "🏬" },
  { id: "sort", label: "Sortare AI", x: 530, y: 140, icon: "🤖" },
  { id: "chN", label: "Hub Reîncărcare N", x: 660, y: 70, icon: "⚡" },
  { id: "chS", label: "Hub Reîncărcare S", x: 660, y: 310, icon: "⚡" },
  { id: "lkN", label: "Lockere Nord", x: 820, y: 60, icon: "📮" },
  { id: "lkS", label: "Lockere Sud", x: 820, y: 330, icon: "📮" },
  { id: "ret", label: "Retailer", x: 850, y: 160, icon: "🏪" },
  { id: "micro", label: "Micro-Depozit", x: 790, y: 260, icon: "📦" },
];

const MODE_COLORS = { rail: "#4ade80", road: "#94a3b8", truck: "#f59e0b", air: "#60a5fa", tactical: "#f97316", combat: "#ef4444", ev: "#22d3ee", ev_van: "#a78bfa", bike: "#34d399", heli: "#ef4444" };

/* ═══════════════════════════════════════════
   SVG PATTERNS
   ═══════════════════════════════════════════ */
const Patterns = () => (
  <svg width="0" height="0" style={{ position: "absolute" }}>
    <defs>
      <pattern id="camo" patternUnits="userSpaceOnUse" width="180" height="180">
        <rect width="180" height="180" fill="#12170e" />
        <ellipse cx="25" cy="35" rx="40" ry="28" fill="#1e2616" transform="rotate(12 25 35)" />
        <ellipse cx="110" cy="25" rx="45" ry="22" fill="#161e10" transform="rotate(-18 110 25)" />
        <ellipse cx="70" cy="90" rx="35" ry="30" fill="#222c1c" transform="rotate(28 70 90)" />
        <ellipse cx="150" cy="110" rx="30" ry="24" fill="#1a2214" />
        <ellipse cx="35" cy="150" rx="40" ry="18" fill="#1e2616" transform="rotate(22 35 150)" />
        <ellipse cx="90" cy="45" rx="16" ry="12" fill="#0c1008" />
      </pattern>
      <pattern id="mgrid" patternUnits="userSpaceOnUse" width="50" height="50">
        <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#2a3a1a" strokeWidth="0.4" opacity="0.2" />
      </pattern>
      <pattern id="spanel" patternUnits="userSpaceOnUse" width="50" height="50">
        <rect width="50" height="50" fill="#071510" />
        <rect x="1" y="1" width="23" height="23" rx="1.5" fill="#0a2218" stroke="#15503a" strokeWidth="0.4" />
        <rect x="26" y="1" width="23" height="23" rx="1.5" fill="#0a2218" stroke="#15503a" strokeWidth="0.4" />
        <rect x="1" y="26" width="23" height="23" rx="1.5" fill="#0a2218" stroke="#15503a" strokeWidth="0.4" />
        <rect x="26" y="26" width="23" height="23" rx="1.5" fill="#0a2218" stroke="#15503a" strokeWidth="0.4" />
      </pattern>
      <filter id="gl"><feGaussianBlur stdDeviation="3" /><feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      <filter id="glR"><feGaussianBlur stdDeviation="4" result="b" /><feFlood floodColor="#f00" floodOpacity="0.3" /><feComposite in2="b" operator="in" /><feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge></filter>
    </defs>
  </svg>
);

function bz(x1, y1, x2, y2, o = -28) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, l = Math.sqrt(dx * dx + dy * dy) || 1;
  return { cx: mx + (-dy / l) * o, cy: my + (dx / l) * o };
}

/* ═══════════════════════════════════════════
   THREAT EDITOR PANEL
   ═══════════════════════════════════════════ */
function ThreatEditor({ threats, setThreats, placingThreat, setPlacingThreat, scenario }) {
  const isMil = scenario === "military";
  const available = isMil ? THREAT_TYPES : THREAT_TYPES.filter(t => ["storm", "flood"].includes(t.id));

  const removeThreat = (id) => setThreats(prev => prev.filter(t => t.id !== id));
  const clearAll = () => setThreats([]);

  return (
    <div style={{ background: isMil ? "#0e1208ee" : "#051a10ee", border: `1px solid ${isMil ? "#2a3a1a" : "#0a3a20"}`, borderRadius: 10, padding: 14, marginBottom: 12 }}>
      <div style={{ fontSize: 11, fontWeight: 900, color: isMil ? "#ef4444" : "#60a5fa", marginBottom: 10, fontFamily: "monospace", letterSpacing: "0.06em" }}>
        {isMil ? "🎯 EDITOR AMENINȚĂRI — Click pe hartă pentru plasare" : "🌩️ EDITOR EVENIMENTE — Click pe hartă pentru plasare"}
      </div>

      {/* Threat type selector */}
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 10 }}>
        {available.map(tt => (
          <button key={tt.id} onClick={() => setPlacingThreat(placingThreat === tt.id ? null : tt.id)}
            style={{
              background: placingThreat === tt.id ? `${tt.color}30` : "#0a0e08",
              border: `1px solid ${placingThreat === tt.id ? tt.color : "#1a2a14"}`,
              color: placingThreat === tt.id ? tt.color : "#5a7a4a",
              borderRadius: 6, padding: "6px 10px", fontSize: 9.5, fontWeight: 700,
              cursor: "pointer", fontFamily: "monospace", transition: "all 0.2s",
            }}>
            {tt.emoji} {tt.name}
          </button>
        ))}
      </div>

      {placingThreat && (
        <div style={{ background: "#1a0e08", border: "1px solid #3a2a1a", borderRadius: 6, padding: 8, marginBottom: 8, fontSize: 9, color: "#f59e0b", fontFamily: "monospace" }}>
          ▶ CLICK PE HARTĂ pentru a plasa: {THREAT_TYPES.find(t => t.id === placingThreat)?.emoji} {THREAT_TYPES.find(t => t.id === placingThreat)?.name}
          <br />ℹ {THREAT_TYPES.find(t => t.id === placingThreat)?.desc}
        </div>
      )}

      {/* Active threats list */}
      {threats.length > 0 && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 9, color: "#5a7a4a", fontFamily: "monospace" }}>AMENINȚĂRI ACTIVE: {threats.length}</span>
            <button onClick={clearAll} style={{ background: "#1a0808", border: "1px solid #3a1a1a", color: "#ef4444", borderRadius: 4, padding: "3px 8px", fontSize: 8, cursor: "pointer", fontFamily: "monospace" }}>
              ✕ ȘTERGE TOATE
            </button>
          </div>
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
            {threats.map(t => (
              <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 4, background: `${t.data.color}15`, border: `1px solid ${t.data.color}40`, borderRadius: 5, padding: "3px 8px" }}>
                <span style={{ fontSize: 12 }}>{t.data.emoji}</span>
                <span style={{ fontSize: 8.5, color: t.data.color, fontFamily: "monospace", fontWeight: 700 }}>{t.data.name}</span>
                <span style={{ fontSize: 7, color: "#5a6a4a", fontFamily: "monospace" }}>({Math.round(t.x)},{Math.round(t.y)})</span>
                <button onClick={() => removeThreat(t.id)} style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", fontSize: 10, padding: 0, lineHeight: 1 }}>✕</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════
   MAP COMPONENTS
   ═══════════════════════════════════════════ */
function MapSVG({ nodes, computed, threats, active, onRoute, heli, vars, scenario, placingThreat, onMapClick }) {
  const W = 940, H = 400;
  const isMil = scenario === "military";
  const def = DEFCON[vars.threatLevel];
  const wea = WEATHER_DATA[vars.weather];

  const handleClick = (e) => {
    if (!placingThreat) return;
    const svg = e.currentTarget;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const svgP = pt.matrixTransform(svg.getScreenCTM().inverse());
    onMapClick(svgP.x, svgP.y);
  };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block", cursor: placingThreat ? "crosshair" : "default" }} onClick={handleClick}>
      <rect width={W} height={H} fill={isMil ? "url(#camo)" : "url(#spanel)"} />
      {isMil && <rect width={W} height={H} fill="url(#mgrid)" />}
      <rect width={W} height={H} fill={isMil ? "rgba(0,0,0,0.25)" : "rgba(3,15,8,0.4)"} />

      {/* Civilian sun */}
      {!isMil && wea.solarEff > 0.3 && <>
        {Array.from({ length: 12 }, (_, i) => i * 30).map(d => (
          <line key={d} x1={W - 50} y1={35} x2={W - 50 + Math.cos(d * Math.PI / 180) * 250} y2={35 + Math.sin(d * Math.PI / 180) * 250}
            stroke="#22c55e" strokeWidth={0.3} opacity={wea.solarEff / 5} />
        ))}
        <circle cx={W - 50} cy={35} r={14} fill="#fbbf24" opacity={wea.solarEff * 0.3}>
          <animate attributeName="r" values="12;16;12" dur="4s" repeatCount="indefinite" />
        </circle>
      </>}

      {/* Threats */}
      {threats.map(t => (
        <g key={t.id}>
          <circle cx={t.x} cy={t.y} r={t.data.radius} fill={`${t.data.color}08`} stroke={t.data.color} strokeWidth={1.5} strokeDasharray="5 3" filter="url(#glR)">
            <animate attributeName="r" values={`${t.data.radius - 3};${t.data.radius + 5};${t.data.radius - 3}`} dur="2.5s" repeatCount="indefinite" />
          </circle>
          <circle cx={t.x} cy={t.y} r={t.data.radius * 0.6} fill={`${t.data.color}04`} stroke={t.data.color} strokeWidth={0.5} strokeDasharray="2 2" />
          <text x={t.x} y={t.y + 5} textAnchor="middle" fontSize="18">{t.data.emoji}</text>
          <text x={t.x} y={t.y - t.data.radius - 5} textAnchor="middle" fill={t.data.color} fontSize="7.5" fontWeight="800" fontFamily="monospace">⚠ {t.data.name}</text>
        </g>
      ))}

      {/* Routes */}
      {computed.map((r, i) => {
        const fn = nodes.find(n => n.id === r.from), tn = nodes.find(n => n.id === r.to);
        if (!fn || !tn) return null;
        const { cx, cy } = bz(fn.x, fn.y, tn.x, tn.y);
        const on = active === i;
        const c = r.blocked ? "#ef444466" : MODE_COLORS[r.mode] || "#555";
        return (
          <g key={i} onClick={(e) => { e.stopPropagation(); onRoute(i); }} style={{ cursor: "pointer" }}>
            <path d={`M${fn.x} ${fn.y}Q${cx} ${cy} ${tn.x} ${tn.y}`} fill="none"
              stroke={on ? c : (r.blocked ? "#3a1a1a" : isMil ? "#2a3a1a" : "#0a3a20")}
              strokeWidth={on ? 3.5 : (r.blocked ? 2 : 1.2)}
              strokeDasharray={r.blocked ? "3 6" : on ? (r.exposedThreats.length > 0 ? "7 3" : "none") : "4 3"}
              filter={on && !r.blocked ? "url(#gl)" : "none"} opacity={r.blocked ? 0.3 : on ? 1 : 0.3} />
            {r.blocked && on && <text x={cx} y={cy - 4} textAnchor="middle" fill="#ef4444" fontSize="10" fontWeight="900" fontFamily="monospace">✕ BLOCAT</text>}
            {!r.blocked && on && (
              <g>
                <rect x={cx - 75} y={cy - 30} width={150} height={46} rx={4} fill={isMil ? "#0a0e08ee" : "#051510ee"} stroke={c} strokeWidth={0.6} />
                <text x={cx} y={cy - 17} textAnchor="middle" fill={c} fontSize="8.5" fontWeight="800" fontFamily="monospace">{r.vGData.emoji} {r.label}</text>
                <text x={cx} y={cy - 6} textAnchor="middle" fill="#7a9a6a" fontSize="7" fontFamily="monospace">
                  {r.dist}km | {r.effSpeedG}km/h | {r.timeG}h | Fiab: {r.reliability}%
                </text>
                <text x={cx} y={cy + 4} textAnchor="middle" fill="#5a8a4a" fontSize="7" fontFamily="monospace">
                  CO₂: {r.co2G}kg | Comb: {r.fuelG}L | Cost: {r.costG}€
                </text>
                {r.exposedThreats.length > 0 && <text x={cx} y={cy + 14} textAnchor="middle" fill="#ef4444" fontSize="7" fontWeight="700" fontFamily="monospace">
                  ⚠ AMENINȚĂRI: {r.exposedThreats.join(", ")}
                </text>}
              </g>
            )}
          </g>
        );
      })}

      {/* Heli */}
      {heli && isMil && (() => {
        const af = nodes.find(n => n.id === "air"), fw = nodes.find(n => n.id === "fwd");
        if (!af || !fw || !wea.airOps) return null;
        const blocked = threats.some(t => t.data.blockAir && Math.sqrt((t.x - (af.x + fw.x) / 2) ** 2 + (t.y - (af.y + fw.y) / 2) ** 2) < t.data.radius);
        const { cx, cy } = bz(af.x, af.y, fw.x, fw.y, 55);
        return <g>
          <path d={`M${af.x} ${af.y}Q${cx} ${cy} ${fw.x} ${fw.y}`} fill="none" stroke={blocked ? "#ef444444" : "#ef4444"} strokeWidth={3}
            strokeDasharray={blocked ? "3 6" : "7 3"} filter={blocked ? "none" : "url(#glR)"}>
            {!blocked && <animate attributeName="strokeDashoffset" values="20;0" dur="0.8s" repeatCount="indefinite" />}
          </path>
          <text x={cx} y={cy - 10} textAnchor="middle" fill={blocked ? "#ef444488" : "#ef4444"} fontSize="9" fontWeight="900" fontFamily="monospace">
            🚁 {blocked ? "CASEVAC BLOCAT (AA/FURTUNĂ)" : "CASEVAC ACTIV"}
          </text>
        </g>;
      })()}

      {/* Nodes */}
      {nodes.map(n => (
        <g key={n.id}>
          <circle cx={n.x} cy={n.y} r={21} fill={isMil ? "#080c06ee" : "#051510ee"} stroke={isMil ? "#4a6a3a" : "#1a6a40"} strokeWidth={1.5} />
          <text x={n.x} y={n.y + 5} textAnchor="middle" fontSize="15">{n.icon}</text>
          <rect x={n.x - 38} y={n.y + 24} width={76} height={11} rx={2} fill={isMil ? "#080c06dd" : "#051510dd"} />
          <text x={n.x} y={n.y + 33} textAnchor="middle" fill={isMil ? "#6a8a5a" : "#4ade80"} fontSize="6.5" fontWeight="700" fontFamily="monospace">{n.label}</text>
        </g>
      ))}

      {/* Top bar */}
      <rect width={W} height={20} fill={isMil ? "#080c06ee" : "#051510ee"} />
      <text x={8} y={14} fill={isMil ? def.color : "#22c55e"} fontSize="8" fontWeight="800" fontFamily="monospace">
        {isMil
          ? `◆ ${def.name} | ${wea.name} | ${TERRAIN_DATA[vars.terrain].name} | OPS AERIENE: ${wea.airOps ? "DA" : "NU"} | AMENINȚĂRI: ${threats.length}`
          : `☀ GREEN NETWORK | Solar: ${Math.round(wea.solarEff * 100)}% | Grid: ${(vars.gridCarbon * 1000).toFixed(0)}g/kWh | Amenințări: ${threats.length}`}
      </text>
    </svg>
  );
}

/* ═══════════════════════════════════════════
   SMALL COMPONENTS
   ═══════════════════════════════════════════ */
function Stat({ label, value, unit, color, sub, icon }) {
  return (
    <div style={{ background: "rgba(8,12,6,0.7)", border: `1px solid ${color}20`, borderRadius: 8, padding: "9px 11px", flex: 1, minWidth: 110 }}>
      <div style={{ fontSize: 8, color: "#4a5a3a", letterSpacing: "0.07em", textTransform: "uppercase", fontFamily: "monospace", marginBottom: 2 }}>{icon} {label}</div>
      <div style={{ fontSize: 20, fontWeight: 900, color, fontFamily: "monospace", lineHeight: 1 }}>{value}<span style={{ fontSize: 10, fontWeight: 500, marginLeft: 2 }}>{unit}</span></div>
      {sub && <div style={{ fontSize: 8, color: "#3a4a2a", marginTop: 2, fontFamily: "monospace" }}>{sub}</div>}
    </div>
  );
}
function Bar({ label, trad, green, unit, max, icon }) {
  const s = trad > 0 ? Math.round(((trad - green) / trad) * 100) : 100;
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
        <span style={{ fontSize: 10, color: "#7a9a6a", fontWeight: 700, fontFamily: "monospace" }}>{icon} {label}</span>
        <span style={{ fontSize: 11, fontWeight: 900, color: s >= 50 ? "#22c55e" : s >= 20 ? "#f59e0b" : "#ef4444", fontFamily: "monospace" }}>{s > 0 ? `-${s}%` : "0%"}</span>
      </div>
      <div style={{ height: 22, background: "#0a0e08", borderRadius: 5, overflow: "hidden", border: "1px solid #1a2a14", position: "relative" }}>
        <div style={{ position: "absolute", top: 0, left: 0, height: "50%", width: `${Math.min((trad / max) * 100, 100)}%`, background: "linear-gradient(90deg,#7f1d1d,#dc2626)", transition: "width 0.5s" }} />
        <div style={{ position: "absolute", bottom: 0, left: 0, height: "50%", width: `${Math.min((green / max) * 100, 100)}%`, background: "linear-gradient(90deg,#14532d,#22c55e)", transition: "width 0.5s" }} />
        <span style={{ position: "absolute", right: 6, top: 0, fontSize: 7, color: "#ef4444", fontFamily: "monospace", lineHeight: "11px" }}>{trad.toFixed(0)} {unit}</span>
        <span style={{ position: "absolute", right: 6, bottom: 0, fontSize: 7, color: "#4ade80", fontFamily: "monospace", lineHeight: "11px" }}>{green.toFixed(0)} {unit}</span>
      </div>
    </div>
  );
}
function Slider({ label, icon, value, min, max, step, color, display, onChange }) {
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
        <span style={{ fontSize: 9, color: "#4a5a3a", fontFamily: "monospace" }}>{icon} {label}</span>
        <span style={{ fontSize: 10, fontWeight: 800, color, fontFamily: "monospace" }}>{display || value}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(parseFloat(e.target.value))}
        style={{ width: "100%", accentColor: color, height: 3 }} />
    </div>
  );
}

/* ═══════════════════════════════════════════
   AI DECISION ENGINE
   ═══════════════════════════════════════════ */
function AIDecision({ computed, scenario, vars, totals, threats }) {
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState("");
  const [report, setReport] = useState(null);

  const run = () => {
    setRunning(true); setReport(null);
    const ph = ["Scanare câmp de luptă...", "Analiză amenințări plasate...", "Evaluare rute alternative...", "Calcul riscuri cumulate...", "Optimizare multi-obiectiv...", "Simulare 500 scenarii...", "Decizie finală..."];
    let i = 0;
    const iv = setInterval(() => { setPhase(ph[i] || "Finalizare..."); i++; }, 400);
    setTimeout(() => {
      clearInterval(iv);
      const wea = WEATHER_DATA[vars.weather];
      const def = DEFCON[vars.threatLevel];
      const ter = TERRAIN_DATA[vars.terrain];

      const blocked = computed.filter(r => r.blocked);
      const operational = computed.filter(r => !r.blocked);
      const critical = operational.filter(r => r.reliability < 40);
      const threatened = operational.filter(r => r.exposedThreats.length > 0);
      const safe = operational.filter(r => r.exposedThreats.length === 0 && r.reliability > 60);
      const bestRoute = operational.length > 0 ? operational.reduce((b, r) => (r.reliability > b.reliability ? r : b), operational[0]) : null;
      const worstRoute = operational.length > 0 ? operational.reduce((w, r) => (r.reliability < w.reliability ? r : w), operational[0]) : null;

      const warnings = [];
      if (blocked.length > 0) warnings.push(`⛔ ${blocked.length} RUTE BLOCATE: ${blocked.map(r => r.label).join(", ")}`);
      if (!wea.airOps) warnings.push(`✈️ OPERAȚII AERIENE INTERZISE — ${wea.name}`);
      if (critical.length > 0) warnings.push(`🔴 ${critical.length} rute cu fiabilitate critică (<40%): ${critical.map(r => `${r.label} (${r.reliability}%)`).join(", ")}`);
      if (threatened.length > 0) warnings.push(`⚠️ ${threatened.length} rute expuse la amenințări`);
      if (vars.weather >= 4) warnings.push(`🌧️ Condiții severe: viteză -${Math.round((1 - wea.speedFactor) * 100)}%, consum +${Math.round((wea.fuelFactor - 1) * 100)}%`);
      if (def.escort) warnings.push(`🛡️ Escortă blindată obligatorie pe ${computed.filter(r => r.escortReq).length} rute`);

      const decisions = [];
      // BEST APPROACH DECISION
      if (blocked.length >= computed.length * 0.5) {
        decisions.push({ type: "CRITICAL", text: "Mai mult de 50% din rute sunt blocate. RECOMANDARE: Solicitare suport aerian sau retragere și regrupare pe axă secundară." });
      }
      if (bestRoute) {
        decisions.push({ type: "RUTA OPTIMĂ", text: `"${bestRoute.label}" — Fiabilitate ${bestRoute.reliability}%, Timp ${bestRoute.timeG}h, Cost ${bestRoute.costG}€. ${bestRoute.exposedThreats.length > 0 ? `ATENȚIE: expusă la ${bestRoute.exposedThreats.join(", ")}` : "Nicio amenințare pe traseu."}` });
      }
      if (worstRoute && worstRoute.id !== bestRoute?.id) {
        decisions.push({ type: "RUTĂ DE EVITAT", text: `"${worstRoute.label}" — Fiabilitate doar ${worstRoute.reliability}%, ${worstRoute.exposedThreats.length} amenințări. ${worstRoute.blocked ? "COMPLET BLOCATĂ." : "Utilizare doar în caz extrem."}` });
      }

      // Threat-specific decisions
      const artilleryThreats = threats.filter(t => t.data.id === "artillery");
      const sniperThreats = threats.filter(t => t.data.id === "sniper");
      const aaThreats = threats.filter(t => t.data.id === "aa");
      const stormThreats = threats.filter(t => t.data.id === "storm" || t.data.id === "flood");

      if (artilleryThreats.length > 0) decisions.push({ type: "ARTILERIE", text: `${artilleryThreats.length} zone de foc artilerie detectate. Recomandare: deplasare nocturnă, blindare suplimentară, rute ocolire la min. ${artilleryThreats[0].data.radius + 20}m de epicentru.` });
      if (sniperThreats.length > 0) decisions.push({ type: "LUNETIȘTI", text: `${sniperThreats.length} zone cu lunetiști. Recomandare: vehicule blindate, viteză maximă în zonă, fum de acoperire, evitare opriri.` });
      if (aaThreats.length > 0) decisions.push({ type: "AA INAMIC", text: `${aaThreats.length} sisteme AA detectate. Toate operațiunile aeriene în zonele respective sunt BLOCATE. Alternativă: transport terestru exclusiv sau misiuni SEAD prealabile.` });
      if (stormThreats.length > 0) decisions.push({ type: "METEO LOCAL", text: `${stormThreats.length} zone cu fenomene meteo extreme. Redirecționare sau așteptare fereastră favorabilă. Timp estimat: 4-8h.` });

      // Fuel & cost analysis
      const opFuelG = operational.reduce((s, r) => s + r.fuelG, 0);
      const opCostG = operational.reduce((s, r) => s + +r.costG, 0);
      const opTimeG = operational.reduce((s, r) => s + r.timeG, 0);
      decisions.push({ type: "LOGISTICĂ", text: `Rute operaționale: ${operational.length}/${computed.length}. Combustibil necesar: ${opFuelG.toFixed(0)}L. Cost estimat: ${opCostG.toFixed(0)}€. Timp total: ${opTimeG.toFixed(1)}h.` });

      if (scenario === "military") {
        decisions.push({ type: "STRATEGIE", text: vars.threatLevel >= 3
          ? `La ${def.name}: prioritate SIGURANȚĂ peste EFICIENȚĂ. Convoaie min. ${def.convoyMin} vehicule, viteză max ${Math.round(def.speedLimit * 100)}%. Toate rutele din zona roșie necesită escortă.`
          : `La ${def.name}: echilibru siguranță/eficiență. Se pot folosi rute green standard cu monitorizare activă.`
        });
      } else {
        const solarOut = Math.round(3200 * wea.solarEff);
        const needKwh = Math.round(operational.reduce((s, r) => s + r.dist * 1.2, 0));
        decisions.push({ type: "ENERGIE", text: `Producție solară: ${solarOut} kWh (${Math.round(wea.solarEff * 100)}%). Necesar: ~${needKwh} kWh. ${solarOut > needKwh ? "✅ Auto-suficiență." : "⚠️ Deficit — energie din grid necesară."}` });
      }

      setReport({ warnings, decisions, blockedCount: blocked.length, operationalCount: operational.length, safeCount: safe.length });
      setRunning(false);
    }, ph.length * 400 + 600);
  };

  const isMil = scenario === "military";
  return (
    <div style={{ background: isMil ? "#0a0e08ee" : "#041510ee", border: `1px solid ${isMil ? "#2a3a1a" : "#0a3a20"}`, borderRadius: 10, padding: 16, marginTop: 12 }}>
      <div style={{ fontSize: 12, fontWeight: 900, color: isMil ? "#f59e0b" : "#22c55e", marginBottom: 10, fontFamily: "monospace" }}>
        🤖 AI DECISION ENGINE — Analizează amenințările și decide cea mai bună abordare
      </div>
      <button onClick={run} disabled={running} style={{
        background: running ? "#1a2a14" : "linear-gradient(135deg,#1a2a10,#3a4a2a)",
        color: "#b0c4a8", border: "1px solid #3a4a2a", borderRadius: 6, padding: "12px 20px",
        fontSize: 11, fontWeight: 800, cursor: running ? "wait" : "pointer", width: "100%", fontFamily: "monospace",
      }}>
        {running ? `⏳ ${phase}` : `▶ ANALIZEAZĂ SITUAȚIA (${threats.length} amenințări, ${computed.length} rute)`}
      </button>

      {report && <div style={{ marginTop: 12 }}>
        {/* Status summary */}
        <div style={{ display: "flex", gap: 6, marginBottom: 10, flexWrap: "wrap" }}>
          <Stat icon="🟢" label="Operaționale" value={report.operationalCount} unit="rute" color="#22c55e" />
          <Stat icon="🔴" label="Blocate" value={report.blockedCount} unit="rute" color="#ef4444" />
          <Stat icon="✅" label="Sigure" value={report.safeCount} unit="rute" color="#4ade80" />
          <Stat icon="⚠️" label="Amenințări" value={threats.length} unit="" color="#f59e0b" />
        </div>
        {/* Warnings */}
        {report.warnings.length > 0 && <div style={{ background: "#1a0a08", border: "1px solid #3a1a1a", borderRadius: 6, padding: 12, marginBottom: 10 }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: "#ef4444", marginBottom: 6, fontFamily: "monospace" }}>🚨 ALERTE ({report.warnings.length})</div>
          {report.warnings.map((w, i) => <div key={i} style={{ fontSize: 9, color: "#f87171", padding: "3px 0", fontFamily: "monospace", lineHeight: 1.4 }}>{w}</div>)}
        </div>}
        {/* Decisions */}
        <div style={{ background: isMil ? "#0e1208" : "#051a10", border: `1px solid ${isMil ? "#2a3a1a" : "#0a3a20"}`, borderRadius: 6, padding: 12 }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: "#f59e0b", marginBottom: 8, fontFamily: "monospace" }}>📋 DECIZII AI ({report.decisions.length})</div>
          {report.decisions.map((d, i) => (
            <div key={i} style={{ padding: "6px 0", borderBottom: i < report.decisions.length - 1 ? `1px solid ${isMil ? "#1a2a14" : "#0a2a18"}` : "none" }}>
              <span style={{ fontSize: 8, fontWeight: 900, color: d.type === "CRITICAL" ? "#ef4444" : d.type === "RUTA OPTIMĂ" ? "#22c55e" : d.type === "RUTĂ DE EVITAT" ? "#f97316" : "#f59e0b", fontFamily: "monospace", letterSpacing: "0.05em" }}>
                [{d.type}]
              </span>
              <div style={{ fontSize: 9.5, color: "#8a9a7a", fontFamily: "monospace", lineHeight: 1.5, marginTop: 2 }}>{d.text}</div>
            </div>
          ))}
        </div>
      </div>}
    </div>
  );
}

/* ═══════════════════════════════════════════
   MAIN APP
   ═══════════════════════════════════════════ */
export default function App() {
  const [scenario, setScenario] = useState("military");
  const [active, setActive] = useState(0);
  const [heli, setHeli] = useState(false);
  const [threats, setThreats] = useState([]);
  const [placingThreat, setPlacingThreat] = useState(null);
  const [threatCounter, setThreatCounter] = useState(0);
  const [vars, setVars] = useState({ speed: 70, loadTons: 25, threatLevel: 2, weather: 0, terrain: 0, gridCarbon: 0.35 });
  const [clock, setClock] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setClock(new Date()), 1000); return () => clearInterval(t); }, []);

  const setVar = useCallback((k, v) => setVars(p => ({ ...p, [k]: v })), []);
  const isMil = scenario === "military";
  const nodes = isMil ? MIL_NODES : CIV_NODES;
  const rawRoutes = isMil ? MIL_ROUTES_RAW : CIV_ROUTES_RAW;

  const handleMapClick = useCallback((x, y) => {
    if (!placingThreat) return;
    const tType = THREAT_TYPES.find(t => t.id === placingThreat);
    if (!tType) return;
    setThreatCounter(c => c + 1);
    setThreats(prev => [...prev, { id: `t_${Date.now()}_${threatCounter}`, x, y, data: tType }]);
    setPlacingThreat(null);
  }, [placingThreat, threatCounter]);

  const computed = useMemo(() => rawRoutes.map(r => computeRoute(r, vars, threats, nodes)), [rawRoutes, vars, threats, nodes]);

  const totals = useMemo(() => {
    const op = computed.filter(r => !r.blocked);
    return {
      co2G: op.reduce((s, r) => s + r.co2G, 0), co2T: op.reduce((s, r) => s + r.co2T, 0),
      fuelG: op.reduce((s, r) => s + r.fuelG, 0), fuelT: op.reduce((s, r) => s + r.fuelT, 0),
      timeG: op.reduce((s, r) => s + r.timeG, 0), timeT: op.reduce((s, r) => s + r.timeT, 0),
      costG: op.reduce((s, r) => s + +r.costG, 0), costT: op.reduce((s, r) => s + +r.costT, 0),
      dist: op.reduce((s, r) => s + r.dist, 0),
      relAvg: op.length > 0 ? Math.round(op.reduce((s, r) => s + r.reliability, 0) / op.length) : 0,
      blockedCount: computed.filter(r => r.blocked).length,
    };
  }, [computed]);

  return (
    <div style={{ fontFamily: "'Courier New', monospace", color: "#8a9a7a", minHeight: "100vh", padding: "14px 12px", background: isMil ? "#0a0e08" : "#041510", transition: "background 0.4s" }}>
      <Patterns />

      {/* HEADER */}
      <div style={{ textAlign: "center", marginBottom: 16, borderBottom: `1px solid ${isMil ? "#1a2a14" : "#0a3a20"}`, paddingBottom: 10 }}>
        <div style={{ fontSize: 7.5, letterSpacing: "0.35em", color: isMil ? "#3a4a2a" : "#1a5a30", marginBottom: 2 }}>
          {isMil ? "█ TACTICAL LOGISTICS COMMAND — INTERACTIVE THREAT ANALYSIS █" : "☀ SUSTAINABLE LOGISTICS — ENVIRONMENTAL SIMULATION ☀"}
        </div>
        <h1 style={{ fontSize: 22, fontWeight: 900, color: isMil ? "#8aa878" : "#22c55e", margin: "2px 0", letterSpacing: "0.03em" }}>
          GREEN LOGISTICS SIMULATOR v4
        </h1>
        <div style={{ fontSize: 8, color: isMil ? "#2a3a1a" : "#0a3a1a" }}>
          Apostol · Ciofîrdel · Giurgică | Academia "Nicolae Bălcescu" Sibiu | {clock.toLocaleTimeString()}
        </div>
      </div>

      {/* TOGGLE */}
      <div style={{ display: "flex", maxWidth: 460, marginInline: "auto", marginBottom: 12, borderRadius: 6, overflow: "hidden", border: `2px solid ${isMil ? "#2a3a1a" : "#0a3a20"}` }}>
        {[{ k: "military", l: "⚔ MILITAR" }, { k: "civilian", l: "☀ CIVIL" }].map(s => (
          <button key={s.k} onClick={() => { setScenario(s.k); setActive(0); setHeli(false); setThreats([]); setPlacingThreat(null); }} style={{
            flex: 1, padding: "11px 0", fontSize: 11, fontWeight: 900, border: "none", cursor: "pointer",
            background: scenario === s.k ? (s.k === "military" ? "#141a10" : "#081a12") : "#080c06",
            color: scenario === s.k ? (s.k === "military" ? "#8aa878" : "#22c55e") : "#2a3a2a",
            borderBottom: scenario === s.k ? `3px solid ${s.k === "military" ? "#8aa878" : "#22c55e"}` : "none",
            fontFamily: "monospace", letterSpacing: "0.05em",
          }}>{s.l}</button>
        ))}
      </div>

      {/* STATS */}
      <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 10 }}>
        <Stat icon="📍" label="Distanță" value={totals.dist} unit="km" color={isMil ? "#8aa878" : "#22c55e"} />
        <Stat icon="⏱" label="Timp" value={totals.timeG.toFixed(1)} unit="h" color="#60a5fa" sub={`vs ${totals.timeT.toFixed(1)}h`} />
        <Stat icon="🌿" label="CO₂" value={totals.co2G.toFixed(0)} unit="kg" color="#22c55e" sub={`vs ${totals.co2T.toFixed(0)}kg`} />
        <Stat icon="⛽" label="Combustibil" value={totals.fuelG.toFixed(0)} unit="L" color="#f59e0b" sub={totals.fuelG < 1 ? "ZERO" : `vs ${totals.fuelT.toFixed(0)}L`} />
        <Stat icon="💰" label="Cost" value={totals.costG.toFixed(0)} unit="€" color="#fbbf24" sub={`vs ${totals.costT.toFixed(0)}€`} />
        <Stat icon="📊" label="Fiabilitate" value={totals.relAvg} unit="%" color={totals.relAvg > 70 ? "#22c55e" : totals.relAvg > 50 ? "#f59e0b" : "#ef4444"} />
        {totals.blockedCount > 0 && <Stat icon="🔴" label="Blocate" value={totals.blockedCount} unit="rute" color="#ef4444" />}
      </div>

      {/* THREAT EDITOR */}
      <ThreatEditor threats={threats} setThreats={setThreats} placingThreat={placingThreat} setPlacingThreat={setPlacingThreat} scenario={scenario} />

      {/* MAP */}
      <div style={{ border: `2px solid ${isMil ? "#1a2a14" : "#0a3a20"}`, borderRadius: 10, overflow: "hidden", marginBottom: 10 }}>
        <MapSVG nodes={nodes} computed={computed} threats={threats} active={active} onRoute={setActive}
          heli={heli} vars={vars} scenario={scenario} placingThreat={placingThreat} onMapClick={handleMapClick} />
      </div>

      {/* CONTROLS */}
      {isMil && <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        <button onClick={() => setHeli(!heli)} style={{
          background: heli ? "#2a0a0a" : "#141a10", border: `1px solid ${heli ? "#ef4444" : "#2a3a1a"}`,
          color: heli ? "#f87171" : "#5a7a4a", borderRadius: 6, padding: "7px 14px", fontSize: 10,
          fontWeight: 800, cursor: "pointer", fontFamily: "monospace",
        }}>
          🚁 {heli ? "ANULEAZĂ CASEVAC" : "SOLICITĂ CASEVAC"} {!WEATHER_DATA[vars.weather].airOps && "(BLOCAT)"}
        </button>
      </div>}

      {/* ACTIVE ROUTE */}
      {computed[active] && (() => {
        const r = computed[active];
        return <div style={{ background: isMil ? "#0e1208ee" : "#051a10ee", borderRadius: 8, padding: 12, marginBottom: 10, border: `1px solid ${r.blocked ? "#ef444440" : MODE_COLORS[r.mode] + "25"}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: r.statusColor }} />
            <span style={{ fontSize: 11, fontWeight: 900, color: r.blocked ? "#ef4444" : MODE_COLORS[r.mode], fontFamily: "monospace" }}>
              {r.vGData.emoji} {r.label} — {r.status}
            </span>
            <span style={{ marginLeft: "auto", fontSize: 8, color: "#3a4a2a", fontFamily: "monospace" }}>SEG {active + 1}/{computed.length}</span>
          </div>
          {r.blocked ? (
            <div style={{ background: "#1a0808", border: "1px solid #3a1a1a", borderRadius: 6, padding: 10, fontSize: 10, color: "#f87171", fontFamily: "monospace" }}>
              ⛔ Ruta este {r.airBlocked ? "BLOCATĂ AERIAN" : "BLOCATĂ"} din cauza: {r.exposedThreats.join(", ") || (r.airBlocked ? "condiții meteo/AA" : "amenințări")}.
              AI Engine va sugera alternative.
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(105px, 1fr))", gap: 5 }}>
              <Stat icon="📍" label="Distanță" value={r.dist} unit="km" color="#94a3b8" />
              <Stat icon="🚀" label="Viteză" value={r.effSpeedG} unit="km/h" color="#60a5fa" />
              <Stat icon="⏱" label="Timp" value={r.timeG} unit="h" color="#60a5fa" sub={`vs ${r.timeT}h`} />
              <Stat icon="🌿" label="CO₂" value={r.co2G} unit="kg" color="#22c55e" sub={`vs ${r.co2T}kg`} />
              <Stat icon="⛽" label="Combustibil" value={r.fuelG} unit="L" color="#f59e0b" sub={r.fuelG < 0.1 ? "ELECTRIC" : `vs ${r.fuelT}L`} />
              <Stat icon="💰" label="Cost" value={r.costG} unit="€" color="#fbbf24" />
              <Stat icon="📊" label="Fiabilitate" value={r.reliability} unit="%" color={r.reliability > 60 ? "#22c55e" : r.reliability > 30 ? "#f59e0b" : "#ef4444"} />
              <Stat icon="⚠️" label="P(accident)" value={r.accidentP} unit="%" color={r.accidentP > 15 ? "#ef4444" : "#22c55e"} />
              {r.exposedThreats.length > 0 && <Stat icon="🎯" label="Amenințări" value={r.exposedThreats.length} unit="" color="#ef4444" sub={r.exposedThreats.join(", ")} />}
            </div>
          )}
        </div>;
      })()}

      {/* VARIABLES */}
      <div style={{ background: isMil ? "#0e1208ee" : "#051a10ee", border: `1px solid ${isMil ? "#1a2a14" : "#0a3a20"}`, borderRadius: 10, padding: 14, marginBottom: 10 }}>
        <div style={{ fontSize: 10, fontWeight: 900, color: isMil ? "#8aa878" : "#22c55e", marginBottom: 10, fontFamily: "monospace" }}>
          ⚙ PARAMETRI — Totul afectează tot
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 14px" }}>
          <Slider label="VITEZĂ" icon="🚛" value={vars.speed} min={20} max={120} step={5} color="#60a5fa" display={`${vars.speed} km/h`} onChange={v => setVar("speed", v)} />
          <Slider label="ÎNCĂRCĂTURĂ" icon="📦" value={vars.loadTons} min={5} max={100} step={5} color="#f59e0b" display={`${vars.loadTons}t`} onChange={v => setVar("loadTons", v)} />
          {isMil && <Slider label="DEFCON" icon="⚠️" value={vars.threatLevel} min={0} max={4} step={1} color={DEFCON[vars.threatLevel].color} display={DEFCON[vars.threatLevel].name.split("—")[1]?.trim()} onChange={v => setVar("threatLevel", v)} />}
          <Slider label="METEO" icon="🌦️" value={vars.weather} min={0} max={6} step={1} color={vars.weather >= 4 ? "#ef4444" : "#22c55e"} display={WEATHER_DATA[vars.weather].name} onChange={v => setVar("weather", v)} />
          <Slider label="TEREN" icon="🏔️" value={vars.terrain} min={0} max={5} step={1} color="#8aa878" display={TERRAIN_DATA[vars.terrain].name} onChange={v => setVar("terrain", v)} />
          {!isMil && <Slider label="CARBON GRID" icon="🔌" value={vars.gridCarbon} min={0.05} max={0.8} step={0.05} color="#94a3b8" display={`${(vars.gridCarbon * 1000).toFixed(0)}g/kWh`} onChange={v => setVar("gridCarbon", v)} />}
        </div>
      </div>

      {/* COMPARISON */}
      <div style={{ background: isMil ? "#0a0e08" : "#041510", border: `1px solid ${isMil ? "#1a2a14" : "#0a3a20"}`, borderRadius: 10, padding: 14, marginBottom: 10 }}>
        <div style={{ fontSize: 11, fontWeight: 900, color: isMil ? "#8aa878" : "#22c55e", marginBottom: 12, fontFamily: "monospace" }}>📊 TRADIȚIONAL vs GREEN — LIVE</div>
        <Bar icon="🌿" label="Emisii CO₂" trad={totals.co2T} green={totals.co2G} unit="kg" max={Math.max(totals.co2T, 1)} />
        <Bar icon="⛽" label="Combustibil" trad={totals.fuelT} green={totals.fuelG} unit="L" max={Math.max(totals.fuelT, 1)} />
        <Bar icon="⏱" label="Timp" trad={totals.timeT} green={totals.timeG} unit="h" max={Math.max(totals.timeT, 0.1)} />
        <Bar icon="💰" label="Cost" trad={totals.costT} green={totals.costG} unit="€" max={Math.max(totals.costT, 1)} />
      </div>

      {/* AI DECISION ENGINE */}
      <AIDecision computed={computed} scenario={scenario} vars={vars} totals={totals} threats={threats} />

      <div style={{ textAlign: "center", marginTop: 14, fontSize: 7.5, color: "#1a2a14", fontFamily: "monospace" }}>
        GREEN LOGISTICS SIMULATOR v4.0 — INTERACTIVE THREAT ANALYSIS — PHYSICS ENGINE — 2026
      </div>
    </div>
  );
}
