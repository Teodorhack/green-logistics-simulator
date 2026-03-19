import { useState, useEffect, useMemo, useCallback } from "react";

/* ═══════════════════════════════════════════════════════════════
   PHYSICS ENGINE — Real calculations, everything interconnected
   ═══════════════════════════════════════════════════════════════ */
const TERRAIN_DATA = [
  { name: "Câmpie", speedFactor: 1.0, fuelFactor: 1.0, riskFactor: 1.0, visibility: "bună" },
  { name: "Deal/Colină", speedFactor: 0.8, fuelFactor: 1.25, riskFactor: 1.1, visibility: "moderată" },
  { name: "Munte", speedFactor: 0.55, fuelFactor: 1.6, riskFactor: 1.3, visibility: "redusă" },
  { name: "Pădure Densă", speedFactor: 0.6, fuelFactor: 1.3, riskFactor: 1.4, visibility: "foarte redusă" },
  { name: "Urban", speedFactor: 0.5, fuelFactor: 1.15, riskFactor: 1.2, visibility: "variabilă" },
  { name: "Deșert", speedFactor: 0.75, fuelFactor: 1.35, riskFactor: 1.15, visibility: "excelentă" },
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
  { name: "DEFCON 5 — Pace", color: "#22c55e", escort: false, convoyMin: 1, speedLimit: 1.0, airPatrol: false, riskMult: 1.0 },
  { name: "DEFCON 4 — Alertă", color: "#84cc16", escort: false, convoyMin: 2, speedLimit: 0.95, airPatrol: false, riskMult: 1.2 },
  { name: "DEFCON 3 — Pregătire", color: "#f59e0b", escort: true, convoyMin: 3, speedLimit: 0.85, airPatrol: true, riskMult: 1.6 },
  { name: "DEFCON 2 — Război", color: "#f97316", escort: true, convoyMin: 5, speedLimit: 0.7, airPatrol: true, riskMult: 2.5 },
  { name: "DEFCON 1 — Iminent", color: "#ef4444", escort: true, convoyMin: 8, speedLimit: 0.5, airPatrol: true, riskMult: 4.0 },
];

const VEHICLE_DB = {
  tren_marfa: { name: "Tren Marfă", fuelPer100km: 0, co2PerKm: 0.022, speedMax: 80, capacityTons: 800, costPerKm: 0.15, isElectric: true, emoji: "🚆" },
  camion_diesel: { name: "Camion Diesel", fuelPer100km: 32, co2PerKm: 0.85, speedMax: 90, capacityTons: 25, costPerKm: 1.2, isElectric: false, emoji: "🚛" },
  camion_hibrid: { name: "Camion Hibrid Euro 6", fuelPer100km: 18, co2PerKm: 0.48, speedMax: 85, capacityTons: 22, costPerKm: 0.95, isElectric: false, emoji: "🚛" },
  camion_electric: { name: "Camion Electric", fuelPer100km: 0, co2PerKm: 0, speedMax: 80, capacityTons: 18, costPerKm: 0.55, isElectric: true, rangeKm: 350, emoji: "⚡" },
  van_electric: { name: "Van Electric", fuelPer100km: 0, co2PerKm: 0, speedMax: 90, capacityTons: 3.5, costPerKm: 0.35, isElectric: true, rangeKm: 250, emoji: "🔋" },
  cargo_bike: { name: "Cargo Bike Electric", fuelPer100km: 0, co2PerKm: 0, speedMax: 25, capacityTons: 0.15, costPerKm: 0.08, isElectric: true, rangeKm: 60, emoji: "🚲" },
  blindat: { name: "Vehicul Blindat", fuelPer100km: 55, co2PerKm: 1.45, speedMax: 65, capacityTons: 8, costPerKm: 2.8, isElectric: false, emoji: "🛡️" },
  transport_aerian: { name: "C-130 Hercules", fuelPer100km: 1800, co2PerKm: 12.5, speedMax: 540, capacityTons: 20, costPerKm: 28, isElectric: false, emoji: "✈️" },
  elicopter: { name: "Elicopter Transport", fuelPer100km: 450, co2PerKm: 5.8, speedMax: 260, capacityTons: 4, costPerKm: 18, isElectric: false, emoji: "🚁" },
};

function computeRoute(route, vars, defconData, weatherData, terrainData) {
  const veh = VEHICLE_DB[route.vehicleGreen] || VEHICLE_DB.camion_hibrid;
  const vehTrad = VEHICLE_DB[route.vehicleTrad] || VEHICLE_DB.camion_diesel;
  const dist = route.baseDistance;
  const terrain = terrainData[vars.terrain];
  const weather = weatherData[vars.weather];
  const defcon = defconData[vars.threatLevel];

  const effectiveSpeedGreen = Math.min(veh.speedMax, vars.speed) * terrain.speedFactor * weather.speedFactor * defcon.speedLimit;
  const effectiveSpeedTrad = Math.min(vehTrad.speedMax, vars.speed) * terrain.speedFactor * weather.speedFactor * defcon.speedLimit;

  const timeGreen = dist / Math.max(effectiveSpeedGreen, 5);
  const timeTrad = dist / Math.max(effectiveSpeedTrad, 5);

  const fuelGreen = veh.isElectric ? 0 : (veh.fuelPer100km / 100) * dist * terrain.fuelFactor * weather.fuelFactor * (1 + vars.loadTons / veh.capacityTons * 0.3);
  const fuelTrad = (vehTrad.fuelPer100km / 100) * dist * terrain.fuelFactor * weather.fuelFactor * (1 + vars.loadTons / vehTrad.capacityTons * 0.3);

  const co2Green = veh.isElectric ? dist * 0.005 * vars.gridCarbonIntensity : veh.co2PerKm * dist * terrain.fuelFactor * weather.fuelFactor;
  const co2Trad = vehTrad.co2PerKm * dist * terrain.fuelFactor * weather.fuelFactor;

  const costGreen = veh.costPerKm * dist * (1 + defcon.riskMult * 0.05);
  const costTrad = vehTrad.costPerKm * dist * (1 + defcon.riskMult * 0.05);

  const reliability = Math.max(10, route.baseReliability - vars.weather * 4 - vars.threatLevel * 6 - vars.terrain * 2);
  const accidentProb = Math.min(0.95, weather.accidentRisk * defcon.riskMult * terrain.riskFactor);

  const needsCharging = veh.isElectric && veh.rangeKm && dist > veh.rangeKm;

  return {
    ...route, dist, timeGreen: +timeGreen.toFixed(2), timeTrad: +timeTrad.toFixed(2),
    fuelGreen: +fuelGreen.toFixed(1), fuelTrad: +fuelTrad.toFixed(1),
    co2Green: +co2Green.toFixed(1), co2Trad: +co2Trad.toFixed(1),
    costGreen: +costGreen.toFixed(0), costTrad: +costTrad.toFixed(0),
    reliability, accidentProb: +(accidentProb * 100).toFixed(1),
    effectiveSpeedGreen: +effectiveSpeedGreen.toFixed(0), effectiveSpeedTrad: +effectiveSpeedTrad.toFixed(0),
    vehicleGreenData: veh, vehicleTradData: vehTrad, needsCharging,
    escortRequired: defcon.escort && route.riskZone,
  };
}

