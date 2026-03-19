import { useState, useEffect, useCallback, useRef, useMemo } from "react";

/* ═══════════════════════════════════════════
   MILITARY CAMO SVG PATTERN
   ═══════════════════════════════════════════ */
const CamoPattern = () => (
  <svg width="0" height="0" style={{ position: "absolute" }}>
    <defs>
      <pattern id="camo" patternUnits="userSpaceOnUse" width="200" height="200">
        <rect width="200" height="200" fill="#1a1f14" />
        <ellipse cx="30" cy="40" rx="45" ry="30" fill="#2a3320" transform="rotate(15 30 40)" />
        <ellipse cx="120" cy="30" rx="50" ry="25" fill="#1f2818" transform="rotate(-20 120 30)" />
        <ellipse cx="80" cy="100" rx="40" ry="35" fill="#2d3924" transform="rotate(30 80 100)" />
        <ellipse cx="160" cy="120" rx="35" ry="28" fill="#222b1a" transform="rotate(-10 160 120)" />
        <ellipse cx="40" cy="160" rx="45" ry="20" fill="#2a3320" transform="rotate(25 40 160)" />
        <ellipse cx="140" cy="170" rx="30" ry="25" fill="#1f2818" transform="rotate(-30 140 170)" />
        <ellipse cx="100" cy="50" rx="20" ry="15" fill="#0f1509" />
        <ellipse cx="170" cy="80" rx="18" ry="22" fill="#0f1509" />
        <ellipse cx="20" cy="100" rx="15" ry="20" fill="#161d10" />
      </pattern>
      <pattern id="grid-military" patternUnits="userSpaceOnUse" width="40" height="40">
        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#3a4a2a" strokeWidth="0.5" opacity="0.3" />
      </pattern>
      <pattern id="solar" patternUnits="userSpaceOnUse" width="60" height="60">
        <rect width="60" height="60" fill="#0a1a12" />
        <rect x="2" y="2" width="26" height="26" rx="2" fill="#0d2818" stroke="#1a4a2e" strokeWidth="0.5" />
        <rect x="32" y="2" width="26" height="26" rx="2" fill="#0d2818" stroke="#1a4a2e" strokeWidth="0.5" />
        <rect x="2" y="32" width="26" height="26" rx="2" fill="#0d2818" stroke="#1a4a2e" strokeWidth="0.5" />
        <rect x="32" y="32" width="26" height="26" rx="2" fill="#0d2818" stroke="#1a4a2e" strokeWidth="0.5" />
        <line x1="15" y1="2" x2="15" y2="28" stroke="#1a4a2e" strokeWidth="0.3" />
        <line x1="2" y1="15" x2="28" y2="15" stroke="#1a4a2e" strokeWidth="0.3" />
        <line x1="45" y1="2" x2="45" y2="28" stroke="#1a4a2e" strokeWidth="0.3" />
        <line x1="32" y1="15" x2="58" y2="15" stroke="#1a4a2e" strokeWidth="0.3" />
        <line x1="15" y1="32" x2="15" y2="58" stroke="#1a4a2e" strokeWidth="0.3" />
        <line x1="2" y1="45" x2="28" y2="45" stroke="#1a4a2e" strokeWidth="0.3" />
        <line x1="45" y1="32" x2="45" y2="58" stroke="#1a4a2e" strokeWidth="0.3" />
        <line x1="32" y1="45" x2="58" y2="45" stroke="#1a4a2e" strokeWidth="0.3" />
      </pattern>
      <filter id="glow-green">
        <feGaussianBlur stdDeviation="3" result="blur" />
        <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
      <filter id="glow-red">
        <feGaussianBlur stdDeviation="4" result="blur" />
        <feFlood floodColor="#ff0000" floodOpacity="0.3" />
        <feComposite in2="blur" operator="in" />
        <feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
      <filter id="glow-amber">
        <feGaussianBlur stdDeviation="3" result="blur" />
        <feFlood floodColor="#f59e0b" floodOpacity="0.4" />
        <feComposite in2="blur" operator="in" />
        <feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </defs>
  </svg>
);

/* ═══════════════════════════════════════════
   DATA MODELS
   ═══════════════════════════════════════════ */
const THREAT_LEVELS = ["DEFCON 5 - Pace", "DEFCON 4 - Alertă Crescută", "DEFCON 3 - Forțe Pregătite", "DEFCON 2 - Pas de Război", "DEFCON 1 - Război Iminent"];
const WEATHER_CONDITIONS = ["Senin", "Înnorat", "Ploaie ușoară", "Ploaie torențială", "Ninsoare", "Furtună", "Ceață densă"];
const TERRAIN_TYPES = ["Câmpie", "Deal/Colină", "Munte", "Pădure densă", "Urban", "Deșert"];

const MILITARY_NODES = [
  { id: "hq", label: "Comandament Central", x: 60, y: 340, icon: "⭐", type: "hq", personnel: 250, status: "operational" },
  { id: "depot", label: "Depozit Strategic", x: 60, y: 180, icon: "🏭", type: "origin", capacity: 5000, fuel_reserve: 12000, status: "operational" },
  { id: "train", label: "Nod Feroviar", x: 220, y: 120, icon: "🚆", type: "rail", throughput: 800, status: "operational" },
  { id: "airfield", label: "Aerodrom Militar", x: 220, y: 310, icon: "✈️", type: "air", aircraft: 4, status: "standby" },
  { id: "logbase", label: "Baza Logistică Avansată", x: 420, y: 200, icon: "📦", type: "base", capacity: 2000, personnel: 120, status: "operational" },
  { id: "mobile", label: "Depozit Mobil Container", x: 600, y: 140, icon: "🏗️", type: "mobile", containers: 12, mobility: "high", status: "operational" },
  { id: "fob1", label: "FOB Alpha", x: 720, y: 80, icon: "🔺", type: "fob", personnel: 45, threat: "medium", status: "alert" },
  { id: "fob2", label: "FOB Bravo", x: 750, y: 250, icon: "🔺", type: "fob", personnel: 60, threat: "high", status: "engaged" },
  { id: "forward", label: "Punct Comandă Dislocabil", x: 850, y: 170, icon: "⚔️", type: "destination", personnel: 30, threat: "critical", status: "combat" },
];

