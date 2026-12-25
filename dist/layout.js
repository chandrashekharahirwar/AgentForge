import {validate} from './engine.js';

// Layer each node after its deepest parent. Preserve sibling ordering across repeated layouts.
export function arrange(graph) {
  const depth = new Map(), columns = [];
  for (const id of validate(graph)) {
    const parents = graph.edges.filter(edge => edge.to === id);
    const rank = Math.max(0, ...parents.map(edge => depth.get(edge.from) + 1));
    depth.set(id, rank);
    (columns[rank] ??= []).push(id);
  }
  const rows = Math.max(0,...columns.map(column => column.length));
  const points = new Map();
  columns.forEach((column,i) => column.forEach((id,j) => points.set(id, {
    x: 44 + 300*i, y: 56 + 222*(j + (rows-column.length)/2)
  })));
  return graph.nodes.map(node => ({...node, ...points.get(node.id)}));
}
