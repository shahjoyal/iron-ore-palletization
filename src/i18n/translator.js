import { RU, UNITS } from './ru'

const KEY = 'abhitech_lang'
const ATTRS = ['title', 'aria-label', 'placeholder']
const seen = new WeakMap() // node -> { attribute or "text": { en, shown } }
let lang = 'en'
try { if (localStorage.getItem(KEY) === 'ru') lang = 'ru' } catch (e) { /* storage blocked */ }

const UNIT_RE = /(kg\/pellet|kg\/t|g\/t|Kg\/Pellet|Kg\/P|Kg\/T|G\/T|ml\/2g|cm²\/g|mmWC|TPH|drops|rpm|µm|\bmm\b|\bKg\b)/g
const units = (s) => s.replace(UNIT_RE, (u) => UNITS[u])

// Sentences that contain numbers or other changing parts
const PATTERNS = [
  [/^Range: (.*)$/, (m) => `Диапазон: ${units(m[1])}`],
  [/^Typical: (.*)$/, (m) => `Норма: ${units(m[1])}`],
  [/^Typical (.*)$/, (m) => `Норма ${m[1]}`],
  [/^(.*) value$/, (m) => `${tr(m[1])}: значение`],
  [/^(.*) without OB$/, (m) => `${tr(m[1])} без OB`],
  [/^(.*) with OB$/, (m) => `${tr(m[1])} с OB`],
  [/^Zone (\d): (.*)$/, (m) => `Зона ${m[1]}: ${tr(m[2])}`],
  [/^(\d) of 4 zones active\..*$/, (m) => `Активно зон: ${m[1]} из 4. Типичные температуры указаны в каждом поле.`],
  [/^OB, bentonite should be$/, () => 'OB бентонита должно быть'],
  [/^Cross-validated R² (\S+)\. Typical error (.*?)\.( Low confidence\.)?$/, (m) => `R² по перекрёстной проверке: ${m[1]}. Типичная ошибка: ${units(m[2])}.${m[3] ? ' Низкая достоверность.' : ''}`],
  [/^Retrained on (\d+) rows\..*$/, (m) => `Модель переобучена на ${m[1]} строках. Новая точность показана ниже. Прежняя модель сохранена как резервная копия.`],
  [/^(\d+) incomplete row\(s\) skipped$/, (m) => `Пропущено неполных строк: ${m[1]}`],
  [/^No trained model for '(\w+)'.*$/, (m) => `Нет обученной модели «${m[1]}». Запустите: python train.py --tech ${m[1]}`],
  [/^Request failed \((\d+)\)$/, (m) => `Ошибка запроса (${m[1]})`],
  [/^Could not read that file: (.*)$/, (m) => `Не удалось прочитать файл: ${m[1]}`],
  [/^Missing input\(s\): (.*)$/, (m) => `Не заполнены поля: ${m[1]}`],
  [/^The data is missing column\(s\) needed for the .* model: (.*)\.$/, (m) => `В данных нет столбцов, нужных для модели: ${m[1]}.`],
  [/^Only (\d+) usable rows.*$/, (m) => `Пригодных строк всего ${m[1]}, а для обучения нужно не менее 30.`],
  // warning lists, e.g. "Fe 70 (55 – 66); SiO₂ 9 (2 – 8)."
  [/^(.+?) \(?([-\d.]+)(?:\)?,? trained on | \()([-\d.]+ – [-\d.]+)\)(?:; (.+?))?(\.?)$/, (m) => `${tr(m[1].replace(/ \($/, ''))} ${m[2]} (обучено на ${m[3]})${m[4] ? `; ${tr(m[4])}` : ''}${m[5]}`],
  // comma lists, e.g. low-confidence names
  [/^([^,]+), (.+?)(\.?)$/, (m) => (RU.has(m[1]) ? `${RU.get(m[1])}, ${tr(m[2])}${m[3]}` : null)],
  [/^(.+)\.$/, (m) => (RU.has(m[1]) ? `${RU.get(m[1])}.` : null)],
]

function tr(text) {
  const core = text.replace(/\s+/g, ' ').trim()
  if (!core) return text
  let out = RU.get(core)
  if (out === undefined) {
    for (const [re, fn] of PATTERNS) {
      const m = core.match(re)
      if (m) { out = fn(m); if (out !== null) break }
    }
  }
  if (out === undefined || out === null) out = units(core)
  return text.match(/^\s*/)[0] + out + text.match(/\s*$/)[0]
}

function apply(node, slot, current, write) {
  let store = seen.get(node)
  if (!store) seen.set(node, (store = {}))
  let rec = store[slot]
  // If the value differs from what we last wrote, React changed it: that is the new English text
  if (!rec || rec.shown !== current) rec = store[slot] = { en: current, shown: current }
  const next = lang === 'ru' ? tr(rec.en) : rec.en
  rec.shown = next
  if (next !== current) write(next)
}

function walk(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    if (!node.parentElement?.closest('[data-no-i18n], script, style')) apply(node, 'text', node.nodeValue, (v) => { node.nodeValue = v })
    return
  }
  if (node.nodeType !== Node.ELEMENT_NODE || node.matches('[data-no-i18n], script, style')) return
  for (const a of ATTRS) if (node.hasAttribute(a)) apply(node, a, node.getAttribute(a), (v) => node.setAttribute(a, v))
  node.childNodes.forEach(walk)
}

const title = document.title
function refresh() {
  document.documentElement.lang = lang
  document.title = lang === 'ru' ? 'Абхитех – симулятор окомкования' : title
  walk(document.body)
}

export const getLang = () => lang
export function setLang(next) {
  lang = next
  try { localStorage.setItem(KEY, next) } catch (e) { /* storage blocked */ }
  refresh()
}

export function startTranslator() {
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'childList') m.addedNodes.forEach(walk)
      else if (m.target.isConnected) {
        if (m.type === 'characterData') walk(m.target)
        else if (!m.target.closest('[data-no-i18n]')) apply(m.target, m.attributeName, m.target.getAttribute(m.attributeName) ?? '', (v) => m.target.setAttribute(m.attributeName, v))
      }
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS })
  refresh()
}
