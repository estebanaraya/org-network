import './style.css';
import * as d3 from 'd3-force';

// ----------------------------------------------------
// Global UI & Canvas Setup
// ----------------------------------------------------
const themeToggle = document.querySelector('#theme-toggle');
themeToggle.addEventListener('click', () => {
  document.body.classList.toggle('theme-light');
  document.body.classList.toggle('theme-dark');
});

const canvas = document.querySelector('#canvas');
const nodesContainer = document.querySelector('#nodes');
const edgesContainer = document.querySelector('#edges');

let scale = 1;
let translateX = window.innerWidth / 2;
let translateY = window.innerHeight / 2;
let isDraggingCanvas = false;
let canvasDragStart = { x: 0, y: 0 };

// Apply initial canvas variables
updateTransform();

canvas.addEventListener('mousedown', (e) => {
  if (e.target.closest('.node')) return;
  isDraggingCanvas = true;
  canvasDragStart = { x: e.clientX - translateX, y: e.clientY - translateY };
});

window.addEventListener('mousemove', (e) => {
  if (!isDraggingCanvas) return;
  translateX = e.clientX - canvasDragStart.x;
  translateY = e.clientY - canvasDragStart.y;
  updateTransform();
});

window.addEventListener('mouseup', () => {
  isDraggingCanvas = false;
});

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const zoomFactor = -0.002;
  const oldScale = scale;
  scale = Math.min(Math.max(0.3, scale + e.deltaY * zoomFactor), 4);
  
  // Adjust translation to zoom towards cursor
  const mouseX = e.clientX;
  const mouseY = e.clientY;
  translateX = mouseX - (mouseX - translateX) * (scale / oldScale);
  translateY = mouseY - (mouseY - translateY) * (scale / oldScale);
  
  updateTransform();
});

function updateTransform() {
  // SVG edges use hardware transform for performance
  edgesContainer.style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`;
  
  // HTML nodes use CSS properties to calculate actual DOM pixel width for container queries
  canvas.style.setProperty('--scale', scale);
  canvas.style.setProperty('--tx', translateX + 'px');
  canvas.style.setProperty('--ty', translateY + 'px');
}

// ----------------------------------------------------
// Mock Data
// ----------------------------------------------------
const nodesData = [
  { id: 'orbital-core', role: 'Orbital Core Command', deliverables: ['Project Strategy', 'Budget Alignment'], decisions: ['Go/No-Go', 'Final Approvals'] },
  { id: 'design-syndicate', role: 'Design Syndicate', deliverables: ['UI Specs', 'Component Library', 'User Flows'], decisions: ['Visual Direction', 'Accessibility Patterns'] },
  { id: 'engineering-nexus', role: 'Engineering Nexus', deliverables: ['API Endpoints', 'Client App', 'Architecture Docs'], decisions: ['Stack Selection', 'System Integrations'] },
  { id: 'qa-matrix', role: 'QA Matrix', deliverables: ['Test Plans', 'Bug Reports'], decisions: ['Release Readiness'] },
  { id: 'data-grid', role: 'Data Grid Operations', deliverables: ['Analytics Tracking', 'Data Models'], decisions: ['Metric Definitions'] }
];

const linksData = [
  { source: 'orbital-core', target: 'design-syndicate' },
  { source: 'orbital-core', target: 'engineering-nexus' },
  { source: 'design-syndicate', target: 'engineering-nexus' },
  { source: 'engineering-nexus', target: 'qa-matrix' },
  { source: 'qa-matrix', target: 'orbital-core' },
  { source: 'engineering-nexus', target: 'data-grid' },
  { source: 'data-grid', target: 'orbital-core' }
];

// ----------------------------------------------------
// D3 Force Simulation Setup
// ----------------------------------------------------
const simulation = d3.forceSimulation(nodesData)
  .force('link', d3.forceLink(linksData).id(d => d.id).distance(220))
  .force('charge', d3.forceManyBody().strength(-2000))
  .force('collide', d3.forceCollide().radius(100));
  // We don't forceCenter because we already center the view with translateX/Y

const edges = linksData.map(link => {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  edgesContainer.appendChild(path);
  return { path, source: link.source, target: link.target };
});

const nodeElements = new Map();

nodesData.forEach(node => {
  const el = document.createElement('div');
  el.className = 'node chromatic';
  el.innerHTML = `
    <div class="node-icon">◆</div>
    <div class="node-title">${node.role}</div>
    <div class="node-details">
      <div class="section-title">DELIVERABLES</div>
      <ul>${node.deliverables.map(d => `<li>${d}</li>`).join('')}</ul>
      <div class="section-title">DECISIONS</div>
      <ul>${node.decisions.map(d => `<li>${d}</li>`).join('')}</ul>
    </div>
  `;
  
  let isDragging = false;
  el.addEventListener('mousedown', (e) => {
    e.stopPropagation();
    isDragging = true;
    simulation.alphaTarget(0.3).restart();
    node.fx = node.x;
    node.fy = node.y;
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    node.fx += e.movementX / scale;
    node.fy += e.movementY / scale;
  });

  window.addEventListener('mouseup', () => {
    if (!isDragging) return;
    isDragging = false;
    simulation.alphaTarget(0);
    node.fx = null;
    node.fy = null;
  });

  nodesContainer.appendChild(el);
  nodeElements.set(node.id, { el, data: node });
});

// Simulation tick execution
simulation.on('tick', () => {
  edges.forEach(edge => {
    const s = edge.source;
    const t = edge.target;
    edge.path.setAttribute('d', `M${s.x},${s.y} L${t.x},${t.y}`);
  });

  nodeElements.forEach(({ el, data }) => {
    // Map D3 absolute coordinates to CSS Custom Properties
    el.style.setProperty('--x', `${data.x}px`);
    el.style.setProperty('--y', `${data.y}px`);
  });
});
