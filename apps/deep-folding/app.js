"use strict";

if (!window.Plotly) {
  document.querySelector(".plots").insertAdjacentHTML(
    "afterbegin",
    '<p class="empty-note"><b>Plotly failed to load.</b> Check your connection or script blocker, then reload.</p>'
  );
  throw new Error("Plotly failed to load from CDN");
}

const $ = (id) => document.getElementById(id);
const PLOT_BASE_OPTS = { responsive: true, displaylogo: false, doubleClick: "reset+autosize" };
const PLOT_OPTS_2D = { ...PLOT_BASE_OPTS, scrollZoom: false };
const PLOT_OPTS_3D = { ...PLOT_BASE_OPTS, scrollZoom: true };
const PLOT_OPTS_REGIONS = { ...PLOT_BASE_OPTS, scrollZoom: false, displayModeBar: false };

/* Figure 4.18 reference checkpoint.
   Architecture: 2 inputs -> 2 ReLU -> 2 ReLU -> 2 linear outputs.
   The hidden-layer parameters reconstruct the fold locations in panels K and L:
   4 maximal regions after layer 1 and 10 after layer 2. The output layer was
   then derived from a class-balanced logistic fit to the public supporting-code
   mask. Rows correspond to neurons; columns to incoming connections. */
const TRAINED = {
  h1: {
    W: [
      [-1, 0],
      [0.307, 1],
    ],
    b: [0.785, -0.085],
  },
  h2: {
    W: [
      [1, 1.428],
      [-1, -0.778],
    ],
    b: [-1.035, 0.666],
  },
  out: {
    W: [
      [3.2947488588094867, 5.352690812457802],
      [-3.2947488588094867, -5.352690812457802],
    ],
    b: [-0.8904401246689201, 0.8904401246689201],
  },
};

const COLORS = {
  hidden1: "#2563eb",
  hidden2: "#ea580c",
  hidden1Hinge: "#1e3a8a",
  hidden2Hinge: "#9a3412",
  netherlands: "#0284c7",
  belgium: "#eab308",
  boundary: "#ec4899",
  ink: "#0e1420",
};

const REGION_COLORS = [
  "#dbeafe", "#fef3c7", "#ede9fe", "#dcfce7",
  "#fee2e2", "#cffafe", "#ffedd5", "#fce7f3",
  "#e0e7ff", "#ecfccb", "#fae8ff", "#ccfbf1",
  "#fef9c3", "#e2e8f0", "#d1fae5", "#ffe4e6",
];

const state = {
  model: cloneModel(TRAINED),
  selectedLayer: 0,
  selectedNeuron: 0,
  visibility: {
    h1: [true, true],
    h2: [true, true],
    out: [true, true],
  },
};

const CAMERA_DEFAULTS = {
  h1: { eye: { x: 1.4, y: -1.4, z: 1.25 }, up: { x: 0, y: 0, z: 1 }, center: { x: 0, y: 0, z: 0 } },
  h2: { eye: { x: 1.4, y: -1.4, z: 1.25 }, up: { x: 0, y: 0, z: 1 }, center: { x: 0, y: 0, z: 0 } },
  out: { eye: { x: 1.75, y: 0.88, z: 0.68 }, up: { x: 0, y: 0, z: 1 }, center: { x: 0, y: 0, z: 0 } },
};

const cameras = {
  h1: structuredClone(CAMERA_DEFAULTS.h1),
  h2: structuredClone(CAMERA_DEFAULTS.h2),
  out: structuredClone(CAMERA_DEFAULTS.out),
};

const SURFACE_GRID = makeGrid(39);
const MAP_GRID = makeGrid(121);
let plotsReady = false;

function cloneModel(model) {
  return {
    h1: { W: model.h1.W.map((row) => row.slice()), b: model.h1.b.slice() },
    h2: { W: model.h2.W.map((row) => row.slice()), b: model.h2.b.slice() },
    out: { W: model.out.W.map((row) => row.slice()), b: model.out.b.slice() },
  };
}

function makeGrid(n) {
  const xs = Array.from({ length: n }, (_, i) => -1 + (2 * i) / (n - 1));
  return { n, xs, ys: xs.slice() };
}

function emptyMatrix(n) {
  return Array.from({ length: n }, () => Array(n).fill(0));
}

function relu(value) {
  return Math.max(0, value);
}

function evaluateGrid(grid) {
  const result = {
    a1: [emptyMatrix(grid.n), emptyMatrix(grid.n)],
    h1: [emptyMatrix(grid.n), emptyMatrix(grid.n)],
    a2: [emptyMatrix(grid.n), emptyMatrix(grid.n)],
    h2: [emptyMatrix(grid.n), emptyMatrix(grid.n)],
    out: [emptyMatrix(grid.n), emptyMatrix(grid.n)],
    diff: emptyMatrix(grid.n),
    pred: emptyMatrix(grid.n),
  };

  const model = state.model;
  for (let iy = 0; iy < grid.n; iy++) {
    const y = grid.ys[iy];
    for (let ix = 0; ix < grid.n; ix++) {
      const x = grid.xs[ix];

      const a10 = model.h1.W[0][0] * x + model.h1.W[0][1] * y + model.h1.b[0];
      const a11 = model.h1.W[1][0] * x + model.h1.W[1][1] * y + model.h1.b[1];
      const h10 = relu(a10);
      const h11 = relu(a11);

      const a20 = model.h2.W[0][0] * h10 + model.h2.W[0][1] * h11 + model.h2.b[0];
      const a21 = model.h2.W[1][0] * h10 + model.h2.W[1][1] * h11 + model.h2.b[1];
      const h20 = relu(a20);
      const h21 = relu(a21);

      const out0 = model.out.W[0][0] * h20 + model.out.W[0][1] * h21 + model.out.b[0];
      const out1 = model.out.W[1][0] * h20 + model.out.W[1][1] * h21 + model.out.b[1];

      result.a1[0][iy][ix] = a10;
      result.a1[1][iy][ix] = a11;
      result.h1[0][iy][ix] = h10;
      result.h1[1][iy][ix] = h11;
      result.a2[0][iy][ix] = a20;
      result.a2[1][iy][ix] = a21;
      result.h2[0][iy][ix] = h20;
      result.h2[1][iy][ix] = h21;
      result.out[0][iy][ix] = out0;
      result.out[1][iy][ix] = out1;
      result.diff[iy][ix] = out0 - out1;
      result.pred[iy][ix] = out1 > out0 ? 1 : 0;
    }
  }

  return result;
}

