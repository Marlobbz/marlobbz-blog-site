export interface OrbitArticleIn {
  id: string;
  title: string;
  href: string;
}

export interface OrbitSectionIn {
  id: string;
  title: string;
  href: string;
  articles: readonly OrbitArticleIn[];
}

export type OrbitLabelPos = 'top' | 'bottom' | 'left' | 'right';

export interface OrbitNode {
  kind: 'satellite' | 'more';
  id: string;
  title: string;
  href: string;
  xPct: number;
  yPct: number;
  ariaLabel?: string;
  labelPos: OrbitLabelPos;
  labelHidden: boolean;
}

export interface OrbitPlanet {
  id: string;
  title: string;
  href: string;
  xPct: number;
  yPct: number;
  radiusPct: number;
  labelPos: OrbitLabelPos;
  satellites: readonly OrbitNode[];
  localOrbitPct: number;
  hiddenCount: number;
}

export interface OrbitLayout {
  planets: readonly OrbitPlanet[];
  orbitRadiiPct: readonly number[];
}

const DEFAULT_MAX_SATELLITES = 4;
const CENTER = 50;
const CENTER_EXCLUSION = 14;

// Pixel collision model at the narrowest wide-screen container (480px).
// Source dimensions: src/styles/cosmic.css (1rem = 16px).
const CONTAINER_PX = 480;
const PX_PER_PCT = CONTAINER_PX / 100;
const COLLISION_PAD_PX = 0.5;

// Center .c-core: width 28% of container, height ~170px, centered.
const CORE_WIDTH_PX = CONTAINER_PX * 0.28;
const CORE_HEIGHT_PX = 170;

// Planet body: 52px diameter; label: two lines (~36px high).
const PLANET_BODY_HALF_PX = 26;
const PLANET_LABEL_TITLE_FONT_PX = 15.2;
const PLANET_LABEL_META_FONT_PX = 12;
const PLANET_LABEL_HEIGHT_PX = 36;
const PLANET_LABEL_GAP_Y_PX = 9.6;
const PLANET_LABEL_GAP_X_PX = 12;

// Satellite: 9.6px dot (44px hit area); label: single line (~19px), max-width 144px.
const SATELLITE_DOT_HALF_PX = 4.8;
const SATELLITE_LABEL_FONT_PX = 12;
const SATELLITE_LABEL_HEIGHT_PX = 19;
const SATELLITE_LABEL_MAX_WIDTH_PX = 144;
const SATELLITE_HIT_HALF_PX = 22;
// cosmic.css labels sit outside the 44px hit box by 0.6rem (top/bottom) / 0.75rem (left/right).
const SATELLITE_LABEL_EXTRA_Y_PX = 9.6;
const SATELLITE_LABEL_EXTRA_X_PX = 12;

// "more" node: pill ~36px x 22px, no visible label.
const MORE_HALF_WIDTH_PX = 18;
const MORE_HALF_HEIGHT_PX = 11;

// Fixed rotation step tried when a planet label cannot be placed.
const SATELLITE_ROTATION_STEP_DEG = 10;

interface PlanetSlot {
  angleDeg: number;
  radiusPct: number;
}

const PLANET_SLOTS: Readonly<Record<number, readonly PlanetSlot[]>> = {
  1: [{ angleDeg: -90, radiusPct: 30 }],
  2: [
    { angleDeg: -90, radiusPct: 30 },
    { angleDeg: 90, radiusPct: 30 },
  ],
  3: [
    { angleDeg: -90, radiusPct: 30 },
    { angleDeg: 30, radiusPct: 30 },
    { angleDeg: 150, radiusPct: 30 },
  ],
  4: [
    { angleDeg: -45, radiusPct: 31 },
    { angleDeg: 45, radiusPct: 34 },
    { angleDeg: 135, radiusPct: 31 },
    { angleDeg: 225, radiusPct: 34 },
  ],
  5: [
    { angleDeg: -90, radiusPct: 29 },
    { angleDeg: -18, radiusPct: 33 },
    { angleDeg: 54, radiusPct: 29 },
    { angleDeg: 126, radiusPct: 33 },
    { angleDeg: 198, radiusPct: 29 },
  ],
  6: [
    { angleDeg: -90, radiusPct: 30 },
    { angleDeg: -30, radiusPct: 34 },
    { angleDeg: 30, radiusPct: 30 },
    { angleDeg: 90, radiusPct: 34 },
    { angleDeg: 150, radiusPct: 30 },
    { angleDeg: 210, radiusPct: 34 },
  ],
};