const MILITARY_ROUTES = [
  { from: "depot", to: "train", mode: "rail", distance: 320, co2Traditional: 45, co2Green: 12, fuel: 0, fuelGreen: 0, time: 4.5, reliability: 95, label: "Feroviar Principal", capacity: 800, risk: "low" },
  { from: "depot", to: "airfield", mode: "road", distance: 15, co2Traditional: 5, co2Green: 3, fuel: 6, fuelGreen: 3, time: 0.3, reliability: 99, label: "Acces Aerodrom", capacity: 200, risk: "minimal" },
  { from: "train", to: "logbase", mode: "truck_hybrid", distance: 85, co2Traditional: 28, co2Green: 14, fuel: 32, fuelGreen: 18, time: 1.5, reliability: 88, label: "Camion Hibrid Euro 6", capacity: 120, risk: "medium" },
  { from: "airfield", to: "logbase", mode: "air", distance: 180, co2Traditional: 90, co2Green: 70, fuel: 120, fuelGreen: 90, time: 0.5, reliability: 92, label: "Transport Aerian C-130", capacity: 50, risk: "low" },
  { from: "logbase", to: "mobile", mode: "truck_hybrid", distance: 60, co2Traditional: 22, co2Green: 10, fuel: 25, fuelGreen: 12, time: 1.2, reliability: 82, label: "Convoi Protejat", capacity: 80, risk: "medium" },
  { from: "mobile", to: "fob1", mode: "truck_tactical", distance: 35, co2Traditional: 15, co2Green: 8, fuel: 18, fuelGreen: 10, time: 0.8, reliability: 70, label: "Distribuție Tactică", capacity: 30, risk: "high" },
  { from: "mobile", to: "fob2", mode: "truck_tactical", distance: 50, co2Traditional: 20, co2Green: 11, fuel: 22, fuelGreen: 13, time: 1.0, reliability: 65, label: "Convoi Zona Roșie", capacity: 30, risk: "critical" },
  { from: "fob1", to: "forward", mode: "light_vehicle", distance: 25, co2Traditional: 10, co2Green: 5, fuel: 12, fuelGreen: 6, time: 0.5, reliability: 60, label: "Vehicul Ușor Blindat", capacity: 10, risk: "critical" },
  { from: "fob2", to: "forward", mode: "light_vehicle", distance: 30, co2Traditional: 12, co2Green: 6, fuel: 14, fuelGreen: 7, time: 0.6, reliability: 55, label: "Vehicul Ușor Zona Fierbinte", capacity: 10, risk: "critical" },
];

const MILITARY_THREATS = [
  { x: 680, y: 60, radius: 50, type: "artillery", label: "Artilerie Inamică" },
  { x: 790, y: 300, radius: 60, type: "mines", label: "Câmp Minat" },
  { x: 880, y: 120, radius: 45, type: "aa", label: "Apărare Antiaeriană" },
  { x: 750, y: 170, radius: 40, type: "sniper", label: "Zonă Lunetiști" },
];

const CIVILIAN_NODES = [
  { id: "factory", label: "Fabrică Producție", x: 60, y: 240, icon: "🏭", type: "origin", production: 2000, solar_kw: 500, emissions: "ISO 14001" },
  { id: "solar_hub", label: "Hub Solar Încărcare", x: 200, y: 120, icon: "☀️", type: "solar", capacity_kw: 1200, panels: 480, efficiency: 94 },
  { id: "electruck_dep", label: "Depou Camioane Electrice", x: 200, y: 350, icon: "🔋", type: "ev_depot", vehicles: 24, charging_slots: 12, avg_range: 350 },
  { id: "warehouse", label: "Centru Logistic Smart", x: 420, y: 220, icon: "🏬", type: "warehouse", area_sqm: 15000, automation: 85, solar_roof: true },
  { id: "sort_center", label: "Centru Sortare AI", x: 580, y: 130, icon: "🤖", type: "sorting", throughput: 5000, ai_accuracy: 98.5 },
  { id: "locker_zone1", label: "Lockere Zona Nord", x: 720, y: 80, icon: "📮", type: "locker", units: 200, utilization: 72 },
  { id: "locker_zone2", label: "Lockere Zona Sud", x: 720, y: 280, icon: "📮", type: "locker", units: 150, utilization: 68 },
  { id: "retailer_big", label: "Retailer Mare", x: 800, y: 180, icon: "🏪", type: "retailer", daily_orders: 800 },
  { id: "micro_depot", label: "Micro-Depozit Urban", x: 620, y: 320, icon: "📦", type: "micro", capacity: 500, ev_cargo_bikes: 8 },
];

const CIVILIAN_ROUTES = [
  { from: "factory", to: "solar_hub", mode: "ev_truck", distance: 8, co2Traditional: 4, co2Green: 0, fuel: 5, fuelGreen: 0, time: 0.2, reliability: 99, label: "Transfer Solar Hub", capacity: 500, cost_per_km: 0.8 },
  { from: "factory", to: "electruck_dep", mode: "ev_truck", distance: 5, co2Traditional: 3, co2Green: 0, fuel: 4, fuelGreen: 0, time: 0.15, reliability: 99, label: "Încărcare Flotă EV", capacity: 400, cost_per_km: 0.8 },
  { from: "solar_hub", to: "warehouse", mode: "ev_truck", distance: 120, co2Traditional: 35, co2Green: 0, fuel: 40, fuelGreen: 0, time: 1.8, reliability: 96, label: "Transport Electric Solar", capacity: 300, cost_per_km: 0.6 },
  { from: "electruck_dep", to: "warehouse", mode: "ev_truck", distance: 115, co2Traditional: 33, co2Green: 0, fuel: 38, fuelGreen: 0, time: 1.7, reliability: 96, label: "Camion EV Direct", capacity: 300, cost_per_km: 0.6 },
  { from: "warehouse", to: "sort_center", mode: "ev_van", distance: 30, co2Traditional: 10, co2Green: 0, fuel: 12, fuelGreen: 0, time: 0.5, reliability: 98, label: "Van Electric Sortare", capacity: 200, cost_per_km: 0.4 },
  { from: "sort_center", to: "locker_zone1", mode: "ev_van", distance: 40, co2Traditional: 12, co2Green: 0, fuel: 14, fuelGreen: 0, time: 0.7, reliability: 97, label: "Livrare Lockere Nord", capacity: 100, cost_per_km: 0.4 },
  { from: "sort_center", to: "locker_zone2", mode: "ev_van", distance: 45, co2Traditional: 14, co2Green: 0, fuel: 16, fuelGreen: 0, time: 0.8, reliability: 97, label: "Livrare Lockere Sud", capacity: 100, cost_per_km: 0.4 },
  { from: "sort_center", to: "retailer_big", mode: "ev_truck", distance: 55, co2Traditional: 18, co2Green: 0, fuel: 20, fuelGreen: 0, time: 0.9, reliability: 95, label: "Camion EV Retailer", capacity: 250, cost_per_km: 0.6 },
  { from: "warehouse", to: "micro_depot", mode: "ev_van", distance: 35, co2Traditional: 11, co2Green: 0, fuel: 13, fuelGreen: 0, time: 0.6, reliability: 98, label: "Van EV Micro-Depozit", capacity: 150, cost_per_km: 0.4 },
  { from: "micro_depot", to: "locker_zone2", mode: "cargo_bike", distance: 8, co2Traditional: 3, co2Green: 0, fuel: 4, fuelGreen: 0, time: 0.3, reliability: 99, label: "Cargo Bike Electric", capacity: 20, cost_per_km: 0.1 },
];

