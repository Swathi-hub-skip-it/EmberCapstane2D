export function resolveCircleRect(entity, rect) {
  const closestX = Math.max(rect.x, Math.min(entity.x, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(entity.y, rect.y + rect.height));

  const dx = entity.x - closestX;
  const dy = entity.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= entity.radius * entity.radius) {
    return false;
  }

  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    const overlap = entity.radius - dist;
    const nx = dx / dist;
    const ny = dy / dist;

    entity.x += nx * overlap;
    entity.y += ny * overlap;

    const dot = entity.vx * nx + entity.vy * ny;
    if (dot < 0) {
      entity.vx -= dot * nx;
      entity.vy -= dot * ny;
    }
    return true;
  }

  // Fallback when circle center is inside the rect
  const left = Math.abs(entity.x - rect.x);
  const right = Math.abs(rect.x + rect.width - entity.x);
  const top = Math.abs(entity.y - rect.y);
  const bottom = Math.abs(rect.y + rect.height - entity.y);
  const minPen = Math.min(left, right, top, bottom);

  if (minPen === left) {
    entity.x = rect.x - entity.radius;
    if (entity.vx > 0) entity.vx = 0;
  } else if (minPen === right) {
    entity.x = rect.x + rect.width + entity.radius;
    if (entity.vx < 0) entity.vx = 0;
  } else if (minPen === top) {
    entity.y = rect.y - entity.radius;
    if (entity.vy > 0) entity.vy = 0;
  } else {
    entity.y = rect.y + rect.height + entity.radius;
    if (entity.vy < 0) entity.vy = 0;
  }

  return true;
}

export function resolveCircleCircle(entity, obstacle) {
  const dx = entity.x - obstacle.x;
  const dy = entity.y - obstacle.y;
  const minDist = entity.radius + obstacle.radius;
  const distSq = dx * dx + dy * dy;

  if (distSq >= minDist * minDist) {
    return false;
  }

  const dist = Math.sqrt(distSq) || 0.001;
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = minDist - dist;

  entity.x += nx * overlap;
  entity.y += ny * overlap;

  const dot = entity.vx * nx + entity.vy * ny;
  if (dot < 0) {
    entity.vx -= dot * nx;
    entity.vy -= dot * ny;
  }

  return true;
}

export function isCircleInRect(entity, rect) {
  const closestX = Math.max(rect.x, Math.min(entity.x, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(entity.y, rect.y + rect.height));
  const dx = entity.x - closestX;
  const dy = entity.y - closestY;
  return dx * dx + dy * dy <= entity.radius * entity.radius;
}

export function isCircleInCircle(entity, zone) {
  const dx = entity.x - zone.x;
  const dy = entity.y - zone.y;
  const total = entity.radius + zone.radius;
  return dx * dx + dy * dy <= total * total;
}