const LABEL_POSITIONS: readonly OrbitLabelPos[] = ['top', 'bottom', 'left', 'right'];

interface Point {
  dx: number;
  dy: number;
}

interface Rect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

const CORE_RECT_PX: Rect = {
  x1: (CONTAINER_PX - CORE_WIDTH_PX) / 2,
  y1: (CONTAINER_PX - CORE_HEIGHT_PX) / 2,
  x2: (CONTAINER_PX + CORE_WIDTH_PX) / 2,
  y2: (CONTAINER_PX + CORE_HEIGHT_PX) / 2,
};

interface SatelliteSpec {
  kind: 'satellite' | 'more';
  id: string;
  title: string;
  href: string;
  ariaLabel?: string;
  deltaDeg: number;
}

interface DraftPlanet {
  section: OrbitSectionIn;
  slot: PlanetSlot;
  xPct: number;
  yPct: number;
  radiusPct: number;
  localOrbitPct: number;
  hiddenCount: number;
  satellites: SatelliteSpec[];
}

interface PlacedNode {
  kind: 'satellite' | 'more';
  id: string;
  title: string;
  href: string;
  ariaLabel?: string;
  xPct: number;
  yPct: number;
  labelPos: OrbitLabelPos;
  labelHidden: boolean;
}

interface PlacedPlanet {
  draft: DraftPlanet;
  labelPos: OrbitLabelPos;
  satellites: PlacedNode[];
}

interface PlacementResult {
  ok: boolean;
  failedPlanetIndex: number;
  planets: PlacedPlanet[];
}

function round2(value: number): number {
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return rounded === 0 ? 0 : rounded;
}

function polar(radius: number, angleDeg: number): Point {
  const rad = (angleDeg * Math.PI) / 180;
  return { dx: radius * Math.cos(rad), dy: radius * Math.sin(rad) };
}

function slotsForCount(count: number): readonly PlanetSlot[] {
  const preset = PLANET_SLOTS[count];
  if (preset) return preset;
  // Only 1..6 are part of the frozen layout contract; keep a deterministic fallback for safety.
  return Array.from({ length: count }, (_, index) => ({
    angleDeg: -90 + (index * 360) / count,
    radiusPct: index % 2 === 0 ? 30 : 34,
  }));
}

/** Pick the dominant cardinal direction of a vector. 0° points right, -90° points up. */
function dominantLabelPos(dx: number, dy: number): OrbitLabelPos {
  if (Math.abs(dx) < 1e-9 && Math.abs(dy) < 1e-9) return 'bottom';
  if (Math.abs(dy) >= Math.abs(dx)) return dy < 0 ? 'top' : 'bottom';
  return dx < 0 ? 'left' : 'right';
}

/** Preferred label side for a planet: pointing away from the galaxy center. */
function outwardLabelPos(xPct: number, yPct: number): OrbitLabelPos {
  return dominantLabelPos(xPct - CENTER, yPct - CENTER);
}

function orderedPositions(preferred: OrbitLabelPos): OrbitLabelPos[] {
  return [preferred, ...LABEL_POSITIONS.filter((pos) => pos !== preferred)];
}

function isWideChar(codePoint: number): boolean {
  return codePoint > 0x2e7f;
}

function textWidthPx(text: string, fontSizePx: number): number {
  let width = 0;
  for (const ch of text) {
    const codePoint = ch.codePointAt(0) ?? 0;
    width += isWideChar(codePoint) ? fontSizePx : fontSizePx * 0.55;
  }
  return width;
}

function planetLabelWidthPx(section: OrbitSectionIn): number {
  const titleWidth = textWidthPx(section.title, PLANET_LABEL_TITLE_FONT_PX);
  const count = section.articles.length;
  const meta = count > 0 ? `${count} 篇` : '即将更新';
  const metaWidth = textWidthPx(meta, PLANET_LABEL_META_FONT_PX);
  return Math.max(titleWidth, metaWidth);
}

function satelliteLabelWidthPx(title: string): number {
  return Math.min(
    SATELLITE_LABEL_MAX_WIDTH_PX,
    textWidthPx(title, SATELLITE_LABEL_FONT_PX),
  );
}