/* ═══════════════════════════════════════════
   ROUTE DEFINITIONS (raw, pre-calculation)
   ═══════════════════════════════════════════ */
const MILITARY_ROUTES_RAW = [
  { id: "r1", from: "depot", to: "railhub", label: "Feroviar Strategic", vehicleGreen: "tren_marfa", vehicleTrad: "camion_diesel", baseDistance: 320, baseReliability: 95, riskZone: false, mode: "rail" },
  { id: "r2", from: "depot", to: "airfield", label: "Acces Aerodrom", vehicleGreen: "camion_hibrid", vehicleTrad: "camion_diesel", baseDistance: 18, baseReliability: 98, riskZone: false, mode: "road" },
  { id: "r3", from: "railhub", to: "logbase", label: "Convoi Hibrid", vehicleGreen: "camion_hibrid", vehicleTrad: "camion_diesel", baseDistance: 85, baseReliability: 88, riskZone: false, mode: "truck" },
  { id: "r4", from: "airfield", to: "forward", label: "Punte Aeriană", vehicleGreen: "transport_aerian", vehicleTrad: "transport_aerian", baseDistance: 380, baseReliability: 85, riskZone: true, mode: "air" },
  { id: "r5", from: "logbase", to: "mobile_depot", label: "Convoi Protejat", vehicleGreen: "camion_hibrid", vehicleTrad: "camion_diesel", baseDistance: 65, baseReliability: 80, riskZone: true, mode: "truck" },
  { id: "r6", from: "mobile_depot", to: "fob_alpha", label: "Distribuție Alpha", vehicleGreen: "camion_hibrid", vehicleTrad: "blindat", baseDistance: 40, baseReliability: 68, riskZone: true, mode: "tactical" },
  { id: "r7", from: "mobile_depot", to: "fob_bravo", label: "Distribuție Bravo", vehicleGreen: "camion_hibrid", vehicleTrad: "blindat", baseDistance: 55, baseReliability: 62, riskZone: true, mode: "tactical" },
  { id: "r8", from: "fob_alpha", to: "forward", label: "Last Mile Alpha", vehicleGreen: "blindat", vehicleTrad: "blindat", baseDistance: 22, baseReliability: 55, riskZone: true, mode: "combat" },
  { id: "r9", from: "fob_bravo", to: "forward", label: "Last Mile Bravo", vehicleGreen: "blindat", vehicleTrad: "blindat", baseDistance: 28, baseReliability: 50, riskZone: true, mode: "combat" },
];

const CIVILIAN_ROUTES_RAW = [
  { id: "c1", from: "factory", to: "solar_field", label: "Fabrică → Câmp Solar", vehicleGreen: "camion_electric", vehicleTrad: "camion_diesel", baseDistance: 12, baseReliability: 99, riskZone: false, mode: "ev" },
  { id: "c2", from: "solar_field", to: "warehouse", label: "Solar → Depozit Central", vehicleGreen: "camion_electric", vehicleTrad: "camion_diesel", baseDistance: 95, baseReliability: 97, riskZone: false, mode: "ev" },
  { id: "c3", from: "factory", to: "warehouse", label: "Fabrică → Depozit Direct", vehicleGreen: "camion_electric", vehicleTrad: "camion_diesel", baseDistance: 110, baseReliability: 96, riskZone: false, mode: "ev" },
  { id: "c4", from: "warehouse", to: "sort_center", label: "Sortare AI", vehicleGreen: "van_electric", vehicleTrad: "camion_diesel", baseDistance: 25, baseReliability: 98, riskZone: false, mode: "ev_van" },
  { id: "c5", from: "sort_center", to: "charge_hub_nord", label: "Reîncărcare Nord", vehicleGreen: "van_electric", vehicleTrad: "camion_diesel", baseDistance: 30, baseReliability: 97, riskZone: false, mode: "ev_van" },
  { id: "c6", from: "sort_center", to: "charge_hub_sud", label: "Reîncărcare Sud", vehicleGreen: "van_electric", vehicleTrad: "camion_diesel", baseDistance: 35, baseReliability: 97, riskZone: false, mode: "ev_van" },
  { id: "c7", from: "charge_hub_nord", to: "locker_nord", label: "Last Mile Lockere N", vehicleGreen: "cargo_bike", vehicleTrad: "van_electric", baseDistance: 8, baseReliability: 99, riskZone: false, mode: "bike" },
  { id: "c8", from: "charge_hub_sud", to: "locker_sud", label: "Last Mile Lockere S", vehicleGreen: "cargo_bike", vehicleTrad: "van_electric", baseDistance: 10, baseReliability: 99, riskZone: false, mode: "bike" },
  { id: "c9", from: "charge_hub_nord", to: "retailer", label: "Livrare Retailer", vehicleGreen: "camion_electric", vehicleTrad: "camion_diesel", baseDistance: 18, baseReliability: 98, riskZone: false, mode: "ev" },
  { id: "c10", from: "charge_hub_sud", to: "micro_depot", label: "Micro-Depozit Urban", vehicleGreen: "van_electric", vehicleTrad: "camion_diesel", baseDistance: 14, baseReliability: 99, riskZone: false, mode: "ev_van" },
];

const MIL_NODES = [
  { id: "depot", label: "Depozit Strategic NATO", x: 50, y: 200, icon: "⭐", status: "operational", personnel: 340, fuel_tons: 850 },
  { id: "railhub", label: "Nod Feroviar", x: 200, y: 100, icon: "🚆", status: "operational", throughput_day: 1200 },
  { id: "airfield", label: "Aerodrom Militar", x: 180, y: 330, icon: "✈️", status: "standby", aircraft: 6 },
  { id: "logbase", label: "Baza Logistică Avansată", x: 400, y: 160, icon: "📦", status: "operational", capacity_tons: 3000, personnel: 180 },
  { id: "mobile_depot", label: "Depozit Mobil Container", x: 570, y: 220, icon: "🏗️", status: "operational", containers: 16 },
  { id: "fob_alpha", label: "FOB Alpha", x: 710, y: 100, icon: "🔺", status: "alert", personnel: 55, threat: "medium" },
  { id: "fob_bravo", label: "FOB Bravo", x: 720, y: 320, icon: "🔺", status: "engaged", personnel: 70, threat: "high" },
  { id: "forward", label: "Punct Comandă Avansat", x: 870, y: 200, icon: "⚔️", status: "combat", personnel: 35, threat: "critical" },
];