/* Exact piecewise-linear geometry. Each fixed ReLU activation pattern is a
   convex polygon in input space, so clipping the input square by the relevant
   affine half-planes gives exact regions and exact hinge segments. */
const INPUT_SQUARE = [
  { x: -1, y: -1 }, { x: 1, y: -1 },
  { x: 1, y: 1 }, { x: -1, y: 1 },
];
const GEOMETRY_EPS = 1e-9;

function affineValue(affine, point) {
  return affine[0] * point.x + affine[1] * point.y + affine[2];
}

function clipPolygon(polygon, affine, keepPositive) {
  if (!polygon.length) return [];
  if (Math.abs(affine[0]) + Math.abs(affine[1]) < GEOMETRY_EPS) {
    const keepWholePolygon = keepPositive ? affine[2] > GEOMETRY_EPS : affine[2] <= GEOMETRY_EPS;
    return keepWholePolygon ? polygon.slice() : [];
  }
  const output = [];
  for (let index = 0; index < polygon.length; index++) {
    const current = polygon[index];
    const next = polygon[(index + 1) % polygon.length];
    const currentValue = affineValue(affine, current);
    const nextValue = affineValue(affine, next);
    const currentInside = keepPositive ? currentValue >= -GEOMETRY_EPS : currentValue <= GEOMETRY_EPS;
    const nextInside = keepPositive ? nextValue >= -GEOMETRY_EPS : nextValue <= GEOMETRY_EPS;
    if (currentInside) output.push(current);
    if (currentInside !== nextInside) {
      const t = currentValue / (currentValue - nextValue);
      output.push({
        x: current.x + t * (next.x - current.x),
        y: current.y + t * (next.y - current.y),
      });
    }
  }
  return output;
}

function polygonArea(polygon) {
  let doubledArea = 0;
  for (let index = 0; index < polygon.length; index++) {
    const point = polygon[index];
    const next = polygon[(index + 1) % polygon.length];
    doubledArea += point.x * next.y - next.x * point.y;
  }
  return Math.abs(doubledArea) / 2;
}

function validPolygon(polygon) {
  return polygon.length >= 3 && polygonArea(polygon) > 1e-8;
}

function addScaledAffine(target, affine, scale) {
  target[0] += scale * affine[0];
  target[1] += scale * affine[1];
  target[2] += scale * affine[2];
}

function lineInPolygon(polygon, affine) {
  if (!validPolygon(polygon)) return null;
  if (Math.abs(affine[0]) + Math.abs(affine[1]) < GEOMETRY_EPS) return null;
  const hits = [];
  const addUnique = (point) => {
    if (!hits.some((other) => Math.hypot(point.x - other.x, point.y - other.y) < 1e-7)) hits.push(point);
  };
  for (let index = 0; index < polygon.length; index++) {
    const current = polygon[index];
    const next = polygon[(index + 1) % polygon.length];
    const currentValue = affineValue(affine, current);
    const nextValue = affineValue(affine, next);
    if (Math.abs(currentValue) <= GEOMETRY_EPS) addUnique(current);
    if (currentValue * nextValue < -GEOMETRY_EPS) {
      const t = currentValue / (currentValue - nextValue);
      addUnique({
        x: current.x + t * (next.x - current.x),
        y: current.y + t * (next.y - current.y),
      });
    }
  }
  if (hits.length < 2) return null;
  let best = [hits[0], hits[1]];
  let bestDistance = 0;
  for (let a = 0; a < hits.length; a++) {
    for (let b = a + 1; b < hits.length; b++) {
      const distance = Math.hypot(hits[a].x - hits[b].x, hits[a].y - hits[b].y);
      if (distance > bestDistance) {
        bestDistance = distance;
        best = [hits[a], hits[b]];
      }
    }
  }
  return bestDistance > 1e-8 ? best : null;
}

function segmentArrays(segments, zAffine = null) {
  const result = { x: [], y: [], z: [] };
  for (const segment of segments) {
    for (const point of segment) {
      result.x.push(point.x);
      result.y.push(point.y);
      result.z.push(zAffine ? affineValue(zAffine, point) : 0);
    }
    result.x.push(null);
    result.y.push(null);
    result.z.push(null);
  }
  return result;
}

/* ReLU hinges are exactly at z = 0. Render each as a very narrow lifted mesh
   ribbon: WebGL's thick 3D lines are not antialiased, while the filled ribbon
   stays visually smooth and avoids z-fighting with the flat surface. */
function hingeRibbonTrace(segments, zLift, name, color, visible) {
  const trace = {
    type: "mesh3d",
    x: [], y: [], z: [], i: [], j: [], k: [],
    name,
    color,
    visible,
    opacity: 1,
    flatshading: true,
    lighting: { ambient: 1, diffuse: 0, specular: 0, roughness: 1 },
    hoverinfo: "skip",
    showlegend: false,
  };
  const halfWidth = 0.015;
  for (const segment of segments) {
    const [start, end] = segment;
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    if (length < GEOMETRY_EPS) continue;
    const normalX = (-halfWidth * (end.y - start.y)) / length;
    const normalY = (halfWidth * (end.x - start.x)) / length;
    const base = trace.x.length;
    trace.x.push(start.x + normalX, start.x - normalX, end.x + normalX, end.x - normalX);
    trace.y.push(start.y + normalY, start.y - normalY, end.y + normalY, end.y - normalY);
    trace.z.push(zLift, zLift, zLift, zLift);
    trace.i.push(base, base + 1);
    trace.j.push(base + 2, base + 2);
    trace.k.push(base + 1, base + 3);
  }
  return trace;
}

function affineSetsMatch(left, right) {
  return left.every((affine, neuron) => affine.every(
    (value, coefficient) => Math.abs(value - right[neuron][coefficient]) < 1e-7
  ));
}

/* Return the positive-length overlap of two collinear polygon edges. Cells
   that meet only at a point are not adjacent linear regions. */
