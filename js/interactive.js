// ============================================================
// interactive.js — Refinement stage interactive challenge
// ============================================================

const Interactive = (() => {
  const CORRECT_SPLIT = new Set([7, 8, 9]);
  const MERGED_COMMUNITY = new Set([4, 5, 6, 7, 8, 9]);
  const GAMMA = 1;
  let hintLevel = 0;
  let solved = false;

  // Adjacency list for quick lookups (within merged community only)
  const adj = {
    4: [5, 6, 3],
    5: [4, 6],
    6: [4, 5, 7],
    7: [6, 8, 9],
    8: [7],
    9: [7],
  };

  function activate() {
    solved = false;
    hintLevel = 0;

    const controls = document.getElementById('interactive-controls');
    controls.classList.remove('hidden');

    document.getElementById('interactive-prompt').innerHTML =
      'Click on nodes in the <span style="color:#c77dff">purple community</span> {4,5,6,7,8,9} to select which nodes should form a <strong>separate sub-community</strong>.';

    document.getElementById('btn-submit-split').classList.remove('hidden');
    document.getElementById('btn-hint').classList.remove('hidden');
    document.getElementById('interactive-feedback').innerHTML = '';

    document.getElementById('btn-submit-split').onclick = submitSplit;
    document.getElementById('btn-hint').onclick = showHint;

    GraphViz.setInteractiveMode(true, onSelectionChange);
    GraphViz.highlightEdges([4, 5, 6, 7, 8, 9]);
  }

  function deactivate() {
    document.getElementById('interactive-controls').classList.add('hidden');
    GraphViz.setInteractiveMode(false, null);
    GraphViz.clearHighlights();
  }

  function onSelectionChange(selected) {
    updateLiveComputation(selected);
  }

  function updateLiveComputation(selected) {
    const liveDiv = document.getElementById('live-computation');
    if (selected.size === 0) {
      liveDiv.innerHTML = 'Select nodes in the graph to see the refinement criterion computed in real time.';
      return;
    }

    const selectedArr = Array.from(selected);
    const remaining = [...MERGED_COMMUNITY].filter(n => !selected.has(n));

    let html = `<strong>Selected sub-community S = {${selectedArr.join(', ')}}</strong><br><br>`;

    // For each selected node, compute criterion against S (excluding self)
    selectedArr.forEach(v => {
      const S_without_v = selectedArr.filter(n => n !== v);
      if (S_without_v.length === 0) {
        html += `Node ${v}: (only node in S, no criterion to compute)<br>`;
        return;
      }

      const e_vS = adj[v].filter(n => S_without_v.includes(n)).length;
      const k_v = DEGREES[v];
      const K_S = S_without_v.reduce((sum, n) => sum + DEGREES[n], 0);
      const expected = GAMMA * (k_v * K_S) / TWO_M;
      const criterion = e_vS - expected;
      const pass = criterion > 0;

      html += `Node ${v} → S\\{${v}}: e<sub>${v},S</sub>=<span class="val">${e_vS}</span>, `;
      html += `&gamma;&middot;k<sub>${v}</sub>&middot;K<sub>S</sub>/2m = ${expected.toFixed(3)} → `;
      html += `<span class="val" style="color:${pass ? '#4caf50' : '#ef5350'}">${criterion.toFixed(3)} ${pass ? '> 0 ✓' : '≤ 0 ✗'}</span><br>`;
    });

    // Also show criterion for remaining nodes against the remaining group
    if (remaining.length > 0 && selectedArr.length > 0) {
      html += `<br><strong>Remaining R = {${remaining.join(', ')}}</strong><br>`;
      remaining.forEach(v => {
        const R_without_v = remaining.filter(n => n !== v);
        if (R_without_v.length === 0) return;
        const e_vR = adj[v].filter(n => R_without_v.includes(n)).length;
        const k_v = DEGREES[v];
        const K_R = R_without_v.reduce((sum, n) => sum + DEGREES[n], 0);
        const expected = GAMMA * (k_v * K_R) / TWO_M;
        const criterion = e_vR - expected;
        const pass = criterion > 0;

        html += `Node ${v} → R\\{${v}}: e<sub>${v},R</sub>=<span class="val">${e_vR}</span>, `;
        html += `criterion = <span class="val" style="color:${pass ? '#4caf50' : '#ef5350'}">${criterion.toFixed(3)} ${pass ? '> 0 ✓' : '≤ 0 ✗'}</span><br>`;
      });
    }

    liveDiv.innerHTML = html;
  }

  function submitSplit() {
    const selected = GraphViz.getSelectedNodes();
    const feedback = document.getElementById('interactive-feedback');

    if (selected.size === 0) {
      feedback.innerHTML = '<span style="color:#ef5350">Please select at least one node.</span>';
      return;
    }

    // Check if the split is correct
    const isCorrect = setsEqual(selected, CORRECT_SPLIT);
    const isAlternate = setsEqual(selected, new Set([4, 5, 6])); // selecting the other side is also valid

    if (isCorrect || isAlternate) {
      solved = true;
      feedback.innerHTML = `
        <div class="highlight-box success" style="margin:0">
          <strong>Correct!</strong> Splitting off {${isCorrect ? '7, 8, 9' : '4, 5, 6'}} creates two well-connected sub-communities.
          The refinement criterion is positive for all nodes within their sub-community.<br>
          Click <strong>Next</strong> to see the verified result.
        </div>`;
      document.getElementById('btn-submit-split').classList.add('hidden');
      document.getElementById('btn-hint').classList.add('hidden');
      // Enable next button
      document.getElementById('btn-next').disabled = false;
    } else {
      // Partial credit: check if it's at least a subset
      const selectedArr = Array.from(selected);
      const allFromC = selectedArr.every(n => CORRECT_SPLIT.has(n));
      const allFromB = selectedArr.every(n => !CORRECT_SPLIT.has(n));

      if (allFromC && selected.size < 3) {
        feedback.innerHTML = '<span style="color:#ff9800">Getting closer! You\'ve selected some of the right nodes, but you\'re missing a few. Think about which other nodes are also poorly connected to {4,5,6}.</span>';
      } else if (allFromB && selected.size < 3) {
        feedback.innerHTML = '<span style="color:#ff9800">These nodes are actually well-connected to each other (they form a triangle). Look at the other side of the community.</span>';
      } else {
        feedback.innerHTML = '<span style="color:#ef5350">Not quite. Look at the live computation above — some nodes in your selection have a negative criterion. Try to find a split where each group is internally well-connected.</span>';
      }
    }
  }

  function showHint() {
    const feedback = document.getElementById('interactive-feedback');
    hintLevel++;

    if (hintLevel === 1) {
      feedback.innerHTML = '<span style="color:#ff9800"><strong>Hint 1:</strong> Look at the edges in the purple community. Which node is the only bridge between two groups?</span>';
    } else if (hintLevel === 2) {
      feedback.innerHTML = '<span style="color:#ff9800"><strong>Hint 2:</strong> Node 6→7 is the only connection between {4,5,6} and {7,8,9}. If node 7 were removed, nodes 8 and 9 would be completely isolated from 4,5,6.</span>';
    } else {
      feedback.innerHTML = '<span style="color:#ff9800"><strong>Hint 3:</strong> Select nodes <strong>7, 8, and 9</strong>. They should form their own sub-community because they are poorly connected to {4,5,6} — only a single edge (6→7) bridges the gap.</span>';
    }
  }

  function isSolved() {
    return solved;
  }

  function setsEqual(a, b) {
    if (a.size !== b.size) return false;
    for (const x of a) if (!b.has(x)) return false;
    return true;
  }

  return { activate, deactivate, isSolved };
})();
