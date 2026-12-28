import { useState, useRef } from "react";
import {
  Axe,
  Coins,
  Hammer,
  Heart,
  Home,
  Leaf,
  RockingChair,
  RotateCcw,
  Sun,
  Trophy,
  Waves,
  Wheat,
  Users,
  CheckCircle2,
  ChevronRight,
} from "lucide-react";
import {
  BUILDINGS,
  SCENARIOS,
  RESOURCE_NAMES,
  canAfford,
  capacity,
  createTown,
  dailyIncome,
  goalStats,
  harvestYields,
  performAction,
  advanceDay,
  progressRecord,
  upgradeCost,
} from "./scenarios";
import "./tide.css";

const resourceIcons = { wood: Axe, stone: Hammer, food: Wheat, coins: Coins };
const terrainLabels = {
  water: "Sea",
  forest: "Forest",
  rock: "Rock outcrop",
  berry: "Berry grove",
  grass: "Meadow",
};
const gatherLabels = {
  forest: "Gather wood (+4)",
  rock: "Gather stone (+3)",
  berry: "Gather food (+4)",
};

function Tree({ x = 32, y = 42, size = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M-3 3 1-13 5 4Z" fill="#80553c" />
      <path d="M0-27 13-8H-13Z" fill="#21837e" />
      <path d="M0-18 15 0H-15Z" fill="#38bb82" />
      <path d="M0-22v19l-8-5Z" fill="#79e2a9" opacity=".6" />
    </g>
  );
}
function House({ roof = "#df7764", walls = "#ffe0af", x = 0 }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x="17" y="29" width="32" height="25" rx="3" fill={walls} />
      <path d="m12 32 21-19 22 19-4 4-18-16-17 16Z" fill={roof} />
      <path d="m12 32 21-19L26 34Z" fill="#fff" opacity=".18" />
      <path d="M26 54V42q0-5 6-5t6 5v12Z" fill="#734e43" />
      <rect x="41" y="39" width="5" height="7" rx="1" fill="#81b9c4" />
      <rect x="19" y="38" width="5" height="7" rx="1" fill="#81b9c4" />
    </g>
  );
}
function TileArt({ terrain, building, harvested }) {
  let drawing;
  if (building === "cottage") drawing = <House />;
  else if (building === "farm")
    drawing = (
      <g>
        <rect x="7" y="24" width="50" height="30" rx="7" fill="#925f3d" />
        {[15, 27, 39, 51].map((x) => (
          <g key={x}>
            <path d={`M${x} 47v-13`} stroke="#d8ac53" strokeWidth="3" />
            <path
              d={`M${x} 36q-8 0-7-7 7-1 7 7m0-3q8-1 7-8-7 0-7 8`}
              fill="#b5e183"
            />
          </g>
        ))}
        <path
          d="M7 50h50"
          stroke="#e2aa71"
          strokeWidth="2"
          strokeDasharray="4 5"
        />
      </g>
    );
  else if (building === "lumberyard")
    drawing = (
      <g>
        <House roof="#439a97" walls="#d7b992" x={-6} />
        <g transform="translate(7 0)">
          <rect x="35" y="42" width="23" height="10" rx="5" fill="#a16b42" />
          <circle cx="55" cy="47" r="5" fill="#d6b07f" />
          <rect x="32" y="33" width="23" height="10" rx="5" fill="#98613d" />
          <circle cx="52" cy="38" r="5" fill="#d6b07f" />
        </g>
      </g>
    );
  else if (building === "quarry")
    drawing = (
      <g>
        <path d="M5 52 13 38 24 23 39 30 59 52Z" fill="#708b93" />
        <path d="m24 23 5 17-16-2Z" fill="#b9c6be" />
        <rect x="35" y="43" width="23" height="10" rx="2" fill="#c8a777" />
        <path
          d="m39 39 8-18 10 4"
          stroke="#efc071"
          fill="none"
          strokeWidth="4"
        />
      </g>
    );
  else if (building === "market")
    drawing = (
      <g>
        <rect x="12" y="31" width="40" height="23" rx="3" fill="#ffe0a9" />
        <path d="M9 32 16 17h32l7 15Z" fill="#ec9a58" />
        {[17, 29, 41].map((x) => (
          <path key={x} d={`M${x} 18h6l2 14h-9Z`} fill="#ffdf9a" />
        ))}
        <rect x="18" y="37" width="28" height="10" rx="2" fill="#955642" />
        <circle cx="26" cy="42" r="4" fill="#f2c45a" />
        <circle cx="36" cy="42" r="4" fill="#a0c878" />
      </g>
    );
  else if (building === "park")
    drawing = (
      <g>
        <ellipse cx="32" cy="48" rx="25" ry="9" fill="#c5de99" opacity=".8" />
        <Tree x={18} y={35} size={0.75} />
        <Tree x={46} y={36} size={0.75} />
        <ellipse cx="32" cy="46" rx="12" ry="6" fill="#e6d6a0" />
        <ellipse cx="32" cy="44" rx="9" ry="4" fill="#64c7c5" />
        <path
          d="M32 43v-10m-5 9q5-12 10 0"
          stroke="#e5fbf7"
          fill="none"
          strokeWidth="2"
        />
      </g>
    );
  else if (building === "workshop")
    drawing = (
      <g>
        <House roof="#647b9d" walls="#e2c3a6" />
        <rect x="43" y="12" width="7" height="16" rx="2" fill="#796d7e" />
        <path
          d="M48 10q12-8 1-14"
          stroke="#c7e5d8"
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          opacity=".7"
        />
        <circle cx="47" cy="46" r="7" fill="#687078" />
        <path d="m47 40 0 12m-6-6h12" stroke="#dbe1d9" strokeWidth="2" />
      </g>
    );
  else if (terrain === "water")
    drawing = (
      <g
        stroke="#b3f0e7"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        opacity=".6"
      >
        <path d="M7 18q7-5 14 0t14 0t14 0M-5 35q8-5 16 0t16 0t16 0t16 0M15 51q8-5 16 0t16 0t16 0" />
      </g>
    );
  else if (terrain === "forest")
    drawing = (
      <g>
        <Tree x={20} y={48} size={0.88} />
        <Tree x={43} y={49} size={1.02} />
        {!harvested && <Tree x={31} y={35} size={0.76} />}
      </g>
    );
  else if (terrain === "rock")
    drawing = (
      <g>
        <path d="M7 48 15 32 31 19 46 32 56 49 48 54H15Z" fill="#798d9f" />
        <path d="m15 32 16-13 4 20-13 5Z" fill="#b9c9c6" />
        <path d="m35 39 11-7 10 17-14 4Z" fill="#536f83" />
      </g>
    );
  else if (terrain === "berry")
    drawing = (
      <g>
        <path
          d="M7 49q-2-16 14-19 7-19 25-4 14-2 14 20-20 15-53 3"
          fill="#35976c"
        />
        <path
          d="M12 41q10-16 27-16"
          stroke="#7bd6a1"
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
        />
        {!harvested &&
          [
            [15, 41],
            [24, 34],
            [39, 44],
            [44, 32],
            [51, 45],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="3.5" fill="#f4a67b" />
          ))}
      </g>
    );
  else
    drawing = (
      <g stroke="#91cb6b" strokeWidth="2" strokeLinecap="round" fill="none">
        <path d="M17 47v-6m0 6-5-3m5 3 5-3M42 29v-5m0 5-4-2m4 2 4-2M46 50v-5" />
      </g>
    );
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className="tide-tile-art">
      {drawing}
    </svg>
  );
}
function Cost({ cost }) {
  return (
    <span className="tide-cost">
      {Object.entries(cost).map(([key, value]) => {
        const Icon = resourceIcons[key];
        return (
          <span key={key} title={RESOURCE_NAMES[key]}>
            <Icon aria-hidden="true" size={13} />
            {value}
          </span>
        );
      })}
    </span>
  );
}