function sharedEdgeSegment(left, right) {
  const tolerance = 1e-7;
  for (let leftIndex = 0; leftIndex < left.length; leftIndex++) {
    const start = left[leftIndex];
    const end = left[(leftIndex + 1) % left.length];
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lengthSquared = dx * dx + dy * dy;
    if (lengthSquared < tolerance * tolerance) continue;

    for (let rightIndex = 0; rightIndex < right.length; rightIndex++) {
      const otherStart = right[rightIndex];
      const otherEnd = right[(rightIndex + 1) % right.length];
      const startDistance = Math.abs(dx * (otherStart.y - start.y) - dy * (otherStart.x - start.x));
      const endDistance = Math.abs(dx * (otherEnd.y - start.y) - dy * (otherEnd.x - start.x));
      const scaledTolerance = tolerance * Math.sqrt(lengthSquared);
      if (startDistance > scaledTolerance || endDistance > scaledTolerance) continue;

      const startProjection = ((otherStart.x - start.x) * dx + (otherStart.y - start.y) * dy) / lengthSquared;
      const endProjection = ((otherEnd.x - start.x) * dx + (otherEnd.y - start.y) * dy) / lengthSquared;
      const overlapStart = Math.max(0, Math.min(startProjection, endProjection));
      const overlapEnd = Math.min(1, Math.max(startProjection, endProjection));
      if ((overlapEnd - overlapStart) * Math.sqrt(lengthSquared) <= tolerance) continue;

      return [
        { x: start.x + overlapStart * dx, y: start.y + overlapStart * dy },
        { x: start.x + overlapEnd * dx, y: start.y + overlapEnd * dy },
      ];
    }
  }
  return null;
}

/* Activation-pattern cells can subdivide a layer even when the composed
   two-neuron output has the same affine formula on both sides. Merge exactly
   those adjacent cells, then retain only boundaries between distinct affine
   components. */
function annotateMaximalLinearRegions(cells) {
  const parents = cells.map((_, index) => index);
  const find = (index) => {
    let root = index;
    while (parents[root] !== root) root = parents[root];
    while (parents[index] !== index) {
      const next = parents[index];
      parents[index] = root;
      index = next;
    }
    return root;
  };
  const union = (left, right) => {
    const leftRoot = find(left);
    const rightRoot = find(right);
    if (leftRoot !== rightRoot) parents[rightRoot] = leftRoot;
  };

  const adjacencies = [];
  for (let left = 0; left < cells.length; left++) {
    for (let right = left + 1; right < cells.length; right++) {
      const segment = sharedEdgeSegment(cells[left].polygon, cells[right].polygon);
      if (!segment) continue;
      adjacencies.push({ left, right, segment });
      if (affineSetsMatch(cells[left].outputAffines, cells[right].outputAffines)) union(left, right);
    }
  }

  const componentIds = new Map();
  for (let index = 0; index < cells.length; index++) {
    const root = find(index);
    if (!componentIds.has(root)) componentIds.set(root, componentIds.size);
    cells[index].linearRegion = componentIds.get(root);
  }

  const boundaries = { inherited: [[], []], own: [[], []] };
  for (const adjacency of adjacencies) {
    const left = cells[adjacency.left];
    const right = cells[adjacency.right];
    if (left.linearRegion === right.linearRegion) continue;
    const inheritedChanges = (left.h1Code ?? left.code) ^ (right.h1Code ?? right.code);
    const ownChanges = left.h2Code === undefined ? inheritedChanges : left.h2Code ^ right.h2Code;
    for (let neuron = 0; neuron < 2; neuron++) {
      if (inheritedChanges & (1 << neuron)) boundaries.inherited[neuron].push(adjacency.segment);
      if (left.h2Code !== undefined && (ownChanges & (1 << neuron))) boundaries.own[neuron].push(adjacency.segment);
    }
  }

  if (cells[0] && cells[0].h2Code === undefined) boundaries.own = boundaries.inherited;
  return { count: componentIds.size, boundaries };
}

function buildExactGeometry() {
  const model = state.model;
  const h1Affines = [0, 1].map((neuron) => [
    model.h1.W[neuron][0], model.h1.W[neuron][1], model.h1.b[neuron],
  ]);
  const h1Cells = [];

  for (let code = 0; code < 4; code++) {
    let polygon = INPUT_SQUARE.slice();
    for (let neuron = 0; neuron < 2; neuron++) {
      polygon = clipPolygon(polygon, h1Affines[neuron], Boolean(code & (1 << neuron)));
    }
    if (!validPolygon(polygon)) continue;
    const a2Affines = [0, 1].map((neuron) => [0, 0, model.h2.b[neuron]]);
    for (let neuron = 0; neuron < 2; neuron++) {
      if (!(code & (1 << neuron))) continue;
      for (let target = 0; target < 2; target++) {
        addScaledAffine(a2Affines[target], h1Affines[neuron], model.h2.W[target][neuron]);
      }
    }
    const outputAffines = [0, 1].map((neuron) => (
      code & (1 << neuron) ? h1Affines[neuron].slice() : [0, 0, 0]
    ));
    h1Cells.push({ code, polygon, a2Affines, outputAffines });
  }

  const h1Folds = h1Affines.map((affine) => {
    const segment = lineInPolygon(INPUT_SQUARE, affine);
    return segment ? [segment] : [];
  });
  const h2Folds = [[], []];
  const h2Regions = [];

  for (const cell of h1Cells) {
    for (let neuron = 0; neuron < 2; neuron++) {
      const segment = lineInPolygon(cell.polygon, cell.a2Affines[neuron]);
      if (segment) h2Folds[neuron].push(segment);
    }
    for (let h2Code = 0; h2Code < 4; h2Code++) {
      let polygon = cell.polygon.slice();
      for (let neuron = 0; neuron < 2; neuron++) {
        polygon = clipPolygon(polygon, cell.a2Affines[neuron], Boolean(h2Code & (1 << neuron)));
      }
      if (!validPolygon(polygon)) continue;
      h2Regions.push({
        code: cell.code + 4 * h2Code,
        h1Code: cell.code,
        h2Code,
        polygon,
        a2Affines: cell.a2Affines,
        outputAffines: [0, 1].map((neuron) => (
          h2Code & (1 << neuron) ? cell.a2Affines[neuron].slice() : [0, 0, 0]
        )),
      });
    }
  }

  const h1LinearRegions = annotateMaximalLinearRegions(h1Cells);
  const h2LinearRegions = annotateMaximalLinearRegions(h2Regions);

  const boundarySegments = [];
  const intersectionSegments = [];
  for (const region of h2Regions) {
    const scoreAffines = [0, 1].map((output) => [0, 0, model.out.b[output]]);
    for (let neuron = 0; neuron < 2; neuron++) {
      if (!(region.h2Code & (1 << neuron))) continue;
      for (let output = 0; output < 2; output++) {
        addScaledAffine(scoreAffines[output], region.a2Affines[neuron], model.out.W[output][neuron]);
      }
    }
    region.scoreAffines = scoreAffines;
    const difference = [
      scoreAffines[0][0] - scoreAffines[1][0],
      scoreAffines[0][1] - scoreAffines[1][1],
      scoreAffines[0][2] - scoreAffines[1][2],
    ];
    const segment = lineInPolygon(region.polygon, difference);
    if (!segment) continue;
    const averageScore = [
      (scoreAffines[0][0] + scoreAffines[1][0]) / 2,
      (scoreAffines[0][1] + scoreAffines[1][1]) / 2,
      (scoreAffines[0][2] + scoreAffines[1][2]) / 2,
    ];
    boundarySegments.push(segment);
    intersectionSegments.push({ segment, zAffine: averageScore });
  }

  return {
    h1Affines, h1Cells, h1Folds, h2Folds, h2Regions,
    h1LinearRegions, h2LinearRegions,
    boundarySegments, intersectionSegments,
  };
}