function posByLabelSide(
  cx: number,
  cy: number,
  w: number,
  h: number,
  pos: OrbitLabelPos,
  gapX: number,
  gapY: number,
): Rect {
  if (pos === 'top') {
    const y2 = cy - gapY;
    return { x1: cx - w / 2, y1: y2 - h, x2: cx + w / 2, y2 };
  }
  if (pos === 'bottom') {
    const y1 = cy + gapY;
    return { x1: cx - w / 2, y1, x2: cx + w / 2, y2: y1 + h };
  }
  if (pos === 'left') {
    const x2 = cx - gapX;
    return { x1: x2 - w, y1: cy - h / 2, x2, y2: cy + h / 2 };
  }
  const x1 = cx + gapX;
  return { x1, y1: cy - h / 2, x2: x1 + w, y2: cy + h / 2 };
}

/** Planet label AABB: label sits 9.6px/12px outside the 52px planet box. */
function planetLabelRectPx(
  cx: number,
  cy: number,
  w: number,
  h: number,
  pos: OrbitLabelPos,
): Rect {
  return posByLabelSide(
    cx,
    cy,
    w,
    h,
    pos,
    PLANET_BODY_HALF_PX + PLANET_LABEL_GAP_X_PX,
    PLANET_BODY_HALF_PX + PLANET_LABEL_GAP_Y_PX,
  );
}

/**
 * Satellite label collision AABB.
 *
 * The CSS places labels outside the 44px hit box by 0.6rem (top/bottom) or
 * 0.75rem (left/right), i.e. 31.6px / 34px from the dot center. To stay safe
 * for both the actual CSS box and a simplified half-hit-area (22px) box, the
 * collision rect is the union: it starts 22px from the center on the inner
 * side and 31.6px / 34px + label size on the outer side.
 */
function satelliteLabelCollisionRectPx(
  cx: number,
  cy: number,
  w: number,
  h: number,
  pos: OrbitLabelPos,
): Rect {
  if (pos === 'top') {
    const y2 = cy - SATELLITE_HIT_HALF_PX;
    const outer = cy - SATELLITE_HIT_HALF_PX - SATELLITE_LABEL_EXTRA_Y_PX;
    return { x1: cx - w / 2, y1: outer - h, x2: cx + w / 2, y2 };
  }
  if (pos === 'bottom') {
    const y1 = cy + SATELLITE_HIT_HALF_PX;
    const outer = cy + SATELLITE_HIT_HALF_PX + SATELLITE_LABEL_EXTRA_Y_PX;
    return { x1: cx - w / 2, y1, x2: cx + w / 2, y2: outer + h };
  }
  if (pos === 'left') {
    const inner = cx - SATELLITE_HIT_HALF_PX;
    const outer = cx - SATELLITE_HIT_HALF_PX - SATELLITE_LABEL_EXTRA_X_PX;
    return { x1: outer - w, y1: cy - h / 2, x2: inner, y2: cy + h / 2 };
  }
  const inner = cx + SATELLITE_HIT_HALF_PX;
  const outer = cx + SATELLITE_HIT_HALF_PX + SATELLITE_LABEL_EXTRA_X_PX;
  return { x1: inner, y1: cy - h / 2, x2: outer + w, y2: cy + h / 2 };
}

function planetBodyRectPx(cx: number, cy: number): Rect {
  return {
    x1: cx - PLANET_BODY_HALF_PX,
    y1: cy - PLANET_BODY_HALF_PX,
    x2: cx + PLANET_BODY_HALF_PX,
    y2: cy + PLANET_BODY_HALF_PX,
  };
}

function satelliteBodyRectPx(node: PlacedNode, cx: number, cy: number): Rect {
  const halfW = node.kind === 'more' ? MORE_HALF_WIDTH_PX : SATELLITE_DOT_HALF_PX;
  const halfH = node.kind === 'more' ? MORE_HALF_HEIGHT_PX : SATELLITE_DOT_HALF_PX;
  return { x1: cx - halfW, y1: cy - halfH, x2: cx + halfW, y2: cy + halfH };
}

function rectsOverlap(a: Rect, b: Rect): boolean {
  const pad = COLLISION_PAD_PX;
  return a.x1 < b.x2 + pad && a.x2 > b.x1 - pad && a.y1 < b.y2 + pad && a.y2 > b.y1 - pad;
}

