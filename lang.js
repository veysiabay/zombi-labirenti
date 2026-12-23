// Çoklu dil: oyun Türkçe yazılır; ekrana çıkan her Türkçe metin (DOM, tuval, paylaşım) seçilen dile çevrilir.
// Sözlük anahtarı Türkçe metindir. {} yer tutucu: sayılar ya da başka metin (iç parça da çevrilir). Değerde {} sırayla, {0} {1} sırasız dolar.
class Lang {
  constructor() { // kayıtlı seçim → cihazın/tarayıcının dilleri (sırayla) → İngilizce
    this.codes = Object.keys(Lang.NAMES);
    const saved = localStorage.getItem('zombiLang'), nav = (navigator.languages || [navigator.language || '']).map(l => l.toLowerCase().split(/[-_]/)[0]).map(l => Lang.ALIAS[l] || l);
    this.code = this.codes.includes(saved) ? saved : nav.find(l => this.codes.includes(l)) || 'en';
    this.miss = new Set(); this.cache = new Map(); this.map = new Map(); this.pats = [];
  }
  load(dict) { // lang/{kod}.js çağırır; yalnız seçilen dilin dosyası iner
    for (const key in dict) {
      this.map.set(key, dict[key]);
      if (key.includes('{}')) this.pats.push([new RegExp('^' + key.split('{}').map(s => s.replace(/[.*+?^$()[\]\\|]/g, '\\$&')).join('([^·—]+?)') + '$'), dict[key]]);
    }
  }
  fill(v, args) { let i = 0; return v.replace(/\{(\d?)\}/g, (_, n) => { const a = args[n === '' ? i++ : +n]; return a === undefined ? '' : a; }); }
  t(s, ...args) { // çevrilmiş metin; çeviri yoksa aynısı
    if (this.code === 'tr' || typeof s !== 'string') return s;
    if (args.length) return this.fill(this.map.get(s) || s, args);
    let r = this.cache.get(s); if (r !== undefined) return r;
    const m = /^([\s·]*)([\s\S]*?)([\s·]*)$/.exec(s); r = m[1] + this.find(m[2]) + m[3];
    if (this.cache.size > 3000) this.cache.clear();
    this.cache.set(s, r); if (r !== s && !this.map.has(r)) this.cache.set(r, r); return r; // çevrilen metin yeniden çevrilmesin
  }
  find(s) {
    if (!/[A-Za-zÇĞİÖŞÜçğıöşüâî]/.test(s)) return s;
    let v = this.map.get(s); if (v !== undefined) return v;
    const nums = [], ns = s.replace(/[+-]?\d+(?:[.,]\d+)?/g, n => (nums.push(n), '{}'));
    if (nums.length && (v = this.map.get(ns)) !== undefined) return this.fill(v, nums);
    for (const [re, val] of this.pats) { const m = re.exec(s); if (m) return this.fill(val, m.slice(1).map(x => this.t(x))); }
    for (const sep of [' · ', ' — ', ': ', ', ']) if (s.includes(sep)) { // parça parça
      const parts = s.split(sep), out = parts.map(p => this.t(p));
      if (out.some((p, i) => p !== parts[i])) return out.join(sep);
    }
    if (/[çğıöşüÇĞİÖŞÜ]/.test(s)) this.miss.add(s);
    return s;
  }
  node(n) { // bir metin düğümü ya da öğeyi (alt ağacıyla) çevirir
    if (n.nodeType === 3) { const t = this.t(n.data); if (t !== n.data) n.data = t; return; }
    if (n.nodeType !== 1 || n.tagName === 'SCRIPT' || n.tagName === 'STYLE') return;
    for (const a of ['placeholder', 'aria-label', 'title', 'alt']) { const v = n.getAttribute(a); if (v) { const t = this.t(v); if (t !== v) n.setAttribute(a, t); } }
    n.childNodes.forEach(c => this.node(c));
  }
  start() {
    const html = document.documentElement; html.lang = this.code;
    if (Lang.RTL.includes(this.code)) html.dir = 'rtl';
    this.picker();
    if (this.code === 'tr') return;
    document.title = this.t(document.title); this.node(document.body);
    new MutationObserver(ms => ms.forEach(m => m.type === 'characterData' || m.type === 'attributes' ? this.node(m.target) : m.addedNodes.forEach(n => this.node(n))))
      .observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'aria-label', 'title', 'alt'] });
    const P = CanvasRenderingContext2D.prototype, L = this;
    ['fillText', 'strokeText', 'measureText'].forEach(f => { const o = P[f]; P[f] = function (s, ...a) { return o.call(this, L.t(String(s)), ...a); }; });
  }
  picker() { // ana menünün altındaki dil seçici; değişince sayfa yeniden yüklenir
    const s = document.createElement('select'); s.id = 'langSel'; s.setAttribute('aria-label', 'Dil / Language');
    s.innerHTML = this.codes.map(c => '<option value="' + c + '"' + (c === this.code ? ' selected' : '') + '>' + Lang.NAMES[c] + '</option>').join('');
    s.onchange = () => { localStorage.setItem('zombiLang', s.value); location.reload(); };
    const f = document.querySelector('.mfoot'); if (f) f.prepend(s);
  }
}
Lang.NAMES = {
  tr: 'Türkçe', en: 'English', de: 'Deutsch', fr: 'Français', es: 'Español', it: 'Italiano', pt: 'Português', nl: 'Nederlands', ru: 'Русский', ar: 'العربية', zh: '中文', ja: '日本語', ko: '한국어', hi: 'हिन्दी', ur: 'اردو', bn: 'বাংলা', id: 'Bahasa Indonesia',
  az: 'Azərbaycanca', sq: 'Shqip', be: 'Беларуская', bs: 'Bosanski', bg: 'Български', ca: 'Català', cs: 'Čeština', da: 'Dansk', et: 'Eesti', el: 'Ελληνικά', fa: 'فارسی', fil: 'Filipino', ga: 'Gaeilge', ka: 'ქართული', he: 'עברית', hr: 'Hrvatski', hy: 'Հայերեն', is: 'Íslenska', kk: 'Қазақша', sw: 'Kiswahili', lv: 'Latviešu', lb: 'Lëtzebuergesch', lt: 'Lietuvių', hu: 'Magyar', mk: 'Македонски', ms: 'Bahasa Melayu', mt: 'Malti', nb: 'Norsk', uz: 'Oʻzbekcha', pl: 'Polski', ro: 'Română', sr: 'Српски', sk: 'Slovenčina', sl: 'Slovenščina', fi: 'Suomi', sv: 'Svenska', th: 'ไทย', uk: 'Українська', vi: 'Tiếng Việt'
};
Lang.ALIAS = { no: 'nb', nn: 'nb', iw: 'he', in: 'id', tl: 'fil', sh: 'sr', cnr: 'sr', mo: 'ro' }; // cihazların kullandığı eski ya da yakın dil kodları
Lang.RTL = ['ar', 'fa', 'he', 'ur'];
const LANG = new Lang();
if (LANG.code !== 'tr') document.write('<script src="lang/' + LANG.code + '.js"><\/script>'); // sözlük, oyun kodundan önce yüklensin
window.T = (s, ...a) => LANG.t(s, ...a);
document.addEventListener('DOMContentLoaded', () => LANG.start());