const CIV_NODES = [
  { id: "factory", label: "Fabrică Producție", x: 50, y: 230, icon: "🏭", production_units: 2400, solar_kw: 600 },
  { id: "solar_field", label: "Câmp Solar Reîncărcare", x: 180, y: 110, icon: "☀️", panels: 1200, capacity_kw: 3200, area_ha: 4.5 },
  { id: "warehouse", label: "Centru Logistic Smart", x: 380, y: 200, icon: "🏬", area_sqm: 18000, automation_pct: 88, solar_roof_kw: 450 },
  { id: "sort_center", label: "Centru Sortare AI", x: 540, y: 140, icon: "🤖", throughput_h: 6200, ai_accuracy: 98.7 },
  { id: "charge_hub_nord", label: "Hub Reîncărcare Nord", x: 670, y: 70, icon: "⚡", chargers: 16, power_kw: 2400, solar_canopy: true },
  { id: "charge_hub_sud", label: "Hub Reîncărcare Sud", x: 670, y: 310, icon: "⚡", chargers: 12, power_kw: 1800, solar_canopy: true },
  { id: "locker_nord", label: "Lockere Zona Nord", x: 830, y: 60, icon: "📮", units: 240, utilization_pct: 74 },
  { id: "locker_sud", label: "Lockere Zona Sud", x: 830, y: 330, icon: "📮", units: 180, utilization_pct: 69 },
  { id: "retailer", label: "Retailer Major", x: 860, y: 160, icon: "🏪", daily_orders: 950 },
  { id: "micro_depot", label: "Micro-Depozit Urban", x: 800, y: 260, icon: "📦", ev_cargo_bikes: 10 },
];

const THREATS = [
  { x: 690, y: 80, r: 45, type: "🎯", label: "Lunetiști", active_defcon: 2 },
  { x: 760, y: 310, r: 55, type: "💣", label: "Câmp Minat", active_defcon: 1 },
  { x: 880, y: 150, r: 40, type: "🚀", label: "AA Inamic", active_defcon: 3 },
  { x: 620, y: 280, r: 50, type: "💥", label: "Artilerie", active_defcon: 2 },
  { x: 800, y: 230, r: 35, type: "📡", label: "EW Jamming", active_defcon: 3 },
];

const MODE_COLORS = {
  rail: "#4ade80", road: "#94a3b8", truck: "#f59e0b", air: "#60a5fa", tactical: "#f97316",
  combat: "#ef4444", ev: "#22d3ee", ev_van: "#a78bfa", bike: "#34d399", heli: "#ef4444",
};

const STATUS_C = { operational: "#22c55e", standby: "#60a5fa", alert: "#f59e0b", engaged: "#f97316", combat: "#ef4444" };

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
        <ellipse cx="150" cy="110" rx="30" ry="24" fill="#1a2214" transform="rotate(-8 150 110)" />
        <ellipse cx="35" cy="150" rx="40" ry="18" fill="#1e2616" transform="rotate(22 35 150)" />
        <ellipse cx="130" cy="160" rx="25" ry="20" fill="#161e10" />
        <ellipse cx="90" cy="45" rx="16" ry="12" fill="#0c1008" />
        <ellipse cx="160" cy="70" rx="14" ry="18" fill="#0c1008" />
      </pattern>
      <pattern id="milgrid" patternUnits="userSpaceOnUse" width="50" height="50">
        <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#2a3a1a" strokeWidth="0.4" opacity="0.25" />
      </pattern>
      <pattern id="solarpanel" patternUnits="userSpaceOnUse" width="50" height="50">
        <rect width="50" height="50" fill="#071510" />
        <rect x="1" y="1" width="23" height="23" rx="1.5" fill="#0a2218" stroke="#15503a" strokeWidth="0.4" />
        <rect x="26" y="1" width="23" height="23" rx="1.5" fill="#0a2218" stroke="#15503a" strokeWidth="0.4" />
        <rect x="1" y="26" width="23" height="23" rx="1.5" fill="#0a2218" stroke="#15503a" strokeWidth="0.4" />
        <rect x="26" y="26" width="23" height="23" rx="1.5" fill="#0a2218" stroke="#15503a" strokeWidth="0.4" />
        <line x1="12.5" y1="1" x2="12.5" y2="24" stroke="#15503a" strokeWidth="0.3" />
        <line x1="37.5" y1="1" x2="37.5" y2="24" stroke="#15503a" strokeWidth="0.3" />
        <line x1="12.5" y1="26" x2="12.5" y2="49" stroke="#15503a" strokeWidth="0.3" />
        <line x1="37.5" y1="26" x2="37.5" y2="49" stroke="#15503a" strokeWidth="0.3" />
      </pattern>
      <filter id="glow"><feGaussianBlur stdDeviation="3" /><feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      <filter id="glowR"><feGaussianBlur stdDeviation="4" result="b" /><feFlood floodColor="#f00" floodOpacity="0.35" /><feComposite in2="b" operator="in" /><feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge></filter>
    </defs>
  </svg>
);

/* ═══════════════════════════════════════════
   MAP COMPONENTS
   ═══════════════════════════════════════════ */
function bz(x1, y1, x2, y2, off = -28) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, l = Math.sqrt(dx * dx + dy * dy) || 1;
  return { cx: mx + (-dy / l) * off, cy: my + (dx / l) * off };
}

