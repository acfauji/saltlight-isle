// The villagers: each wanders a small circle around their home by the plaza, pausing now and
// then, and has one line of gossip the courier hears when she stops to talk.

export function updateNpcs(npcs, dt, time) {
  for (const npc of npcs) {
    const t = time * npc.speed + npc.phase;
    npc.x = npc.home.x + Math.cos(t) * 26;
    npc.y = npc.home.y + Math.sin(t * 0.7) * 18;
    npc.dirX = -Math.sin(t);
    npc.dirY = Math.cos(t * 0.7) * 0.7;
    npc.facing = Math.abs(npc.dirX) > Math.abs(npc.dirY) ? (npc.dirX > 0 ? 'right' : 'left') : npc.dirY > 0 ? 'down' : 'up';
  }
}
