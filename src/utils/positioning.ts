import { HousePosition, Player } from '../types/game';

export interface PinPlacement {
  player: Player;
  x: number; // porcentagem 0..100
  y: number; // porcentagem 0..100
  zIndex: number;
  clusterSize: number;
}

/**
 * Distribui múltiplos pinos na mesma casa em anéis concêntricos compactos
 * para garantir visibilidade simultânea de 10 a 15+ equipes sem sobreposição severa.
 */
export function computePinPlacements(
  players: Player[],
  houses: HousePosition[]
): PinPlacement[] {
  const byHouse = new Map<number, Player[]>();
  for (const player of players) {
    const houseIdx = Math.max(0, Math.min(houses.length - 1, player.houseIndex));
    const group = byHouse.get(houseIdx) ?? [];
    group.push(player);
    byHouse.set(houseIdx, group);
  }

  const placements: PinPlacement[] = [];

  for (const [houseIdx, group] of byHouse.entries()) {
    const base = houses[houseIdx] ?? houses[0];
    const sorted = [...group].sort((a, b) => a.joinedAt - b.joinedAt);
    const total = sorted.length;

    sorted.forEach((player, idx) => {
      if (total === 1) {
        placements.push({
          player,
          x: base.x,
          y: base.y,
          zIndex: 20 + Math.round(base.y),
          clusterSize: 1,
        });
        return;
      }

      // Distribuição radial em anéis (6 no primeiro anel, 10 no segundo, restante no terceiro)
      let dx = 0;
      let dy = 0;

      if (total <= 6) {
        const angle = (idx / total) * Math.PI * 2 - Math.PI / 2;
        const rx = total <= 3 ? 2.5 : 3.3;
        const ry = total <= 3 ? 3.5 : 4.6;
        dx = Math.cos(angle) * rx;
        dy = Math.sin(angle) * ry;
      } else if (idx < 6) {
        const angle = (idx / 6) * Math.PI * 2 - Math.PI / 2;
        dx = Math.cos(angle) * 2.7;
        dy = Math.sin(angle) * 3.8;
      } else if (idx < 16) {
        const ringIdx = idx - 6;
        const ringCount = Math.min(10, total - 6);
        const angle = (ringIdx / ringCount) * Math.PI * 2 - Math.PI / 2 + 0.31;
        dx = Math.cos(angle) * 5.4;
        dy = Math.sin(angle) * 7.2;
      } else {
        const ringIdx = idx - 16;
        const ringCount = Math.max(1, total - 16);
        const angle = (ringIdx / ringCount) * Math.PI * 2;
        dx = Math.cos(angle) * 7.8;
        dy = Math.sin(angle) * 10.0;
      }

      const finalX = Math.max(3, Math.min(97, base.x + dx));
      const finalY = Math.max(6, Math.min(94, base.y + dy));

      placements.push({
        player,
        x: finalX,
        y: finalY,
        // Pinos mais abaixo ficam na frente para efeito de profundidade isométrica
        zIndex: 20 + Math.round(finalY * 10),
        clusterSize: total,
      });
    });
  }

  return placements;
}