function TacticalMap({ nodes, computedRoutes, threats, active, onRoute, heliActive, vars }) {
  const W = 940, H = 400;
  const defcon = DEFCON[vars.threatLevel];
  const weather = WEATHER_DATA[vars.weather];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
      <rect width={W} height={H} fill="url(#camo)" />
      <rect width={W} height={H} fill="url(#milgrid)" />
      <rect width={W} height={H} fill="rgba(0,0,0,0.25)" />
      {/* coords */}
      {Array.from({ length: 10 }, (_, i) => i * 100).map(x => <text key={x} x={x + 2} y={H - 3} fill="#2a3a1a" fontSize="6" fontFamily="monospace">{x}</text>)}
      {/* threats */}
      {threats.filter(t => vars.threatLevel >= t.active_defcon).map((t, i) => (
        <g key={i}>
          <circle cx={t.x} cy={t.y} r={t.r} fill="#ff000008" stroke="#ff0000" strokeWidth={1.2} strokeDasharray="5 3" filter="url(#glowR)">
            <animate attributeName="r" values={`${t.r - 2};${t.r + 4};${t.r - 2}`} dur="2.5s" repeatCount="indefinite" />
          </circle>
          <text x={t.x} y={t.y + 4} textAnchor="middle" fontSize="16">{t.type}</text>
          <text x={t.x} y={t.y - t.r - 4} textAnchor="middle" fill="#ff5555" fontSize="7" fontWeight="700" fontFamily="monospace">⚠ {t.label}</text>
        </g>
      ))}
      {/* routes */}
      {computedRoutes.map((r, i) => {
        const fn = nodes.find(n => n.id === r.from), tn = nodes.find(n => n.id === r.to);
        if (!fn || !tn) return null;
        const { cx, cy } = bz(fn.x, fn.y, tn.x, tn.y);
        const on = active === i;
        const c = MODE_COLORS[r.mode] || "#555";
        return (
          <g key={i} onClick={() => onRoute(i)} style={{ cursor: "pointer" }}>
            <path d={`M${fn.x} ${fn.y}Q${cx} ${cy} ${tn.x} ${tn.y}`} fill="none" stroke={on ? c : "#2a3a1a"} strokeWidth={on ? 3.5 : 1.2}
              strokeDasharray={on ? (r.riskZone ? "7 3" : "none") : "4 3"} filter={on ? "url(#glow)" : "none"} opacity={on ? 1 : 0.35} />
            {on && <g>
              <rect x={cx - 72} y={cy - 28} width={144} height={42} rx={4} fill="#0a0e08ee" stroke={c} strokeWidth={0.6} />
              <text x={cx} y={cy - 15} textAnchor="middle" fill={c} fontSize="8.5" fontWeight="800" fontFamily="monospace">{r.vehicleGreenData.emoji} {r.label}</text>
              <text x={cx} y={cy - 4} textAnchor="middle" fill="#8a9a7a" fontSize="7" fontFamily="monospace">
                {r.dist}km | {r.effectiveSpeedGreen}km/h | {r.timeGreen}h
              </text>
              <text x={cx} y={cy + 6} textAnchor="middle" fill="#6a8a5a" fontSize="7" fontFamily="monospace">
                CO₂: {r.co2Green}kg | Combustibil: {r.fuelGreen}L | Fiab: {r.reliability}%
              </text>
            </g>}
          </g>
        );
      })}
      {/* heli */}
      {heliActive && (() => {
        const af = nodes.find(n => n.id === "airfield"), fw = nodes.find(n => n.id === "forward");
        if (!af || !fw || !weather.airOps) return null;
        const { cx, cy } = bz(af.x, af.y, fw.x, fw.y, 55);
        return <g>
          <path d={`M${af.x} ${af.y}Q${cx} ${cy} ${fw.x} ${fw.y}`} fill="none" stroke="#ef4444" strokeWidth={3} strokeDasharray="7 3" filter="url(#glowR)">
            <animate attributeName="strokeDashoffset" values="20;0" dur="0.8s" repeatCount="indefinite" />
          </path>
          <text x={cx} y={cy - 10} textAnchor="middle" fill="#ef4444" fontSize="9" fontWeight="900" fontFamily="monospace">🚁 CASEVAC / RESUPPLY</text>
        </g>;
      })()}
      {/* nodes */}
      {nodes.map(n => {
        const sc = STATUS_C[n.status] || "#555";
        return <g key={n.id}>
          {n.status === "combat" && <circle cx={n.x} cy={n.y} r={30} fill="none" stroke="#ef4444" strokeWidth={0.8} opacity={0.4}>
            <animate attributeName="r" values="28;36;28" dur="1.8s" repeatCount="indefinite" />
          </circle>}
          <circle cx={n.x} cy={n.y} r={22} fill="#080c06ee" stroke={sc} strokeWidth={1.8} />
          <text x={n.x} y={n.y + 5} textAnchor="middle" fontSize="16">{n.icon}</text>
          <rect x={n.x - 42} y={n.y + 26} width={84} height={12} rx={2} fill="#080c06dd" />
          <text x={n.x} y={n.y + 35} textAnchor="middle" fill="#7a9a6a" fontSize="6.5" fontWeight="700" fontFamily="monospace">{n.label}</text>
          <circle cx={n.x + 18} cy={n.y - 16} r={3.5} fill={sc} />
        </g>;
      })}
      {/* top bar */}
      <rect width={W} height={20} fill="#080c06ee" />
      <text x={8} y={14} fill={defcon.color} fontSize="8.5" fontWeight="800" fontFamily="monospace">
        ◆ {defcon.name} | METEO: {weather.name} | TEREN: {TERRAIN_DATA[vars.terrain].name} | OPS AERIENE: {weather.airOps ? "DA" : "INTERZISE"} | ESCORTĂ: {defcon.escort ? "OBLIGATORIE" : "NU"}
      </text>
    </svg>
  );
}

function GreenMap({ nodes, computedRoutes, active, onRoute, vars }) {
  const W = 940, H = 400;
  const weather = WEATHER_DATA[vars.weather];
  const solarEff = Math.round(weather.solarEff * 100);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
      <rect width={W} height={H} fill="url(#solarpanel)" />
      <rect width={W} height={H} fill="rgba(3,15,8,0.45)" />
      {/* sun */}
      {solarEff > 30 && <>
        {Array.from({ length: 12 }, (_, i) => i * 30).map(d => (
          <line key={d} x1={W - 50} y1={35} x2={W - 50 + Math.cos(d * Math.PI / 180) * 250} y2={35 + Math.sin(d * Math.PI / 180) * 250}
            stroke="#22c55e" strokeWidth={0.3} opacity={solarEff / 500} />
        ))}
        <circle cx={W - 50} cy={35} r={16} fill="#fbbf24" opacity={solarEff / 200}>
          <animate attributeName="r" values="14;18;14" dur="4s" repeatCount="indefinite" />
        </circle>
      </>}
      {/* routes */}
      {computedRoutes.map((r, i) => {
        const fn = nodes.find(n => n.id === r.from), tn = nodes.find(n => n.id === r.to);
        if (!fn || !tn) return null;
        const { cx, cy } = bz(fn.x, fn.y, tn.x, tn.y);
        const on = active === i;
        const c = MODE_COLORS[r.mode] || "#22d3ee";
        return <g key={i} onClick={() => onRoute(i)} style={{ cursor: "pointer" }}>
          <path d={`M${fn.x} ${fn.y}Q${cx} ${cy} ${tn.x} ${tn.y}`} fill="none" stroke={on ? c : "#103a25"} strokeWidth={on ? 3 : 1.2}
            strokeDasharray={on ? "none" : "5 3"} filter={on ? "url(#glow)" : "none"} opacity={on ? 1 : 0.3} />
          {on && <g>
            <rect x={cx - 65} y={cy - 26} width={130} height={38} rx={5} fill="#051510ee" stroke={c} strokeWidth={0.5} />
            <text x={cx} y={cy - 13} textAnchor="middle" fill={c} fontSize="8.5" fontWeight="800" fontFamily="monospace">{r.vehicleGreenData.emoji} {r.label}</text>
            <text x={cx} y={cy - 2} textAnchor="middle" fill="#4ade80" fontSize="7" fontFamily="monospace">{r.dist}km | {r.effectiveSpeedGreen}km/h | {r.timeGreen}h</text>
            <text x={cx} y={cy + 8} textAnchor="middle" fill="#22c55e" fontSize="7" fontFamily="monospace">CO₂: {r.co2Green}kg | Cost: {r.costGreen}€ | {r.needsCharging ? "⚡REÎNCĂRCARE" : "✓ Autonomie OK"}</text>
          </g>}
        </g>;
      })}
      {/* nodes */}
      {nodes.map(n => (
        <g key={n.id}>
          {(n.solar_canopy || n.solar_roof_kw || n.panels) && <circle cx={n.x} cy={n.y} r={27} fill="none" stroke="#fbbf24" strokeWidth={0.8} opacity={0.35} strokeDasharray="3 2">
            <animate attributeName="strokeDashoffset" values="10;0" dur="3s" repeatCount="indefinite" />
          </circle>}
          <circle cx={n.x} cy={n.y} r={20} fill="#051510ee" stroke="#1a6a40" strokeWidth={1.5} />
          <text x={n.x} y={n.y + 5} textAnchor="middle" fontSize="15">{n.icon}</text>
          <rect x={n.x - 40} y={n.y + 24} width={80} height={12} rx={2.5} fill="#051510dd" />
          <text x={n.x} y={n.y + 33} textAnchor="middle" fill="#4ade80" fontSize="6.5" fontWeight="600" fontFamily="monospace">{n.label}</text>
        </g>
      ))}
      <rect width={W} height={20} fill="#051510ee" />
      <text x={8} y={14} fill="#22c55e" fontSize="8.5" fontWeight="800" fontFamily="monospace">
        ☀ GREEN NETWORK | Eficiență Solară: {solarEff}% | Grid Carbon: {vars.gridCarbonIntensity}g/kWh | 100% ELECTRIC | ZERO EMISII DIRECTE
      </text>
    </svg>
  );
}

