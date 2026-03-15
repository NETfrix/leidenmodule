// ============================================================
// interactive.js — Refinement walkthrough engine (sub-step playback)
// ============================================================

const Refinement = (() => {
  let currentSubstep = 0;
  let autoplayTimer = null;
  const totalSubsteps = REFINEMENT_SUBSTEPS.length;

  function activate() {
    currentSubstep = 0;
    showControls(true);
    goToSubstep(0);
  }

  function deactivate() {
    stopAutoplay();
    showControls(false);
    GraphViz.clearActiveNode();
  }

  function showControls(visible) {
    const controls = document.getElementById('interactive-controls');
    if (visible) {
      controls.classList.remove('hidden');
      controls.innerHTML = buildControlsHTML();
      bindControls();
    } else {
      controls.classList.add('hidden');
    }
  }

  function buildControlsHTML() {
    return `
      <div class="refinement-controls">
        <div class="substep-timeline" id="substep-timeline"></div>
        <div class="substep-nav">
          <button id="btn-substep-prev" class="action-btn substep-btn" title="Previous sub-step">&larr;</button>
          <button id="btn-substep-play" class="action-btn substep-btn play-btn" title="Auto-play">&#9654; Play</button>
          <button id="btn-substep-next" class="action-btn substep-btn" title="Next sub-step">&rarr;</button>
          <span id="substep-counter" class="substep-counter">1 / ${totalSubsteps}</span>
        </div>
      </div>
    `;
  }

  function bindControls() {
    document.getElementById('btn-substep-prev').addEventListener('click', () => {
      stopAutoplay();
      if (currentSubstep > 0) goToSubstep(currentSubstep - 1);
    });
    document.getElementById('btn-substep-next').addEventListener('click', () => {
      stopAutoplay();
      if (currentSubstep < totalSubsteps - 1) goToSubstep(currentSubstep + 1);
    });
    document.getElementById('btn-substep-play').addEventListener('click', toggleAutoplay);
    buildTimeline();
  }

  function buildTimeline() {
    const container = document.getElementById('substep-timeline');
    container.innerHTML = '';
    for (let i = 0; i < totalSubsteps; i++) {
      const dot = document.createElement('div');
      dot.className = 'substep-dot' + (i === 0 ? ' active' : '');
      dot.title = REFINEMENT_SUBSTEPS[i].title;
      dot.addEventListener('click', () => {
        stopAutoplay();
        goToSubstep(i);
      });

      const label = document.createElement('span');
      label.className = 'substep-dot-label';
      label.textContent = i === 0 ? 'Init' : i === totalSubsteps - 1 ? 'Done' : `N${REFINEMENT_SUBSTEPS[i].activeNode}`;

      const wrapper = document.createElement('div');
      wrapper.className = 'substep-dot-wrapper';
      wrapper.appendChild(dot);
      wrapper.appendChild(label);
      container.appendChild(wrapper);

      // Add connector line between dots
      if (i < totalSubsteps - 1) {
        const line = document.createElement('div');
        line.className = 'substep-line';
        container.appendChild(line);
      }
    }
  }

  function goToSubstep(idx) {
    currentSubstep = idx;
    const sub = REFINEMENT_SUBSTEPS[idx];

    // Update content panel
    const content = document.getElementById('step-content');
    let html = `<span class="step-tag interactive">Refinement Walkthrough</span>`;
    html += `<h2>Step 4: Refinement — ${sub.title}</h2>`;
    html += sub.content;
    content.innerHTML = html;

    // Render KaTeX formulas
    if (sub.formulas && sub.formulas.length > 0) {
      sub.formulas.forEach(f => {
        const el = document.getElementById(f.id);
        if (el && typeof katex !== 'undefined') {
          katex.render(f.tex, el, { displayMode: true, throwOnError: false });
        }
      });
    }
    if (typeof renderMathInElement === 'function') {
      renderMathInElement(content, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false },
        ],
        throwOnError: false
      });
    }

    // Update graph
    GraphViz.updateCommunities(sub.communities);
    if (sub.activeNode !== null) {
      GraphViz.setActiveNode(sub.activeNode);
    } else {
      GraphViz.clearActiveNode();
    }

    // Update controls
    updateControlsState();
  }

  function updateControlsState() {
    const prevBtn = document.getElementById('btn-substep-prev');
    const nextBtn = document.getElementById('btn-substep-next');
    const counter = document.getElementById('substep-counter');

    if (prevBtn) prevBtn.disabled = currentSubstep === 0;
    if (nextBtn) nextBtn.disabled = currentSubstep === totalSubsteps - 1;
    if (counter) counter.textContent = `${currentSubstep + 1} / ${totalSubsteps}`;

    // Update timeline dots
    const dots = document.querySelectorAll('.substep-dot');
    dots.forEach((dot, i) => {
      dot.classList.remove('active', 'completed');
      if (i === currentSubstep) dot.classList.add('active');
      else if (i < currentSubstep) dot.classList.add('completed');
    });
  }

  function toggleAutoplay() {
    const btn = document.getElementById('btn-substep-play');
    if (autoplayTimer) {
      stopAutoplay();
    } else {
      btn.innerHTML = '&#9646;&#9646; Pause';
      btn.classList.add('playing');
      autoplayTimer = setInterval(() => {
        if (currentSubstep < totalSubsteps - 1) {
          goToSubstep(currentSubstep + 1);
        } else {
          stopAutoplay();
        }
      }, 4000);
    }
  }

  function stopAutoplay() {
    if (autoplayTimer) {
      clearInterval(autoplayTimer);
      autoplayTimer = null;
    }
    const btn = document.getElementById('btn-substep-play');
    if (btn) {
      btn.innerHTML = '&#9654; Play';
      btn.classList.remove('playing');
    }
  }

  function getCurrentSubstep() {
    return currentSubstep;
  }

  return { activate, deactivate, getCurrentSubstep };
})();
