// コマの間隔が長い状態が続いたら画質を1段下げ、速くならなければ元に戻す（ブラウザ側の30コマ制限では下げても無駄なので）
export const LEVELS = 4;
export class Quality {
  constructor(apply) { this.lv = 0; this.apply = apply; this.lock = 0; this.start(60, 100); }
  start(skip, len) { this.skip = skip; this.len = len; this.n = this.sum = this.slow = 0; }
  set(l) { this.lv = l; this.apply(l); this.start(30, 80); }
  frame(dt) {
    if (this.skip > 0) { this.skip--; return; } this.n++; this.sum += dt; if (dt > .0215) this.slow++; if (this.n < this.len) return; const avg = this.sum / this.n, slow = this.slow > this.n * .5;
    if (this.base) { if (avg < this.base.avg * .9 || (slow && this.lv < LEVELS - 1 && this.lv - this.base.lv < 2)) { if (avg < this.base.avg * .9) this.base = null; if (slow && this.lv < LEVELS - 1) { this.base ||= { lv: this.lv, avg }; return this.set(this.lv + 1); } } else { const b = this.base; this.base = null; this.lock = b.avg; return this.set(b.lv); } }
    else if (slow && this.lv < LEVELS - 1 && avg > this.lock * 1.35) { this.base = { lv: this.lv, avg }; return this.set(this.lv + 1); }
    this.start(0, 100);
  }
}