const modeColors = {
  rail: "#4ade80", truck_hybrid: "#f59e0b", truck_tactical: "#ef4444", light_vehicle: "#f87171",
  air: "#60a5fa", road: "#94a3b8", ev_truck: "#22d3ee", ev_van: "#a78bfa", cargo_bike: "#34d399",
  heli: "#ef4444",
};

const riskColors = { minimal: "#22c55e", low: "#4ade80", medium: "#f59e0b", high: "#f97316", critical: "#ef4444" };
const statusColors = { operational: "#22c55e", standby: "#60a5fa", alert: "#f59e0b", engaged: "#f97316", combat: "#ef4444" };

/* ═══════════════════════════════════════════
   UTILITY FUNCTIONS
   ═══════════════════════════════════════════ */
function bezierMid(x1, y1, x2, y2, offset = -30) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  return { cx: mx + (-dy / len) * offset, cy: my + (dx / len) * offset };
}

function formatNum(n) { return n >= 1000 ? (n / 1000).toFixed(1) + "k" : n.toString(); }

/* ═══════════════════════════════════════════
   COMPONENTS
   ═══════════════════════════════════════════ */
function MilitaryMap({ nodes, routes, threats, activeRoute, onRouteClick, heliActive, threatLevel, weather }) {
  const svgW = 940, svgH = 420;
  const showThreats = threatLevel >= 2;

  return (
    <svg viewBox={`0 0 ${svgW} ${svgH}`} style={{ width: "100%", maxHeight: 400 }}>
      <rect width={svgW} height={svgH} fill="url(#camo)" />
      <rect width={svgW} height={svgH} fill="url(#grid-military)" />
      <rect width={svgW} height={svgH} fill="rgba(0,0,0,0.3)" />

      {/* Coordinate markers */}
      {[0,100,200,300,400,500,600,700,800,900].map(x => (
        <text key={`cx${x}`} x={x} y={svgH - 4} fill="#3a4a2a" fontSize="7" fontFamily="monospace">{x}</text>
      ))}
      {[0,100,200,300,400].map(y => (
        <text key={`cy${y}`} x={4} y={y} fill="#3a4a2a" fontSize="7" fontFamily="monospace">{y}</text>
      ))}

      {/* Threat zones */}
      {showThreats && threats.map((t, i) => (
        <g key={`threat-${i}`}>
          <circle cx={t.x} cy={t.y} r={t.radius} fill="#ff000010" stroke="#ff0000" strokeWidth={1.5} strokeDasharray="6 3" filter="url(#glow-red)">
            <animate attributeName="r" values={`${t.radius - 3};${t.radius + 3};${t.radius - 3}`} dur="2s" repeatCount="indefinite" />
          </circle>
          <text x={t.x} y={t.y - t.radius - 6} textAnchor="middle" fill="#ff4444" fontSize="8" fontWeight="700" fontFamily="monospace">⚠ {t.label}</text>
          <text x={t.x} y={t.y} textAnchor="middle" fill="#ff4444" fontSize="14">
            {t.type === "artillery" ? "💥" : t.type === "mines" ? "💣" : t.type === "aa" ? "🚀" : "🎯"}
          </text>
        </g>
      ))}

      {/* Routes */}
      {routes.map((r, i) => {
        const fn = nodes.find(n => n.id === r.from), tn = nodes.find(n => n.id === r.to);
        if (!fn || !tn) return null;
        const { cx, cy } = bezierMid(fn.x, fn.y, tn.x, tn.y);
        const isActive = activeRoute === i;
        const color = modeColors[r.mode] || "#64748b";
        const riskC = riskColors[r.risk] || "#94a3b8";
        return (
          <g key={i} onClick={() => onRouteClick(i)} style={{ cursor: "pointer" }}>
            <path d={`M ${fn.x} ${fn.y} Q ${cx} ${cy} ${tn.x} ${tn.y}`} fill="none"
              stroke={isActive ? color : "#3a4a2a"} strokeWidth={isActive ? 4 : 1.5}
              strokeDasharray={isActive ? (r.risk === "critical" ? "8 4" : "none") : "4 4"}
              filter={isActive ? "url(#glow-green)" : "none"} opacity={isActive ? 1 : 0.4} />
            {isActive && (
              <g>
                <rect x={cx - 60} y={cy - 24} width={120} height={34} rx={4} fill="#0a0f08" fillOpacity={0.9} stroke={color} strokeWidth={0.5} />
                <text x={cx} y={cy - 10} textAnchor="middle" fill={color} fontSize="9" fontWeight="800" fontFamily="monospace">{r.label}</text>
                <text x={cx} y={cy + 2} textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">{r.distance}km | {r.time}h | Risc: </text>
                <text x={cx + 38} y={cy + 2} textAnchor="start" fill={riskC} fontSize="8" fontWeight="700" fontFamily="monospace">{r.risk.toUpperCase()}</text>
              </g>
            )}
          </g>
        );
      })}

      {/* Heli route */}
      {heliActive && (() => {
        const dep = nodes.find(n => n.id === "airfield"), fwd = nodes.find(n => n.id === "forward");
        if (!dep || !fwd) return null;
        const { cx, cy } = bezierMid(dep.x, dep.y, fwd.x, fwd.y, 60);
        return (
          <g>
            <path d={`M ${dep.x} ${dep.y} Q ${cx} ${cy} ${fwd.x} ${fwd.y}`} fill="none" stroke="#ef4444" strokeWidth={3} strokeDasharray="8 4" filter="url(#glow-red)">
              <animate attributeName="strokeDashoffset" values="24;0" dur="1s" repeatCount="indefinite" />
            </path>
            <text x={cx} y={cy - 12} textAnchor="middle" fill="#ef4444" fontSize="10" fontWeight="800" fontFamily="monospace">🚁 MEDEVAC / RESUPPLY</text>
          </g>
        );
      })()}

      {/* Nodes */}
      {nodes.map((n) => {
        const sc = statusColors[n.status] || "#64748b";
        return (
          <g key={n.id}>
            <circle cx={n.x} cy={n.y} r={24} fill="#0a0f08" fillOpacity={0.85} stroke={sc} strokeWidth={2} />
            {n.status === "combat" && <circle cx={n.x} cy={n.y} r={28} fill="none" stroke="#ef4444" strokeWidth={1} opacity={0.5}>
              <animate attributeName="r" values="28;34;28" dur="1.5s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.5;0.1;0.5" dur="1.5s" repeatCount="indefinite" />
            </circle>}
            <text x={n.x} y={n.y + 5} textAnchor="middle" fontSize="18">{n.icon}</text>
            <rect x={n.x - 40} y={n.y + 28} width={80} height={14} rx={2} fill="#0a0f08" fillOpacity={0.8} />
            <text x={n.x} y={n.y + 38} textAnchor="middle" fill="#8aa878" fontSize="7.5" fontWeight="700" fontFamily="monospace">{n.label}</text>
            <circle cx={n.x + 20} cy={n.y - 18} r={4} fill={sc} />
          </g>
        );
      })}

      {/* Weather overlay */}
      {weather >= 3 && <rect width={svgW} height={svgH} fill="#ffffff" opacity={0.03} />}

      {/* Top info bar */}
      <rect x={0} y={0} width={svgW} height={22} fill="#0a0f08" fillOpacity={0.9} />
      <text x={10} y={15} fill="#4ade80" fontSize="9" fontWeight="700" fontFamily="monospace">
        TACTICAL LOGISTICS OVERLAY | {THREAT_LEVELS[threatLevel]} | METEO: {WEATHER_CONDITIONS[weather]}
      </text>
      <text x={svgW - 10} y={15} textAnchor="end" fill="#3a4a2a" fontSize="9" fontFamily="monospace">
        {new Date().toLocaleTimeString()} ZULU
      </text>
    </svg>
  );
}