function matrixRange(matrices, forceZeroMin = false) {
  let min = Infinity;
  let max = -Infinity;
  for (const matrix of matrices) {
    for (const row of matrix) {
      for (const value of row) {
        if (value < min) min = value;
        if (value > max) max = value;
      }
    }
  }
  if (forceZeroMin) min = 0;
  const span = max - min;
  const pad = span * 0.08 || 0.5;
  return forceZeroMin ? [0, max + pad] : [min - pad, max + pad];
}

function facetMeshTrace(facets, name, color, visible) {
  const trace = {
    type: "mesh3d",
    x: [], y: [], z: [], i: [], j: [], k: [],
    name,
    color,
    visible,
    opacity: 1,
    flatshading: true,
    lighting: { ambient: 0.78, diffuse: 0.7, specular: 0.08, roughness: 0.95 },
    hovertemplate: `${name}<br>x₁=%{x:.2f}<br>x₂=%{y:.2f}<br>value=%{z:.3f}<extra></extra>`,
    showscale: false,
    showlegend: false,
  };
  for (const facet of facets) {
    if (!validPolygon(facet.polygon)) continue;
    const base = trace.x.length;
    for (const point of facet.polygon) {
      trace.x.push(point.x);
      trace.y.push(point.y);
      trace.z.push(affineValue(facet.affine, point));
    }
    for (let triangle = 1; triangle < facet.polygon.length - 1; triangle++) {
      trace.i.push(base);
      trace.j.push(base + triangle);
      trace.k.push(base + triangle + 1);
    }
  }
  return trace;
}

function hiddenNeuronFacets(key, neuron, geometry) {
  const facets = [];
  if (key === "h1") {
    const affine = geometry.h1Affines[neuron];
    for (const active of [false, true]) {
      const polygon = clipPolygon(INPUT_SQUARE, affine, active);
      if (validPolygon(polygon)) facets.push({ polygon, affine: active ? affine : [0, 0, 0] });
    }
    return facets;
  }

  for (const cell of geometry.h1Cells) {
    const affine = cell.a2Affines[neuron];
    for (const active of [false, true]) {
      const polygon = clipPolygon(cell.polygon, affine, active);
      if (validPolygon(polygon)) facets.push({ polygon, affine: active ? affine : [0, 0, 0] });
    }
  }
  return facets;
}

function foldTrace(segment, name, color, visible, is3d = true) {
  const trace = {
    type: is3d ? "scatter3d" : "scatter",
    mode: "lines",
    x: segment.x,
    y: segment.y,
    name,
    visible,
    line: { color, width: is3d ? 4 : 2.5 },
    hoverinfo: "skip",
    showlegend: false,
  };
  if (is3d) trace.z = segment.z;
  return trace;
}

function sceneLayout(zTitle, zRange, camera, uirevision) {
  return {
    scene: {
      xaxis: { title: "x₁", range: [-1, 1] },
      yaxis: { title: "x₂", range: [-1, 1] },
      zaxis: { title: zTitle, range: zRange },
      aspectmode: "manual",
      aspectratio: { x: 1, y: 1, z: 0.72 },
      camera,
    },
    showlegend: false,
    margin: { t: 10, b: 12, l: 0, r: 0 },
    uirevision,
  };
}

function hiddenSurfaceSpec(key, evaluated, geometry) {
  const isH1 = key === "h1";
  const values = isH1 ? evaluated.h1 : evaluated.h2;
  const superscript = isH1 ? "(1)" : "(2)";
  const exactFolds = isH1 ? geometry.h1Folds : geometry.h2Folds;
  const zRange = matrixRange(values, true);
  const hingeLift = Math.max(0.015, zRange[1] * 0.01);
  const traces = [
    facetMeshTrace(hiddenNeuronFacets(key, 0, geometry), `h₁${superscript}`, COLORS.hidden1, state.visibility[key][0]),
    hingeRibbonTrace(exactFolds[0], hingeLift, `h₁${superscript} fold`, COLORS.hidden1Hinge, state.visibility[key][0]),
    facetMeshTrace(hiddenNeuronFacets(key, 1, geometry), `h₂${superscript}`, COLORS.hidden2, state.visibility[key][1]),
    hingeRibbonTrace(exactFolds[1], hingeLift, `h₂${superscript} fold`, COLORS.hidden2Hinge, state.visibility[key][1]),
  ];
  return {
    traces,
    layout: sceneLayout(isH1 ? "h⁽¹⁾" : "h⁽²⁾", zRange, cameras[key], `${key}-surface`),
  };
}

const REGION_POLYGON_SLOTS = 16;

