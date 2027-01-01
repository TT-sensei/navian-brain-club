import { sfx } from '../core/audio';
import { createRng, getTodayKey } from '../core/rng';
import { createNavianImg, getAllNavians } from '../data/navian-data';
import { spawnSparkles } from '../games/base';
import type { NavianCharacter, SaveData } from '../types';

export interface ScratchReward {
  points: number;
  bonusNavian: NavianCharacter;
  isNewNavian: boolean;
}

export function mountScratchCardModal(opts: {
  save: SaveData;
  onClaim(reward: ScratchReward): void;
  onClose(): void;
}): HTMLElement {
  const today = getTodayKey();
  const alreadyClaimed = opts.save.scratchClaimedDates.includes(today);
  const rng = createRng(`scratch-${today}`);
  const pointTiers = [50, 80, 100, 120, 150];
  const points = rng.pick(pointTiers);

  const all = getAllNavians();
  const undiscovered = all.filter((n) => !opts.save.discoveredNavians.includes(n.id));
  const bonusNavian =
    undiscovered.length > 0 ? rng.pick(undiscovered) : rng.pick(all);
  const isNewNavian = !opts.save.discoveredNavians.includes(bonusNavian.id);

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop';

  const modal = document.createElement('div');
  modal.className = 'scratch-modal anim-pop-in';

  modal.innerHTML = `
    <div class="scratch-header">
      <div class="scratch-title">✨ まいにち ラッキースクラッチ ✨</div>
      <div class="scratch-sub">${alreadyClaimed ? 'きょうの スクラッチは うけとりずみだよ！' : 'ぎんいろの ところを こすってね！'}</div>
    </div>
  `;

  const cardWrap = document.createElement('div');
  cardWrap.className = 'scratch-card-wrap';

  const prizeLayer = document.createElement('div');
  prizeLayer.className = 'scratch-prize-layer';
  prizeLayer.appendChild(createNavianImg(bonusNavian, { className: 'scratch-navian-img' }));

  const prizeInfo = document.createElement('div');
  prizeInfo.className = 'scratch-prize-info';
  prizeInfo.innerHTML = `
    <div class="scratch-points">+${points} pt</div>
    <div class="scratch-navian-note">${
      isNewNavian && !alreadyClaimed
        ? `NEW! ${bonusNavian.name} と であった！`
        : `${bonusNavian.name} の おうえんボーナス！`
    }</div>
  `;
  prizeLayer.appendChild(prizeInfo);
  cardWrap.appendChild(prizeLayer);

  const canvas = document.createElement('canvas');
  canvas.className = 'scratch-canvas';
  canvas.width = 320;
  canvas.height = 170;
  cardWrap.appendChild(canvas);
  modal.appendChild(cardWrap);

  const actions = document.createElement('div');
  actions.className = 'scratch-actions';

  const revealBtn = document.createElement('button');
  revealBtn.type = 'button';
  revealBtn.className = 'btn-secondary';
  revealBtn.textContent = 'ぜんぶ めくる';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-primary';
  closeBtn.textContent = 'とじる';

  if (!alreadyClaimed) {
    actions.appendChild(revealBtn);
  }
  actions.appendChild(closeBtn);
  modal.appendChild(actions);
  overlay.appendChild(modal);

  let revealed = alreadyClaimed;
  const ctx2d = canvas.getContext('2d');

  if (alreadyClaimed) {
    canvas.classList.add('is-hidden');
  } else if (ctx2d) {
    // Paint shiny golden-silver scratch foil
    const grad = ctx2d.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, '#FFD43B');
    grad.addColorStop(0.5, '#FFE885');
    grad.addColorStop(1, '#FFA94D');
    ctx2d.fillStyle = grad;
    ctx2d.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle polka pattern on foil
    ctx2d.fillStyle = 'rgba(255,255,255,0.38)';
    for (let y = 18; y < canvas.height; y += 30) {
      for (let x = 18; x < canvas.width; x += 32) {
        ctx2d.beginPath();
        ctx2d.arc(x + ((y / 30) % 2) * 14, y, 5, 0, Math.PI * 2);
        ctx2d.fill();
      }
    }

    ctx2d.fillStyle = '#5C3A16';
    ctx2d.font = 'bold 20px sans-serif';
    ctx2d.textAlign = 'center';
    ctx2d.fillText('ここを こすってね！', canvas.width / 2, canvas.height / 2 + 7);
  }

  const finishReveal = () => {
    if (revealed) return;
    revealed = true;
    canvas.classList.add('is-hidden');
    revealBtn.remove();
    sfx.play('reveal');
    spawnSparkles(cardWrap, 14);
    const sub = modal.querySelector('.scratch-sub');
    if (sub) sub.textContent = 'あたり！ クラブポイントを ゲットしたよ！';
    opts.onClaim({ points, bonusNavian, isNewNavian });
  };

  let scratching = false;
  let scratchedStrokes = 0;

  const scratchAt = (clientX: number, clientY: number) => {
    if (revealed || !ctx2d) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    ctx2d.globalCompositeOperation = 'destination-out';
    ctx2d.beginPath();
    ctx2d.arc(x, y, 24, 0, Math.PI * 2);
    ctx2d.fill();
    scratchedStrokes += 1;
    if (scratchedStrokes % 4 === 0) sfx.play('scratch');
    if (scratchedStrokes >= 24) {
      finishReveal();
    }
  };

  canvas.addEventListener('pointerdown', (e) => {
    scratching = true;
    canvas.setPointerCapture(e.pointerId);
    scratchAt(e.clientX, e.clientY);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (scratching) scratchAt(e.clientX, e.clientY);
  });
  canvas.addEventListener('pointerup', () => {
    scratching = false;
  });

  revealBtn.addEventListener('click', () => {
    sfx.play('tap');
    finishReveal();
  });

  closeBtn.addEventListener('click', () => {
    sfx.play('tap');
    overlay.remove();
    opts.onClose();
  });

  return overlay;
}
