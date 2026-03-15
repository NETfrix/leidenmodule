// ============================================================
// chat.js — Rule-based AI chat for answering Leiden questions
// ============================================================

const Chat = (() => {
  let currentStep = 0;

  // Knowledge base: global + per-step entries
  const knowledge = {
    global: [
      {
        triggers: ['what is leiden', 'leiden algorithm', 'explain leiden', 'what does leiden do'],
        response: 'The Leiden algorithm is a community detection method that improves upon the Louvain algorithm. It has three phases per iteration: <strong>local moving</strong> (greedy modularity optimization), <strong>refinement</strong> (splitting poorly-connected communities), and <strong>aggregation</strong> (collapsing communities into super-nodes). The key innovation is the refinement phase, which guarantees all communities are well-connected.'
      },
      {
        triggers: ['what is louvain', 'louvain algorithm', 'explain louvain'],
        response: 'The Louvain algorithm is the predecessor to Leiden. It also uses local moving and aggregation, but it <strong>lacks a refinement phase</strong>. This means Louvain can produce badly-connected or even disconnected communities — a problem Leiden was designed to fix.'
      },
      {
        triggers: ['louvain vs leiden', 'difference', 'better', 'why leiden', 'why not louvain'],
        response: 'The key difference is the <strong>refinement phase</strong>. Louvain skips it, which means it can produce communities with bottlenecks or disconnected parts. Leiden adds refinement after local moving, guaranteeing that every community is internally well-connected. In our example, Louvain would keep {4,5,6,7,8,9} as one community, but Leiden correctly splits it into {4,5,6} and {7,8,9}.'
      },
      {
        triggers: ['modularity', 'what is q', 'what is modularity', 'quality'],
        response: 'Modularity Q measures how good a partition is. It compares the actual edge density within communities to what you\'d expect in a random graph:<br><br>$$Q = \\frac{1}{2m} \\sum_{ij} \\left[ A_{ij} - \\frac{k_i k_j}{2m} \\right] \\delta(c_i, c_j)$$<br><br>Higher Q means better community structure. Q ranges from -0.5 to 1, with values above 0.3 typically indicating good structure.',
        hasFormula: true
      },
      {
        triggers: ['gamma', 'resolution', 'resolution parameter'],
        response: 'The resolution parameter γ (gamma) controls the granularity of communities. With γ = 1 (default), you get standard modularity optimization. Higher γ produces <strong>more, smaller</strong> communities. Lower γ produces <strong>fewer, larger</strong> ones. In the refinement formula:<br><br>$$e_{v,S} - \\gamma \\cdot \\frac{k_v \\cdot K_S}{2m} > 0$$<br><br>A higher γ makes it harder for nodes to join a sub-community, leading to finer-grained splits.',
        hasFormula: true
      },
      {
        triggers: ['delta q', 'modularity gain', 'how move'],
        response: 'The modularity gain ΔQ from moving node i to community C is:<br><br>$$\\Delta Q = \\frac{\\Sigma_{in} + 2k_{i,in}}{2m} - \\left(\\frac{\\Sigma_{tot} + k_i}{2m}\\right)^2 - \\frac{\\Sigma_{in}}{2m} + \\left(\\frac{\\Sigma_{tot}}{2m}\\right)^2 + \\left(\\frac{k_i}{2m}\\right)^2$$<br><br>If ΔQ > 0, moving the node increases modularity and the algorithm makes the move.',
        hasFormula: true
      },
      {
        triggers: ['refinement', 'refine', 'refinement phase', 'what is refinement'],
        response: 'The refinement phase re-examines each community found by local moving. It starts with every node as a singleton and then merges nodes into sub-communities only if they are <strong>sufficiently well-connected</strong>:<br><br>$$e_{v,S} - \\gamma \\cdot \\frac{k_v \\cdot K_S}{2m} > 0$$<br><br>This prevents nodes from being in a community they\'re barely connected to, fixing the main weakness of Louvain.',
        hasFormula: true
      },
      {
        triggers: ['aggregation', 'aggregate', 'super-node', 'collapse'],
        response: 'In the aggregation phase, each community is collapsed into a single <strong>super-node</strong>. The internal edge weight of a super-node equals the sum of edges within that community. Edges between super-nodes have weights equal to the sum of inter-community edges. The algorithm then repeats local moving on this coarsened graph.'
      },
      {
        triggers: ['converge', 'convergence', 'when stop', 'terminate'],
        response: 'The algorithm converges when a full iteration (local moving → refinement → aggregation) produces no changes to the partition. In practice, this typically happens in 2-5 iterations for most real-world networks.'
      },
      {
        triggers: ['connected', 'connectivity', 'well-connected', 'guarantee', 'disconnected'],
        response: 'Leiden guarantees that all communities are <strong>γ-connected</strong>. This means for every subset S of a community C:<br><br>$$\\sum_{v \\in S} e_{v, C \\setminus S} > \\gamma \\cdot \\frac{K_S \\cdot K_{C \\setminus S}}{2m}$$<br><br>In other words, you cannot find a subset that\'s poorly connected to the rest of its community. This is a stronger guarantee than just being "connected" in the graph-theory sense.',
        hasFormula: true
      },
      {
        triggers: ['degree', 'what is k', 'k_i'],
        response: 'The degree k<sub>i</sub> of a node is the number of edges connected to it. In our graph: k₀=3, k₁=3, k₂=3, k₃=4, k₄=3, k₅=2, k₆=3, k₇=3, k₈=1, k₉=1. The total degree sum is 2m = 26 (since each edge contributes to two node degrees).'
      },
      {
        triggers: ['edge', 'how many edges', 'total edges'],
        response: 'Our example graph has <strong>m = 13</strong> edges total. Community A has 6 internal edges (it\'s a complete graph on 4 nodes), B has 3 internal edges (triangle), and C has 2 internal edges (star). The remaining 2 edges are bridges: 3→4 and 6→7.'
      },
    ],

    // Step-specific knowledge
    0: [
      {
        triggers: ['graph', 'example', 'network', 'nodes'],
        response: 'This is a 10-node graph with 13 edges. It has three natural communities: a clique {0,1,2,3}, a triangle {4,5,6}, and a star {7,8,9}. The tricky part is that nodes 4-9 are connected via bridges, and Louvain might merge them into a single community.'
      },
    ],
    1: [
      {
        triggers: ['singleton', 'initial', 'start', 'q = 0', 'beginning'],
        response: 'At the start, every node is in its own community. Since no two different nodes share a community, the Kronecker delta δ(c<sub>i</sub>, c<sub>j</sub>) = 0 for all pairs i ≠ j. This makes Q = 0. The algorithm needs to find a better partition.'
      },
      {
        triggers: ['kronecker', 'delta function', 'indicator'],
        response: 'The Kronecker delta δ(c<sub>i</sub>, c<sub>j</sub>) is an indicator function: it equals 1 if nodes i and j are in the <strong>same community</strong>, and 0 otherwise. It acts as a filter in the modularity sum — we only count pairs of nodes that are in the same community.'
      },
    ],
    2: [
      {
        triggers: ['different node', 'different order', 'what if', 'chose different', 'order matter'],
        response: 'Great question! The order of node processing <strong>does affect intermediate states</strong> but the Leiden algorithm is designed to converge to a high-quality partition regardless. If node 7 were processed before nodes 4-6, it might initially form a separate community with 8 and 9. However, the refinement phase would still catch any poorly-connected merges. The key insight is: <strong>local moving is greedy and order-dependent, but refinement corrects its mistakes</strong>.'
      },
      {
        triggers: ['node 7', 'why 7 move', 'node 7 join'],
        response: 'Node 7 joined community {4,5,6} because the modularity gain ΔQ was positive (≈0.019). Node 7 connects to node 6, and since 6 is in a community with 4 and 5, the algorithm saw it as beneficial. However, node 7\'s connection to {4,5,6} is weak — just one edge via node 6. This is exactly the kind of mistake that refinement fixes.'
      },
      {
        triggers: ['node 8', 'node 9', 'why 8', 'why 9'],
        response: 'Nodes 8 and 9 each connect only to node 7 (degree = 1). When node 7 joined community {4,5,6}, nodes 8 and 9 followed because their only neighbor was in that community. Moving them there gave a small positive ΔQ. But they have <strong>zero direct edges</strong> to nodes 4, 5, or 6 — they\'re connected only through the bottleneck at node 7.'
      },
      {
        triggers: ['sigma in', 'sigma tot', 'formula values', 'numbers'],
        response: 'For moving node 7 into {4,5,6}:<br>• Σ<sub>in</sub> = 3 (edges: 4-5, 4-6, 5-6)<br>• Σ<sub>tot</sub> = 3+2+3 = 8 (sum of degrees of 4,5,6)<br>• k₇ = 3 (edges: 6-7, 7-8, 7-9)<br>• k<sub>7,in</sub> = 1 (only edge 6-7 connects to the community)<br>• 2m = 26<br><br>ΔQ ≈ 0.019 > 0, so the move is accepted.'
      },
    ],
    3: [
      {
        triggers: ['articulation', 'bottleneck', 'bridge', 'cut vertex', 'single point'],
        response: 'Node 7 is an <strong>articulation point</strong> (or cut vertex) within community {4,5,6,7,8,9}. Removing node 7 would disconnect {8,9} from {4,5,6}. Similarly, the edge 6→7 is a <strong>bridge edge</strong>. This structural weakness is exactly what the refinement phase detects and fixes.'
      },
      {
        triggers: ['why split', 'why separate', 'why not keep'],
        response: 'Keeping {4,5,6,7,8,9} as one community violates the connectivity guarantee. The subsets {4,5,6} and {7,8,9} are connected only by a single edge (6→7). The refinement criterion checks whether each node is sufficiently connected to its sub-community. Nodes 8 and 9 have zero edges to {4,5,6}, so they clearly don\'t belong together.'
      },
    ],
    4: [
      {
        triggers: ['why node 4', 'why 4 first', 'order', 'processing order'],
        response: 'In the Leiden algorithm, nodes within a community are processed in a random order during refinement. We show them in numerical order for clarity, but in practice the order is randomized. The final result is the same because the probabilistic selection ensures well-connected sub-communities regardless of order.'
      },
      {
        triggers: ['formula', 'criterion', 'compute', 'calculate', 'how decide'],
        response: 'The refinement criterion for node v joining sub-community S is:<br><br>$$e_{v,S} - \\gamma \\cdot \\frac{k_v \\cdot K_S}{2m} > 0$$<br><br>The algorithm computes this for every neighboring sub-community. If multiple are positive, it picks one <strong>proportionally</strong> to the criterion value — higher values are more likely to be chosen. This is what makes the critical difference for node 7.',
        hasFormula: true
      },
      {
        triggers: ['different node', 'what if', 'chose different', 'alternative', 'node 7 join', 'what if 7'],
        response: 'What if node 7 had joined {4,5,6} instead? Its criterion was only <strong>0.077</strong> (4.2% probability). If it did join, nodes 8 and 9 would have no positive criterion to join {4,5,6,7} — they\'d stay as singletons or form their own pair. Either way, the community would still be better than Louvain\'s result. But the probabilistic approach makes this unlikely: 95.8% of the time, node 7 joins {8} or {9} instead.'
      },
      {
        triggers: ['probabilistic', 'random', 'probability', 'why random', 'why not greedy'],
        response: 'The probabilistic selection is key to Leiden\'s quality guarantee. A greedy approach (always picking the highest criterion) could get trapped in local optima. By selecting proportionally, the algorithm explores different groupings. In our example, node 7\'s criterion for {4,5,6} is 0.077 vs 0.885 for {8} — that\'s a 4% vs 48% chance. The randomness strongly favors the better grouping while still allowing exploration.'
      },
      {
        triggers: ['singleton', 'why start over', 'reset', 'why singletons'],
        response: 'Starting from singletons is crucial. If refinement started from the local moving result, it could only <em>split</em> existing groups. By resetting to singletons and rebuilding, it can find completely new sub-community structures. This is what allows Leiden to discover that {4,5,6} and {7,8,9} are better as separate groups — something that would be hard to find by just splitting {4,5,6,7,8,9}.'
      },
      {
        triggers: ['play', 'autoplay', 'controls', 'navigate'],
        response: 'Use the controls below the graph to navigate through the refinement sub-steps. Click the <strong>Play</strong> button to auto-advance every 4 seconds, or use the arrow buttons to step through manually. Each sub-step shows one node being processed with the full formula computation.'
      },
    ],
    5: [
      {
        triggers: ['verify', 'check', 'correct', 'proof'],
        response: 'We can verify the split by checking the refinement criterion for each node:<br><br>In community B = {4,5,6}: each node has 2 internal edges and degrees 2-3. All criteria are strongly positive.<br><br>In community C = {7,8,9}: node 7 has 2 internal edges (to 8 and 9), node 8 has 1 (to 7), node 9 has 1 (to 7). All criteria are positive.<br><br>Cross-community check: node 8 has 0 edges to {4,5,6} → criterion is negative. Correct split!'
      },
    ],
    6: [
      {
        triggers: ['super-node', 'how aggregate', 'collapse', 'weight'],
        response: 'Each community becomes a super-node:<br>• Super-node A (from {0,1,2,3}): self-loop weight = 6 (internal edges), total degree = 13<br>• Super-node B (from {4,5,6}): self-loop weight = 3, total degree = 8<br>• Super-node C (from {7,8,9}): self-loop weight = 2, total degree = 5<br><br>Edge A↔B has weight 1 (the 3→4 bridge). Edge B↔C has weight 1 (the 6→7 bridge). The algorithm then runs local moving on this 3-node graph.'
      },
      {
        triggers: ['second pass', 'iterate again', 'next iteration', 'repeat'],
        response: 'On the aggregated 3-node graph, local moving checks if merging any pair of super-nodes improves Q. It doesn\'t — merging A and B would decrease Q because the bridge has weight 1 vs. expected weight (13·8)/26 = 4. The actual connection is much weaker than expected, so the algorithm converges.'
      },
    ],
    7: [
      {
        triggers: ['final', 'result', 'q value', 'modularity score'],
        response: 'The final modularity is Q = 0.465. This is a strong result — values above 0.3 generally indicate meaningful community structure. The partition is: A = {0,1,2,3} (dense clique), B = {4,5,6} (triangle), C = {7,8,9} (star). Every community is well-connected internally.'
      },
      {
        triggers: ['real world', 'applications', 'use case', 'practical'],
        response: 'The Leiden algorithm is widely used in: <strong>bioinformatics</strong> (single-cell RNA sequencing analysis, e.g., in the Scanpy package), <strong>social network analysis</strong> (detecting groups in Facebook/Twitter networks), <strong>neuroscience</strong> (brain connectivity parcellation), and <strong>citation networks</strong> (identifying research communities). It scales to networks with millions of nodes.'
      },
      {
        triggers: ['complexity', 'runtime', 'fast', 'speed', 'big o'],
        response: 'Leiden runs in O(L·n) time per iteration, where L is the number of iterations and n is the number of nodes. In practice, it converges in very few iterations (typically 2-5). The aggregation step significantly reduces graph size at each level, making it efficient on large networks. It\'s comparable to Louvain in speed but produces better results.'
      },
    ],
  };

  // Fallback responses when no match is found
  const fallbacks = [
    'I\'m not sure about that. Try asking about modularity, the refinement phase, or why a specific node moved.',
    'Could you rephrase that? I can answer questions about the Leiden algorithm, its formulas, or what happened at each step.',
    'I don\'t have a specific answer for that. Some things you can ask: "What is modularity?", "Why is refinement needed?", "What if the algorithm chose a different node?"',
  ];
  let fallbackIdx = 0;

  function setStep(step) {
    currentStep = step;
  }

  function getResponse(input) {
    const lower = input.toLowerCase().trim();
    if (!lower) return null;

    // Score all entries (step-specific first, then global)
    let bestScore = 0;
    let bestResponse = null;

    const stepEntries = knowledge[currentStep] || [];
    const allEntries = [...stepEntries.map(e => ({ ...e, bonus: 2 })), ...knowledge.global.map(e => ({ ...e, bonus: 0 }))];

    for (const entry of allEntries) {
      let score = entry.bonus;
      for (const trigger of entry.triggers) {
        if (lower.includes(trigger)) {
          score += trigger.split(' ').length * 2; // longer matches score higher
        } else {
          // Check partial word matches
          const words = trigger.split(' ');
          for (const word of words) {
            if (lower.includes(word) && word.length > 2) {
              score += 1;
            }
          }
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestResponse = entry.response;
      }
    }

    if (bestScore >= 2) {
      return bestResponse;
    }

    // Fallback
    const fb = fallbacks[fallbackIdx % fallbacks.length];
    fallbackIdx++;
    return fb;
  }

  function addMessage(text, isUser) {
    const container = document.getElementById('chat-messages');
    const msg = document.createElement('div');
    msg.className = `chat-msg ${isUser ? 'user' : 'bot'}`;
    msg.innerHTML = `<div class="msg-content">${text}</div>`;
    container.appendChild(msg);
    container.scrollTop = container.scrollHeight;

    // Render KaTeX in new message
    if (!isUser) {
      renderMathInElement(msg, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false },
        ],
        throwOnError: false
      });
    }
  }

  function handleSend() {
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if (!text) return;

    addMessage(text, true);
    input.value = '';

    // Small delay for natural feel
    setTimeout(() => {
      const response = getResponse(text);
      addMessage(response, false);
    }, 300);
  }

  function init() {
    document.getElementById('chat-send').addEventListener('click', handleSend);
    document.getElementById('chat-input').addEventListener('keydown', e => {
      if (e.key === 'Enter') handleSend();
    });

    // Mobile toggle
    document.getElementById('chat-fab').addEventListener('click', () => {
      document.getElementById('chat-panel').classList.toggle('open');
    });
    document.getElementById('chat-toggle').addEventListener('click', () => {
      document.getElementById('chat-panel').classList.remove('open');
    });
  }

  return { init, setStep, getResponse, handleSend, addMessage };
})();