function CivilianMap({ nodes, routes, activeRoute, onRouteClick }) {
  const svgW = 940, svgH = 420;
  return (
    <svg viewBox={`0 0 ${svgW} ${svgH}`} style={{ width: "100%", maxHeight: 400 }}>
      <rect width={svgW} height={svgH} fill="url(#solar)" />
      <rect width={svgW} height={svgH} fill="rgba(5,20,12,0.4)" />

      {/* Decorative sun rays */}
      {[0, 30, 60, 90, 120, 150].map(deg => (
        <line key={deg} x1={svgW - 60} y1={40} x2={svgW - 60 + Math.cos(deg * Math.PI / 180) * 300} y2={40 + Math.sin(deg * Math.PI / 180) * 300}
          stroke="#22c55e" strokeWidth={0.3} opacity={0.15} />
      ))}
      <circle cx={svgW - 60} cy={40} r={20} fill="#fbbf24" opacity={0.15} />
      <circle cx={svgW - 60} cy={40} r={12} fill="#fbbf24" opacity={0.25} />

      {/* Routes */}
      {routes.map((r, i) => {
        const fn = nodes.find(n => n.id === r.from), tn = nodes.find(n => n.id === r.to);
        if (!fn || !tn) return null;
        const { cx, cy } = bezierMid(fn.x, fn.y, tn.x, tn.y);
        const isActive = activeRoute === i;
        const color = modeColors[r.mode] || "#22d3ee";
        return (
          <g key={i} onClick={() => onRouteClick(i)} style={{ cursor: "pointer" }}>
            <path d={`M ${fn.x} ${fn.y} Q ${cx} ${cy} ${tn.x} ${tn.y}`} fill="none"
              stroke={isActive ? color : "#1a4a2e"} strokeWidth={isActive ? 3.5 : 1.5}
              strokeDasharray={isActive ? "none" : "6 4"} filter={isActive ? "url(#glow-green)" : "none"} opacity={isActive ? 1 : 0.35} />
            {isActive && (
              <g>
                <rect x={cx - 55} y={cy - 22} width={110} height={30} rx={6} fill="#0a1a12" fillOpacity={0.9} stroke={color} strokeWidth={0.5} />
                <text x={cx} y={cy - 8} textAnchor="middle" fill={color} fontSize="9" fontWeight="700" fontFamily="monospace">{r.label}</text>
                <text x={cx} y={cy + 3} textAnchor="middle" fill="#6ee7b7" fontSize="8" fontFamily="monospace">{r.distance}km | CO₂: 0g | ⚡{r.cost_per_km}€/km</text>
              </g>
            )}
          </g>
        );
      })}

      {/* Nodes */}
      {nodes.map((n) => (
        <g key={n.id}>
          <circle cx={n.x} cy={n.y} r={22} fill="#0a1a12" fillOpacity={0.85} stroke="#22c55e" strokeWidth={1.5} />
          {n.solar_roof && <circle cx={n.x} cy={n.y} r={26} fill="none" stroke="#fbbf24" strokeWidth={1} opacity={0.4} strokeDasharray="3 3">
            <animate attributeName="strokeDashoffset" values="12;0" dur="3s" repeatCount="indefinite" />
          </circle>}
          <text x={n.x} y={n.y + 5} textAnchor="middle" fontSize="16">{n.icon}</text>
          <rect x={n.x - 38} y={n.y + 26} width={76} height={13} rx={3} fill="#0a1a12" fillOpacity={0.85} />
          <text x={n.x} y={n.y + 35} textAnchor="middle" fill="#6ee7b7" fontSize="7" fontWeight="600" fontFamily="monospace">{n.label}</text>
        </g>
      ))}

      {/* Top bar */}
      <rect x={0} y={0} width={svgW} height={22} fill="#0a1a12" fillOpacity={0.9} />
      <text x={10} y={15} fill="#22c55e" fontSize="9" fontWeight="700" fontFamily="monospace">
        ☀️ GREEN LOGISTICS NETWORK | 100% ELECTRIC | ZERO EMISII DIRECTE
      </text>
      <text x={svgW - 10} y={15} textAnchor="end" fill="#1a4a2e" fontSize="9" fontFamily="monospace">LIVE TRACKING</text>
    </svg>
  );
}

