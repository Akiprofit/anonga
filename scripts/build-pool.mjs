#!/usr/bin/env node
// Builds the offline question pool from seeds + templates.
//
//   node scripts/build-pool.mjs              build every theme
//   node scripts/build-pool.mjs --theme deep build one theme
//   node scripts/build-pool.mjs --target 3000 --sample 5
//
// A card is { en, tl, tag }. "Why?" is not stored: every generated card
// asks for a reason, so the prompt lives in the UI, not in the data.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const POOL_DIR = join(ROOT, 'src', 'data', 'pool')
const SEEDS_DIR = join(POOL_DIR, 'seeds')
const TEMPLATES_DIR = join(POOL_DIR, 'templates')

const DEFAULTS = {
  target: 2500,
  perTemplate: 120,
  sample: 3,
}

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback
}

// Deterministic PRNG so a rebuild produces the same pool.
function hashString(value) {
  let h = 2166136261
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(seed) {
  let a = seed >>> 0
  return function random() {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle(list, random) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const tmp = list[i]
    list[i] = list[j]
    list[j] = tmp
  }
  return list
}

// Used only for duplicate detection. Punctuation and case are ignored so
// "What is love?" and "what is love" count as the same question.
function normalize(text) {
  return String(text)
    .toLowerCase()
    .replace(/[-–—_/]+/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function tidy(text) {
  const trimmed = String(text)
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[?.!,;:]+$/u, '')
  if (!trimmed) return ''
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1) + '?'
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function placeholders(text) {
  return [...new Set((text.match(/\{(\w+)\}/g) || []).map((token) => token.slice(1, -1)))]
}

function slotNamesIn(template) {
  return placeholders(template.en)
}

function assertSlots(template, slots, source) {
  const names = slotNamesIn(template)
  const tlNames = placeholders(template.tl)
  if (names.join('|') !== tlNames.join('|')) {
    throw new Error(
      `${source}: en and tl must use the same slots (en: ${names.join(', ') || 'none'}, tl: ${tlNames.join(', ') || 'none'})`,
    )
  }
  if (template.tagBy && !names.includes(template.tagBy)) {
    throw new Error(`${source}: tagBy "${template.tagBy}" is not a slot in the template`)
  }
  for (const name of names) {
    if (!slots[name]) {
      throw new Error(`${source}: template uses unknown slot "{${name}}"`)
    }
    const pool = slots[name]
    if (!Array.isArray(pool.en) || !Array.isArray(pool.tl)) {
      throw new Error(`${source}: slot "${name}" needs en[] and tl[]`)
    }
    if (pool.en.length !== pool.tl.length) {
      throw new Error(`${source}: slot "${name}" has ${pool.en.length} en but ${pool.tl.length} tl`)
    }
  }
}

// Most templates carry one tag. Some (topic, person) read better when the tag
// follows the chosen value: "about money" is values, "about a partner" is love.
function tagFor(template, names, lists, pick, fallbackTag, tagMaps) {
  const map = template.tagMap || (tagMaps && template.tagBy ? tagMaps[template.tagBy] : null);
  if (template.tagBy && map) {
    const index = names.indexOf(template.tagBy)
    if (index > -1) {
      const value = lists[index].en[pick[index]]
      const mapped = map[value]
      if (mapped) return mapped
    }
  }
  return template.tag || fallbackTag || 'general'
}

function expandTemplate(template, slots, fallbackTag, random, perTemplate, tagMaps) {
  const names = slotNamesIn(template)
  if (!names.length) {
    return [{
      en: tidy(template.en),
      tl: tidy(template.tl),
      tag: template.tag || fallbackTag || 'general',
    }]
  }

  const lists = names.map((name) => slots[name])
  const total = lists.reduce((acc, list) => acc * list.en.length, 1)
  const cap = Math.min(total, perTemplate)
  const seen = new Set()
  const cards = []
  const picks = new Array(names.length).fill(0)

  // Walk every combination, then sample down to the cap.
  const combos = []
  function walk(index) {
    if (combos.length >= total) return
    if (index === names.length) {
      combos.push(picks.slice())
      return
    }
    for (let k = 0; k < lists[index].en.length; k++) {
      picks[index] = k
      walk(index + 1)
    }
  }
  walk(0)
  shuffle(combos, random)

  for (const pick of combos) {
    if (cards.length >= cap) break
    let en = template.en
    let tl = template.tl
    names.forEach((name, i) => {
      const value = lists[i]
      en = en.replaceAll(`{${name}}`, value.en[pick[i]])
      tl = tl.replaceAll(`{${name}}`, value.tl[pick[i]])
    })
    const card = {
      en: tidy(en),
      tl: tidy(tl),
      tag: tagFor(template, names, lists, pick, fallbackTag, tagMaps),
    }
    const key = normalize(card.en) + '|' + normalize(card.tl)
    if (seen.has(key)) continue
    seen.add(key)
    cards.push(card)
  }
  return cards
}

function buildTheme(theme, options) {
  const seedPath = join(SEEDS_DIR, `${theme}.json`)
  const templatePath = join(TEMPLATES_DIR, `${theme}.json`)
  const seeds = existsSync(seedPath) ? readJson(seedPath) : { seeds: [] }
  const templates = existsSync(templatePath) ? readJson(templatePath) : { templates: [], slots: {} }

  const random = mulberry32(hashString(theme))
  const seen = new Set()
  const cards = []

  function add(card, source) {
    if (!card.en || !card.tl) throw new Error(`${source}: card is missing en or tl`)
    const key = normalize(card.en) + '|' + normalize(card.tl)
    if (seen.has(key)) return false
    seen.add(key)
    cards.push({
      en: tidy(card.en),
      tl: tidy(card.tl),
      tag: card.tag || 'general',
    })
    return true
  }

  let seedCount = 0
  for (const seed of seeds.seeds || []) {
    if (add(seed, seedPath)) seedCount++
  }

  let generatedCount = 0
  for (const template of templates.templates || []) {
    assertSlots(template, templates.slots || {}, templatePath)
    const produced = expandTemplate(
      template,
      templates.slots || {},
      templates.defaultTag,
      random,
      options.perTemplate,
      templates.tagMaps || {},
    )
    for (const card of produced) {
      if (add(card, templatePath)) generatedCount++
    }
  }

  shuffle(cards, random)
  const trimmed = cards.slice(0, options.target)

  const payload = {
    theme,
    label: seeds.label || templates.label || theme,
    count: trimmed.length,
    tags: [...new Set(trimmed.map((card) => card.tag))].sort(),
    cards: trimmed,
  }

  const outPath = join(POOL_DIR, `${theme}.json`)
  writeFileSync(outPath, JSON.stringify(payload, null, 2) + '\n')

  return {
    theme,
    label: payload.label,
    total: trimmed.length,
    seedCount,
    generatedCount,
    tags: payload.tags,
    bytes: Buffer.byteLength(JSON.stringify(payload)),
    sample: trimmed.slice(0, options.sample),
  }
}

function main() {
  mkdirSync(POOL_DIR, { recursive: true })
  mkdirSync(SEEDS_DIR, { recursive: true })
  mkdirSync(TEMPLATES_DIR, { recursive: true })

  const options = {
    target: Number(arg('target', DEFAULTS.target)),
    perTemplate: Number(arg('perTemplate', DEFAULTS.perTemplate)),
    sample: Number(arg('sample', DEFAULTS.sample)),
  }
  const only = arg('theme', null)

  const registryPath = join(POOL_DIR, 'themes.json')
  const registry = existsSync(registryPath)
    ? readJson(registryPath)
    : { themes: [] }
  const ids = registry.themes.map((theme) => theme.id)
  const requested = only ? [only] : ids

  if (!requested.length) {
    console.error('No themes found. Add src/data/pool/themes.json first.')
    process.exit(1)
  }

  const results = []
  for (const theme of requested) {
    results.push(buildTheme(theme, options))
  }

  console.log('')
  for (const result of results) {
    const kb = (result.bytes / 1024).toFixed(1)
    console.log(
      `${result.theme.padEnd(12)} ${String(result.total).padStart(5)} cards` +
      `  (${result.seedCount} seeds + ${result.generatedCount} generated)` +
      `  ${kb} KB  tags: ${result.tags.join(', ')}`,
    )
    for (const card of result.sample) {
      console.log(`   - [${card.tag}] ${card.en}`)
      console.log(`             ${card.tl}`)
    }
  }
  console.log('')
}

main()