function polygonTrace(region) {
  if (!region) {
    return {
      type: "scatter",
      mode: "lines",
      x: [],
      y: [],
      visible: false,
      name: "",
      hoveron: "fills",
      hoverinfo: "skip",
      hovertemplate: null,
      showlegend: false,
    };
  }
  const points = [...region.polygon, region.polygon[0]];
  return {
    type: "scatter",
    mode: "lines",
    visible: true,
    x: points.map((point) => point.x),
    y: points.map((point) => point.y),
    fill: "toself",
    fillcolor: region.color,
    line: { color: region.color, width: 1 },
    name: "",
    hoveron: "fills",
    hoverinfo: "skip",
    hovertemplate: null,
    showlegend: false,
  };
}

function layerRegions(key, geometry) {
  const source = key === "h1" ? geometry.h1Cells : geometry.h2Regions;
  return source.map((region) => ({
    polygon: region.polygon,
    color: REGION_COLORS[region.linearRegion % REGION_COLORS.length],
  }));
}

function hiddenRegionSpec(key, geometry) {
  const isH1 = key === "h1";
  const regions = layerRegions(key, geometry);
  const traces = Array.from({ length: REGION_POLYGON_SLOTS }, (_, index) => polygonTrace(regions[index]));
  const linearGeometry = isH1 ? geometry.h1LinearRegions : geometry.h2LinearRegions;
  const layerFolds = linearGeometry.boundaries.own;
  for (let neuron = 0; neuron < 2; neuron++) {
    traces.push(foldTrace(
      segmentArrays(layerFolds[neuron]),
      `neuron ${neuron + 1} fold`,
      neuron === 0 ? COLORS.hidden1 : COLORS.hidden2,
      true,
      false,
    ));
  }
  return {
    traces,
    layout: {
      xaxis: { title: "x₁", range: [-1, 1], constrain: "domain", fixedrange: true },
      yaxis: {
        title: "x₂",
        range: [-1, 1],
        scaleanchor: "x",
        scaleratio: 1,
        constrain: "domain",
        fixedrange: true,
      },
      dragmode: false,
      showlegend: false,
      margin: { t: 14, b: 50, l: 55, r: 20 },
      uirevision: `${key}-regions`,
    },
  };
}

function outputSpec(evaluated, geometry) {
  const intersection = { x: [], y: [], z: [] };
  for (const item of geometry.intersectionSegments) {
    for (const point of item.segment) {
      intersection.x.push(point.x);
      intersection.y.push(point.y);
      intersection.z.push(affineValue(item.zAffine, point));
    }
    intersection.x.push(null);
    intersection.y.push(null);
    intersection.z.push(null);
  }
  const traces = [
    facetMeshTrace(
      geometry.h2Regions.map((region) => ({ polygon: region.polygon, affine: region.scoreAffines[0] })),
      "Netherlands score", COLORS.netherlands, state.visibility.out[0],
    ),
    facetMeshTrace(
      geometry.h2Regions.map((region) => ({ polygon: region.polygon, affine: region.scoreAffines[1] })),
      "Belgium score", COLORS.belgium, state.visibility.out[1],
    ),
    {
      type: "scatter3d",
      mode: "lines",
      x: intersection.x,
      y: intersection.y,
      z: intersection.z,
      name: "equal-score intersection",
      line: { color: COLORS.boundary, width: 8 },
      hoverinfo: "skip",
      showlegend: false,
    },
  ];
  return {
    traces,
    layout: sceneLayout("score", matrixRange(evaluated.out), cameras.out, "output-surface"),
  };
}

function boundarySpec(evaluated, geometry) {
  return {
    traces: [
      {
        type: "heatmap",
        x: MAP_GRID.xs,
        y: MAP_GRID.ys,
        z: evaluated.pred,
        zmin: 0,
        zmax: 1,
        colorscale: [[0, "#bae6fd"], [0.499999, "#bae6fd"], [0.5, "#fde68a"], [1, "#fde68a"]],
        opacity: 0.58,
        showscale: false,
        hovertemplate: "x₁=%{x:.2f}<br>x₂=%{y:.2f}<extra></extra>",
      },
      foldTrace(segmentArrays(geometry.boundarySegments), "equal-score boundary", COLORS.boundary, true, false),
    ],
    layout: {
      xaxis: { title: "x₁ · horizontal map coordinate", range: [-1, 1], constrain: "domain" },
      yaxis: {
        title: "x₂ · vertical map coordinate",
        range: [-1, 1],
        scaleanchor: "x",
        scaleratio: 1,
        constrain: "domain",
      },
      plot_bgcolor: "rgba(0,0,0,0)",
      paper_bgcolor: "rgba(0,0,0,0)",
      showlegend: false,
      margin: { t: 12, b: 55, l: 60, r: 20 },
      uirevision: "boundary-map",
    },
  };
}

function dataUpdateFromTraces(traces) {
  const keys = [
    "x", "y", "z", "i", "j", "k", "visible", "fill", "fillcolor", "color", "opacity", "line", "text", "name",
    "hoveron", "hoverinfo", "hovertemplate",
  ];
  const update = {};
  for (const key of keys) update[key] = traces.map((trace) => trace[key]);
  return update;
}

function reactOrUpdate(divId, spec, forceReact = false, layoutUpdate = {}, plotOptions = PLOT_OPTS_2D) {
  const div = $(divId);
  if (forceReact || !div.data) {
    return Plotly.react(div, spec.traces, spec.layout, plotOptions);
  }
  const indices = spec.traces.map((_, index) => index);
  return Plotly.update(div, dataUpdateFromTraces(spec.traces), layoutUpdate, indices);
}

function renderBoundary(evaluated, geometry, forceReact = false) {
  const spec = boundarySpec(evaluated, geometry);
  return reactOrUpdate("boundaryPlot", spec, forceReact).then(syncBoundaryMapUnderlay);
}

function syncBoundaryMapUnderlay() {
  const div = $("boundaryPlot");
  const fullLayout = div._fullLayout;
  if (!fullLayout || !fullLayout.xaxis || !fullLayout.yaxis) return;

  let image = div.querySelector(".boundary-map-underlay");
  if (!image) {
    image = document.createElement("img");
    image.className = "boundary-map-underlay";
    image.src = "baarle-hertog-map.png";
    image.alt = "";
    image.setAttribute("aria-hidden", "true");
    div.prepend(image);
  }

  const xaxis = fullLayout.xaxis;
  const yaxis = fullLayout.yaxis;
  image.style.left = `${xaxis._offset}px`;
  image.style.top = `${yaxis._offset}px`;
  image.style.width = `${xaxis._length}px`;
  image.style.height = `${yaxis._length}px`;
}

