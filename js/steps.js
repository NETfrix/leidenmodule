// ============================================================
// steps.js — Step definitions, formulas, narrative, graph states
// ============================================================

const GRAPH_DATA = {
  nodes: [
    { id: 0, x: 120, y: 180 },
    { id: 1, x: 200, y: 100 },
    { id: 2, x: 200, y: 260 },
    { id: 3, x: 300, y: 180 },
    { id: 4, x: 420, y: 140 },
    { id: 5, x: 480, y: 60 },
    { id: 6, x: 540, y: 160 },
    { id: 7, x: 620, y: 260 },
    { id: 8, x: 720, y: 200 },
    { id: 9, x: 720, y: 320 },
  ],
  edges: [
    // Community A internal (dense clique)
    { source: 0, target: 1, weight: 1 },
    { source: 0, target: 2, weight: 1 },
    { source: 1, target: 2, weight: 1 },
    { source: 1, target: 3, weight: 1 },
    { source: 2, target: 3, weight: 1 },
    { source: 0, target: 3, weight: 1 },
    // Community B internal (triangle)
    { source: 4, target: 5, weight: 1 },
    { source: 4, target: 6, weight: 1 },
    { source: 5, target: 6, weight: 1 },
    // Community C internal (star through 7, NO edge between 8 and 9)
    { source: 7, target: 8, weight: 1 },
    { source: 7, target: 9, weight: 1 },
    // Bridges
    { source: 3, target: 4, weight: 1 },  // A-B bridge
    { source: 6, target: 7, weight: 1 },  // B-C bridge
  ]
};

// Total edges m = 13, so 2m = 26
// Degrees: 0→3, 1→3, 2→3, 3→4, 4→3, 5→2, 6→3, 7→3, 8→1, 9→1
const TOTAL_EDGES = 13;
const TWO_M = 26;
const DEGREES = [3, 3, 3, 4, 3, 2, 3, 3, 1, 1];

const COMMUNITY_COLORS = {
  A: '#6c8cff',
  B: '#ff6b9d',
  C: '#50e3c2',
  D: '#f5a623',
  merged: '#c77dff',
};

// Community assignments at each step
const STEP_COMMUNITIES = [
  // Step 0: each node is its own community
  { 0:'0', 1:'1', 2:'2', 3:'3', 4:'4', 5:'5', 6:'6', 7:'7', 8:'8', 9:'9' },
  // Step 1: still individual (showing modularity concept)
  { 0:'0', 1:'1', 2:'2', 3:'3', 4:'4', 5:'5', 6:'6', 7:'7', 8:'8', 9:'9' },
  // Step 2: after local moving — A merges, B+C merge into one
  { 0:'A', 1:'A', 2:'A', 3:'A', 4:'BC', 5:'BC', 6:'BC', 7:'BC', 8:'BC', 9:'BC' },
  // Step 3: same as step 2 (theory explanation)
  { 0:'A', 1:'A', 2:'A', 3:'A', 4:'BC', 5:'BC', 6:'BC', 7:'BC', 8:'BC', 9:'BC' },
  // Step 4: refinement walkthrough — starts same, sub-steps change it
  { 0:'A', 1:'A', 2:'A', 3:'A', 4:'BC', 5:'BC', 6:'BC', 7:'BC', 8:'BC', 9:'BC' },
  // Step 5: after refinement — BC split into B and C
  { 0:'A', 1:'A', 2:'A', 3:'A', 4:'B', 5:'B', 6:'B', 7:'C', 8:'C', 9:'C' },
  // Step 6: aggregation — 3 super-nodes
  { 0:'A', 1:'A', 2:'A', 3:'A', 4:'B', 5:'B', 6:'B', 7:'C', 8:'C', 9:'C' },
  // Step 7: final result
  { 0:'A', 1:'A', 2:'A', 3:'A', 4:'B', 5:'B', 6:'B', 7:'C', 8:'C', 9:'C' },
];

