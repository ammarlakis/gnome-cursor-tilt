const ATTACK_SECONDS = 0.055;
const HEADING_FILTER_SECONDS = 0.028;
const JITTER_SPEED = 42;
const BASE_SPEED_PER_DEGREE = 120;
const ARROW_REST_HEADING = -120;

function shortestTurn(angle) {
  return ((angle + 180) % 360 + 360) % 360 - 180;
}

export function filterVelocity(previous, vx, vy, seconds) {
  if (Math.hypot(vx, vy) < JITTER_SPEED) {
    vx = 0;
    vy = 0;
  }

  const [lastX, lastY] = previous ?? [0, 0];
  const weight = -Math.expm1(-seconds / HEADING_FILTER_SECONDS);
  return [lastX + (vx - lastX) * weight, lastY + (vy - lastY) * weight];
}

export function nextTilt(angle, vx, vy, seconds,
  {followDirection, alignmentOffset, maxTurn, maxTilt, sensitivity, settlingTime}) {
  const strength = sensitivity / 100;
  const speed = Math.hypot(vx, vy) * strength;
  let target = 0;
  let response = settlingTime / 1000;

  if (followDirection && speed >= 20) {
    const heading = Math.atan2(vy, vx) * 180 / Math.PI;
    target = shortestTurn(heading - ARROW_REST_HEADING + alignmentOffset);
    // Near the opposite heading, keep a limited turn on its current side.
    if (maxTurn < 180 && Math.abs(target) > 168 && Math.abs(angle) > 1)
      target = Math.sign(angle) * Math.abs(target);
    target = Math.max(-maxTurn, Math.min(maxTurn, target));
    response = ATTACK_SECONDS * Math.max(1, 180 / speed);
  } else if (!followDirection) {
    target = Math.max(-maxTilt, Math.min(maxTilt, vx * strength / BASE_SPEED_PER_DEGREE));
    if (angle * target < 0 || Math.abs(target) > Math.abs(angle))
      response = ATTACK_SECONDS;
  }

  const turn = followDirection && maxTurn === 180 ? shortestTurn(target - angle) : target - angle;
  return shortestTurn(angle + turn * -Math.expm1(-seconds / response));
}
