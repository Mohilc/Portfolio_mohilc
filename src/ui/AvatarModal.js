import { soundService } from '../services/soundService.js';

const GENDERS = [
  { id: 'male', label: '👨 MALE' },
  { id: 'female', label: '👩 FEMALE' },
];
const OUTFIT_STYLES = ['casual', 'skirt', 'tunic', 'hoodie'];
const SKIN_TONES = ['#f9d9b4', '#f1c27d', '#c68642', '#8d5524'];
const HAIR_STYLES = ['spiky', 'sidepart', 'bob', 'long', 'ponytail', 'pigtails', 'cap', 'mohawk'];
const HAIR_COLORS = ['#1f2430', '#4a2c2a', '#d97706', '#38bdf8', '#ec4899'];
const OUTFIT_COLORS = ['#3b82f6', '#10b981', '#ef4444', '#a855f7', '#f59e0b', '#1e293b'];
const PANTS_COLORS = ['#283149', '#1e293b', '#475569', '#3f2e21'];
const ACCESSORIES = ['none', 'visor', 'glasses', 'ribbon', 'headphones', 'jetpack'];

/**
 * Interactive Avatar Customization Modal wired directly to the reactive state store.
 * Supports Male & Female silhouettes, outfits, hairstyles, live front+back preview, and custom portrait upload.
 */
export class AvatarModal {
  constructor(modalEl, bodyEl, closeBtn, store) {
    this.modalEl = modalEl;
    this.bodyEl = bodyEl;
    this.store = store;

    closeBtn.addEventListener('click', () => this.close());
  }

  open() {
    this.store.setWorldState({ activeModal: 'avatar' });
    this.render();
    this.modalEl.classList.remove('hidden');
    soundService.playOpenDrawer();
  }

  close() {
    if (this.store.getState().world.activeModal === 'avatar') {
      this.store.setWorldState({ activeModal: null });
    }
    this.modalEl.classList.add('hidden');
    soundService.playClose();
  }

  drawPreview(canvas, avatar) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const drawFigure = (cx, isBack) => {
      const isFem = avatar.gender === 'female';
      const torsoW = isFem ? 28 : 34;
      const shoulderOff = isFem ? 18 : 22;
      const legW = isFem ? 10 : 12;

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(cx - 18, 108, 36, 6);

      // Legs & Shoes
      const bareLeg = isFem && avatar.outfitStyle === 'skirt';
      ctx.fillStyle = bareLeg ? avatar.skinTone : avatar.pantsColor;
      ctx.fillRect(cx - legW - 2, 76, legW, 28);
      ctx.fillRect(cx + 2, 76, legW, 28);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cx - legW - 3, 102, legW + 2, 7);
      ctx.fillRect(cx + 1, 102, legW + 2, 7);

      // Torso / Dress / Skirt
      ctx.fillStyle = avatar.outfitColor;
      ctx.fillRect(cx - torsoW / 2, 46, torsoW, 32);
      if (isFem && avatar.outfitStyle === 'skirt') {
        ctx.fillStyle = avatar.pantsColor;
        ctx.fillRect(cx - 18, 69, 36, 15);
      } else if (isFem && avatar.outfitStyle === 'tunic') {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(cx - torsoW / 2, 64, torsoW, 4);
        ctx.fillStyle = avatar.outfitColor;
        ctx.fillRect(cx - 16, 68, 32, 13);
      }

      // Arms
      ctx.fillStyle = avatar.outfitColor;
      ctx.fillRect(cx - shoulderOff - 6, 46, 8, 22);
      ctx.fillRect(cx + shoulderOff - 2, 46, 8, 22);
      ctx.fillStyle = avatar.skinTone;
      ctx.fillRect(cx - shoulderOff - 6, 68, 8, 9);
      ctx.fillRect(cx + shoulderOff - 2, 68, 8, 9);

      // Long hair back layer behind head
      if (avatar.hairStyle === 'long') {
        ctx.fillStyle = avatar.hairColor;
        ctx.fillRect(cx - 19, 18, 38, isBack ? 48 : 38);
      }