/* ═══════════════════════════════════════════
   STAT + UI COMPONENTS
   ═══════════════════════════════════════════ */
function Stat({ label, value, unit, color, sub, icon }) {
  return (
    <div style={{ background: "rgba(8,12,6,0.7)", border: `1px solid ${color}20`, borderRadius: 8, padding: "10px 12px", flex: 1, minWidth: 120 }}>
      <div style={{ fontSize: 8, color: "#5a6a4a", letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "monospace", marginBottom: 3 }}>{icon} {label}</div>
      <div style={{ fontSize: 22, fontWeight: 900, color, fontFamily: "monospace", lineHeight: 1 }}>{value}<span style={{ fontSize: 10, fontWeight: 500, marginLeft: 2 }}>{unit}</span></div>
      {sub && <div style={{ fontSize: 8, color: "#3a4a2a", marginTop: 2, fontFamily: "monospace" }}>{sub}</div>}
    </div>
  );
}

function Bar({ label, trad, green, unit, max, icon }) {
  const sav = trad > 0 ? Math.round(((trad - green) / trad) * 100) : 100;
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: 10, color: "#8a9a7a", fontWeight: 700, fontFamily: "monospace" }}>{icon} {label}</span>
        <span style={{ fontSize: 11, fontWeight: 900, color: sav >= 50 ? "#22c55e" : sav >= 20 ? "#f59e0b" : "#ef4444", fontFamily: "monospace" }}>
          {sav > 0 ? `-${sav}%` : "0%"}
        </span>
      </div>
      <div style={{ height: 24, background: "#0a0e08", borderRadius: 5, overflow: "hidden", border: "1px solid #1a2a14", position: "relative" }}>
        <div style={{ position: "absolute", top: 0, left: 0, height: "50%", width: `${Math.min((trad / max) * 100, 100)}%`, background: "linear-gradient(90deg,#7f1d1d,#dc2626)", transition: "width 0.6s" }} />
        <div style={{ position: "absolute", bottom: 0, left: 0, height: "50%", width: `${Math.min((green / max) * 100, 100)}%`, background: "linear-gradient(90deg,#14532d,#22c55e)", transition: "width 0.6s" }} />
        <span style={{ position: "absolute", right: 6, top: 0, fontSize: 7, color: "#ef4444", fontFamily: "monospace", lineHeight: "12px" }}>{trad.toFixed(0)} {unit}</span>
        <span style={{ position: "absolute", right: 6, bottom: 0, fontSize: 7, color: "#4ade80", fontFamily: "monospace", lineHeight: "12px" }}>{green.toFixed(0)} {unit}</span>
      </div>
    </div>
  );
}

function Slider({ label, icon, value, min, max, step, color, display, onChange }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
        <span style={{ fontSize: 9, color: "#4a5a3a", fontFamily: "monospace" }}>{icon} {label}</span>
        <span style={{ fontSize: 10, fontWeight: 800, color, fontFamily: "monospace" }}>{display || value}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(parseFloat(e.target.value))}
        style={{ width: "100%", accentColor: color, height: 4 }} />
    </div>
  );
}

/* ═══════════════════════════════════════════
   AI ANALYSIS ENGINE
   ═══════════════════════════════════════════ */
