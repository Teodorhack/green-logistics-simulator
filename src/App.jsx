import { useState, useEffect, useCallback, useRef } from "react";

const MILITARY_NODES = [
  { id: "depot", label: "Depozit Central", x: 80, y: 300, icon: "🏭", type: "origin" },
  { id: "train", label: "Gară / Transport Feroviar", x: 260, y: 200, icon: "🚆", type: "rail" },
  { id: "logbase", label: "Baza Logistică", x: 440, y: 280, icon: "📦", type: "base" },
  { id: "mobile", label: "Depozit Mobil (Containere Modulare)", x: 600, y: 180, icon: "🏗️", type: "mobile" },
  { id: "forward", label: "Punct Comandă Dislocabil", x: 780, y: 300, icon: "⚔️", type: "destination" },
];

const CIVILIAN_NODES = [
  { id: "factory", label: "Fabrică", x: 80, y: 300, icon: "🏭", type: "origin" },
  { id: "electruck", label: "Transport Electric", x: 240, y: 200, icon: "🔋", type: "ev" },
  { id: "warehouse", label: "Depozit Central", x: 420, y: 280, icon: "🏬", type: "warehouse" },
  { id: "locker", label: "Lockere (comenzi mici)", x: 620, y: 160, icon: "📮", type: "locker" },
  { id: "retailer", label: "Retailer (comenzi mari)", x: 700, y: 350, icon: "🏪", type: "retailer" },
];

const MILITARY_ROUTES = [
  { from: "depot", to: "train", mode: "rail", distance: 320, co2Traditional: 45, co2Green: 12, fuel: 0, fuelGreen: 0, label: "Feroviar" },
  { from: "train", to: "logbase", mode: "truck", distance: 85, co2Traditional: 28, co2Green: 14, fuel: 32, fuelGreen: 18, label: "Camion Hibrid Euro 6" },
  { from: "logbase", to: "mobile", mode: "truck", distance: 60, co2Traditional: 22, co2Green: 10, fuel: 25, fuelGreen: 12, label: "Camion Hibrid" },
  { from: "mobile", to: "forward", mode: "truck", distance: 40, co2Traditional: 18, co2Green: 8, fuel: 20, fuelGreen: 9, label: "Distribuție ultimul km" },
];

const CIVILIAN_ROUTES = [
  { from: "factory", to: "electruck", mode: "ev", distance: 50, co2Traditional: 15, co2Green: 2, fuel: 18, fuelGreen: 0, label: "Camion Electric" },
  { from: "electruck", to: "warehouse", mode: "ev", distance: 120, co2Traditional: 35, co2Green: 5, fuel: 40, fuelGreen: 0, label: "Transport Electric" },
  { from: "warehouse", to: "locker", mode: "ev_small", distance: 30, co2Traditional: 10, co2Green: 1, fuel: 12, fuelGreen: 0, label: "Livrare Lockere" },
  { from: "warehouse", to: "retailer", mode: "ev_large", distance: 45, co2Traditional: 14, co2Green: 3, fuel: 16, fuelGreen: 0, label: "Mașini Electrice" },
];

function bezierMid(x1, y1, x2, y2, offset = -40) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  return { cx: mx + (-dy / len) * offset, cy: my + (dx / len) * offset };
}

const modeColors = {
  rail: "#22c55e",
  truck: "#f59e0b",
  ev: "#3b82f6",
  ev_small: "#8b5cf6",
  ev_large: "#06b6d4",
  heli: "#ef4444",
};

const modeLabels = {
  rail: "Feroviar",
  truck: "Camion Hibrid",
  ev: "Electric",
  ev_small: "EV Mic",
  ev_large: "EV Mare",
  heli: "Elicopter",
};