// ============================================================
// Refinement sub-steps (used by step 4)
// ============================================================
const REFINEMENT_SUBSTEPS = [
  // Sub-step 0: Initialization
  {
    title: 'Initialization — All Singletons',
    communities: { 0:'A', 1:'A', 2:'A', 3:'A', 4:'s4', 5:'s5', 6:'s6', 7:'s7', 8:'s8', 9:'s9' },
    activeNode: null,
    content: `
<h3>Refinement begins on community {4, 5, 6, 7, 8, 9}</h3>
<p>The algorithm <strong>resets every node in this community to its own singleton sub-community</strong>. Community A = {0,1,2,3} is not affected — it passed the connectivity check.</p>

<div class="highlight-box">
  <strong>Current sub-communities:</strong><br>
  {4}, {5}, {6}, {7}, {8}, {9} — each node alone
</div>

<p>Now the algorithm will visit each node and decide whether to merge it into a neighboring sub-community, using the refinement criterion:</p>

<div class="formula-block" id="formula-refine-init"></div>
<p class="formula-label">A node v merges into sub-community S only if this is positive (with &gamma; = 1)</p>

<p>Nodes are processed one at a time. The algorithm picks the sub-community with the <strong>highest positive criterion value</strong> (probabilistically, weighted by the criterion).</p>
    `,
    formulas: [
      { id: 'formula-refine-init', tex: 'e_{v,S} - \\gamma \\cdot \\frac{k_v \\cdot K_S}{2m} > 0' }
    ]
  },

  // Sub-step 1: Process Node 4
  {
    title: 'Processing Node 4',
    communities: { 0:'A', 1:'A', 2:'A', 3:'A', 4:'B', 5:'B', 6:'s6', 7:'s7', 8:'s8', 9:'s9' },
    activeNode: 4,
    content: `
<h3>Node 4 — checking neighbors</h3>
<p>Node 4 is a singleton. Its neighbors <strong>within the community</strong> are nodes 5 and 6 (both singletons).</p>

<p><strong>Try joining {5}:</strong></p>
<div class="formula-block" id="formula-r-4-5"></div>
<div class="number-values">
  e<sub>4,{5}</sub> = <span class="val">1</span> (edge 4–5 exists)<br>
  k₄ = <span class="val">3</span>, K<sub>{5}</sub> = <span class="val">2</span><br>
  Criterion: 1 − 1 · (3 · 2) / 26 = 1 − 0.231 = <span class="val" style="color:#4caf50">0.769 &gt; 0 ✓</span>
</div>

<p><strong>Try joining {6}:</strong></p>
<div class="formula-block" id="formula-r-4-6"></div>
<div class="number-values">
  e<sub>4,{6}</sub> = <span class="val">1</span> (edge 4–6 exists)<br>
  k₄ = <span class="val">3</span>, K<sub>{6}</sub> = <span class="val">3</span><br>
  Criterion: 1 − 1 · (3 · 3) / 26 = 1 − 0.346 = <span class="val" style="color:#4caf50">0.654 &gt; 0 ✓</span>
</div>

<div class="highlight-box">
  Both are positive. The algorithm picks <strong>proportionally</strong> to the criterion values. Sub-community {5} has the higher weight (0.769 vs 0.654).<br><br>
  <strong>Decision:</strong> Node 4 merges with node 5 → sub-community <span style="color:${COMMUNITY_COLORS.B}">{4, 5}</span>
</div>
    `,
    formulas: [
      { id: 'formula-r-4-5', tex: 'e_{4,\\{5\\}} - \\gamma \\cdot \\frac{k_4 \\cdot K_{\\{5\\}}}{2m} = 1 - 1 \\cdot \\frac{3 \\cdot 2}{26} = 0.769 > 0\\;\\checkmark' },
      { id: 'formula-r-4-6', tex: 'e_{4,\\{6\\}} - \\gamma \\cdot \\frac{k_4 \\cdot K_{\\{6\\}}}{2m} = 1 - 1 \\cdot \\frac{3 \\cdot 3}{26} = 0.654 > 0\\;\\checkmark' }
    ]
  },

  // Sub-step 2: Process Node 6
  {
    title: 'Processing Node 6',
    communities: { 0:'A', 1:'A', 2:'A', 3:'A', 4:'B', 5:'B', 6:'B', 7:'s7', 8:'s8', 9:'s9' },
    activeNode: 6,
    content: `
<h3>Node 6 — checking neighbors</h3>
<p>Node 6 is still a singleton. Its neighbors within the community: nodes 4 and 5 (in sub-community <span style="color:${COMMUNITY_COLORS.B}">{4,5}</span>) and node 7 (singleton).</p>

<p><strong>Try joining {4, 5}:</strong></p>
<div class="formula-block" id="formula-r-6-45"></div>
<div class="number-values">
  e<sub>6,{4,5}</sub> = <span class="val">2</span> (edges 6–4 and 6–5)<br>
  k₆ = <span class="val">3</span>, K<sub>{4,5}</sub> = <span class="val">3 + 2 = 5</span><br>
  Criterion: 2 − 1 · (3 · 5) / 26 = 2 − 0.577 = <span class="val" style="color:#4caf50">1.423 &gt; 0 ✓ Strong!</span>
</div>

<p><strong>Try joining {7}:</strong></p>
<div class="formula-block" id="formula-r-6-7"></div>
<div class="number-values">
  e<sub>6,{7}</sub> = <span class="val">1</span> (edge 6–7)<br>
  k₆ = <span class="val">3</span>, K<sub>{7}</sub> = <span class="val">3</span><br>
  Criterion: 1 − 1 · (3 · 3) / 26 = 1 − 0.346 = <span class="val" style="color:#4caf50">0.654 &gt; 0 ✓</span>
</div>

<div class="highlight-box">
  Both positive, but {4,5} has a <strong>much stronger</strong> criterion (1.423 vs 0.654). Node 6 has <em>two</em> edges into {4,5} but only <em>one</em> to {7}.<br><br>
  <strong>Decision:</strong> Node 6 merges into <span style="color:${COMMUNITY_COLORS.B}">{4, 5}</span> → sub-community <span style="color:${COMMUNITY_COLORS.B}">{4, 5, 6}</span>
</div>
    `,
    formulas: [
      { id: 'formula-r-6-45', tex: 'e_{6,\\{4,5\\}} - \\gamma \\cdot \\frac{k_6 \\cdot K_{\\{4,5\\}}}{2m} = 2 - 1 \\cdot \\frac{3 \\cdot 5}{26} = 1.423 > 0\\;\\checkmark' },
      { id: 'formula-r-6-7', tex: 'e_{6,\\{7\\}} - \\gamma \\cdot \\frac{k_6 \\cdot K_{\\{7\\}}}{2m} = 1 - 1 \\cdot \\frac{3 \\cdot 3}{26} = 0.654 > 0\\;\\checkmark' }
    ]
  },

  // Sub-step 3: Process Node 7 — THE CRITICAL DECISION
  {
    title: 'Node 7 — The Critical Decision',
    communities: { 0:'A', 1:'A', 2:'A', 3:'A', 4:'B', 5:'B', 6:'B', 7:'s7', 8:'s8', 9:'s9' },
    activeNode: 7,
    content: `
<h3>Node 7 — the bottleneck node</h3>
<p>This is the <strong>key moment</strong> of the refinement. Node 7 connects to node 6 (in <span style="color:${COMMUNITY_COLORS.B}">{4,5,6}</span>) and to singletons 8 and 9.</p>

<p><strong>Try joining {4, 5, 6}:</strong></p>
<div class="formula-block" id="formula-r-7-456"></div>
<div class="number-values">
  e<sub>7,{4,5,6}</sub> = <span class="val">1</span> (only edge 7–6)<br>
  k₇ = <span class="val">3</span>, K<sub>{4,5,6}</sub> = <span class="val">3 + 2 + 3 = 8</span><br>
  Criterion: 1 − 1 · (3 · 8) / 26 = 1 − 0.923 = <span class="val" style="color:#ff9800">0.077 — barely positive!</span>
</div>

<div class="highlight-box warning">
  <strong>Only 0.077!</strong> Node 7 has just <em>one</em> edge to all of {4,5,6}, but the expected number of edges in a random graph would be 0.923. The actual connection barely exceeds the expectation.
</div>

<p><strong>Try joining {8}:</strong></p>
<div class="formula-block" id="formula-r-7-8"></div>
<div class="number-values">
  e<sub>7,{8}</sub> = <span class="val">1</span> (edge 7–8), k₇ = <span class="val">3</span>, K<sub>{8}</sub> = <span class="val">1</span><br>
  Criterion: 1 − 1 · (3 · 1) / 26 = 1 − 0.115 = <span class="val" style="color:#4caf50">0.885 &gt; 0 ✓</span>
</div>

<p><strong>Try joining {9}:</strong></p>
<div class="formula-block" id="formula-r-7-9"></div>
<div class="number-values">
  e<sub>7,{9}</sub> = <span class="val">1</span> (edge 7–9), k₇ = <span class="val">3</span>, K<sub>{9}</sub> = <span class="val">1</span><br>
  Criterion: 1 − 1 · (3 · 1) / 26 = 1 − 0.115 = <span class="val" style="color:#4caf50">0.885 &gt; 0 ✓</span>
</div>

<h3>Probabilistic selection</h3>
<div class="number-values">
  Weights: {4,5,6} → <span class="val" style="color:#ff9800">0.077</span> (4.2%),
  {8} → <span class="val" style="color:#4caf50">0.885</span> (47.9%),
  {9} → <span class="val" style="color:#4caf50">0.885</span> (47.9%)
</div>

<div class="highlight-box">
  Node 7 is <strong>~12× more likely</strong> to join {8} or {9} than {4,5,6}. The single bridge edge 6→7 is simply not strong enough.<br><br>
  <strong>Decision:</strong> Node 7 merges with node 8 → sub-community <span style="color:${COMMUNITY_COLORS.C}">{7, 8}</span>
</div>

<p>This is the <strong>core insight</strong> of Leiden: the refinement criterion uses a probabilistic approach weighted by connection strength, naturally avoiding poorly-connected merges that Louvain would blindly accept.</p>
    `,
    formulas: [
      { id: 'formula-r-7-456', tex: 'e_{7,\\{4,5,6\\}} - \\gamma \\cdot \\frac{k_7 \\cdot K_{\\{4,5,6\\}}}{2m} = 1 - 1 \\cdot \\frac{3 \\cdot 8}{26} = 0.077' },
      { id: 'formula-r-7-8', tex: 'e_{7,\\{8\\}} - \\gamma \\cdot \\frac{k_7 \\cdot K_{\\{8\\}}}{2m} = 1 - 1 \\cdot \\frac{3 \\cdot 1}{26} = 0.885 > 0\\;\\checkmark' },
      { id: 'formula-r-7-9', tex: 'e_{7,\\{9\\}} - \\gamma \\cdot \\frac{k_7 \\cdot K_{\\{9\\}}}{2m} = 1 - 1 \\cdot \\frac{3 \\cdot 1}{26} = 0.885 > 0\\;\\checkmark' }
    ]
  },

  // Sub-step 4: Process Node 9
  {
    title: 'Processing Node 9',
    communities: { 0:'A', 1:'A', 2:'A', 3:'A', 4:'B', 5:'B', 6:'B', 7:'C', 8:'C', 9:'C' },
    activeNode: 9,
    content: `
<h3>Node 9 — the last singleton</h3>
<p>Node 9's only neighbor within the community is node 7, which is now in sub-community <span style="color:${COMMUNITY_COLORS.C}">{7, 8}</span>.</p>

<p><strong>Try joining {7, 8}:</strong></p>
<div class="formula-block" id="formula-r-9-78"></div>
<div class="number-values">
  e<sub>9,{7,8}</sub> = <span class="val">1</span> (edge 9–7)<br>
  k₉ = <span class="val">1</span>, K<sub>{7,8}</sub> = <span class="val">3 + 1 = 4</span><br>
  Criterion: 1 − 1 · (1 · 4) / 26 = 1 − 0.154 = <span class="val" style="color:#4caf50">0.846 &gt; 0 ✓</span>
</div>

<p><strong>Try joining {4, 5, 6}:</strong></p>
<div class="formula-block" id="formula-r-9-456"></div>
<div class="number-values">
  e<sub>9,{4,5,6}</sub> = <span class="val">0</span> (no edges at all!)<br>
  k₉ = <span class="val">1</span>, K<sub>{4,5,6}</sub> = <span class="val">8</span><br>
  Criterion: 0 − 1 · (1 · 8) / 26 = <span class="val" style="color:#ef5350">−0.308 &lt; 0 ✗</span>
</div>

<div class="highlight-box">
  Node 9 has <strong>zero edges</strong> to {4,5,6} — the criterion is <em>negative</em>, confirming it does not belong there.<br><br>
  <strong>Decision:</strong> Node 9 merges into <span style="color:${COMMUNITY_COLORS.C}">{7, 8}</span> → sub-community <span style="color:${COMMUNITY_COLORS.C}">{7, 8, 9}</span>
</div>
    `,
    formulas: [
      { id: 'formula-r-9-78', tex: 'e_{9,\\{7,8\\}} - \\gamma \\cdot \\frac{k_9 \\cdot K_{\\{7,8\\}}}{2m} = 1 - 1 \\cdot \\frac{1 \\cdot 4}{26} = 0.846 > 0\\;\\checkmark' },
      { id: 'formula-r-9-456', tex: 'e_{9,\\{4,5,6\\}} - \\gamma \\cdot \\frac{k_9 \\cdot K_{\\{4,5,6\\}}}{2m} = 0 - 1 \\cdot \\frac{1 \\cdot 8}{26} = -0.308 < 0\\;\\times' }
    ]
  },

  // Sub-step 5: Refinement Complete
  {
    title: 'Refinement Complete',
    communities: { 0:'A', 1:'A', 2:'A', 3:'A', 4:'B', 5:'B', 6:'B', 7:'C', 8:'C', 9:'C' },
    activeNode: null,
    content: `
<h3>Refinement result</h3>
<p>The poorly-connected community {4,5,6,7,8,9} has been correctly split into two well-connected sub-communities:</p>

<div class="highlight-box success">
  <span style="color:${COMMUNITY_COLORS.B}">&#9679;</span> <strong>Sub-community B = {4, 5, 6}</strong> — a dense triangle (every node connected to every other)<br>
  <span style="color:${COMMUNITY_COLORS.C}">&#9679;</span> <strong>Sub-community C = {7, 8, 9}</strong> — a star centered on node 7
</div>

<h3>Why did the split happen?</h3>
<p>The critical moment was <strong>node 7</strong>. Its criterion for joining {4,5,6} was only <span style="color:#ff9800">0.077</span> — just 1 edge where you'd expect 0.923. Meanwhile, its criteria for joining {8} or {9} were <span style="color:#4caf50">0.885</span> each — more than 10× stronger.</p>

<p>The refinement didn't just find that the community <em>could</em> be split — it <strong>quantified exactly how weak</strong> the connection was, and probabilistically chose the better grouping.</p>

<div class="highlight-box">
  <strong>Key insight:</strong> Louvain's local moving accepted node 7 into {4,5,6} because ΔQ was positive (0.019). But the refinement criterion reveals this was a <em>marginal</em> merge — the connection was barely above random chance. Leiden's refinement catches these marginal merges and corrects them.
</div>
    `,
    formulas: []
  },
];


