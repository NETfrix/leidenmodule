// ============================================================
// graph.js — D3.js force-directed graph visualization
// ============================================================

const GraphViz = (() => {
  let svg, width, height;
  let simulation;
  let nodeGroup, linkGroup, hullGroup, labelGroup;
  let nodes = [];
  let links = [];
  let currentCommunities = {};
  let selectedNodes = new Set();
  let onSelectionChange = null;
  let interactiveMode = false;
  let interactiveTargetNodes = new Set([4, 5, 6, 7, 8, 9]);

  const colorMap = {
    '0': '#666', '1': '#666', '2': '#666', '3': '#666', '4': '#666',
    '5': '#666', '6': '#666', '7': '#666', '8': '#666', '9': '#666',
    'A': COMMUNITY_COLORS.A,
    'B': COMMUNITY_COLORS.B,
    'C': COMMUNITY_COLORS.C,
    'BC': COMMUNITY_COLORS.merged,
    'D': COMMUNITY_COLORS.D,
  };

  function init() {
    svg = d3.select('#graph-svg');
    const rect = document.getElementById('graph-panel').getBoundingClientRect();
    width = rect.width;
    height = rect.height - 10;

    svg.attr('viewBox', `0 0 ${width} ${height}`);

    // Create layer groups
    hullGroup = svg.append('g').attr('class', 'hulls');
    linkGroup = svg.append('g').attr('class', 'links');
    nodeGroup = svg.append('g').attr('class', 'nodes');
    labelGroup = svg.append('g').attr('class', 'labels');

    // Deep copy graph data
    nodes = GRAPH_DATA.nodes.map(n => ({
      ...n,
      x: n.x * (width / 850),
      y: n.y * (height / 420),
      fx: null, fy: null
    }));

    links = GRAPH_DATA.edges.map(e => ({
      source: nodes[e.source],
      target: nodes[e.target],
      weight: e.weight
    }));

    // Force simulation
    simulation = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(links).distance(80).strength(0.4))
      .force('charge', d3.forceManyBody().strength(-200))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide(28))
      .on('tick', ticked);

    // Draw links
    linkGroup.selectAll('line')
      .data(links)
      .join('line')
      .attr('class', 'link');

    // Draw nodes
    nodeGroup.selectAll('circle')
      .data(nodes)
      .join('circle')
      .attr('class', 'node')
      .attr('r', 18)
      .attr('fill', '#666')
      .on('mouseover', handleMouseOver)
      .on('mouseout', handleMouseOut)
      .on('click', handleClick)
      .call(d3.drag()
        .on('start', dragStart)
        .on('drag', dragging)
        .on('end', dragEnd));

    // Draw labels
    labelGroup.selectAll('text')
      .data(nodes)
      .join('text')
      .attr('class', 'node-label')
      .text(d => d.id);

    // Initial gentle simulation
    simulation.alpha(0.3).restart();
    setTimeout(() => simulation.alpha(0.05), 2000);
  }

  function ticked() {
    linkGroup.selectAll('line')
      .attr('x1', d => d.source.x)
      .attr('y1', d => d.source.y)
      .attr('x2', d => d.target.x)
      .attr('y2', d => d.target.y);

    nodeGroup.selectAll('circle')
      .attr('cx', d => d.x)
      .attr('cy', d => d.y);

    labelGroup.selectAll('text')
      .attr('x', d => d.x)
      .attr('y', d => d.y);

    drawHulls();
  }

  function drawHulls() {
    // Group nodes by community
    const groups = {};
    nodes.forEach(n => {
      const c = currentCommunities[n.id];
      if (!c || c === String(n.id)) return; // skip singletons
      if (!groups[c]) groups[c] = [];
      groups[c].push([n.x, n.y]);
    });

    const hullData = Object.entries(groups)
      .filter(([, pts]) => pts.length >= 3)
      .map(([community, pts]) => {
        const hull = d3.polygonHull(pts);
        return hull ? { community, hull: expandHull(hull, 28) } : null;
      })
      .filter(Boolean);

    const hulls = hullGroup.selectAll('path')
      .data(hullData, d => d.community);

    hulls.enter()
      .append('path')
      .attr('class', 'hull')
      .merge(hulls)
      .attr('d', d => `M${d.hull.join('L')}Z`)
      .attr('fill', d => colorMap[d.community] || '#666')
      .attr('stroke', d => colorMap[d.community] || '#666');

    hulls.exit().remove();
  }

  function expandHull(hull, pad) {
    const cx = d3.mean(hull, d => d[0]);
    const cy = d3.mean(hull, d => d[1]);
    return hull.map(([x, y]) => {
      const dx = x - cx, dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      return [x + (dx / dist) * pad, y + (dy / dist) * pad];
    });
  }

  function updateCommunities(communities, animate = true) {
    currentCommunities = { ...communities };

    nodeGroup.selectAll('circle')
      .transition()
      .duration(animate ? 600 : 0)
      .attr('fill', d => colorMap[communities[d.id]] || '#666');

    // Highlight internal edges
    linkGroup.selectAll('line')
      .attr('class', d => {
        const sc = communities[d.source.id];
        const tc = communities[d.target.id];
        if (sc === tc && sc !== String(d.source.id)) return 'link internal';
        return 'link';
      });

    simulation.alpha(0.15).restart();
    setTimeout(() => simulation.alpha(0.01), 1500);
  }

  function setInteractiveMode(enabled, callback) {
    interactiveMode = enabled;
    onSelectionChange = callback;
    selectedNodes.clear();
    updateSelectionVisuals();
  }

  function handleClick(event, d) {
    if (!interactiveMode) return;
    if (!interactiveTargetNodes.has(d.id)) return; // can only select from the merged community

    if (selectedNodes.has(d.id)) {
      selectedNodes.delete(d.id);
    } else {
      selectedNodes.add(d.id);
    }
    updateSelectionVisuals();
    if (onSelectionChange) onSelectionChange(new Set(selectedNodes));
  }

  function updateSelectionVisuals() {
    nodeGroup.selectAll('circle')
      .classed('selected-node', d => selectedNodes.has(d.id))
      .attr('stroke', d => selectedNodes.has(d.id) ? '#ff9800' : 'none')
      .attr('stroke-width', d => selectedNodes.has(d.id) ? 3 : 0);
  }

  function handleMouseOver(event, d) {
    const tip = document.getElementById('graph-tooltip');
    const comm = currentCommunities[d.id] || 'singleton';
    const deg = DEGREES[d.id];
    const neighbors = links
      .filter(l => l.source.id === d.id || l.target.id === d.id)
      .map(l => l.source.id === d.id ? l.target.id : l.source.id);

    tip.innerHTML = `<strong>Node ${d.id}</strong><br>
      Community: ${comm}<br>
      Degree: ${deg}<br>
      Neighbors: {${neighbors.join(', ')}}`;
    tip.style.left = (event.offsetX + 15) + 'px';
    tip.style.top = (event.offsetY - 10) + 'px';
    tip.classList.add('visible');
  }

  function handleMouseOut() {
    document.getElementById('graph-tooltip').classList.remove('visible');
  }

  function highlightEdges(nodeIds) {
    const idSet = new Set(nodeIds);
    linkGroup.selectAll('line')
      .classed('highlighted', d =>
        idSet.has(d.source.id) && idSet.has(d.target.id) ||
        (idSet.has(d.source.id) !== idSet.has(d.target.id))
      );
  }

  function clearHighlights() {
    linkGroup.selectAll('line').classed('highlighted', false);
  }

  function getSelectedNodes() {
    return new Set(selectedNodes);
  }

  // Drag handlers
  function dragStart(event, d) {
    if (!event.active) simulation.alphaTarget(0.1).restart();
    d.fx = d.x; d.fy = d.y;
  }
  function dragging(event, d) {
    d.fx = event.x; d.fy = event.y;
  }
  function dragEnd(event, d) {
    if (!event.active) simulation.alphaTarget(0);
    d.fx = null; d.fy = null;
  }

  return { init, updateCommunities, setInteractiveMode, getSelectedNodes, highlightEdges, clearHighlights };
})();