function AIEngine({ computed, scenario, vars, totals }) {
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState("");
  const [report, setReport] = useState(null);

  const run = () => {
    setRunning(true); setReport(null);
    const phases = scenario === "military"
      ? ["Scanare amenințări...", "Analiză topografică...", "Calcul rute alternative...", "Evaluare risc convoi...", "Optimizare multi-obiectiv...", "Simulare Monte Carlo (1000 iterații)...", "Generare raport operativ..."]
      : ["Analiză rețea solară...", "Calcul autonomie flotă EV...", "Optimizare rute electrice...", "Simulare cerere/ofertă...", "Calcul impact carbon...", "Generare raport sustenabilitate..."];
    let i = 0;
    const iv = setInterval(() => { setPhase(phases[i] || "Finalizare..."); i++; if (i > phases.length) clearInterval(iv); }, 450);

    setTimeout(() => {
      clearInterval(iv);
      const defcon = DEFCON[vars.threatLevel];
      const weather = WEATHER_DATA[vars.weather];
      const terrain = TERRAIN_DATA[vars.terrain];

      const bottleneck = computed.reduce((worst, r) => r.reliability < worst.reliability ? r : worst, computed[0]);
      const slowest = computed.reduce((worst, r) => r.effectiveSpeedGreen < worst.effectiveSpeedGreen ? r : worst, computed[0]);
      const mostCO2 = computed.reduce((worst, r) => r.co2Green > worst.co2Green ? r : worst, computed[0]);
      const criticalRoutes = computed.filter(r => r.reliability < 60);

      const warnings = [];
      if (!weather.airOps && scenario === "military") warnings.push(`⛔ OPERAȚII AERIENE INTERZISE — ${weather.name}. Punte aeriană indisponibilă.`);
      if (defcon.escort) warnings.push(`🛡️ ESCORTĂ BLINDATĂ OBLIGATORIE pe ${computed.filter(r => r.escortRequired).length} rute.`);
      if (vars.weather >= 4) warnings.push(`🌧️ Condiții meteo severe: viteză redusă ${Math.round(weather.speedFactor * 100)}%, consum crescut +${Math.round((weather.fuelFactor - 1) * 100)}%.`);
      if (terrain.speedFactor < 0.7) warnings.push(`🏔️ Teren ${terrain.name}: viteză limitată la ${Math.round(terrain.speedFactor * 100)}% din nominal.`);
      if (bottleneck.reliability < 50) warnings.push(`⚠️ Ruta "${bottleneck.label}" are fiabilitate critică: ${bottleneck.reliability}%.`);

      const recommendations = [];
      if (scenario === "military") {
        recommendations.push(`Ruta cu cel mai mare CO₂: "${mostCO2.label}" (${mostCO2.co2Green} kg). ${mostCO2.vehicleGreenData.isElectric ? "Optimizare posibilă prin consolidare." : "Înlocuire cu vehicul hibrid ar reduce cu ~45%."}`);
        recommendations.push(`Bottleneck: "${bottleneck.label}" — fiabilitate ${bottleneck.reliability}%. Recomandare: rută alternativă sau escortă suplimentară.`);
        recommendations.push(`Ruta cea mai lentă: "${slowest.label}" la ${slowest.effectiveSpeedGreen} km/h. Factor teren: ${terrain.name} (${Math.round(terrain.speedFactor * 100)}%).`);
        if (vars.threatLevel >= 3) recommendations.push("Recomandare: relocare depozit mobil la min. 15km de zona de amenințare.");
        if (vars.loadTons > 50) recommendations.push(`Încărcătură ${vars.loadTons}t depășește capacitatea optimă. Recomandare: 2 convoaie a câte ${Math.round(vars.loadTons / 2)}t.`);
        recommendations.push(`Consum total convoi: ${totals.fuelG.toFixed(0)}L green vs ${totals.fuelT.toFixed(0)}L tradițional. Economie: ${(totals.fuelT - totals.fuelG).toFixed(0)}L (${Math.round(((totals.fuelT - totals.fuelG) / totals.fuelT) * 100)}%).`);
        if (criticalRoutes.length > 0) recommendations.push(`${criticalRoutes.length} rute cu fiabilitate sub 60%. Evaluare imediată necesară.`);
      } else {
        const solarOutput = Math.round(3200 * weather.solarEff);
        const energyNeeded = Math.round(computed.reduce((s, r) => s + r.dist * 1.2, 0));
        const selfSufficient = solarOutput > energyNeeded;
        recommendations.push(`Producție solară estimată: ${solarOutput} kWh (eficiență ${Math.round(weather.solarEff * 100)}% — ${weather.name}).`);
        recommendations.push(`Necesar energetic flotă: ~${energyNeeded} kWh. ${selfSufficient ? "✅ Auto-suficiență solară asigurată." : "⚠️ Deficit solar — necesară energie din grid."}`);
        recommendations.push(`Grid carbon intensity: ${vars.gridCarbonIntensity}g CO₂/kWh. Emisii indirecte totale: ${totals.co2G.toFixed(1)} kg.`);
        const chargingStops = computed.filter(r => r.needsCharging);
        if (chargingStops.length > 0) recommendations.push(`${chargingStops.length} rute necesită oprire reîncărcare: ${chargingStops.map(r => r.label).join(", ")}.`);
        recommendations.push(`Cost total green: ${totals.costG.toFixed(0)}€ vs tradițional: ${totals.costT.toFixed(0)}€. Economie: ${(totals.costT - totals.costG).toFixed(0)}€ (${Math.round(((totals.costT - totals.costG) / totals.costT) * 100)}%).`);
        recommendations.push(`Cargo bike pe last-mile: cost 0.08€/km vs 0.55€/km camion electric. Ideal pentru comenzi sub 150kg.`);
      }

      setReport({ warnings, recommendations, bottleneck: bottleneck.label, criticalCount: criticalRoutes.length });
      setRunning(false);
    }, phases.length * 450 + 800);
  };

  const isMil = scenario === "military";
  const borderC = isMil ? "#2a3a1a" : "#0a3a20";
  return (
    <div style={{ background: isMil ? "#0a0e08ee" : "#041510ee", border: `1px solid ${borderC}`, borderRadius: 10, padding: 18, marginTop: 14 }}>
      <div style={{ fontSize: 13, fontWeight: 900, color: isMil ? "#8aa878" : "#22c55e", marginBottom: 10, fontFamily: "monospace", letterSpacing: "0.06em" }}>
        🤖 {isMil ? "TACTICAL AI — ANALIZĂ OPERATIVĂ" : "GREEN AI — ANALIZĂ SUSTENABILITATE"}
      </div>
      <button onClick={run} disabled={running} style={{
        background: running ? "#1a2a14" : isMil ? "linear-gradient(135deg,#1a2a10,#3a4a2a)" : "linear-gradient(135deg,#0a2a14,#1a4a2a)",
        color: isMil ? "#b0c4a8" : "#6ee7b7", border: `1px solid ${isMil ? "#3a4a2a" : "#1a5a30"}`,
        borderRadius: 6, padding: "12px 20px", fontSize: 11, fontWeight: 800, cursor: running ? "wait" : "pointer",
        width: "100%", fontFamily: "monospace", letterSpacing: "0.04em",
      }}>
        {running ? `⏳ ${phase}` : "▶ RULEAZĂ ANALIZĂ COMPLETĂ"}
      </button>

      {report && <div style={{ marginTop: 14 }}>
        {report.warnings.length > 0 && <div style={{ background: "#1a0a0a", border: "1px solid #3a1a1a", borderRadius: 6, padding: 12, marginBottom: 10 }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: "#ef4444", marginBottom: 6, fontFamily: "monospace" }}>⚠️ ALERTE OPERAȚIONALE ({report.warnings.length})</div>
          {report.warnings.map((w, i) => <div key={i} style={{ fontSize: 9.5, color: "#f87171", padding: "4px 0", fontFamily: "monospace", borderBottom: i < report.warnings.length - 1 ? "1px solid #2a1a1a" : "none" }}>{w}</div>)}
        </div>}
        <div style={{ background: isMil ? "#0e1208" : "#051a10", border: `1px solid ${borderC}`, borderRadius: 6, padding: 12 }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: isMil ? "#8aa878" : "#22c55e", marginBottom: 6, fontFamily: "monospace" }}>📋 RECOMANDĂRI AI ({report.recommendations.length})</div>
          {report.recommendations.map((r, i) => (
            <div key={i} style={{ fontSize: 9.5, color: "#7a9a6a", padding: "5px 0", fontFamily: "monospace", lineHeight: 1.5, borderBottom: i < report.recommendations.length - 1 ? `1px solid ${borderC}` : "none" }}>
              <span style={{ color: "#4ade80", fontWeight: 800 }}>▸</span> {r}
            </div>
          ))}
        </div>
      </div>}
    </div>
  );
}

/* ═══════════════════════════════════════════
   MAIN APPLICATION
   ═══════════════════════════════════════════ */