function RouteMap({ nodes, routes, activeRoute, onRouteClick, scenario, heliActive }) {
  const svgW = 880;
  const svgH = 440;

  return (
    <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ maxHeight: 340 }}>
      <defs>
        <filter id="glow">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#94a3b8" />
        </marker>
      </defs>

      {routes.map((r, i) => {
        const fromNode = nodes.find(n => n.id === r.from);
        const toNode = nodes.find(n => n.id === r.to);
        if (!fromNode || !toNode) return null;
        const { cx, cy } = bezierMid(fromNode.x, fromNode.y, toNode.x, toNode.y);
        const isActive = activeRoute === i;
        const color = modeColors[r.mode] || "#64748b";
        return (
          <g key={i} onClick={() => onRouteClick(i)} style={{ cursor: "pointer" }}>
            <path
              d={`M ${fromNode.x} ${fromNode.y} Q ${cx} ${cy} ${toNode.x} ${toNode.y}`}
              fill="none"
              stroke={isActive ? color : "#475569"}
              strokeWidth={isActive ? 4 : 2}
              strokeDasharray={isActive ? "none" : "8 4"}
              markerEnd="url(#arrow)"
              filter={isActive ? "url(#glow)" : "none"}
              opacity={isActive ? 1 : 0.5}
            />
            {isActive && (
              <text x={cx} y={cy - 12} textAnchor="middle" fill={color} fontSize="11" fontWeight="700">
                {r.label} — {r.distance} km
              </text>
            )}
          </g>
        );
      })}

      {scenario === "military" && heliActive && (() => {
        const mobile = nodes.find(n => n.id === "mobile");
        const forward = nodes.find(n => n.id === "forward");
        if (!mobile || !forward) return null;
        const { cx, cy } = bezierMid(mobile.x, mobile.y, forward.x, forward.y, 50);
        return (
          <g>
            <path
              d={`M ${mobile.x} ${mobile.y} Q ${cx} ${cy} ${forward.x} ${forward.y}`}
              fill="none"
              stroke="#ef4444"
              strokeWidth={3}
              strokeDasharray="6 3"
              filter="url(#glow)"
            />
            <text x={cx} y={cy - 10} textAnchor="middle" fill="#ef4444" fontSize="11" fontWeight="700">
              🚁 Elicopter (urgență)
            </text>
          </g>
        );
      })()}

      {nodes.map((n) => (
        <g key={n.id}>
          <circle cx={n.x} cy={n.y} r={28} fill="#1e293b" stroke="#334155" strokeWidth={2} />
          <text x={n.x} y={n.y + 5} textAnchor="middle" fontSize="22">{n.icon}</text>
          <text x={n.x} y={n.y + 48} textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontWeight="600">
            {n.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

function StatCard({ label, value, unit, color, sub }) {
  return (
    <div style={{
      background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)",
      border: `1px solid ${color}33`,
      borderRadius: 12,
      padding: "14px 16px",
      flex: 1,
      minWidth: 140,
    }}>
      <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 4, letterSpacing: "0.05em", textTransform: "uppercase" }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 800, color, lineHeight: 1 }}>{value}<span style={{ fontSize: 13, fontWeight: 500, marginLeft: 4 }}>{unit}</span></div>
      {sub && <div style={{ fontSize: 10, color: "#64748b", marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

function ComparisonBar({ label, traditional, green, unit, maxVal }) {
  const tPct = (traditional / maxVal) * 100;
  const gPct = (green / maxVal) * 100;
  const saving = traditional > 0 ? Math.round(((traditional - green) / traditional) * 100) : 0;
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: 12, color: "#cbd5e1", fontWeight: 600 }}>{label}</span>
        <span style={{ fontSize: 11, color: "#22c55e", fontWeight: 700 }}>-{saving}%</span>
      </div>
      <div style={{ position: "relative", height: 22, background: "#1e293b", borderRadius: 6, overflow: "hidden" }}>
        <div style={{ position: "absolute", top: 0, left: 0, height: "50%", width: `${tPct}%`, background: "linear-gradient(90deg, #dc2626, #f87171)", borderRadius: "6px 6px 0 0", transition: "width 0.6s" }} />
        <div style={{ position: "absolute", bottom: 0, left: 0, height: "50%", width: `${gPct}%`, background: "linear-gradient(90deg, #16a34a, #4ade80)", borderRadius: "0 0 6px 6px", transition: "width 0.6s" }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#94a3b8", marginTop: 2 }}>
        <span>🔴 Tradițional: {traditional} {unit}</span>
        <span>🟢 Green: {green} {unit}</span>
      </div>
    </div>
  );
}

function AIPanel({ routes, scenario }) {
  const [optimizing, setOptimizing] = useState(false);
  const [result, setResult] = useState(null);

  const runOptimization = () => {
    setOptimizing(true);
    setResult(null);
    setTimeout(() => {
      const totalDist = routes.reduce((s, r) => s + r.distance, 0);
      const totalCO2Green = routes.reduce((s, r) => s + r.co2Green, 0);
      const totalCO2Trad = routes.reduce((s, r) => s + r.co2Traditional, 0);
      const totalFuelGreen = routes.reduce((s, r) => s + r.fuelGreen, 0);
      const totalFuelTrad = routes.reduce((s, r) => s + r.fuel, 0);
      const optimizedDist = Math.round(totalDist * 0.88);
      const optimizedCO2 = Math.round(totalCO2Green * 0.82);
      const optimizedFuel = Math.round(totalFuelGreen * 0.80);

      setResult({
        originalDist: totalDist,
        optimizedDist,
        co2Saved: totalCO2Trad - optimizedCO2,
        fuelSaved: totalFuelTrad - optimizedFuel,
        co2Pct: Math.round(((totalCO2Trad - optimizedCO2) / totalCO2Trad) * 100),
        fuelPct: Math.round(((totalFuelTrad - optimizedFuel) / totalFuelTrad) * 100),
        tips: scenario === "military"
          ? [
            "Consolidare transport feroviar pe distanțe > 200 km",
            "Rute optimizate AI: evitare zone congestionate",
            "Planificare convoaie combinate pentru reducere curse goale",
            "Utilizare camioane hibride Euro 6 pe segmentul final",
          ]
          : [
            "Rute electrice optimizate cu puncte de încărcare rapidă",
            "Consolidare comenzi mici → lockere zonale",
            "Livrare last-mile cu vehicule electrice ușoare",
            "Software tracking în timp real pentru fiecare colet",
          ],
      });
      setOptimizing(false);
    }, 1800);
  };

  return (
    <div style={{
      background: "linear-gradient(135deg, #0c1425 0%, #162033 100%)",
      border: "1px solid #1e3a5f",
      borderRadius: 14,
      padding: 20,
      marginTop: 16,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
        <span style={{ fontSize: 20 }}>🤖</span>
        <span style={{ fontSize: 15, fontWeight: 800, color: "#60a5fa", letterSpacing: "0.04em" }}>MODUL OPTIMIZARE AI</span>
      </div>
      <p style={{ fontSize: 12, color: "#94a3b8", marginBottom: 14, lineHeight: 1.5 }}>
        Algoritmul AI analizează rutele, consumul de combustibil, emisiile CO₂ și propune
        trasee optimizate pentru minimizarea impactului ecologic și maximizarea eficienței.
      </p>
      <button
        onClick={runOptimization}
        disabled={optimizing}
        style={{
          background: optimizing ? "#1e3a5f" : "linear-gradient(135deg, #2563eb, #1d4ed8)",
          color: "#fff",
          border: "none",
          borderRadius: 8,
          padding: "10px 24px",
          fontSize: 13,
          fontWeight: 700,
          cursor: optimizing ? "wait" : "pointer",
          width: "100%",
          transition: "all 0.3s",
        }}
      >
        {optimizing ? "⏳ Se optimizează rutele..." : "▶ Rulează Optimizare AI"}
      </button>

      {result && (
        <div style={{ marginTop: 16 }}>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
            <StatCard label="Distanță Optimizată" value={result.optimizedDist} unit="km" color="#3b82f6" sub={`vs. ${result.originalDist} km original`} />
            <StatCard label="CO₂ Economisit" value={result.co2Saved} unit="kg" color="#22c55e" sub={`reducere ${result.co2Pct}%`} />
            <StatCard label="Combustibil Salvat" value={result.fuelSaved} unit="L" color="#f59e0b" sub={`reducere ${result.fuelPct}%`} />
          </div>
          <div style={{ background: "#0f172a", borderRadius: 10, padding: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#60a5fa", marginBottom: 8 }}>📋 Recomandări AI:</div>
            {result.tips.map((t, i) => (
              <div key={i} style={{ fontSize: 11.5, color: "#cbd5e1", padding: "5px 0", borderBottom: i < result.tips.length - 1 ? "1px solid #1e293b" : "none", display: "flex", gap: 8, alignItems: "flex-start" }}>
                <span style={{ color: "#22c55e", fontWeight: 700 }}>✓</span> {t}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function GreenLogisticsSimulator() {
  const [scenario, setScenario] = useState("military");
  const [activeRoute, setActiveRoute] = useState(0);
  const [heliActive, setHeliActive] = useState(false);
  const [loadMultiplier, setLoadMultiplier] = useState(1);

  const nodes = scenario === "military" ? MILITARY_NODES : CIVILIAN_NODES;
  const routes = scenario === "military" ? MILITARY_ROUTES : CIVILIAN_ROUTES;

  const totalCO2Green = Math.round(routes.reduce((s, r) => s + r.co2Green, 0) * loadMultiplier);
  const totalCO2Trad = Math.round(routes.reduce((s, r) => s + r.co2Traditional, 0) * loadMultiplier);
  const totalFuelGreen = Math.round(routes.reduce((s, r) => s + r.fuelGreen, 0) * loadMultiplier);
  const totalFuelTrad = Math.round(routes.reduce((s, r) => s + r.fuel, 0) * loadMultiplier);
  const totalDist = routes.reduce((s, r) => s + r.distance, 0);

  const maxCO2 = Math.max(totalCO2Trad, totalCO2Green, 1);
  const maxFuel = Math.max(totalFuelTrad, totalFuelGreen, 1);

  return (
    <div style={{
      fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', monospace",
      background: "linear-gradient(180deg, #0a0f1a 0%, #0f172a 50%, #0c1222 100%)",
      color: "#e2e8f0",
      minHeight: "100vh",
      padding: "24px 20px",
    }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 28 }}>
        <div style={{ fontSize: 10, letterSpacing: "0.25em", color: "#22c55e", textTransform: "uppercase", marginBottom: 6 }}>
          Simulator Interactiv
        </div>
        <h1 style={{
          fontSize: 22,
          fontWeight: 900,
          background: "linear-gradient(135deg, #22c55e, #3b82f6)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          margin: 0,
          lineHeight: 1.2,
        }}>
          Green Logistics
        </h1>
        <p style={{ fontSize: 11, color: "#64748b", marginTop: 6, maxWidth: 520, marginInline: "auto" }}>
          Optimizarea transportului prin logistică verde în sistemele militare și civile
        </p>
        <p style={{ fontSize: 10, color: "#475569", marginTop: 2 }}>
          Apostol A. · Ciofîrdel C. · Giurgică T.M. — Academia Forțelor Terestre "Nicolae Bălcescu", Sibiu
        </p>
      </div>

      {/* Scenario Toggle */}
      <div style={{
        display: "flex",
        gap: 0,
        maxWidth: 420,
        marginInline: "auto",
        marginBottom: 24,
        borderRadius: 10,
        overflow: "hidden",
        border: "1px solid #334155",
      }}>
        {[
          { key: "military", label: "⚔️ Scenariu Militar", color: "#f59e0b" },
          { key: "civilian", label: "🏙️ Scenariu Civil", color: "#3b82f6" },
        ].map(s => (
          <button
            key={s.key}
            onClick={() => { setScenario(s.key); setActiveRoute(0); setHeliActive(false); }}
            style={{
              flex: 1,
              padding: "12px 0",
              fontSize: 12.5,
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
              background: scenario === s.key ? `${s.color}22` : "#0f172a",
              color: scenario === s.key ? s.color : "#64748b",
              borderBottom: scenario === s.key ? `2px solid ${s.color}` : "2px solid transparent",
              transition: "all 0.3s",
              fontFamily: "inherit",
            }}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Scenario Description */}
      <div style={{
        background: "#1e293b44",
        borderRadius: 12,
        padding: "14px 18px",
        marginBottom: 20,
        border: "1px solid #334155",
        fontSize: 12,
        lineHeight: 1.6,
        color: "#94a3b8",
      }}>
        {scenario === "military" ? (
          <>
            <strong style={{ color: "#f59e0b" }}>Scenariul Militar:</strong> Echipamentul și proviziile sunt transportate pe calea ferată până la cea mai apropiată stație, unde se află o bază logistică. De acolo se transferă într-un depozit mobil cu containere modulare, iar distribuția finală se face cu camioane hibride diesel Euro 6 până la punctul de comandă dislocabil. În cazuri extreme, se poate utiliza un elicopter.
          </>
        ) : (
          <>
            <strong style={{ color: "#3b82f6" }}>Scenariul Civil:</strong> Mărfurile pleacă de la fabrică cu camioane electrice (nu diesel!) către depozitul central. De acolo, comenzile mici se livrează prin lockere zonale, iar cele voluminoase cu mașini electrice dedicate. Un software de tracking urmărește fiecare colet și calculează ruta optimă.
          </>
        )}
      </div>

      {/* Route Map */}
      <div style={{
        background: "#0f172a",
        border: "1px solid #1e293b",
        borderRadius: 14,
        padding: "16px 12px 8px",
        marginBottom: 20,
        position: "relative",
      }}>
        <div style={{ fontSize: 10, color: "#475569", textTransform: "uppercase", letterSpacing: "0.15em", marginBottom: 8, paddingLeft: 8 }}>
          Harta Rutelor — Click pe o rută pentru detalii
        </div>
        <RouteMap
          nodes={nodes}
          routes={routes}
          activeRoute={activeRoute}
          onRouteClick={setActiveRoute}
          scenario={scenario}
          heliActive={heliActive}
        />
        {scenario === "military" && (
          <div style={{ display: "flex", justifyContent: "flex-end", padding: "4px 8px" }}>
            <button
              onClick={() => setHeliActive(!heliActive)}
              style={{
                background: heliActive ? "#dc262633" : "#1e293b",
                border: `1px solid ${heliActive ? "#dc2626" : "#334155"}`,
                color: heliActive ? "#f87171" : "#64748b",
                borderRadius: 8,
                padding: "6px 14px",
                fontSize: 11,
                fontWeight: 600,
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              🚁 {heliActive ? "Dezactivează" : "Activează"} Transport Urgență Elicopter
            </button>
          </div>
        )}
      </div>

      {/* Active Route Details */}
      {routes[activeRoute] && (
        <div style={{
          background: "#1e293b",
          borderRadius: 12,
          padding: 16,
          marginBottom: 20,
          border: `1px solid ${modeColors[routes[activeRoute].mode]}44`,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <div style={{
              width: 8, height: 8, borderRadius: "50%",
              background: modeColors[routes[activeRoute].mode],
              boxShadow: `0 0 8px ${modeColors[routes[activeRoute].mode]}`,
            }} />
            <span style={{ fontSize: 13, fontWeight: 700, color: modeColors[routes[activeRoute].mode] }}>
              {routes[activeRoute].label}
            </span>
            <span style={{ fontSize: 11, color: "#64748b", marginLeft: "auto" }}>
              Segment {activeRoute + 1}/{routes.length}
            </span>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <StatCard label="Distanță" value={routes[activeRoute].distance} unit="km" color="#94a3b8" />
            <StatCard
              label="CO₂ Green"
              value={Math.round(routes[activeRoute].co2Green * loadMultiplier)}
              unit="kg"
              color="#22c55e"
              sub={`vs. ${Math.round(routes[activeRoute].co2Traditional * loadMultiplier)} kg tradițional`}
            />
            <StatCard
              label="Combustibil Green"
              value={Math.round(routes[activeRoute].fuelGreen * loadMultiplier)}
              unit="L"
              color="#f59e0b"
              sub={routes[activeRoute].fuelGreen === 0 ? "100% electric!" : `vs. ${Math.round(routes[activeRoute].fuel * loadMultiplier)} L tradițional`}
            />
          </div>
        </div>
      )}

      {/* Load Multiplier */}
      <div style={{
        background: "#1e293b44",
        borderRadius: 12,
        padding: "14px 18px",
        marginBottom: 20,
        border: "1px solid #334155",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <span style={{ fontSize: 12, color: "#cbd5e1", fontWeight: 600 }}>📦 Multiplicator încărcătură</span>
          <span style={{ fontSize: 14, fontWeight: 800, color: "#60a5fa" }}>{loadMultiplier}x</span>
        </div>
        <input
          type="range"
          min="1"
          max="5"
          step="0.5"
          value={loadMultiplier}
          onChange={e => setLoadMultiplier(parseFloat(e.target.value))}
          style={{ width: "100%", accentColor: "#3b82f6" }}
        />
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#475569" }}>
          <span>1 transport</span>
          <span>5 transporturi</span>
        </div>
      </div>

      {/* Comparison Charts */}
      <div style={{
        background: "#0f172a",
        border: "1px solid #1e293b",
        borderRadius: 14,
        padding: 20,
        marginBottom: 20,
      }}>
        <div style={{ fontSize: 13, fontWeight: 800, color: "#e2e8f0", marginBottom: 16 }}>
          📊 Comparație: Transport Tradițional vs. Green Logistics
        </div>
        <ComparisonBar label="Emisii CO₂ (total traseu)" traditional={totalCO2Trad} green={totalCO2Green} unit="kg" maxVal={maxCO2} />
        <ComparisonBar label="Consum Combustibil" traditional={totalFuelTrad} green={totalFuelGreen} unit="L" maxVal={maxFuel} />
        <ComparisonBar label="Distanță Totală" traditional={totalDist} green={Math.round(totalDist * 0.92)} unit="km" maxVal={totalDist} />
      </div>

      {/* Route Breakdown Visual */}
      <div style={{
        background: "#0f172a",
        border: "1px solid #1e293b",
        borderRadius: 14,
        padding: 20,
        marginBottom: 20,
      }}>
        <div style={{ fontSize: 13, fontWeight: 800, color: "#e2e8f0", marginBottom: 14 }}>
          🔗 Structura Lanțului Logistic
        </div>
        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 4 }}>
          {routes.map((r, i) => {
            const fromNode = nodes.find(n => n.id === r.from);
            const toNode = nodes.find(n => n.id === r.to);
            const color = modeColors[r.mode];
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                {i === 0 && (
                  <div style={{
                    background: "#1e293b",
                    borderRadius: 8,
                    padding: "6px 10px",
                    fontSize: 11,
                    color: "#cbd5e1",
                    fontWeight: 600,
                    border: "1px solid #334155",
                  }}>
                    {fromNode?.icon} {fromNode?.label?.split(" ")[0]}
                  </div>
                )}
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 2,
                  padding: "4px 8px",
                  background: `${color}15`,
                  borderRadius: 6,
                  border: `1px solid ${color}33`,
                }}>
                  <span style={{ fontSize: 9, color, fontWeight: 700 }}>→ {r.label}</span>
                </div>
                <div style={{
                  background: "#1e293b",
                  borderRadius: 8,
                  padding: "6px 10px",
                  fontSize: 11,
                  color: "#cbd5e1",
                  fontWeight: 600,
                  border: "1px solid #334155",
                }}>
                  {toNode?.icon} {toNode?.label?.split(" ")[0]}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* AI Optimization Module */}
      <AIPanel routes={routes} scenario={scenario} />

      {/* Legend */}
      <div style={{
        marginTop: 20,
        background: "#1e293b33",
        borderRadius: 12,
        padding: 16,
        border: "1px solid #1e293b",
      }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.1em" }}>Legendă Moduri Transport</div>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          {Object.entries(modeColors).map(([k, c]) => (
            <div key={k} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{ width: 10, height: 10, borderRadius: 3, background: c }} />
              <span style={{ fontSize: 11, color: "#94a3b8" }}>{modeLabels[k]}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ textAlign: "center", marginTop: 24, fontSize: 10, color: "#334155" }}>
        Green Logistics Simulator v1.0 — Proiect Academic 2026
      </div>
    </div>
  );
}
