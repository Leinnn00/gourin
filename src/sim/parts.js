// 車両の基本性能と強化パーツ。数値の調整はこのファイルだけで済む
export const CARS = {
  red: { name: '轟雷', en: 'GOURAI', type: '重火器', hp: 2020, top: 24, acc: 28, turn: 2.15, grip: 7, boostTop: 36, mass: 1.5, r: 2.1,
    main: '主砲', sub: 'ミサイル', ult: '全弾発射', info: ['一撃と爆風で押す重戦車', '足は遅いが 当たれば大きい'], bars: [5, 2, 4] },
  blue: { name: '疾風', en: 'HAYATE', type: '機関銃', hp: 1480, top: 30, acc: 38, turn: 2.7, grip: 9, boostTop: 47, mass: .9, r: 1.9,
    main: '機関銃', sub: '散弾', ult: '弾幕暴風', info: ['走りながら撃ち続ける快速機', '装甲は薄い 止まると危険'], bars: [3, 5, 2] },
  yellow: { name: '金剛', en: 'KONGOU', type: '近接', hp: 1650, top: 27, acc: 34, turn: 2.5, grip: 8.5, boostTop: 44, mass: 1.35, r: 2.1,
    main: '突進', sub: '鉤縄', ult: '隕石落とし', info: ['鉤縄で引き寄せ 突進で砕く', '正面からの弾を3割減らす'], bars: [4, 3, 5] },
  boss: { name: '黒鉄', en: 'KUROGANE', type: '機動要塞', hp: 5200, top: 21, acc: 22, turn: 1.8, grip: 7, boostTop: 34, mass: 3, r: 2.9,
    main: '双連砲', sub: 'ミサイル', ult: '全弾発射', info: ['', ''], bars: [5, 2, 5] },
};
export const base = k => { const c = CARS[k]; return { hp: c.hp, top: c.top, acc: c.acc, turn: c.turn, grip: c.grip, boostTop: c.boostTop, mass: c.mass, r: c.r, boostCap: 100, boostRegen: 13, dmg: 1, cdr: 1, gauge: 1, crit: 0, armor: 0, ram: k === 'yellow' ? 1.7 : 1, front: k === 'yellow' ? .3 : 0, p: {} }; };
// c: 車種(n=無色) r: 0=通常 1=希少 2=伝説 max: 重ねられる数
export const PARTS = {
  r_barrel: { c: 'red', r: 0, max: 2, n: '長砲身', d: '主砲の威力+22% 弾速+25%' },
  r_twin: { c: 'red', r: 1, max: 2, n: '連装砲', d: '主砲の砲門+1 1発の威力は下がる' },
  r_fire: { c: 'red', r: 0, max: 2, n: '焼夷榴弾', d: '着弾点が3秒燃え 踏むと継続ダメージ' },
  r_pod: { c: 'red', r: 0, max: 2, n: '大型ポッド', d: 'ミサイル+3発' },
  r_cluster: { c: 'red', r: 1, max: 1, n: 'クラスター弾頭', d: '主砲が着弾すると子爆弾5個をばらまく' },
  r_mortar: { c: 'red', r: 1, max: 2, n: '自動迫撃砲', d: '3秒ごとに相手へ迫撃弾を自動で撃つ' },
  r_react: { c: 'red', r: 0, max: 2, n: '反応装甲', d: '大きな一撃を7割防ぎ 爆風で返す 9秒で復活' },
  r_flame: { c: 'red', r: 1, max: 1, n: '火炎放射器', d: '前方13mの相手を自動で焼く' },
  r_rail: { c: 'red', r: 2, max: 1, n: '電磁加速砲', d: '主砲が即着弾の貫通光線になる 威力+12%' },
  r_nuke: { c: 'red', r: 2, max: 1, n: '戦術核弾頭', d: '主砲の4発目が巨大爆発になる' },
  b_gat: { c: 'blue', r: 0, max: 2, n: '六連銃身', d: '機関銃の連射速度+22%' },
  b_side: { c: 'blue', r: 0, max: 2, n: '増設機銃', d: '機関銃を左右に1組追加 弾数が増える' },
  b_ap: { c: 'blue', r: 0, max: 2, n: '徹甲弾', d: '機関銃の威力+18% 正面装甲を無視' },
  b_rico: { c: 'blue', r: 1, max: 1, n: '跳弾', d: '壁や地面で跳ね返り 相手へ向かう' },
  b_home: { c: 'blue', r: 1, max: 1, n: '追尾弾', d: '機関銃の弾が相手を追いかける' },
  b_drone: { c: 'blue', r: 1, max: 2, n: 'ガンドローン', d: '自動で撃つ子機が1機つく' },
  b_cool: { c: 'blue', r: 0, max: 2, n: '強制冷却', d: '過熱しにくくなる 散弾の再装填も速い' },
  b_tesla: { c: 'blue', r: 1, max: 1, n: '電撃弾', d: '18発当てるごとに落雷 相手が鈍る' },
  b_after: { c: 'blue', r: 1, max: 1, n: '残像推進', d: '加速中は弾の半分をすり抜け 連射+50%' },
  b_ciws: { c: 'blue', r: 2, max: 1, n: '全周機銃塔', d: '全方位を自動射撃 ミサイルも撃ち落とす' },
  b_storm: { c: 'blue', r: 2, max: 1, n: '暴風機関', d: '撃ち続けるほど連射が上がる 最大2倍' },
  y_spike: { c: 'yellow', r: 0, max: 2, n: 'スパイク排土板', d: '突進と体当たりの威力+18%' },
  y_saw: { c: 'yellow', r: 0, max: 2, n: '回転ノコギリ', d: '近くの相手を側面の刃で切り続ける' },
  y_drill: { c: 'yellow', r: 1, max: 1, n: '螺旋ドリル', d: '突進の距離+35% えぐって追加ダメージ' },
  y_pile: { c: 'yellow', r: 1, max: 1, n: 'パイルバンカー', d: '突進3回ごとに杭打ち 威力2倍' },
  y_wire: { c: 'yellow', r: 0, max: 2, n: '強化ワイヤー', d: '鉤縄の射程+25% 再使用-20%' },
  y_hammer: { c: 'yellow', r: 1, max: 1, n: 'ロケットハンマー', d: '近づいた相手を屋根の槌で自動で殴る' },
  y_wave: { c: 'yellow', r: 1, max: 1, n: '衝撃波', d: '突進すると前方へ衝撃波が飛ぶ' },
  y_vamp: { c: 'yellow', r: 0, max: 2, n: '吸収装甲', d: '近接で与えたダメージの10%を回復' },
  y_nitro: { c: 'yellow', r: 1, max: 1, n: '連続突進', d: '突進を2回まで続けて出せる' },
  y_plasma: { c: 'yellow', r: 2, max: 1, n: 'プラズマ大剣', d: '突進の幅が2倍 威力+20% 相手が燃える' },
  y_rage: { c: 'yellow', r: 2, max: 1, n: '不屈の角', d: '一度だけ大破を耐え 以後は威力+40%' },
  n_engine: { c: 'n', r: 0, max: 3, n: '過給エンジン', d: '最高速+7% 加速+12%' },
  n_tire: { c: 'n', r: 0, max: 2, n: '大径タイヤ', d: '旋回+10% 耐久+100' },
  n_armor: { c: 'n', r: 0, max: 3, n: '追加装甲', d: '耐久+220' },
  n_boost: { c: 'n', r: 0, max: 3, n: '増設ブースター', d: '加速ゲージ+30 加速中の速度+5%' },
  n_wing: { c: 'n', r: 0, max: 1, n: '大型ウイング', d: 'ドリフトの溜めが速い ゲージ回復+50%' },
  n_shield: { c: 'n', r: 1, max: 2, n: 'シールド発生器', d: '自然に張り直すシールド+130' },
  n_repair: { c: 'n', r: 1, max: 2, n: '修理ドローン', d: '毎秒8ずつ耐久を回復' },
  n_mine: { c: 'n', r: 0, max: 2, n: '機雷敷設', d: 'ドリフト中と加速中に機雷を落とす' },
  n_reactor: { c: 'n', r: 1, max: 2, n: '必殺炉', d: '必殺ゲージのたまり+40%' },
  n_scope: { c: 'n', r: 0, max: 2, n: '会心照準器', d: '15%の確率でダメージ1.8倍' },
  n_adr: { c: 'n', r: 0, max: 1, n: '逆境回路', d: '耐久40%以下で威力+30% 速度+10%' },
  n_smash: { c: 'n', r: 0, max: 1, n: '破砕バンパー', d: '物を壊すと耐久+13 加速ゲージも回復' },
  n_core: { c: 'n', r: 2, max: 1, n: '過負荷コア', d: 'すべての武器の再使用が25%速い' },
  n_double: { c: 'n', r: 2, max: 1, n: '双子座チップ', d: '副兵装が2回続けて出る' },
};
export const RAR = ['通常', '希少', '伝説'];
export function stats(kind, parts) {
  const s = base(kind), n = k => parts[k] || 0; s.p = parts;
  s.top *= 1 + .07 * n('n_engine'); s.acc *= 1 + .12 * n('n_engine'); s.boostTop *= 1 + .05 * n('n_engine') + .05 * n('n_boost'); s.turn *= 1 + .1 * n('n_tire'); s.hp += 100 * n('n_tire') + 220 * n('n_armor'); s.boostCap += 30 * n('n_boost'); s.boostRegen *= 1 + .15 * n('n_boost');
  if (n('n_wing')) s.boostRegen *= 1.5; s.gauge *= 1 + .4 * n('n_reactor'); s.crit = .15 * n('n_scope'); if (n('n_core')) s.cdr *= .75; s.shield = 130 * n('n_shield'); s.ram *= 1 + .18 * n('y_spike'); return s;
}
// パーツの候補を出す。round が進むほど、また負けている側(luck)ほど良い物が出やすい
export function offer(rnd, kind, parts, round, luck, count = 3) {
  const own = kind === 'boss' ? 'red' : kind, pool = Object.keys(PARTS).filter(k => (PARTS[k].c === own || PARTS[k].c === 'n') && (parts[k] || 0) < PARTS[k].max && !(PARTS[k].r === 2 && round < 2)), out = [];
  const w = k => [60, 26 + luck * 10, 5 + round * 1.6 + luck * 7][PARTS[k].r] * (parts[k] ? 1.25 : 1);
  const pick = f => { const l = pool.filter(k => !out.includes(k) && f(k)); let s = 0; for (const k of l) s += w(k); if (!l.length) return; let t = rnd() * s; for (const k of l) { t -= w(k); if (t <= 0) { out.push(k); return; } } out.push(l[l.length - 1]); };
  pick(k => PARTS[k].c === own); pick(k => PARTS[k].c === 'n'); while (out.length < count) { const n = out.length; pick(() => true); if (out.length === n) break; } return out;
}
