import { lazy } from "react";
import { levels as skyboundLevels } from "./skybound/levels";
import { stageNames as knightfallLevels } from "./knightfall/battle";
import { stageNames as abyssLevels } from "./abyss/levels";
import { trackNames as starforgeLevels } from "./starforge/tracks";
import { stageNames as shadowLevels } from "./shadow/boards";
import { scenarioNames as tideLevels } from "./tide/scenarios";
import { getGame } from "../components/games/data/games";

function gameEntry(id, Component, levels) {
  const game = getGame(id);
  return { Component, levels, guide: game.controls + " " + game.objective };
}
// Each game loads independently and implements the same progress contract.
// Register only tested, playable titles.
export const gameRegistry = {
  "skybound-islands": gameEntry(
    "skybound-islands",
    lazy(() => import("./skybound/SkyboundGame")),
    skyboundLevels.map((level) => level.name),
  ),
  knightfall: gameEntry(
    "knightfall",
    lazy(() => import("./knightfall/KnightfallGame")),
    knightfallLevels,
  ),
  "abyss-quest": gameEntry(
    "abyss-quest",
    lazy(() => import("./abyss/AbyssGame")),
    abyssLevels,
  ),
  "starforge-racer": gameEntry(
    "starforge-racer",
    lazy(() => import("./starforge/StarforgeGame")),
    starforgeLevels,
  ),
  "shadow-logic": gameEntry(
    "shadow-logic",
    lazy(() => import("./shadow/ShadowGame")),
    shadowLevels,
  ),
  "tide-town": gameEntry(
    "tide-town",
    lazy(() => import("./tide/TideGame")),
    tideLevels,
  ),
};