function renderHidden(key, evaluated, geometry, forceReact = false) {
  const surfaceSpec = hiddenSurfaceSpec(key, evaluated, geometry);
  const regionSpec = hiddenRegionSpec(key, geometry);
  const surfaceId = `${key}SurfacePlot`;
  const regionId = `${key}RegionPlot`;

  if (forceReact || !$(surfaceId).data) {
    Plotly.react(surfaceId, surfaceSpec.traces, surfaceSpec.layout, PLOT_OPTS_3D);
    attachCameraListener(surfaceId, key);
  } else {
    reactOrUpdate(surfaceId, surfaceSpec, false, { "scene.zaxis.range": surfaceSpec.layout.scene.zaxis.range });
  }

  if (forceReact || !$(regionId).data) {
    Plotly.react(regionId, regionSpec.traces, regionSpec.layout, PLOT_OPTS_REGIONS);
  } else {
    reactOrUpdate(regionId, regionSpec, false, {}, PLOT_OPTS_REGIONS);
  }
}

function renderOutput(evaluated, geometry, forceReact = false) {
  const spec = outputSpec(evaluated, geometry);
  if (forceReact || !$('outputPlot').data) {
    Plotly.react("outputPlot", spec.traces, spec.layout, PLOT_OPTS_3D);
    attachCameraListener("outputPlot", "out");
    return;
  }
  reactOrUpdate("outputPlot", spec, false, { "scene.zaxis.range": spec.layout.scene.zaxis.range });
}

function updateRegionSummaries(geometry) {
  const h1Regions = geometry.h1LinearRegions.count;
  const h2Regions = geometry.h2LinearRegions.count;
  $("h1Summary").textContent = `${h1Regions} maximal linear regions from two straight ReLU folds.`;
  $("h2Summary").textContent = `${h2Regions} maximal linear regions after composing both hidden layers.`;
}

function renderAll(forceReact = false, fromLayer = 0) {
  const surfaceEval = evaluateGrid(SURFACE_GRID);
  const mapEval = evaluateGrid(MAP_GRID);
  const geometry = buildExactGeometry();
  renderBoundary(mapEval, geometry, forceReact);
  if (fromLayer <= 0 || forceReact) renderHidden("h1", surfaceEval, geometry, forceReact);
  if (fromLayer <= 1 || forceReact) renderHidden("h2", surfaceEval, geometry, forceReact);
  renderOutput(surfaceEval, geometry, forceReact);
  updateRegionSummaries(geometry);
  renderNetworkDiagram();
  $("accuracyReadout").textContent = modelMatchesTrained() ? "Figure 4.18 geometry" : "edited model";
  $("updateStatus").textContent = modelMatchesTrained() ? "Editing the Figure 4.18 geometry match." : "Model differs from the Figure 4.18 geometry match.";
  plotsReady = true;
}

function attachCameraListener(divId, key) {
  const div = $(divId);
  if (div.dataset.cameraListener === "true") return;
  div.dataset.cameraListener = "true";
  div.on("plotly_relayout", (event) => {
    if (!Object.keys(event).some((name) => name.startsWith("scene.camera"))) return;
    const fullCamera = div._fullLayout && div._fullLayout.scene && div._fullLayout.scene.camera;
    if (fullCamera) cameras[key] = structuredClone(fullCamera);
  });
}

function modelMatchesTrained() {
  for (const key of ["h1", "h2", "out"]) {
    for (let neuron = 0; neuron < 2; neuron++) {
      for (let input = 0; input < 2; input++) {
        if (Math.abs(state.model[key].W[neuron][input] - TRAINED[key].W[neuron][input]) > 1e-9) return false;
      }
      if (Math.abs(state.model[key].b[neuron] - TRAINED[key].b[neuron]) > 1e-9) return false;
    }
  }
  return true;
}

const LAYER_KEYS = ["h1", "h2", "out"];
const LAYER_NAMES = ["Hidden layer 1", "Hidden layer 2", "Output layer"];
const SOURCE_LABELS = [
  ["x₁ weight", "x₂ weight", "bias"],
  ["h₁⁽¹⁾ weight", "h₂⁽¹⁾ weight", "bias"],
  ["h₁⁽²⁾ weight", "h₂⁽²⁾ weight", "bias"],
];

function layerBlock(model = state.model) {
  return model[LAYER_KEYS[state.selectedLayer]];
}

function selectedValues(model = state.model) {
  const block = layerBlock(model);
  return [
    block.W[state.selectedNeuron][0],
    block.W[state.selectedNeuron][1],
    block.b[state.selectedNeuron],
  ];
}

function selectedDisplayName() {
  if (state.selectedLayer === 2) {
    return state.selectedNeuron === 0 ? "Output · Netherlands" : "Output · Belgium";
  }
  return `${LAYER_NAMES[state.selectedLayer]} · neuron ${state.selectedNeuron + 1}`;
}

function selectedFormula() {
  const n = state.selectedNeuron + 1;
  if (state.selectedLayer === 0) {
    return `h<sub>${n}</sub><sup>(1)</sup> = ReLU(w<sub>1</sub>x<sub>1</sub> + w<sub>2</sub>x<sub>2</sub> + b)`;
  }
  if (state.selectedLayer === 1) {
    return `h<sub>${n}</sub><sup>(2)</sup> = ReLU(w<sub>1</sub>h<sub>1</sub><sup>(1)</sup> + w<sub>2</sub>h<sub>2</sub><sup>(1)</sup> + b)`;
  }
  const name = state.selectedNeuron === 0 ? "score<sub>NL</sub>" : "score<sub>BE</sub>";
  return `${name} = w<sub>1</sub>h<sub>1</sub><sup>(2)</sup> + w<sub>2</sub>h<sub>2</sub><sup>(2)</sup> + b`;
}

function fmt(value) {
  const rounded = Math.abs(value) < 0.0005 ? 0 : value;
  return rounded.toFixed(3);
}

const mobileDiagramQuery = window.matchMedia("(max-width: 560px)");