function rectInsideContainer(rect: Rect): boolean {
  return (
    rect.x1 >= 0 &&
    rect.y1 >= 0 &&
    rect.x2 <= CONTAINER_PX &&
    rect.y2 <= CONTAINER_PX
  );
}

function labelRectFits(
  rect: Rect,
  planetBodies: readonly Rect[],
  satelliteBodies: readonly Rect[],
  occupiedLabels: readonly Rect[],
): boolean {
  if (!rectInsideContainer(rect)) return false;
  if (rectsOverlap(rect, CORE_RECT_PX)) return false;
  if (planetBodies.some((body) => rectsOverlap(rect, body))) return false;
  if (satelliteBodies.some((body) => rectsOverlap(rect, body))) return false;
  if (occupiedLabels.some((label) => rectsOverlap(rect, label))) return false;
  return true;
}

function placeSatellites(draft: DraftPlanet, rotationDeg: number): PlacedNode[] {
  return draft.satellites.map((spec) => {
    const angleDeg = draft.slot.angleDeg + spec.deltaDeg + rotationDeg;
    const offset = polar(draft.localOrbitPct, angleDeg);
    const node: PlacedNode = {
      kind: spec.kind,
      id: spec.id,
      title: spec.title,
      href: spec.href,
      xPct: round2(draft.xPct + offset.dx),
      yPct: round2(draft.yPct + offset.dy),
      labelPos: 'bottom',
      labelHidden: false,
    };
    if (spec.ariaLabel !== undefined) node.ariaLabel = spec.ariaLabel;
    return node;
  });
}

function tryPlace(
  drafts: readonly DraftPlanet[],
  rotationOffsets: readonly number[],
): PlacementResult {
  const placedPlanets: PlacedPlanet[] = drafts.map((draft, index) => ({
    draft,
    labelPos: outwardLabelPos(draft.xPct, draft.yPct),
    satellites: placeSatellites(draft, rotationOffsets[index] ?? 0),
  }));

  const planetBodies = placedPlanets.map((planet) =>
    planetBodyRectPx(planet.draft.xPct * PX_PER_PCT, planet.draft.yPct * PX_PER_PCT),
  );
  const satelliteBodies: Rect[] = [];
  let failedBodyPlanet = -1;
  placedPlanets.forEach((planet, planetIndex) => {
    for (const node of planet.satellites) {
      const body = satelliteBodyRectPx(node, node.xPct * PX_PER_PCT, node.yPct * PX_PER_PCT);
      satelliteBodies.push(body);
      if (
        failedBodyPlanet === -1 &&
        planetBodies.some((planetBody) => rectsOverlap(body, planetBody))
      ) {
        failedBodyPlanet = planetIndex;
      }
    }
  });
  if (failedBodyPlanet !== -1) {
    return { ok: false, failedPlanetIndex: failedBodyPlanet, planets: placedPlanets };
  }

  const occupiedLabels: Rect[] = [];

  // 1. Planet labels must always be visible; place them before satellite labels.
  for (let index = 0; index < placedPlanets.length; index++) {
    const planet = placedPlanets[index]!;
    const cx = planet.draft.xPct * PX_PER_PCT;
    const cy = planet.draft.yPct * PX_PER_PCT;
    const width = planetLabelWidthPx(planet.draft.section);
    const preferred = outwardLabelPos(planet.draft.xPct, planet.draft.yPct);
    let chosen: { pos: OrbitLabelPos; rect: Rect } | null = null;
    for (const pos of orderedPositions(preferred)) {
      const rect = planetLabelRectPx(cx, cy, width, PLANET_LABEL_HEIGHT_PX, pos);
      if (!labelRectFits(rect, planetBodies, satelliteBodies, occupiedLabels)) continue;
      chosen = { pos, rect };
      break;
    }
    if (!chosen) {
      return { ok: false, failedPlanetIndex: index, planets: placedPlanets };
    }
    planet.labelPos = chosen.pos;
    occupiedLabels.push(chosen.rect);
  }

  // 2. Satellite labels prefer the side pointing away from their own planet.
  for (const planet of placedPlanets) {
    for (const node of planet.satellites) {
      const cx = node.xPct * PX_PER_PCT;
      const cy = node.yPct * PX_PER_PCT;
      const preferred = dominantLabelPos(
        node.xPct - planet.draft.xPct,
        node.yPct - planet.draft.yPct,
      );
      node.labelPos = preferred;
      if (node.kind === 'more') {
        // The "more" pill never shows a visible label (c-sat-more .c-sat-label is clipped).
        node.labelHidden = false;
        continue;
      }

      const width = satelliteLabelWidthPx(node.title);
      let placed: { pos: OrbitLabelPos; rect: Rect } | null = null;
      for (const pos of orderedPositions(preferred)) {
        const rect = satelliteLabelCollisionRectPx(
          cx,
          cy,
          width,
          SATELLITE_LABEL_HEIGHT_PX,
          pos,
        );
        if (!labelRectFits(rect, planetBodies, satelliteBodies, occupiedLabels)) continue;
        placed = { pos, rect };
        break;
      }
      if (placed) {
        node.labelPos = placed.pos;
        node.labelHidden = false;
        occupiedLabels.push(placed.rect);
      } else {
        node.labelPos = preferred;
        node.labelHidden = true;
      }
    }
  }

  return { ok: true, failedPlanetIndex: -1, planets: placedPlanets };
}

