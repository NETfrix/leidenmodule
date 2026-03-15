// ============================================================
// main.js — App initialization, step navigation, orchestration
// ============================================================

const App = (() => {
  let currentStep = 0;
  const totalSteps = STEPS.length;

  function init() {
    // Wait for KaTeX to load
    const waitForKatex = setInterval(() => {
      if (typeof renderMathInElement === 'function') {
        clearInterval(waitForKatex);
        bootstrap();
      }
    }, 100);

    // Fallback: start after 2 seconds even if KaTeX hasn't loaded
    setTimeout(() => {
      clearInterval(waitForKatex);
      bootstrap();
    }, 2000);
  }

  function bootstrap() {
    createStepIndicators();
    GraphViz.init();
    Chat.init();
    bindNavigation();

    // Check URL hash
    const hash = window.location.hash;
    if (hash && hash.startsWith('#step-')) {
      const step = parseInt(hash.replace('#step-', ''));
      if (step >= 0 && step < totalSteps) currentStep = step;
    }

    goToStep(currentStep);
  }

  function createStepIndicators() {
    const container = document.getElementById('step-indicators');
    for (let i = 0; i < totalSteps; i++) {
      const dot = document.createElement('div');
      dot.className = 'step-dot';
      dot.title = STEPS[i].title;
      dot.addEventListener('click', () => {
        if (i <= currentStep + 1) {
          goToStep(i);
        }
      });
      container.appendChild(dot);
    }
  }

  function goToStep(step) {
    // Deactivate refinement from previous step
    if (currentStep === 4) Refinement.deactivate();

    currentStep = step;
    window.location.hash = `step-${step}`;

    const stepData = STEPS[step];

    // For the refinement step, let the Refinement module handle content
    if (stepData.hasRefinement) {
      // Update graph to initial state for this step
      GraphViz.updateCommunities(STEP_COMMUNITIES[step]);
      Chat.setStep(step);
      Refinement.activate();
      updateNav();
      return;
    }

    // Update content
    const content = document.getElementById('step-content');
    let html = '';
    if (stepData.tag) {
      html += `<span class="step-tag ${stepData.tag.cls}">${stepData.tag.text}</span>`;
    }
    html += `<h2>${stepData.title}</h2>`;
    html += stepData.content;
    content.innerHTML = html;

    // Render KaTeX formulas
    if (stepData.formulas) {
      stepData.formulas.forEach(f => {
        const el = document.getElementById(f.id);
        if (el && typeof katex !== 'undefined') {
          katex.render(f.tex, el, { displayMode: true, throwOnError: false });
        }
      });
    }

    // Render any inline KaTeX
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
    GraphViz.updateCommunities(STEP_COMMUNITIES[step]);

    // Update chat context
    Chat.setStep(step);

    // Update navigation
    updateNav();
  }

  function updateNav() {
    document.getElementById('btn-prev').disabled = currentStep === 0;
    document.getElementById('btn-next').disabled = currentStep === totalSteps - 1;

    // Step counter
    document.getElementById('step-counter').textContent = `${currentStep + 1} / ${totalSteps}`;

    // Step indicators
    const dots = document.querySelectorAll('.step-dot');
    dots.forEach((dot, i) => {
      dot.classList.remove('active', 'completed');
      if (i === currentStep) dot.classList.add('active');
      else if (i < currentStep) dot.classList.add('completed');
    });
  }

  function bindNavigation() {
    document.getElementById('btn-prev').addEventListener('click', () => {
      if (currentStep > 0) goToStep(currentStep - 1);
    });

    document.getElementById('btn-next').addEventListener('click', () => {
      if (currentStep < totalSteps - 1) goToStep(currentStep + 1);
    });

    // Keyboard navigation
    document.addEventListener('keydown', e => {
      if (e.target.id === 'chat-input') return;

      if (e.key === 'ArrowLeft' && currentStep > 0) {
        goToStep(currentStep - 1);
      } else if (e.key === 'ArrowRight' && currentStep < totalSteps - 1) {
        goToStep(currentStep + 1);
      }
    });

    // Handle browser back/forward
    window.addEventListener('hashchange', () => {
      const hash = window.location.hash;
      if (hash && hash.startsWith('#step-')) {
        const step = parseInt(hash.replace('#step-', ''));
        if (step >= 0 && step < totalSteps && step !== currentStep) {
          goToStep(step);
        }
      }
    });
  }

  return { init };
})();

// Start the app
document.addEventListener('DOMContentLoaded', App.init);