function renderNetworkDiagram() {
  const mobile = mobileDiagramQuery.matches;
  const width = mobile ? 360 : 720;
  const height = mobile ? 610 : 390;
  const positions = mobile
    ? [
        [{ x: 96, y: 65 }, { x: 264, y: 65 }],
        [{ x: 96, y: 225 }, { x: 264, y: 225 }],
        [{ x: 96, y: 385 }, { x: 264, y: 385 }],
        [{ x: 96, y: 545 }, { x: 264, y: 545 }],
      ]
    : [
        [{ x: 54, y: 112 }, { x: 54, y: 278 }],
        [{ x: 270, y: 112 }, { x: 270, y: 278 }],
        [{ x: 470, y: 112 }, { x: 470, y: 278 }],
        [{ x: 655, y: 112 }, { x: 655, y: 278 }],
      ];
  const layerColors = [
    COLORS.hidden1, COLORS.hidden2,
    COLORS.hidden1, COLORS.hidden2,
    COLORS.netherlands, "#ca8a04",
  ];
  let edges = "";
  let labels = "";
  let nodes = "";

  for (let layer = 0; layer < 3; layer++) {
    for (let target = 0; target < 2; target++) {
      for (let source = 0; source < 2; source++) {
        const selected = layer === state.selectedLayer && target === state.selectedNeuron;
        const sourcePoint = positions[layer][source];
        const targetPoint = positions[layer + 1][target];
        const startX = sourcePoint.x + (mobile ? 0 : 31);
        const startY = sourcePoint.y + (mobile ? 31 : 0);
        const endX = targetPoint.x - (mobile ? 0 : 31);
        const endY = targetPoint.y - (mobile ? 31 : 0);
        const value = state.model[LAYER_KEYS[layer]].W[target][source];
        const color = layerColors[layer * 2 + target];
        const strokeWidth = 1 + 1.25 * Math.min(Math.abs(value), 2);
        edges += `<line class="network-edge${selected ? " is-active" : ""}"
          x1="${startX}" y1="${startY}" x2="${endX}" y2="${endY}"
          stroke="${color}" style="stroke-width:${(strokeWidth + (selected ? 0.55 : 0)).toFixed(2)}px"/>`;
        if (selected) {
          const t = mobile ? 0.45 : 0.74;
          const labelX = startX + t * (endX - startX) + (mobile ? (source === 0 ? -31 : 31) : 0);
          const labelY = startY + t * (endY - startY) + (mobile ? 0 : source === 0 ? -8 : 12);
          labels += `<text class="edge-label" x="${labelX}" y="${labelY}" text-anchor="middle">w${source + 1} = ${fmt(value)}</text>`;
        }
      }
    }
  }

  nodes += `<g><circle class="input-node" cx="${positions[0][0].x}" cy="${positions[0][0].y}" r="31" stroke="var(--muted)"/>
    <text class="node-title" x="${positions[0][0].x}" y="${positions[0][0].y + 4}" text-anchor="middle">x₁</text>
    <text class="operation-label" x="${positions[0][0].x}" y="${positions[0][0].y + 48}" text-anchor="middle">horizontal coordinate</text></g>`;
  nodes += `<g><circle class="input-node" cx="${positions[0][1].x}" cy="${positions[0][1].y}" r="31" stroke="var(--muted)"/>
    <text class="node-title" x="${positions[0][1].x}" y="${positions[0][1].y + 4}" text-anchor="middle">x₂</text>
    <text class="operation-label" x="${positions[0][1].x}" y="${positions[0][1].y + 48}" text-anchor="middle">vertical coordinate</text></g>`;

  for (let layer = 0; layer < 3; layer++) {
    const key = LAYER_KEYS[layer];
    for (let neuron = 0; neuron < 2; neuron++) {
      const selected = layer === state.selectedLayer && neuron === state.selectedNeuron;
      const x = positions[layer + 1][neuron].x;
      const y = positions[layer + 1][neuron].y;
      const label = layer === 0
        ? `h${neuron + 1}⁽¹⁾`
        : layer === 1
          ? `h${neuron + 1}⁽²⁾`
          : neuron === 0 ? "score NL" : "score BE";
      const activation = layer < 2 ? "ReLU" : "linear";
      const typeClass = layer === 2 ? ` output-${neuron}` : ` neuron-${neuron}`;
      const biasX = mobile ? x + (neuron === 0 ? -51 : 51) : x;
      const biasY = mobile ? y + 4 : y + (neuron === 0 ? -47 : 70);
      const operationY = y + 47;
      if (selected) {
        labels += `<text class="edge-label" x="${biasX}" y="${biasY}" text-anchor="middle">b = ${fmt(state.model[key].b[neuron])}</text>`;
      }
      nodes += `<g class="diagram-node${selected ? " is-selected" : ""}${typeClass}"
          data-layer="${layer}" data-neuron="${neuron}" role="button" tabindex="0"
          aria-label="Select ${layer === 2 ? label : `hidden layer ${layer + 1} neuron ${neuron + 1}`}"
          aria-pressed="${selected}">
        <circle class="neuron-node" cx="${x}" cy="${y}" r="31"/>
        <text class="node-title node-activation" x="${x}" y="${y + 4}" text-anchor="middle">${activation}</text>
        <text class="operation-label" x="${x}" y="${operationY}" text-anchor="middle">${label}</text>
        <circle class="node-hit" cx="${x}" cy="${y}" r="36"/></g>`;
    }
  }

  $("networkDiagram").innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img"
      aria-label="Selectable network diagram with the selected neuron's incoming weights and bias">
    ${mobile
      ? `<text class="stage-label" x="180" y="14" text-anchor="middle">input x</text>
         <text class="stage-label" x="180" y="174" text-anchor="middle">hidden 1 · affine + ReLU</text>
         <text class="stage-label" x="180" y="334" text-anchor="middle">hidden 2 · affine + ReLU</text>
         <text class="stage-label" x="180" y="494" text-anchor="middle">output scores</text>`
      : `<text class="stage-label" x="54" y="14" text-anchor="middle">input x</text>
         <text class="stage-label" x="270" y="14" text-anchor="middle">hidden 1 · affine + ReLU</text>
         <text class="stage-label" x="470" y="14" text-anchor="middle">hidden 2 · affine + ReLU</text>
         <text class="stage-label" x="655" y="14" text-anchor="middle">output scores</text>`}
    ${edges}${labels}${nodes}
  </svg>`;
}

function selectDiagramNode(layer, neuron) {
  state.selectedLayer = layer;
  state.selectedNeuron = neuron;
  syncParameterEditor();
}

function syncParameterEditor() {
  $("selectedName").textContent = selectedDisplayName();
  $("selectedFormula").innerHTML = selectedFormula();
  const values = selectedValues();
  const trained = selectedValues(TRAINED);

  for (let index = 0; index < 3; index++) {
    $(`param${index}Label`).textContent = SOURCE_LABELS[state.selectedLayer][index];
    $(`param${index}`).value = values[index];
    $(`param${index}Num`).value = fmt(values[index]);
    $(`param${index}Trained`).textContent = `initial ${fmt(trained[index])}`;
  }

  renderNetworkDiagram();
}

function setSelectedParameter(index, value) {
  const number = Math.max(-6, Math.min(6, value));
  const block = layerBlock();
  if (index < 2) block.W[state.selectedNeuron][index] = number;
  else block.b[state.selectedNeuron] = number;
  $(`param${index}`).value = number;
  $(`param${index}Num`).value = fmt(number);
  scheduleRecompute(state.selectedLayer);
}

$("networkDiagram").addEventListener("click", (event) => {
  const node = event.target.closest(".diagram-node");
  if (node) selectDiagramNode(+node.dataset.layer, +node.dataset.neuron);
});

$("networkDiagram").addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const node = event.target.closest(".diagram-node");
  if (!node) return;
  event.preventDefault();
  selectDiagramNode(+node.dataset.layer, +node.dataset.neuron);
});

for (let index = 0; index < 3; index++) {
  $(`param${index}`).addEventListener("input", (event) => {
    setSelectedParameter(index, +event.target.value);
  });
  $(`param${index}Num`).addEventListener("input", (event) => {
    const value = Number.parseFloat(event.target.value);
    if (Number.isFinite(value)) setSelectedParameter(index, value);
  });
}

$("resetSelected").addEventListener("click", () => {
  cancelPendingRecompute();
  const key = LAYER_KEYS[state.selectedLayer];
  state.model[key].W[state.selectedNeuron] = TRAINED[key].W[state.selectedNeuron].slice();
  state.model[key].b[state.selectedNeuron] = TRAINED[key].b[state.selectedNeuron];
  syncParameterEditor();
  renderAll(false, state.selectedLayer);
});

$("resetAll").addEventListener("click", () => {
  cancelPendingRecompute();
  state.model = cloneModel(TRAINED);
  syncParameterEditor();
  renderAll(false, 0);
});

function visibilityTraceIndices(key, neuron) {
  if (key === "out") return [neuron];
  return neuron === 0 ? [0, 1] : [2, 3];
}

function attachVisibilityControl(id, key, neuron, divId) {
  $(id).addEventListener("change", (event) => {
    state.visibility[key][neuron] = event.target.checked;
    Plotly.restyle(divId, { visible: event.target.checked }, visibilityTraceIndices(key, neuron));
  });
}

attachVisibilityControl("h1Visible0", "h1", 0, "h1SurfacePlot");
attachVisibilityControl("h1Visible1", "h1", 1, "h1SurfacePlot");
attachVisibilityControl("h2Visible0", "h2", 0, "h2SurfacePlot");
attachVisibilityControl("h2Visible1", "h2", 1, "h2SurfacePlot");
attachVisibilityControl("outVisible0", "out", 0, "outputPlot");
attachVisibilityControl("outVisible1", "out", 1, "outputPlot");

function cameraFromPlot(key) {
  const divId = key === "h1" ? "h1SurfacePlot" : key === "h2" ? "h2SurfacePlot" : "outputPlot";
  const div = $(divId);
  const camera = div._fullLayout && div._fullLayout.scene && div._fullLayout.scene.camera;
  return camera ? structuredClone(camera) : structuredClone(cameras[key]);
}

$("matchViews").addEventListener("click", () => {
  const sourceKey = LAYER_KEYS[state.selectedLayer];
  const camera = cameraFromPlot(sourceKey);
  for (const [key, divId] of [["h1", "h1SurfacePlot"], ["h2", "h2SurfacePlot"], ["out", "outputPlot"]]) {
    cameras[key] = structuredClone(camera);
    Plotly.relayout(divId, { "scene.camera": camera });
  }
});

/* Fullscreen mirrors the Tiny GPS app. Plotly needs an explicit resize
   because entering fullscreen does not necessarily emit a window resize. */
for (const button of document.querySelectorAll(".fs-btn")) {
  button.addEventListener("click", () => {
    const card = button.closest(".plot-card");
    if (document.fullscreenElement) document.exitFullscreen();
    else card.requestFullscreen();
  });
}

document.addEventListener("fullscreenchange", () => {
  for (const id of ["boundaryPlot", "h1SurfacePlot", "h1RegionPlot", "h2SurfacePlot", "h2RegionPlot", "outputPlot"]) {
    const div = $(id);
    if (div && div.data) Plotly.Plots.resize(div);
  }
});

/* Latest-value parameter scheduler: collapse slider bursts and cap the
   expensive surface/map work at roughly seven updates per second. */
let recomputeTimer = null;
let recomputePending = false;
let pendingFromLayer = 2;
let lastRecompute = -Infinity;

function scheduleRecompute(fromLayer) {
  recomputePending = true;
  pendingFromLayer = Math.min(pendingFromLayer, fromLayer);
  $("updateStatus").textContent = "Updating geometry…";
  if (recomputeTimer !== null) return;

  const wait = Math.max(0, 150 - (performance.now() - lastRecompute));
  recomputeTimer = setTimeout(() => {
    recomputeTimer = null;
    if (!recomputePending) return;
    recomputePending = false;
    const from = pendingFromLayer;
    pendingFromLayer = 2;
    lastRecompute = performance.now();
    renderAll(false, from);
  }, wait);
}

function cancelPendingRecompute() {
  if (recomputeTimer !== null) clearTimeout(recomputeTimer);
  recomputeTimer = null;
  recomputePending = false;
  pendingFromLayer = 2;
}

mobileDiagramQuery.addEventListener("change", renderNetworkDiagram);
syncParameterEditor();
renderAll(true, 0);