function solvePlacement(drafts: readonly DraftPlanet[]): PlacementResult {
  const rotationOffsets = drafts.map(() => 0);
  let result = tryPlace(drafts, rotationOffsets);
  if (result.ok || drafts.length === 0) return result;

  const seen = new Set<string>();
  seen.add(rotationOffsets.join(','));

  const hasSatellites = drafts.map((draft) => draft.satellites.length > 0);
  const maxAttempts = Math.max(1, drafts.length * Math.ceil(360 / SATELLITE_ROTATION_STEP_DEG) * 2);

  for (let attempt = 0; attempt < maxAttempts && !result.ok; attempt++) {
    const failedIndex = result.failedPlanetIndex;
    // First try rotating the failing planet's own satellites; if it has none, rotate the next planet with satellites.
    let target = hasSatellites[failedIndex] ? failedIndex : -1;
    if (target === -1) {
      for (let step = 1; step <= drafts.length; step++) {
        const candidate = (failedIndex + step) % drafts.length;
        if (hasSatellites[candidate]) {
          target = candidate;
          break;
        }
      }
    }
    if (target === -1) break;

    rotationOffsets[target] = (rotationOffsets[target] + SATELLITE_ROTATION_STEP_DEG) % 360;
    let key = rotationOffsets.join(',');
    if (seen.has(key)) {
      // Cycle detected: advance every planet that has satellites to explore a new global phase.
      let changed = false;
      for (let index = 0; index < drafts.length; index++) {
        if (hasSatellites[index]) {
          rotationOffsets[index] =
            (rotationOffsets[index] + SATELLITE_ROTATION_STEP_DEG) % 360;
          changed = true;
        }
      }
      if (!changed) break;
      key = rotationOffsets.join(',');
      if (seen.has(key)) break;
    }
    seen.add(key);
    result = tryPlace(drafts, rotationOffsets);
  }
  return result;
}