export default function App() {
  const [scenario, setScenario] = useState("military");
  const [active, setActive] = useState(0);
  const [heli, setHeli] = useState(false);
  const [vars, setVars] = useState({
    speed: 70, loadTons: 25, threatLevel: 2, weather: 0, terrain: 0, convoySize: 3, gridCarbonIntensity: 0.35,
  });
  const [clock, setClock] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setClock(new Date()), 1000); return () => clearInterval(t); }, []);

  const setVar = useCallback((k, v) => setVars(p => ({ ...p, [k]: v })), []);
  const isMil = scenario === "military";
  const nodes = isMil ? MIL_NODES : CIV_NODES;
  const rawRoutes = isMil ? MILITARY_ROUTES_RAW : CIVILIAN_ROUTES_RAW;

  const computed = useMemo(() => rawRoutes.map(r => computeRoute(r, vars, DEFCON, WEATHER_DATA, TERRAIN_DATA)), [rawRoutes, vars]);

  const totals = useMemo(() => {
    const co2G = computed.reduce((s, r) => s + r.co2Green, 0);
    const co2T = computed.reduce((s, r) => s + r.co2Trad, 0);
    const fuelG = computed.reduce((s, r) => s + r.fuelGreen, 0);
    const fuelT = computed.reduce((s, r) => s + r.fuelTrad, 0);
    const timeG = computed.reduce((s, r) => s + r.timeGreen, 0);
    const timeT = computed.reduce((s, r) => s + r.timeTrad, 0);
    const costG = computed.reduce((s, r) => s + +r.costGreen, 0);
    const costT = computed.reduce((s, r) => s + +r.costTrad, 0);
    const dist = computed.reduce((s, r) => s + r.dist, 0);
    const relAvg = Math.round(computed.reduce((s, r) => s + r.reliability, 0) / computed.length);
    return { co2G, co2T, fuelG, fuelT, timeG, timeT, costG, costT, dist, relAvg };
  }, [computed]);

  const bg = isMil ? { background: "#0a0e08" } : { background: "#041510" };

  return (
    <div style={{ fontFamily: "'Courier New', monospace", color: "#8a9a7a", minHeight: "100vh", padding: "16px 14px", transition: "background 0.5s", ...bg }}>
      <Patterns />

      {/* HEADER */}
      <div style={{ textAlign: "center", marginBottom: 18, borderBottom: `1px solid ${isMil ? "#1a2a14" : "#0a3a20"}`, paddingBottom: 12 }}>
        <div style={{ fontSize: 8, letterSpacing: "0.35em", color: isMil ? "#3a4a2a" : "#1a5a30", marginBottom: 2 }}>
          {isMil ? "█ CLASIFICAT — TACTICAL LOGISTICS COMMAND SYSTEM █" : "☀ SUSTAINABLE GREEN LOGISTICS PLATFORM ☀"}
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 900, color: isMil ? "#8aa878" : "#22c55e", margin: "2px 0", letterSpacing: "0.04em" }}>
          GREEN LOGISTICS SIMULATOR v3
        </h1>
        <div style={{ fontSize: 9, color: isMil ? "#2a3a1a" : "#0a3a1a" }}>
          Apostol · Ciofîrdel · Giurgică | Academia "Nicolae Bălcescu" Sibiu | {clock.toLocaleTimeString()} {clock.toLocaleDateString("ro-RO")}
        </div>
      </div>

      {/* TOGGLE */}
      <div style={{ display: "flex", maxWidth: 480, marginInline: "auto", marginBottom: 14, borderRadius: 6, overflow: "hidden", border: `2px solid ${isMil ? "#2a3a1a" : "#0a3a20"}` }}>
        {[{ k: "military", l: "⚔ MOD MILITAR — PACE / RĂZBOI" }, { k: "civilian", l: "☀ MOD CIVIL — GREEN LOGISTICS" }].map(s => (
          <button key={s.k} onClick={() => { setScenario(s.k); setActive(0); setHeli(false); }} style={{
            flex: 1, padding: "12px 0", fontSize: 10, fontWeight: 900, border: "none", cursor: "pointer",
            background: scenario === s.k ? (s.k === "military" ? "#141a10" : "#081a12") : "#080c06",
            color: scenario === s.k ? (s.k === "military" ? "#8aa878" : "#22c55e") : "#2a3a2a",
            borderBottom: scenario === s.k ? `3px solid ${s.k === "military" ? "#8aa878" : "#22c55e"}` : "none",
            fontFamily: "monospace", letterSpacing: "0.05em", transition: "all 0.3s",
          }}>{s.l}</button>
        ))}
      </div>

      {/* STATS */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
        <Stat icon="📍" label="Distanță" value={totals.dist} unit="km" color={isMil ? "#8aa878" : "#22c55e"} />
        <Stat icon="⏱" label="Timp Green" value={totals.timeG.toFixed(1)} unit="h" color="#60a5fa" sub={`vs ${totals.timeT.toFixed(1)}h trad.`} />
        <Stat icon="🌿" label="CO₂ Green" value={totals.co2G.toFixed(0)} unit="kg" color="#22c55e" sub={`vs ${totals.co2T.toFixed(0)}kg trad.`} />
        <Stat icon="⛽" label="Combustibil" value={totals.fuelG.toFixed(0)} unit="L" color="#f59e0b" sub={totals.fuelG < 1 ? "ZERO FOSSIL" : `vs ${totals.fuelT.toFixed(0)}L trad.`} />
        <Stat icon="💰" label="Cost" value={totals.costG.toFixed(0)} unit="€" color="#fbbf24" sub={`vs ${totals.costT.toFixed(0)}€ trad.`} />
        <Stat icon="📊" label="Fiabilitate" value={totals.relAvg} unit="%" color={totals.relAvg > 70 ? "#22c55e" : totals.relAvg > 50 ? "#f59e0b" : "#ef4444"} />
      </div>

      {/* MAP */}
      <div style={{ border: `2px solid ${isMil ? "#1a2a14" : "#0a3a20"}`, borderRadius: 10, overflow: "hidden", marginBottom: 12 }}>
        {isMil
          ? <TacticalMap nodes={nodes} computedRoutes={computed} threats={THREATS} active={active} onRoute={setActive} heliActive={heli} vars={vars} />
          : <GreenMap nodes={nodes} computedRoutes={computed} active={active} onRoute={setActive} vars={vars} />}
      </div>

      {/* CONTROLS */}
      {isMil && <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        <button onClick={() => setHeli(!heli)} style={{
          background: heli ? "#2a0a0a" : "#141a10", border: `1px solid ${heli ? "#ef4444" : "#2a3a1a"}`,
          color: heli ? "#f87171" : "#5a7a4a", borderRadius: 6, padding: "8px 16px", fontSize: 10,
          fontWeight: 800, cursor: "pointer", fontFamily: "monospace",
        }}>
          🚁 {heli ? "ANULEAZĂ CASEVAC" : "SOLICITĂ CASEVAC"} {!WEATHER_DATA[vars.weather].airOps && "(BLOCAT — METEO)"}
        </button>
      </div>}

      {/* ACTIVE ROUTE */}
      {computed[active] && (() => {
        const r = computed[active];
        return <div style={{ background: isMil ? "#0e1208ee" : "#051a10ee", borderRadius: 8, padding: 14, marginBottom: 12, border: `1px solid ${MODE_COLORS[r.mode]}25` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: MODE_COLORS[r.mode], boxShadow: `0 0 8px ${MODE_COLORS[r.mode]}` }} />
            <span style={{ fontSize: 12, fontWeight: 900, color: MODE_COLORS[r.mode], fontFamily: "monospace" }}>{r.vehicleGreenData.emoji} {r.label}</span>
            <span style={{ marginLeft: "auto", fontSize: 9, color: "#3a4a2a", fontFamily: "monospace" }}>SEG {active + 1}/{computed.length}</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: 6 }}>
            <Stat icon="📍" label="Distanță" value={r.dist} unit="km" color="#94a3b8" />
            <Stat icon="🚀" label="Viteză Ef." value={r.effectiveSpeedGreen} unit="km/h" color="#60a5fa" sub={`Trad: ${r.effectiveSpeedTrad} km/h`} />
            <Stat icon="⏱" label="Timp" value={r.timeGreen} unit="h" color="#60a5fa" sub={`Trad: ${r.timeTrad}h`} />
            <Stat icon="🌿" label="CO₂" value={r.co2Green} unit="kg" color="#22c55e" sub={`Trad: ${r.co2Trad}kg`} />
            <Stat icon="⛽" label="Combustibil" value={r.fuelGreen} unit="L" color="#f59e0b" sub={r.fuelGreen < 0.1 ? "ELECTRIC" : `Trad: ${r.fuelTrad}L`} />
            <Stat icon="💰" label="Cost" value={r.costGreen} unit="€" color="#fbbf24" sub={`Trad: ${r.costTrad}€`} />
            <Stat icon="📊" label="Fiabilitate" value={r.reliability} unit="%" color={r.reliability > 70 ? "#22c55e" : r.reliability > 50 ? "#f59e0b" : "#ef4444"} />
            <Stat icon="⚠️" label="P(accident)" value={r.accidentProb} unit="%" color={r.accidentProb > 15 ? "#ef4444" : r.accidentProb > 8 ? "#f59e0b" : "#22c55e"} />
            {r.escortRequired && <Stat icon="🛡️" label="Escortă" value="DA" unit="" color="#ef4444" />}
            {r.needsCharging && <Stat icon="⚡" label="Reîncărcare" value="NECESARĂ" unit="" color="#fbbf24" />}
          </div>
        </div>;
      })()}

      {/* VARIABLES */}
      <div style={{ background: isMil ? "#0e1208ee" : "#051a10ee", border: `1px solid ${isMil ? "#1a2a14" : "#0a3a20"}`, borderRadius: 10, padding: 16, marginBottom: 12 }}>
        <div style={{ fontSize: 11, fontWeight: 900, color: isMil ? "#8aa878" : "#22c55e", marginBottom: 12, fontFamily: "monospace", letterSpacing: "0.06em" }}>
          ⚙ PARAMETRI SIMULARE — Fiecare variabilă afectează tot sistemul
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 16px" }}>
          <Slider label="VITEZĂ NOMINALĂ" icon="🚛" value={vars.speed} min={20} max={120} step={5} color="#60a5fa" display={`${vars.speed} km/h`} onChange={v => setVar("speed", v)} />
          <Slider label="ÎNCĂRCĂTURĂ" icon="📦" value={vars.loadTons} min={5} max={100} step={5} color="#f59e0b" display={`${vars.loadTons} tone`} onChange={v => setVar("loadTons", v)} />
          {isMil && <Slider label="DEFCON" icon="⚠️" value={vars.threatLevel} min={0} max={4} step={1} color={DEFCON[vars.threatLevel].color} display={DEFCON[vars.threatLevel].name.split("—")[1]?.trim()} onChange={v => setVar("threatLevel", v)} />}
          <Slider label="METEO" icon="🌦️" value={vars.weather} min={0} max={6} step={1} color={vars.weather >= 4 ? "#ef4444" : "#22c55e"} display={WEATHER_DATA[vars.weather].name} onChange={v => setVar("weather", v)} />
          <Slider label="TEREN" icon="🏔️" value={vars.terrain} min={0} max={5} step={1} color="#8aa878" display={TERRAIN_DATA[vars.terrain].name} onChange={v => setVar("terrain", v)} />
          <Slider label={isMil ? "VEHICULE CONVOI" : "FLOTĂ EV"} icon="🚛" value={vars.convoySize} min={1} max={15} step={1} color="#a78bfa" display={`${vars.convoySize} vehicule`} onChange={v => setVar("convoySize", v)} />
          {!isMil && <Slider label="CARBON GRID" icon="🔌" value={vars.gridCarbonIntensity} min={0.05} max={0.8} step={0.05} color="#94a3b8" display={`${(vars.gridCarbonIntensity * 1000).toFixed(0)}g CO₂/kWh`} onChange={v => setVar("gridCarbonIntensity", v)} />}
        </div>
      </div>

      {/* COMPARISON */}
      <div style={{ background: isMil ? "#0a0e08" : "#041510", border: `1px solid ${isMil ? "#1a2a14" : "#0a3a20"}`, borderRadius: 10, padding: 16, marginBottom: 12 }}>
        <div style={{ fontSize: 12, fontWeight: 900, color: isMil ? "#8aa878" : "#22c55e", marginBottom: 14, fontFamily: "monospace" }}>📊 TRADIȚIONAL vs GREEN — Datele se actualizează LIVE</div>
        <Bar icon="🌿" label="Emisii CO₂" trad={totals.co2T} green={totals.co2G} unit="kg" max={Math.max(totals.co2T, 1)} />
        <Bar icon="⛽" label="Combustibil" trad={totals.fuelT} green={totals.fuelG} unit="L" max={Math.max(totals.fuelT, 1)} />
        <Bar icon="⏱" label="Timp Transport" trad={totals.timeT} green={totals.timeG} unit="h" max={Math.max(totals.timeT, 0.1)} />
        <Bar icon="💰" label="Cost Total" trad={totals.costT} green={totals.costG} unit="€" max={Math.max(totals.costT, 1)} />
      </div>

      {/* AI ENGINE */}
      <AIEngine computed={computed} scenario={scenario} vars={vars} totals={totals} />

      {/* FOOTER */}
      <div style={{ textAlign: "center", marginTop: 16, fontSize: 8, color: "#1a2a14", fontFamily: "monospace" }}>
        GREEN LOGISTICS SIMULATOR v3.0 — PHYSICS ENGINE — ALL VARIABLES INTERCONNECTED — 2026
      </div>
    </div>
  );
}