export default function TideGame({ startLevel = 0, onProgress, onRestart }) {
  const [town, setTown] = useState(() => createTown(startLevel));
  const [selected, setSelected] = useState(() =>
    createTown(startLevel).tiles.findIndex((tile) => tile.terrain === "grass"),
  );
  const stage = SCENARIOS[town.stage];
  const active = town.status === "playing";
  const tile = town.tiles[selected];
  const goals = goalStats(town);
  const income = dailyIncome(town);
  const cleared = goals.filter((goal) => goal.met).length;
  const buttonRefs = useRef([]);

  function chooseDirection(event, index) {
    const directions = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -5,
      ArrowDown: 5,
    };
    if (!(event.key in directions)) return;
    const next = index + directions[event.key];
    if (next < 0 || next >= town.tiles.length) return;
    event.preventDefault();
    setSelected(next);
    buttonRefs.current[next]?.focus();
  }
  function action(type, extras = {}) {
    setTown((previous) =>
      performAction(previous, { type, index: selected, ...extras }),
    );
  }
  function finishDay() {
    const next = advanceDay(town);
    setTown(next);
    if (town.status === "playing" && next.status === "won")
      onProgress?.(progressRecord(next));
  }
  function load(stageIndex, score) {
    const next = createTown(stageIndex, score);
    setTown(next);
    setSelected(next.tiles.findIndex((item) => item.terrain === "grass"));
  }
  function nextStage() {
    load(town.stage + 1, town.priorScore + town.score);
  }
  function retry() {
    load(town.stage, town.priorScore);
  }

  return (
    <section className="tide-game" aria-label="Tide Town village simulator">
      <div className="tide-hero">
        <div>
          <span className="tide-kicker">
            <Waves size={16} /> TIDE TOWN · SCENARIO {town.stage + 1}/3
          </span>
          <h2>{stage.name}</h2>
          <p>{stage.subtitle}</p>
        </div>
        <div className="tide-day">
          <Sun size={20} />
          <span>
            Day <strong>{town.day}</strong> / {stage.days}
          </span>
        </div>
      </div>
      <div className="tide-resources" aria-label="Village resources">
        {Object.entries(RESOURCE_NAMES).map(([key, name]) => {
          const Icon = resourceIcons[key];
          const gain = income.resources[key];
          return (
            <div className="tide-resource" key={key}>
              <Icon aria-hidden="true" size={19} />
              <small>{name}</small>
              <strong>{town.resources[key]}</strong>
              {gain > 0 && <span className="tide-gain">+{gain}/day</span>}
            </div>
          );
        })}
        <div className="tide-resource tide-villagers">
          <Users aria-hidden="true" size={19} />
          <small>Villagers</small>
          <strong>
            {town.villagers}/{capacity(town)}
          </strong>
          <span>{income.foodUse} food/day</span>
        </div>
        <div className="tide-resource tide-happiness">
          <Heart aria-hidden="true" size={19} />
          <small>Happiness</small>
          <strong>{town.happiness}%</strong>
        </div>
      </div>
      <div className="tide-play-grid">
        <div className="tide-map-section">
          <div className="tide-map-top">
            <div>
              <strong>Your island</strong>
              <small>Choose a tile to gather or build.</small>
            </div>
            <span className="tide-orders">
              <Hammer size={16} /> {town.orders}/{stage.orders} work orders
            </span>
          </div>
          <div
            className="tide-map"
            aria-label="Island map, use arrow keys to select neighboring tiles"
          >
            {town.tiles.map((item, index) => (
              <button
                key={index}
                type="button"
                ref={(el) => {
                  buttonRefs.current[index] = el;
                }}
                className={`tide-tile tide-tile-${item.terrain} ${selected === index ? "tide-selected" : ""} ${item.harvested ? "tide-harvested" : ""} ${item.building ? "tide-constructed" : ""}`}
                onClick={() => setSelected(index)}
                onKeyDown={(event) => chooseDirection(event, index)}
                aria-pressed={selected === index}
                aria-label={`Row ${Math.floor(index / 5) + 1}, column ${(index % 5) + 1}: ${item.building ? BUILDINGS[item.building].name + ", level " + item.level : terrainLabels[item.terrain]}${item.harvested ? ", gathered today" : ""}`}
                data-testid={`tide-tile-${index}`}
              >
                <TileArt
                  terrain={item.terrain}
                  building={item.building}
                  harvested={item.harvested}
                />
                {item.building && (
                  <span className="tide-level-badge">{item.level}</span>
                )}
                {item.harvested && (
                  <span className="tide-gathered-badge">
                    <CheckCircle2 size={12} />
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="tide-legend">
            <span>
              <i className="tide-key tide-key-grass" />
              Meadow
            </span>
            <span>
              <i className="tide-key tide-key-forest" />
              Forest
            </span>
            <span>
              <i className="tide-key tide-key-rock" />
              Stone
            </span>
            <span>
              <i className="tide-key tide-key-berry" />
              Berries
            </span>
          </div>
          <div className="tide-actions">
            <div className="tide-action-title">
              <span>SELECTED TILE</span>
              <strong>
                {tile.building
                  ? BUILDINGS[tile.building].name + " · Lv. " + tile.level
                  : terrainLabels[tile.terrain]}
              </strong>
            </div>
            {active &&
              tile.terrain !== "grass" &&
              !tile.building &&
              harvestYields[tile.terrain] && (
                <button
                  className="tide-button tide-primary"
                  disabled={!town.orders || tile.harvested}
                  onClick={() => action("harvest")}
                  data-testid="tide-harvest"
                >
                  <Axe size={17} />
                  {tile.harvested
                    ? "Gathered today"
                    : gatherLabels[tile.terrain]}
                </button>
              )}
            {active && tile.building && (
              <div className="tide-upgrade">
                <p>
                  {BUILDINGS[tile.building].description}
                  {tile.level === 2 ? " ×2 (upgraded)" : ""}
                </p>
                {tile.level < 2 ? (
                  <button
                    className="tide-button tide-secondary"
                    disabled={
                      !town.orders ||
                      !canAfford(town, upgradeCost(tile.building))
                    }
                    onClick={() => action("upgrade")}
                    data-testid="tide-upgrade"
                  >
                    <ChevronRight size={16} />
                    Upgrade <Cost cost={upgradeCost(tile.building)} />
                  </button>
                ) : (
                  <span className="tide-complete-tag">Fully upgraded</span>
                )}
              </div>
            )}
            {active && tile.terrain === "grass" && !tile.building && (
              <div className="tide-buildings">
                {Object.entries(BUILDINGS).map(([id, building]) => (
                  <button
                    key={id}
                    type="button"
                    className="tide-build"
                    data-testid={`tide-build-${id}`}
                    disabled={!town.orders || !canAfford(town, building.cost)}
                    onClick={() => action("build", { building: id })}
                  >
                    <span className="tide-build-icon">
                      <TileArt terrain="grass" building={id} />
                    </span>
                    <span>
                      <strong>{building.name}</strong>
                      <small>{building.description}</small>
                      <Cost cost={building.cost} />
                    </span>
                  </button>
                ))}
              </div>
            )}
            {active && tile.terrain === "water" && (
              <p className="tide-muted">
                This sea tile is protected. Select nearby land.
              </p>
            )}
            <p role="status" className="tide-message">
              {town.message}
            </p>
          </div>
        </div>
        <aside className="tide-plan">
          <div className="tide-objective-head">
            <Trophy size={19} />
            <div>
              <strong>Village objectives</strong>
              <small>
                {cleared}/{goals.length} complete
              </small>
            </div>
          </div>
          <div className="tide-goals">
            {goals.map((goal, index) => (
              <div
                className={`tide-goal ${goal.met ? "tide-met" : ""}`}
                key={index}
              >
                <span>
                  {goal.met ? (
                    <CheckCircle2 size={16} />
                  ) : (
                    <span className="tide-circle" />
                  )}
                  {goal.label}
                </span>
                <strong>
                  {goal.current}/{goal.target}
                  {goal.type === "happiness" ? "%" : ""}
                </strong>
                <div className="tide-progress">
                  <i
                    style={{
                      width: `${Math.min(100, (goal.current / goal.target) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="tide-hint">
            <Leaf size={15} />
            <p>{stage.hint}</p>
          </div>
          <div className="tide-dusk">
            <strong>At dusk</strong>
            <small>
              Buildings produce supplies, residents eat, and work orders
              refresh. Finish all objectives by day {stage.days}.
            </small>
            {stage.storms && (
              <small className="tide-weather">
                Storm forecast: days {stage.storms.join(" & ")}.
              </small>
            )}
          </div>
          <button
            className="tide-button tide-end"
            data-testid="tide-end-day"
            disabled={!active}
            onClick={finishDay}
          >
            <Sun size={19} /> End day <ChevronRight size={18} />
          </button>
          <button
            className="tide-button tide-secondary tide-reset"
            data-testid="tide-retry"
            onClick={retry}
          >
            <RotateCcw size={15} />
            Restart scenario
          </button>
          <div className="tide-log">
            <span>VILLAGE JOURNAL</span>
            {town.log
              .slice()
              .reverse()
              .map((line, index) => (
                <p key={index}>{line}</p>
              ))}
          </div>
        </aside>
      </div>
      {town.status !== "playing" && (
        <div className="tide-result" data-testid="tide-result" role="status">
          <div className="tide-result-icon">
            {town.status === "won" ? <Trophy size={28} /> : <Waves size={28} />}
          </div>
          <div>
            <h3>
              {town.status === "won"
                ? town.stage === 2
                  ? "Your Tide Town is thriving!"
                  : "Scenario complete!"
                : "The village needs another chance"}
            </h3>
            <p>
              {town.status === "won"
                ? `Score: ${town.score} · Run total: ${town.priorScore + town.score}. ${town.stage === 2 ? "All three islands are restored." : "A new island awaits."}`
                : "Rebalance your production and supplies, then try again."}
            </p>
          </div>
          <div className="tide-result-actions">
            {town.status === "won" && town.stage < 2 ? (
              <button
                data-testid="tide-next"
                className="tide-button tide-primary"
                onClick={nextStage}
              >
                Next scenario <ChevronRight size={18} />
              </button>
            ) : town.status === "won" ? (
              <button
                className="tide-button tide-primary"
                onClick={onRestart || (() => load(0, 0))}
              >
                Play again
              </button>
            ) : (
              <button className="tide-button tide-primary" onClick={retry}>
                Try again
              </button>
            )}
          </div>
        </div>
      )}
      <div className="tide-footer">
        <Home size={16} />
        <span>
          Cozy, turn-based village planning. Play with mouse, touch, Tab and
          arrow keys; no real-time timer.
        </span>
        <RockingChair size={16} />
      </div>
    </section>
  );
}