export function layoutOrbit(
  sections: readonly OrbitSectionIn[],
  opts?: { maxSatellites?: number },
): OrbitLayout {
  if (sections.length === 0) return { planets: [], orbitRadiiPct: [] };

  const rawMax = opts?.maxSatellites;
  const maxSatellites =
    typeof rawMax === 'number' && Number.isFinite(rawMax)
      ? Math.max(0, Math.floor(rawMax))
      : DEFAULT_MAX_SATELLITES;

  const slots = slotsForCount(sections.length);
  const drafts: DraftPlanet[] = [];

  sections.forEach((section, sectionIndex) => {
    const slot = slots[sectionIndex] ?? { angleDeg: -90, radiusPct: 30 };
    const centerOffset = polar(slot.radiusPct, slot.angleDeg);
    const xPct = round2(CENTER + centerOffset.dx);
    const yPct = round2(CENTER + centerOffset.dy);

    const shown = section.articles.slice(0, maxSatellites);
    const hiddenCount = Math.max(0, section.articles.length - shown.length);
    const hasMore = hiddenCount > 0;
    const slotCount = shown.length + (hasMore ? 1 : 0);

    let localOrbitPct = 0;
    if (slotCount > 0) {
      // 11.9% of a 480px container = 57.12px: gives labels room, keeps ring extent
      // inside [4, 96] (45.9% max radius from center) and satellites outside the 14% core.
      const rawLocal = 11.9;
      const maxInsideBounds = 45.9 - slot.radiusPct;
      const maxOutsideCenter = slot.radiusPct - (CENTER_EXCLUSION + 0.1);
      localOrbitPct = round2(Math.max(0, Math.min(rawLocal, maxInsideBounds, maxOutsideCenter)));
    }

    const satelliteDeltas: number[] = [];
    let moreDelta: number | undefined;
    if (slotCount >= 5) {
      // With 5+ nodes on one local orbit, an even ring leaves no gap wide enough for a planet label.
      // Leave a 120-degree gap (centered at delta 0) and place the "more" pill opposite the gap.
      const gapDeg = 120;
      const remainingDeg = 360 - gapDeg;
      const ringSlots = Array.from(
        { length: slotCount },
        (_, index) => gapDeg / 2 + (index * remainingDeg) / (slotCount - 1),
      );
      if (hasMore) {
        let moreIndex = 0;
        let bestDistance = Number.POSITIVE_INFINITY;
        ringSlots.forEach((angle, index) => {
          const distanceToOpposite = Math.abs((((angle % 360) + 360) % 360) - 180);
          if (distanceToOpposite < bestDistance) {
            bestDistance = distanceToOpposite;
            moreIndex = index;
          }
        });
        moreDelta = ringSlots[moreIndex]!;
        const satSlots = ringSlots.filter((_, index) => index !== moreIndex);
        for (let index = 0; index < shown.length; index++) {
          satelliteDeltas.push(satSlots[index] ?? 0);
        }
      } else {
        for (let index = 0; index < shown.length; index++) {
          satelliteDeltas.push(ringSlots[index] ?? 0);
        }
      }
    } else {
      for (let index = 0; index < shown.length; index++) {
        satelliteDeltas.push(
          slotCount === 1 ? 0 : (index - (slotCount - 1) / 2) * (360 / slotCount),
        );
      }
      if (hasMore) {
        moreDelta =
          slotCount === 1 ? 0 : (shown.length - (slotCount - 1) / 2) * (360 / slotCount);
      }
    }

    const satellites: SatelliteSpec[] = shown.map((article, index) => ({
      kind: 'satellite',
      id: article.id,
      title: article.title,
      href: article.href,
      deltaDeg: satelliteDeltas[index] ?? 0,
    }));
    if (hasMore) {
      satellites.push({
        kind: 'more',
        id: `more:${section.id}`,
        title: `+${hiddenCount}`,
        href: section.href,
        ariaLabel: `查看${section.title}全部 ${section.articles.length} 篇文章`,
        deltaDeg: moreDelta ?? 0,
      });
    }

    drafts.push({
      section,
      slot,
      xPct,
      yPct,
      radiusPct: round2(slot.radiusPct),
      localOrbitPct,
      hiddenCount,
      satellites,
    });
  });

  const result = solvePlacement(drafts);
  if (!result.ok) {
    // The tuned slots leave enough room for planet labels in the supported 1..6 matrix.
    // If an unexpected input still cannot place a planet label, fall back to the
    // unrotated placement so the function remains total and deterministic.
    const fallback = tryPlace(
      drafts,
      drafts.map(() => 0),
    );
    return toLayout(fallback);
  }
  return toLayout(result);

  function toLayout(placement: PlacementResult): OrbitLayout {
    const planets: OrbitPlanet[] = placement.planets.map((placed) => ({
      id: placed.draft.section.id,
      title: placed.draft.section.title,
      href: placed.draft.section.href,
      xPct: placed.draft.xPct,
      yPct: placed.draft.yPct,
      radiusPct: placed.draft.radiusPct,
      labelPos: placed.labelPos,
      satellites: placed.satellites.map((satellite) => {
        const node: OrbitNode = {
          kind: satellite.kind,
          id: satellite.id,
          title: satellite.title,
          href: satellite.href,
          xPct: satellite.xPct,
          yPct: satellite.yPct,
          labelPos: satellite.labelPos,
          labelHidden: satellite.labelHidden,
        };
        if (satellite.ariaLabel !== undefined) node.ariaLabel = satellite.ariaLabel;
        return node;
      }),
      localOrbitPct: placed.draft.localOrbitPct,
      hiddenCount: placed.draft.hiddenCount,
    }));
    const orbitRadiiPct = Array.from(new Set(planets.map((planet) => planet.radiusPct))).sort(
      (a, b) => a - b,
    );
    return { planets, orbitRadiiPct };
  }
}