const STEPS = [
  // ===================== STEP 0 =====================
  {
    title: "Introduction: Why the Leiden Algorithm?",
    tag: { text: "Overview", cls: "theory" },
    content: `
<p>Community detection identifies groups of densely connected nodes in a network. The <strong>Louvain algorithm</strong> was the gold standard for years — but it has a critical flaw: it can produce <strong>badly connected or even disconnected communities</strong>.</p>

<p>The <strong>Leiden algorithm</strong> (Traag, Waltman & van Eck, 2019) fixes this by adding a <strong>refinement phase</strong> that guarantees all communities are well-connected.</p>

<h3>The Algorithm at a Glance</h3>
<p>Leiden has three phases per iteration:</p>
<div class="highlight-box">
  <strong>1. Local Moving</strong> — greedily move nodes to maximize modularity.<br>
  <strong>2. Refinement</strong> — check and split poorly-connected communities.<br>
  <strong>3. Aggregation</strong> — collapse communities into super-nodes and repeat.
</div>

<p>The graph on the right shows our <strong>10-node example network</strong>. Each node starts in its own community. Click <strong>Next</strong> to begin.</p>
    `
  },

  // ===================== STEP 1 =====================
  {
    title: "Step 1: The Modularity Formula",
    tag: { text: "Theory", cls: "theory" },
    content: `
<p><strong>Modularity</strong> measures how good a partition is. A high modularity means dense connections within communities and sparse connections between them.</p>

<div class="formula-block" id="formula-modularity"></div>
<p class="formula-label">The modularity function Q</p>

<h3>What each symbol means</h3>
<table class="param-table">
  <tr><th>Symbol</th><th>Meaning</th></tr>
  <tr><td>Q</td><td>Modularity score (higher = better partition)</td></tr>
  <tr><td>m</td><td>Total number of edges in the graph</td></tr>
  <tr><td>A<sub>ij</sub></td><td>1 if there's an edge between i and j, 0 otherwise</td></tr>
  <tr><td>k<sub>i</sub></td><td>Degree of node i (number of edges)</td></tr>
  <tr><td>&delta;(c<sub>i</sub>, c<sub>j</sub>)</td><td>1 if nodes i and j are in the same community, 0 otherwise</td></tr>
</table>

<h3>Plugging in our numbers</h3>
<div class="number-values">
  Total edges: <span class="val">m = 13</span>, so <span class="val">2m = 26</span><br>
  Node degrees: k₀=<span class="val">3</span>, k₁=<span class="val">3</span>, k₂=<span class="val">3</span>, k₃=<span class="val">4</span>, k₄=<span class="val">3</span>, k₅=<span class="val">2</span>, k₆=<span class="val">3</span>, k₇=<span class="val">3</span>, k₈=<span class="val">1</span>, k₉=<span class="val">1</span>
</div>

<p>Right now every node is in its own community, so <strong>&delta;(c<sub>i</sub>, c<sub>j</sub>) = 0</strong> for all pairs and <strong>Q = 0</strong>. The algorithm will try to increase Q by grouping nodes.</p>
    `,
    formulas: [
      { id: 'formula-modularity', tex: 'Q = \\frac{1}{2m} \\sum_{ij} \\left[ A_{ij} - \\frac{k_i k_j}{2m} \\right] \\delta(c_i, c_j)' }
    ]
  },

  // ===================== STEP 2 =====================
  {
    title: "Step 2: Local Moving Phase",
    tag: { text: "Theory", cls: "theory" },
    content: `
<p>In this phase, we visit each node and move it to the <strong>neighboring community</strong> that gives the biggest increase in modularity.</p>

<div class="formula-block" id="formula-delta-q"></div>
<p class="formula-label">Modularity gain &Delta;Q from moving node i to community C</p>

<h3>Symbols explained</h3>
<table class="param-table">
  <tr><th>Symbol</th><th>Meaning</th></tr>
  <tr><td>&Sigma;<sub>in</sub></td><td>Sum of edge weights inside community C</td></tr>
  <tr><td>&Sigma;<sub>tot</sub></td><td>Sum of degrees of all nodes in C</td></tr>
  <tr><td>k<sub>i</sub></td><td>Degree of node i</td></tr>
  <tr><td>k<sub>i,in</sub></td><td>Number of edges from node i to nodes in C</td></tr>
</table>

<h3>What happened in our graph</h3>
<p>The algorithm processes nodes in order. Here's the trace:</p>
<div class="highlight-box">
  <strong>Node 0</strong> → joins community with node 1 (they share an edge, &Delta;Q &gt; 0)<br>
  <strong>Nodes 1, 2, 3</strong> → all merge into community <span style="color:var(--community-a)">A</span> (dense clique)<br>
  <strong>Node 4</strong> → joins 5, forming start of community<br>
  <strong>Nodes 5, 6</strong> → join to form a triangle<br>
  <strong>Node 7</strong> → connects to 6, joins the same community<br>
  <strong>Nodes 8, 9</strong> → connect only to 7, so they also join that community
</div>

<h3>Computing &Delta;Q: moving node 7 into {4,5,6}</h3>
<div class="number-values">
  &Sigma;<sub>in</sub> = <span class="val">3</span> (3 internal edges in {4,5,6}: 4-5, 4-6, 5-6)<br>
  &Sigma;<sub>tot</sub> = <span class="val">3+2+3 = 8</span> (sum of degrees of 4,5,6)<br>
  k₇ = <span class="val">3</span>, k<sub>7,in</sub> = <span class="val">1</span> (only edge 6-7)
</div>

<div class="formula-block" id="formula-delta-q-calc"></div>

<p>Result: <strong>&Delta;Q &approx; 0.019 &gt; 0</strong>, so node 7 moves in. Nodes 8 and 9 follow because they connect to 7.</p>

<div class="highlight-box warning">
  <strong>Problem:</strong> We now have community {4,5,6,7,8,9} — but is it really well-connected? Nodes 8 and 9 only connect through node 7, and node 7 only connects to the rest through node 6. This community has a <strong>bottleneck</strong>.
</div>
    `,
    formulas: [
      { id: 'formula-delta-q', tex: '\\Delta Q = \\frac{\\Sigma_{in} + 2k_{i,in}}{2m} - \\left(\\frac{\\Sigma_{tot} + k_i}{2m}\\right)^2 - \\frac{\\Sigma_{in}}{2m} + \\left(\\frac{\\Sigma_{tot}}{2m}\\right)^2 + \\left(\\frac{k_i}{2m}\\right)^2' },
      { id: 'formula-delta-q-calc', tex: '\\Delta Q = \\frac{3 + 2(1)}{26} - \\left(\\frac{8 + 3}{26}\\right)^2 - \\frac{3}{26} + \\left(\\frac{8}{26}\\right)^2 + \\left(\\frac{3}{26}\\right)^2 \\approx 0.019' }
    ]
  },

  // ===================== STEP 3 =====================
  {
    title: "Step 3: Why Refinement is Needed",
    tag: { text: "Theory", cls: "theory" },
    content: `
<p>The Louvain algorithm would stop here and proceed to aggregation. But look at the <span style="color:${COMMUNITY_COLORS.merged}">purple community</span> {4,5,6,7,8,9}:</p>

<div class="highlight-box warning">
  <strong>The Louvain Problem:</strong> If we remove node 7, the community splits into {4,5,6} and {8,9}. Node 7 is a single point of failure — an <strong>articulation point</strong>. Even worse, node 6→7 is the only bridge between these two groups. The community is <strong>poorly connected</strong>.
</div>

<p>The <strong>Leiden refinement phase</strong> fixes this. Instead of accepting the local moving result, it <em>re-examines each community from scratch</em>.</p>

<h3>The Refinement Formula</h3>
<p>For each community found by local moving, Leiden starts each node in its own <strong>singleton sub-community</strong>. Then it merges nodes into sub-communities using this criterion:</p>

<div class="formula-block" id="formula-refine-criterion"></div>
<p class="formula-label">A node v merges into sub-community S only if this is positive</p>

<h3>Symbols explained</h3>
<table class="param-table">
  <tr><th>Symbol</th><th>Meaning</th></tr>
  <tr><td>e<sub>v,S</sub></td><td>Number of edges from node v to sub-community S</td></tr>
  <tr><td>&gamma;</td><td>Resolution parameter (typically &gamma; = 1)</td></tr>
  <tr><td>k<sub>v</sub></td><td>Degree of node v</td></tr>
  <tr><td>K<sub>S</sub></td><td>Sum of degrees of nodes in sub-community S</td></tr>
  <tr><td>2m</td><td>Twice the total number of edges</td></tr>
</table>

<div class="highlight-box">
  <strong>Intuition:</strong> The term <em>e<sub>v,S</sub></em> is the <em>actual</em> connection strength. The term <em>&gamma; &middot; k<sub>v</sub> &middot; K<sub>S</sub> / 2m</em> is the <em>expected</em> connection under a random graph. A node only merges if its actual connections <strong>exceed</strong> what you'd expect by chance.
</div>

<p>Next, we'll walk through the refinement algorithm <strong>step by step</strong>, watching it process each node and split the community.</p>
    `,
    formulas: [
      { id: 'formula-refine-criterion', tex: 'e_{v,S} - \\gamma \\cdot \\frac{k_v \\cdot K_S}{2m} > 0' }
    ]
  },

  // ===================== STEP 4 =====================
  {
    title: "Step 4: Refinement — Step by Step",
    tag: { text: "Refinement Walkthrough", cls: "interactive" },
    content: `<!-- Content replaced dynamically by Refinement module -->`,
    hasRefinement: true,
  },

  // ===================== STEP 5 =====================
  {
    title: "Step 5: Refinement Result — Verification",
    tag: { text: "Result", cls: "result" },
    content: `
<p>After refinement, the poorly-connected community has been split:</p>

<div class="highlight-box success">
  Community <span style="color:${COMMUNITY_COLORS.B}">B = {4, 5, 6}</span> — a dense triangle<br>
  Community <span style="color:${COMMUNITY_COLORS.C}">C = {7, 8, 9}</span> — a star centered on node 7
</div>

<h3>Verifying with the refinement criterion</h3>
<p>Let's check whether node 8 belongs with {7, 9} (sub-community S) rather than with {4, 5, 6}:</p>

<div class="formula-block" id="formula-verify-8-c"></div>
<p class="formula-label">Node 8's connection to sub-community {7, 9}: positive, so it belongs here</p>

<div class="number-values">
  e<sub>8,{7,9}</sub> = <span class="val">1</span> (edge 8→7)<br>
  k₈ = <span class="val">1</span>, K<sub>{7,9}</sub> = <span class="val">3 + 1 = 4</span><br>
  Criterion: 1 - 1 · (1 · 4) / 26 = 1 - 0.154 = <span class="val">0.846 &gt; 0</span> ✓
</div>

<p>Now check node 8's connection to {4, 5, 6}:</p>
<div class="formula-block" id="formula-verify-8-b"></div>

<div class="number-values">
  e<sub>8,{4,5,6}</sub> = <span class="val">0</span> (no edges from 8 to any of 4,5,6)<br>
  Criterion: 0 - 1 · (1 · 8) / 26 = <span class="val">-0.308 &lt; 0</span> ✗
</div>

<p>Node 8 has <strong>zero</strong> connections to {4,5,6} — it clearly doesn't belong there. The refinement correctly separates the two groups.</p>

<h3>Why Louvain would have failed</h3>
<p>Louvain doesn't have this refinement step. It would keep {4,5,6,7,8,9} as one community, missing the internal structure and violating the connectivity guarantee.</p>
    `,
    formulas: [
      { id: 'formula-verify-8-c', tex: 'e_{8,\\{7,9\\}} - \\gamma \\cdot \\frac{k_8 \\cdot K_{\\{7,9\\}}}{2m} = 1 - 1 \\cdot \\frac{1 \\cdot 4}{26} = 0.846 > 0\\;\\checkmark' },
      { id: 'formula-verify-8-b', tex: 'e_{8,\\{4,5,6\\}} - \\gamma \\cdot \\frac{k_8 \\cdot K_{\\{4,5,6\\}}}{2m} = 0 - 1 \\cdot \\frac{1 \\cdot 8}{26} = -0.308 < 0\\;\\times' }
    ]
  },

  // ===================== STEP 6 =====================
  {
    title: "Step 6: Aggregation Phase",
    tag: { text: "Theory", cls: "theory" },
    content: `
<p>After refinement, each community is <strong>collapsed into a single super-node</strong>. The edges between super-nodes have weights equal to the sum of edges between their constituent nodes.</p>

<h3>Our aggregated graph</h3>
<div class="number-values">
  <strong>Super-node A</strong> (nodes 0,1,2,3): internal weight = <span class="val">6</span>, total degree = <span class="val">13</span><br>
  <strong>Super-node B</strong> (nodes 4,5,6): internal weight = <span class="val">3</span>, total degree = <span class="val">8</span><br>
  <strong>Super-node C</strong> (nodes 7,8,9): internal weight = <span class="val">2</span>, total degree = <span class="val">5</span><br><br>
  Edge A↔B: weight = <span class="val">1</span> (edge 3→4)<br>
  Edge B↔C: weight = <span class="val">1</span> (edge 6→7)
</div>

<h3>Modularity of the aggregated partition</h3>
<p>We compute Q on this 3-community partition using the original formula:</p>

<div class="formula-block" id="formula-q-agg"></div>

<div class="formula-block" id="formula-q-agg-calc"></div>

<div class="number-values">
  Community A contribution: 6/13 - (13/26)² = <span class="val">0.462 - 0.250 = 0.212</span><br>
  Community B contribution: 3/13 - (8/26)² = <span class="val">0.231 - 0.095 = 0.136</span><br>
  Community C contribution: 2/13 - (5/26)² = <span class="val">0.154 - 0.037 = 0.117</span><br>
  <strong>Q = 0.212 + 0.136 + 0.117 = <span class="val">0.465</span></strong>
</div>

<p>The algorithm would now apply local moving to the aggregated graph. Since no super-node wants to merge with another (doing so would decrease Q), the algorithm <strong>converges</strong>.</p>
    `,
    formulas: [
      { id: 'formula-q-agg', tex: 'Q = \\sum_{c} \\left[ \\frac{\\Sigma_{in}^{(c)}}{2m} - \\left( \\frac{\\Sigma_{tot}^{(c)}}{2m} \\right)^2 \\right]' },
      { id: 'formula-q-agg-calc', tex: 'Q = \\left(\\frac{6}{13} - \\left(\\frac{13}{26}\\right)^2\\right) + \\left(\\frac{3}{13} - \\left(\\frac{8}{26}\\right)^2\\right) + \\left(\\frac{2}{13} - \\left(\\frac{5}{26}\\right)^2\\right)' }
    ]
  },

  // ===================== STEP 7 =====================
  {
    title: "Step 7: Final Result & Summary",
    tag: { text: "Result", cls: "result" },
    content: `
<h3>Final Communities</h3>
<div class="highlight-box success">
  <span style="color:${COMMUNITY_COLORS.A}">&#9679;</span> <strong>Community A:</strong> {0, 1, 2, 3} — a dense clique (6 internal edges)<br>
  <span style="color:${COMMUNITY_COLORS.B}">&#9679;</span> <strong>Community B:</strong> {4, 5, 6} — a tight triangle (3 internal edges)<br>
  <span style="color:${COMMUNITY_COLORS.C}">&#9679;</span> <strong>Community C:</strong> {7, 8, 9} — a star structure (2 internal edges)
</div>

<div class="formula-block" id="formula-final-q"></div>

<h3>Leiden vs. Louvain: What Changed?</h3>
<table class="param-table">
  <tr><th>Property</th><th>Louvain</th><th>Leiden</th></tr>
  <tr><td>Communities found</td><td>2 ({0-3}, {4-9})</td><td>3 ({0-3}, {4-6}, {7-9})</td></tr>
  <tr><td>All communities connected?</td><td>No — {4-9} has bottleneck</td><td>Yes — guaranteed</td></tr>
  <tr><td>Modularity Q</td><td>~0.38</td><td><strong>0.465</strong></td></tr>
</table>

<h3>The Leiden Guarantee</h3>
<p>The key theorem of the Leiden algorithm:</p>
<div class="highlight-box">
  <strong>Theorem:</strong> After the refinement phase, every community in the partition is guaranteed to be <strong>&gamma;-connected</strong>: for any subset S of a community, the total connection from S to the rest of the community exceeds what would be expected under a random graph by a factor of &gamma;.
</div>

<div class="formula-block" id="formula-gamma-connected"></div>
<p class="formula-label">The &gamma;-connectivity guarantee: every subset S of community C is well-connected</p>

<h3>Algorithm Summary</h3>
<p>The Leiden algorithm iterates three phases until convergence:</p>
<div class="number-values" style="font-family: var(--font);">
  <strong>1. Local Moving</strong> — greedily maximize modularity<br>
  <strong>2. Refinement</strong> — split poorly-connected communities<br>
  <strong>3. Aggregation</strong> — collapse and repeat
</div>
<p>The refinement phase is what makes Leiden <strong>superior to Louvain</strong>, guaranteeing that all discovered communities are internally well-connected.</p>
    `,
    formulas: [
      { id: 'formula-final-q', tex: 'Q_{\\text{final}} = 0.465' },
      { id: 'formula-gamma-connected', tex: '\\forall\\, S \\subset C:\\quad \\sum_{v \\in S} e_{v, C \\setminus S} \\;>\\; \\gamma \\cdot \\frac{K_S \\cdot K_{C \\setminus S}}{2m}' }
    ]
  },
];