      // Head
      ctx.fillStyle = avatar.skinTone;
      ctx.fillRect(cx - 14, 16, 28, 28);

      if (!isBack) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(cx - 9, 27, 4, 5);
        ctx.fillRect(cx + 5, 27, 4, 5);
        ctx.fillStyle = isFem ? '#f43f5e' : '#fb7185';
        ctx.fillRect(cx - 11, 33, 4, 3);
        ctx.fillRect(cx + 7, 33, 4, 3);
        ctx.fillStyle = isFem ? '#e11d48' : '#7c2d12';
        ctx.fillRect(cx - 4, 37, 8, 3);
      } else {
        ctx.fillStyle = avatar.hairColor;
        ctx.fillRect(cx - 15, 16, 30, 22);
      }

      // Top hair details
      ctx.fillStyle = avatar.hairColor;
      ctx.fillRect(cx - 15, 10, 30, 9);
      if (avatar.hairStyle === 'spiky') {
        ctx.fillRect(cx - 9, 5, 8, 7);
        ctx.fillRect(cx + 2, 4, 8, 8);
      } else if (avatar.hairStyle === 'cap') {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(cx - 16, 9, 32, 10);
        if (!isBack) ctx.fillRect(cx - 14, 17, 28, 4);
      } else if (avatar.hairStyle === 'ponytail' && isBack) {
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(cx - 5, 22, 10, 6);
        ctx.fillStyle = avatar.hairColor;
        ctx.fillRect(cx - 6, 28, 12, 26);
      } else if (avatar.hairStyle === 'pigtails') {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(cx - 20, 20, 5, 5);
        ctx.fillRect(cx + 15, 20, 5, 5);
        ctx.fillStyle = avatar.hairColor;
        ctx.fillRect(cx - 22, 24, 7, 24);
        ctx.fillRect(cx + 15, 24, 7, 24);
      } else if (avatar.hairStyle === 'mohawk') {
        ctx.fillRect(cx - 5, 3, 10, 10);
      }

      // Accessory preview
      if (avatar.accessory === 'visor' && !isBack) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(cx - 12, 26, 24, 6);
      } else if (avatar.accessory === 'ribbon') {
        ctx.fillStyle = '#ec4899';
        ctx.fillRect(cx - 11, 7, 22, 5);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(cx - 3, 7, 6, 5);
      } else if (avatar.accessory === 'headphones') {
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(cx - 18, 22, 5, 12);
        ctx.fillRect(cx + 13, 22, 5, 12);
      }

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(isBack ? 'BACK' : 'FRONT', cx, h - 4);
    };

    drawFigure(w * 0.3, false);
    drawFigure(w * 0.72, true);
  }

  render() {
    const avatar = this.store.getState().avatar;

    const swatchRow = (label, field, colors, current) => `
      <div class="custom-group">
        <label>${label}</label>
        <div class="swatch-row">
          ${colors
            .map(
              (c) => `
            <button class="swatch-btn ${c === current ? 'active' : ''}"
              data-field="${field}" data-value="${c}"
              style="background:${c}" title="${c}"></button>
          `
            )
            .join('')}
        </div>
      </div>
    `;

    const chipRow = (label, field, options, current) => `
      <div class="custom-group">
        <label>${label}</label>
        <div class="chip-row">
          ${options
            .map((opt) => {
              const id = typeof opt === 'string' ? opt : opt.id;
              const text = typeof opt === 'string' ? opt.toUpperCase() : opt.label;
              return `
                <button class="pixel-btn small ${id === current ? 'accent' : ''}"
                  data-field="${field}" data-value="${id}">
                  ${text}
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    this.bodyEl.innerHTML = `
      <div class="avatar-customizer">
        <div class="info-banner" style="display:flex;align-items:center;gap:12px;padding:10px;background:#0f172a;border:2px solid var(--accent);flex-wrap:wrap;">
          <canvas id="avatar-live-preview" width="188" height="128" style="background:#111827;border:2px solid #334155;image-rendering:pixelated;"></canvas>
          <div style="flex:1;min-width:160px;">
            <strong style="color:var(--gold);">${avatar.gender === 'female' ? '👩 FEMALE' : '👨 MALE'} EXPLORER AVATAR</strong>
            <p class="hint-text" style="margin-top:4px;">Switch freely between Male and Female body &amp; outfit styles. Updates live across 360° orbit, rides, rooms &amp; drones.</p>
          </div>
        </div>
        ${chipRow('AVATAR STYLE (ALL VIEWS)', 'gender', GENDERS, avatar.gender || 'male')}
        ${chipRow('OUTFIT SILHOUETTE', 'outfitStyle', OUTFIT_STYLES, avatar.outfitStyle || 'casual')}
        ${swatchRow('SKIN TONE', 'skinTone', SKIN_TONES, avatar.skinTone)}
        ${chipRow('HEAD / HAIR STYLE', 'hairStyle', HAIR_STYLES, avatar.hairStyle)}
        ${swatchRow('HAIR COLOR', 'hairColor', HAIR_COLORS, avatar.hairColor)}
        ${swatchRow('JACKET / TOP COLOR', 'outfitColor', OUTFIT_COLORS, avatar.outfitColor)}
        ${swatchRow('PANTS / SKIRT COLOR', 'pantsColor', PANTS_COLORS, avatar.pantsColor)}
        ${chipRow('GEAR / ACCESSORY', 'accessory', ACCESSORIES, avatar.accessory)}
        <div class="custom-group">
          <label for="avatar-photo-upload">YOUR PORTRAIT PHOTO (WALL FRAMES & HUD)</label>
          <div class="chip-row">
            <input id="avatar-photo-upload" type="file" accept="image/*" style="display:none" />
            <button class="pixel-btn small accent" id="btn-upload-photo" type="button">UPLOAD PHOTO</button>
            ${
              avatar.customPhotoUrl
                ? '<button class="pixel-btn small" id="btn-clear-photo" type="button">USE GITHUB AVATAR</button>'
                : ''
            }
          </div>
        </div>
        <div class="modal-footer">
          <button class="pixel-btn" id="avatar-reset-btn">RESET DEFAULT</button>
          <button class="pixel-btn accent" id="avatar-done-btn">DONE</button>
        </div>
      </div>
    `;

    this.drawPreview(this.bodyEl.querySelector('#avatar-live-preview'), avatar);

    this.bodyEl.querySelectorAll('[data-field]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundService.playCollect();
        const field = btn.dataset.field;
        const val = btn.dataset.value;
        const patch = { [field]: val };
        if (field === 'gender') {
          if (val === 'female') {
            if (avatar.hairStyle === 'spiky') patch.hairStyle = 'long';
            if (avatar.outfitStyle === 'casual') patch.outfitStyle = 'skirt';
          } else {
            if (['long', 'ponytail', 'pigtails'].includes(avatar.hairStyle)) patch.hairStyle = 'spiky';
            if (avatar.outfitStyle === 'skirt') patch.outfitStyle = 'casual';
          }
        }
        this.store.updateAvatar(patch);
        this.render();
      });
    });

    const uploadInput = this.bodyEl.querySelector('#avatar-photo-upload');
    this.bodyEl.querySelector('#btn-upload-photo').addEventListener('click', () => uploadInput.click());
    uploadInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const cvs = document.createElement('canvas');
          cvs.width = 160;
          cvs.height = 160;
          const ctx = cvs.getContext('2d');
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, 160, 160);
          soundService.playCollect();
          this.store.updateAvatar({ customPhotoUrl: cvs.toDataURL('image/jpeg', 0.85) });
          this.render();
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });

    const clearPhotoBtn = this.bodyEl.querySelector('#btn-clear-photo');
    if (clearPhotoBtn) {
      clearPhotoBtn.addEventListener('click', () => {
        soundService.playClose();
        this.store.updateAvatar({ customPhotoUrl: '' });
        this.render();
      });
    }

    this.bodyEl.querySelector('#avatar-reset-btn').addEventListener('click', () => {
      soundService.playClose();
      this.store.resetAvatar();
      this.render();
    });

    this.bodyEl.querySelector('#avatar-done-btn').addEventListener('click', () => this.close());
  }
}