function StatCard({ label, value, unit, color, sub, icon }) {
  return (
    <div style={{ background: "rgba(10,15,20,0.6)", border: `1px solid ${color}25`, borderRadius: 10, padding: "12px 14px", flex: 1, minWidth: 130, backdropFilter: "blur(8px)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
        {icon && <span style={{ fontSize: 14 }}>{icon}</span>}
        <span style={{ fontSize: 9, color: "#7a8a7a", letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "monospace" }}>{label}</span>
      </div>
      <div style={{ fontSize: 26, fontWeight: 900, color, lineHeight: 1, fontFamily: "monospace" }}>{value}<span style={{ fontSize: 12, fontWeight: 500, marginLeft: 3 }}>{unit}</span></div>
      {sub && <div style={{ fontSize: 9, color: "#5a6a5a", marginTop: 3, fontFamily: "monospace" }}>{sub}</div>}
    </div>
  );
}

function ComparisonBar({ label, traditional, green, unit, maxVal, icon }) {
  const tPct = Math.min((traditional / maxVal) * 100, 100);
  const gPct = Math.min((green / maxVal) * 100, 100);
  const saving = traditional > 0 ? Math.round(((traditional - green) / traditional) * 100) : 100;
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
        <span style={{ fontSize: 11, color: "#b0c4a8", fontWeight: 700, fontFamily: "monospace" }}>{icon} {label}</span>
        <span style={{ fontSize: 12, fontWeight: 900, color: saving >= 50 ? "#22c55e" : "#f59e0b", fontFamily: "monospace" }}>-{saving}%</span>
      </div>
      <div style={{ position: "relative", height: 28, background: "#0a0f08", borderRadius: 6, overflow: "hidden", border: "1px solid #1a2a1a" }}>
        <div style={{ position: "absolute", top: 0, left: 0, height: "50%", width: `${tPct}%`, background: "linear-gradient(90deg, #991b1b, #dc2626)", transition: "width 0.8s ease" }} />
        <div style={{ position: "absolute", bottom: 0, left: 0, height: "50%", width: `${gPct}%`, background: "linear-gradient(90deg, #166534, #22c55e)", transition: "width 0.8s ease" }} />
        <div style={{ position: "absolute", right: 8, top: 1, fontSize: 8, color: "#f87171", fontFamily: "monospace" }}>{traditional} {unit}</div>
        <div style={{ position: "absolute", right: 8, bottom: 1, fontSize: 8, color: "#4ade80", fontFamily: "monospace" }}>{green} {unit}</div>
      </div>
    </div>
  );
}

function NodeInspector({ node, scenario }) {
  if (!node) return null;
  const isMil = scenario === "military";
  const entries = Object.entries(node).filter(([k]) => !["id", "x", "y", "icon", "type", "label"].includes(k));
  return (
    <div style={{ background: isMil ? "#0a0f08ee" : "#0a1a12ee", border: `1px solid ${isMil ? "#3a4a2a" : "#1a4a2e"}`, borderRadius: 10, padding: 14, marginTop: 12 }}>
      <div style={{ fontSize: 13, fontWeight: 900, color: isMil ? "#8aa878" : "#6ee7b7", marginBottom: 10, fontFamily: "monospace" }}>
        {node.icon} {node.label} — INTEL
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {entries.map(([k, v]) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "4px 8px", background: isMil ? "#0f150a" : "#051a10", borderRadius: 4, border: `1px solid ${isMil ? "#1a2a1a" : "#0a2a1a"}` }}>
            <span style={{ fontSize: 9, color: "#5a7a5a", fontFamily: "monospace", textTransform: "uppercase" }}>{k.replace(/_/g, " ")}</span>
            <span style={{ fontSize: 10, color: k === "status" ? (statusColors[v] || "#94a3b8") : k === "threat" ? (riskColors[v] || "#94a3b8") : isMil ? "#b0c4a8" : "#6ee7b7", fontWeight: 700, fontFamily: "monospace" }}>{String(v)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AIPanel({ routes, scenario, variables }) {
  const [optimizing, setOptimizing] = useState(false);
  const [result, setResult] = useState(null);
  const [phase, setPhase] = useState("");

  const runOptimization = () => {
    setOptimizing(true); setResult(null);
    const phases = ["Analiză topografică...", "Calcul rute alternative...", "Evaluare riscuri...", "Optimizare multi-obiectiv...", "Generare raport..."];
    let i = 0;
    const iv = setInterval(() => { setPhase(phases[i] || ""); i++; if (i > phases.length) clearInterval(iv); }, 500);

    setTimeout(() => {
      clearInterval(iv);
      const totalDist = routes.reduce((s, r) => s + r.distance, 0);
      const totalCO2T = routes.reduce((s, r) => s + r.co2Traditional, 0) * variables.loadMultiplier;
      const totalCO2G = routes.reduce((s, r) => s + r.co2Green, 0) * variables.loadMultiplier;
      const totalFuelT = routes.reduce((s, r) => s + r.fuel, 0) * variables.loadMultiplier;
      const totalFuelG = routes.reduce((s, r) => s + r.fuelGreen, 0) * variables.loadMultiplier;
      const weatherPenalty = 1 + variables.weather * 0.05;
      const threatPenalty = 1 + variables.threatLevel * 0.1;
      const terrainPenalty = 1 + variables.terrain * 0.03;
      const optimFactor = scenario === "military" ? 0.85 / (weatherPenalty * terrainPenalty) : 0.78;
      const riskFactor = scenario === "military" ? threatPenalty : 1;

      setResult({
        optimizedDist: Math.round(totalDist * optimFactor),
        co2Saved: Math.round(totalCO2T - totalCO2G * optimFactor),
        fuelSaved: Math.round(totalFuelT - totalFuelG * optimFactor),
        co2Pct: Math.round(((totalCO2T - totalCO2G * optimFactor) / totalCO2T) * 100),
        timeSaved: (routes.reduce((s, r) => s + r.time, 0) * (1 - optimFactor) / riskFactor).toFixed(1),
        reliabilityAvg: Math.round(routes.reduce((s, r) => s + r.reliability, 0) / routes.length),
        costReduction: scenario === "civilian" ? Math.round(routes.reduce((s, r) => s + (r.cost_per_km || 0) * r.distance, 0) * 0.3) : null,
        tips: scenario === "military" ? [
          `Meteorologie ${WEATHER_CONDITIONS[variables.weather]}: ${variables.weather >= 3 ? "redirecționare convoi pe ruta alternativă" : "condiții favorabile deplasare"}`,
          `Nivel amenințare ${THREAT_LEVELS[variables.threatLevel].split(" - ")[1]}: ${variables.threatLevel >= 3 ? "activare escortă blindată obligatorie" : "proceduri standard"}`,
          `Teren ${TERRAIN_TYPES[variables.terrain]}: ajustare viteză medie și consum`,
          "Consolidare transport feroviar pe distanțe > 200 km — reducere 73% CO₂",
          "Convoaie combinate: reducere curse goale cu 40%",
          variables.threatLevel >= 3 ? "⚠️ RECOMANDARE: Activare transport aerian pentru segmentele critice" : "Camioane hibride Euro 6 pe segmentul tactic",
        ] : [
          "Rute 100% electrice — zero emisii directe pe tot lanțul",
          `Eficiență sortare AI: ${98.5}% — reducere erori livrare`,
          "Cargo bike electric pe last-mile: cost 0.1€/km vs 0.6€/km camion",
          "Panouri solare pe depozit: auto-suficiență energetică 85%",
          "Lockere zonale: reducere 60% din livrări eșuate",
          "Software predictiv: optimizare stocuri în timp real",
        ],
      });
      setOptimizing(false);
    }, 3000);
  };

  const isMil = scenario === "military";
  return (
    <div style={{ background: isMil ? "#0a0f08ee" : "#051a10ee", border: `1px solid ${isMil ? "#3a4a2a" : "#1a4a2e"}`, borderRadius: 12, padding: 20, marginTop: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <span style={{ fontSize: 18 }}>🤖</span>
        <span style={{ fontSize: 14, fontWeight: 900, color: isMil ? "#8aa878" : "#22c55e", letterSpacing: "0.08em", fontFamily: "monospace" }}>
          {isMil ? "TACTICAL AI OPTIMIZER" : "GREEN AI OPTIMIZER"}
        </span>
      </div>
      <p style={{ fontSize: 11, color: "#5a7a5a", marginBottom: 14, lineHeight: 1.5, fontFamily: "monospace" }}>
        {isMil
          ? "Analiză multi-variabilă: teren, meteo, amenințări, capacitate. Generare rute optimizate cu minimizare risc și consum."
          : "Optimizare lanț logistic verde: rute electrice, sortare AI, predictive stocking, minimizare cost și emisii."}
      </p>
      <button onClick={runOptimization} disabled={optimizing} style={{
        background: optimizing ? "#1a2a1a" : isMil ? "linear-gradient(135deg, #2a3a1a, #4a5a3a)" : "linear-gradient(135deg, #0a3a1a, #1a5a3a)",
        color: isMil ? "#b0c4a8" : "#6ee7b7", border: `1px solid ${isMil ? "#4a5a3a" : "#2a5a3a"}`,
        borderRadius: 8, padding: "12px 24px", fontSize: 12, fontWeight: 800, cursor: optimizing ? "wait" : "pointer",
        width: "100%", fontFamily: "monospace", letterSpacing: "0.05em",
      }}>
        {optimizing ? `⏳ ${phase}` : "▶ RULEAZĂ OPTIMIZARE AI"}
      </button>

      {result && (
        <div style={{ marginTop: 16 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
            <StatCard icon="📍" label="Distanță Opt." value={result.optimizedDist} unit="km" color={isMil ? "#8aa878" : "#22c55e"} />
            <StatCard icon="🌿" label="CO₂ Salvat" value={result.co2Saved} unit="kg" color="#22c55e" sub={`-${result.co2Pct}%`} />
            <StatCard icon="⛽" label="Combustibil" value={result.fuelSaved} unit="L" color="#f59e0b" />
            <StatCard icon="⏱️" label="Timp Salvat" value={result.timeSaved} unit="h" color="#60a5fa" />
            <StatCard icon="📊" label="Fiabilitate" value={result.reliabilityAvg} unit="%" color="#a78bfa" />
            {result.costReduction && <StatCard icon="💰" label="Cost Redus" value={result.costReduction} unit="€" color="#fbbf24" />}
          </div>
          <div style={{ background: isMil ? "#0f150a" : "#051a10", borderRadius: 8, padding: 14, border: `1px solid ${isMil ? "#1a2a1a" : "#0a2a1a"}` }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: isMil ? "#8aa878" : "#22c55e", marginBottom: 8, fontFamily: "monospace" }}>📋 RAPORT OPTIMIZARE:</div>
            {result.tips.map((t, i) => (
              <div key={i} style={{ fontSize: 10.5, color: "#8a9a8a", padding: "5px 0", borderBottom: i < result.tips.length - 1 ? `1px solid ${isMil ? "#1a2a1a" : "#0a2a1a"}` : "none", display: "flex", gap: 8, alignItems: "flex-start", fontFamily: "monospace" }}>
                <span style={{ color: "#22c55e", fontWeight: 800 }}>▸</span> {t}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════
   MAIN APP
   ═══════════════════════════════════════════ */
export default function GreenLogisticsSimulator() {
  const [scenario, setScenario] = useState("military");
  const [activeRoute, setActiveRoute] = useState(0);
  const [heliActive, setHeliActive] = useState(false);
  const [selectedNode, setSelectedNode] = useState(null);
  const [variables, setVariables] = useState({
    loadMultiplier: 1, threatLevel: 2, weather: 0, terrain: 0, speed: 100, convoy_size: 3, priority: "standard",
  });
  const [clock, setClock] = useState(new Date());

  useEffect(() => { const t = setInterval(() => setClock(new Date()), 1000); return () => clearInterval(t); }, []);

  const isMil = scenario === "military";
  const nodes = isMil ? MILITARY_NODES : CIVILIAN_NODES;
  const routes = isMil ? MILITARY_ROUTES : CIVILIAN_ROUTES;

  const totals = useMemo(() => {
    const m = variables.loadMultiplier;
    return {
      co2T: Math.round(routes.reduce((s, r) => s + r.co2Traditional, 0) * m),
      co2G: Math.round(routes.reduce((s, r) => s + r.co2Green, 0) * m),
      fuelT: Math.round(routes.reduce((s, r) => s + r.fuel, 0) * m),
      fuelG: Math.round(routes.reduce((s, r) => s + r.fuelGreen, 0) * m),
      dist: routes.reduce((s, r) => s + r.distance, 0),
      time: routes.reduce((s, r) => s + r.time, 0).toFixed(1),
      reliability: Math.round(routes.reduce((s, r) => s + r.reliability, 0) / routes.length),
    };
  }, [routes, variables.loadMultiplier]);

  const bgStyle = isMil
    ? { background: "linear-gradient(180deg, #0a0f08 0%, #0f150a 50%, #0a0d06 100%)" }
    : { background: "linear-gradient(180deg, #051a10 0%, #0a1a12 50%, #051510 100%)" };

  return (
    <div style={{ fontFamily: "'Courier New', 'Fira Code', monospace", color: "#b0c4a8", minHeight: "100vh", padding: "20px 16px", transition: "background 0.6s", ...bgStyle }}>
      <CamoPattern />

      {/* === HEADER === */}
      <div style={{ textAlign: "center", marginBottom: 24, borderBottom: `1px solid ${isMil ? "#2a3a1a" : "#1a3a2a"}`, paddingBottom: 16 }}>
        <div style={{ fontSize: 9, letterSpacing: "0.3em", color: isMil ? "#4a5a3a" : "#2a5a3a", textTransform: "uppercase", marginBottom: 4 }}>
          {isMil ? "█ CLASIFICAT — TACTICAL LOGISTICS COMMAND █" : "☀ SUSTAINABLE LOGISTICS PLATFORM ☀"}
        </div>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: isMil ? "#8aa878" : "#22c55e", margin: "4px 0", letterSpacing: "0.05em" }}>
          {isMil ? "⚔ GREEN LOGISTICS — MOD MILITAR" : "🌿 GREEN LOGISTICS — MOD CIVIL"}
        </h1>
        <div style={{ fontSize: 10, color: isMil ? "#3a4a2a" : "#1a4a2e" }}>
          Apostol A. · Ciofîrdel C. · Giurgică T.M. — Academia Forțelor Terestre "Nicolae Bălcescu", Sibiu
        </div>
        <div style={{ fontSize: 10, color: isMil ? "#2a3a1a" : "#0a3a1a", marginTop: 2 }}>
          {clock.toLocaleTimeString()} | {clock.toLocaleDateString("ro-RO")}
        </div>
      </div>

      {/* === SCENARIO TOGGLE === */}
      <div style={{ display: "flex", gap: 0, maxWidth: 500, marginInline: "auto", marginBottom: 20, borderRadius: 8, overflow: "hidden", border: `2px solid ${isMil ? "#3a4a2a" : "#1a4a2e"}` }}>
        {[
          { key: "military", label: "⚔ OPERAȚIUNI MILITARE", c: "#8aa878" },
          { key: "civilian", label: "☀ LOGISTICĂ CIVILĂ", c: "#22c55e" },
        ].map(s => (
          <button key={s.key}
            onClick={() => { setScenario(s.key); setActiveRoute(0); setHeliActive(false); setSelectedNode(null); }}
            style={{
              flex: 1, padding: "14px 0", fontSize: 11, fontWeight: 900, border: "none", cursor: "pointer",
              background: scenario === s.key ? (s.key === "military" ? "#1a2a14" : "#0a2a18") : "#0a0f08",
              color: scenario === s.key ? s.c : "#3a4a3a", letterSpacing: "0.06em", fontFamily: "monospace",
              borderBottom: scenario === s.key ? `3px solid ${s.c}` : "3px solid transparent", transition: "all 0.3s",
            }}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* === QUICK STATS BAR === */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        <StatCard icon="📍" label="Distanță Totală" value={totals.dist} unit="km" color={isMil ? "#8aa878" : "#22c55e"} />
        <StatCard icon="🌿" label="CO₂ Green" value={totals.co2G} unit="kg" color="#22c55e" sub={`vs ${totals.co2T} kg tradițional`} />
        <StatCard icon="⛽" label="Combustibil" value={totals.fuelG} unit="L" color="#f59e0b" sub={totals.fuelG === 0 ? "100% ELECTRIC" : `vs ${totals.fuelT} L trad.`} />
        <StatCard icon="⏱️" label="Timp Total" value={totals.time} unit="h" color="#60a5fa" />
        <StatCard icon="📊" label="Fiabilitate" value={totals.reliability} unit="%" color="#a78bfa" />
      </div>

      {/* === TACTICAL MAP === */}
      <div style={{ background: isMil ? "#0a0f08" : "#051a10", border: `2px solid ${isMil ? "#2a3a1a" : "#1a3a2a"}`, borderRadius: 12, padding: "0", marginBottom: 16, overflow: "hidden" }}>
        {isMil ? (
          <MilitaryMap nodes={nodes} routes={routes} threats={MILITARY_THREATS} activeRoute={activeRoute}
            onRouteClick={setActiveRoute} heliActive={heliActive} threatLevel={variables.threatLevel} weather={variables.weather} />
        ) : (
          <CivilianMap nodes={nodes} routes={routes} activeRoute={activeRoute} onRouteClick={setActiveRoute} />
        )}
      </div>

      {/* === CONTROLS === */}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
        {/* Heli button for military */}
        {isMil && (
          <button onClick={() => setHeliActive(!heliActive)} style={{
            background: heliActive ? "#3a1a1a" : "#1a2a14", border: `1px solid ${heliActive ? "#ef4444" : "#3a4a2a"}`,
            color: heliActive ? "#f87171" : "#5a7a5a", borderRadius: 8, padding: "10px 18px", fontSize: 11,
            fontWeight: 800, cursor: "pointer", fontFamily: "monospace", letterSpacing: "0.04em",
          }}>
            🚁 {heliActive ? "ANULEAZĂ MEDEVAC" : "SOLICITĂ MEDEVAC / RESUPPLY"}
          </button>
        )}

        {/* Node inspection buttons */}
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
          {nodes.slice(0, 6).map(n => (
            <button key={n.id} onClick={() => setSelectedNode(selectedNode?.id === n.id ? null : n)} style={{
              background: selectedNode?.id === n.id ? (isMil ? "#1a2a14" : "#0a2a18") : "transparent",
              border: `1px solid ${isMil ? "#2a3a1a" : "#1a3a2a"}`, color: isMil ? "#5a7a5a" : "#3a7a5a",
              borderRadius: 6, padding: "6px 10px", fontSize: 10, cursor: "pointer", fontFamily: "monospace",
            }}>
              {n.icon}
            </button>
          ))}
        </div>
      </div>

      {/* === NODE INSPECTOR === */}
      {selectedNode && <NodeInspector node={selectedNode} scenario={scenario} />}

      {/* === ACTIVE ROUTE DETAIL === */}
      {routes[activeRoute] && (
        <div style={{ background: isMil ? "#0a0f08ee" : "#051a10ee", borderRadius: 10, padding: 16, marginBottom: 16, border: `1px solid ${modeColors[routes[activeRoute].mode]}33` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: modeColors[routes[activeRoute].mode], boxShadow: `0 0 10px ${modeColors[routes[activeRoute].mode]}` }} />
            <span style={{ fontSize: 13, fontWeight: 900, color: modeColors[routes[activeRoute].mode], fontFamily: "monospace" }}>
              {routes[activeRoute].label}
            </span>
            <span style={{ fontSize: 10, color: "#3a4a3a", marginLeft: "auto", fontFamily: "monospace" }}>
              SEGMENT {activeRoute + 1}/{routes.length}
            </span>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <StatCard icon="📍" label="Distanță" value={routes[activeRoute].distance} unit="km" color="#94a3b8" />
            <StatCard icon="🌿" label="CO₂ Green" value={Math.round(routes[activeRoute].co2Green * variables.loadMultiplier)} unit="kg" color="#22c55e"
              sub={`vs. ${Math.round(routes[activeRoute].co2Traditional * variables.loadMultiplier)} kg trad.`} />
            <StatCard icon="⏱️" label="Timp" value={routes[activeRoute].time} unit="h" color="#60a5fa" />
            <StatCard icon="📊" label="Fiabilitate" value={routes[activeRoute].reliability} unit="%" color="#a78bfa" />
            <StatCard icon="📦" label="Capacitate" value={routes[activeRoute].capacity} unit="t" color="#fbbf24" />
            {routes[activeRoute].risk && <StatCard icon="⚠️" label="Risc" value={routes[activeRoute].risk.toUpperCase()} unit="" color={riskColors[routes[activeRoute].risk]} />}
          </div>
        </div>
      )}

      {/* === VARIABLES PANEL === */}
      <div style={{
        background: isMil ? "#0f150aee" : "#051a10ee", border: `1px solid ${isMil ? "#2a3a1a" : "#1a3a2a"}`,
        borderRadius: 12, padding: 20, marginBottom: 16,
      }}>
        <div style={{ fontSize: 12, fontWeight: 900, color: isMil ? "#8aa878" : "#22c55e", marginBottom: 14, fontFamily: "monospace", letterSpacing: "0.08em" }}>
          ⚙️ VARIABILE SIMULARE
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          {/* Load */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
              <span style={{ fontSize: 10, color: "#5a7a5a", fontFamily: "monospace" }}>📦 ÎNCĂRCĂTURĂ</span>
              <span style={{ fontSize: 12, fontWeight: 800, color: "#60a5fa", fontFamily: "monospace" }}>{variables.loadMultiplier}x</span>
            </div>
            <input type="range" min="1" max="10" step="0.5" value={variables.loadMultiplier}
              onChange={e => setVariables(v => ({ ...v, loadMultiplier: parseFloat(e.target.value) }))}
              style={{ width: "100%", accentColor: "#60a5fa" }} />
          </div>

          {/* Threat (military only) / solar output */}
          {isMil ? (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontSize: 10, color: "#5a7a5a", fontFamily: "monospace" }}>⚠️ NIVEL AMENINȚARE</span>
                <span style={{ fontSize: 10, fontWeight: 800, color: riskColors[["minimal", "low", "medium", "high", "critical"][variables.threatLevel]], fontFamily: "monospace" }}>
                  {THREAT_LEVELS[variables.threatLevel].split(" - ")[1]}
                </span>
              </div>
              <input type="range" min="0" max="4" step="1" value={variables.threatLevel}
                onChange={e => setVariables(v => ({ ...v, threatLevel: parseInt(e.target.value) }))}
                style={{ width: "100%", accentColor: "#ef4444" }} />
            </div>
          ) : (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontSize: 10, color: "#5a7a5a", fontFamily: "monospace" }}>☀️ PRODUCȚIE SOLARĂ</span>
                <span style={{ fontSize: 12, fontWeight: 800, color: "#fbbf24", fontFamily: "monospace" }}>{80 + variables.loadMultiplier * 4}%</span>
              </div>
              <input type="range" min="1" max="10" step="1" value={variables.loadMultiplier}
                onChange={e => setVariables(v => ({ ...v, loadMultiplier: parseFloat(e.target.value) }))}
                style={{ width: "100%", accentColor: "#fbbf24" }} />
            </div>
          )}

          {/* Weather */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
              <span style={{ fontSize: 10, color: "#5a7a5a", fontFamily: "monospace" }}>🌦️ METEO</span>
              <span style={{ fontSize: 10, fontWeight: 800, color: variables.weather >= 4 ? "#ef4444" : "#8aa878", fontFamily: "monospace" }}>
                {WEATHER_CONDITIONS[variables.weather]}
              </span>
            </div>
            <input type="range" min="0" max="6" step="1" value={variables.weather}
              onChange={e => setVariables(v => ({ ...v, weather: parseInt(e.target.value) }))}
              style={{ width: "100%", accentColor: "#60a5fa" }} />
          </div>

          {/* Terrain */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
              <span style={{ fontSize: 10, color: "#5a7a5a", fontFamily: "monospace" }}>🏔️ TEREN</span>
              <span style={{ fontSize: 10, fontWeight: 800, color: "#8aa878", fontFamily: "monospace" }}>{TERRAIN_TYPES[variables.terrain]}</span>
            </div>
            <input type="range" min="0" max="5" step="1" value={variables.terrain}
              onChange={e => setVariables(v => ({ ...v, terrain: parseInt(e.target.value) }))}
              style={{ width: "100%", accentColor: "#22c55e" }} />
          </div>

          {/* Speed */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
              <span style={{ fontSize: 10, color: "#5a7a5a", fontFamily: "monospace" }}>🚛 VITEZĂ MEDIE</span>
              <span style={{ fontSize: 12, fontWeight: 800, color: "#f59e0b", fontFamily: "monospace" }}>{variables.speed} km/h</span>
            </div>
            <input type="range" min="30" max="120" step="10" value={variables.speed}
              onChange={e => setVariables(v => ({ ...v, speed: parseInt(e.target.value) }))}
              style={{ width: "100%", accentColor: "#f59e0b" }} />
          </div>

          {/* Convoy size */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
              <span style={{ fontSize: 10, color: "#5a7a5a", fontFamily: "monospace" }}>{isMil ? "🚛 VEHICULE CONVOI" : "🚛 VEHICULE FLOTĂ"}</span>
              <span style={{ fontSize: 12, fontWeight: 800, color: "#a78bfa", fontFamily: "monospace" }}>{variables.convoy_size}</span>
            </div>
            <input type="range" min="1" max="12" step="1" value={variables.convoy_size}
              onChange={e => setVariables(v => ({ ...v, convoy_size: parseInt(e.target.value) }))}
              style={{ width: "100%", accentColor: "#a78bfa" }} />
          </div>
        </div>
      </div>

      {/* === COMPARISON CHARTS === */}
      <div style={{ background: isMil ? "#0a0f08" : "#051a10", border: `1px solid ${isMil ? "#2a3a1a" : "#1a3a2a"}`, borderRadius: 12, padding: 20, marginBottom: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 900, color: isMil ? "#8aa878" : "#22c55e", marginBottom: 16, fontFamily: "monospace", letterSpacing: "0.06em" }}>
          📊 ANALIZĂ COMPARATIVĂ — TRADIȚIONAL vs GREEN
        </div>
        <ComparisonBar icon="🌿" label="Emisii CO₂" traditional={totals.co2T} green={totals.co2G} unit="kg" maxVal={Math.max(totals.co2T, 1)} />
        <ComparisonBar icon="⛽" label="Combustibil" traditional={totals.fuelT} green={totals.fuelG} unit="L" maxVal={Math.max(totals.fuelT, 1)} />
        <ComparisonBar icon="📍" label="Distanță" traditional={totals.dist} green={Math.round(totals.dist * 0.9)} unit="km" maxVal={totals.dist} />
        <ComparisonBar icon="💰" label="Cost Operațional" traditional={Math.round(totals.dist * 1.2)} green={Math.round(totals.dist * (isMil ? 0.7 : 0.4))} unit="€" maxVal={Math.round(totals.dist * 1.2)} />
      </div>

      {/* === AI OPTIMIZER === */}
      <AIPanel routes={routes} scenario={scenario} variables={variables} />

      {/* === LEGEND === */}
      <div style={{ marginTop: 16, background: isMil ? "#0f150a88" : "#051a1088", borderRadius: 10, padding: 14, border: `1px solid ${isMil ? "#1a2a1a" : "#0a2a1a"}` }}>
        <div style={{ fontSize: 10, fontWeight: 800, color: "#3a4a3a", marginBottom: 8, fontFamily: "monospace", letterSpacing: "0.12em", textTransform: "uppercase" }}>
          Legendă Transport
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {Object.entries(modeColors).filter(([k]) => isMil ? !["ev_truck", "ev_van", "cargo_bike"].includes(k) : !["rail", "truck_hybrid", "truck_tactical", "light_vehicle", "air", "road", "heli"].includes(k))
            .map(([k, c]) => (
              <div key={k} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <div style={{ width: 10, height: 4, borderRadius: 2, background: c }} />
                <span style={{ fontSize: 9, color: "#5a7a5a", fontFamily: "monospace" }}>{k.replace(/_/g, " ").toUpperCase()}</span>
              </div>
            ))}
        </div>
      </div>

      <div style={{ textAlign: "center", marginTop: 20, fontSize: 9, color: "#1a2a1a", fontFamily: "monospace" }}>
        GREEN LOGISTICS SIMULATOR v2.0 — PROIECT ACADEMIC 2026 — {isMil ? "CLASIFICAT" : "PUBLIC"}
      </div>
    </div>
  );
}