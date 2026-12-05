import crypto from 'node:crypto';

export function canonicalize(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(',')}]`;
  const entries = Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonicalize(value[key])}`);
  return `{${entries.join(',')}}`;
}

export function assertJsonValue(value, label = 'value') {
  const seen = new Set();
  function visit(item, location) {
    if (item === null || typeof item === 'string' || typeof item === 'boolean') return;
    if (typeof item === 'number') {
      if (!Number.isFinite(item)) throw new TypeError(`${location} contains a non-finite number`);
      return;
    }
    if (typeof item !== 'object') throw new TypeError(`${location} contains non-JSON ${typeof item}`);
    if (Object.getPrototypeOf(item) !== Object.prototype && !Array.isArray(item)) throw new TypeError(`${location} contains a non-JSON object`);
    if (seen.has(item)) throw new TypeError(`${location} contains a cycle`);
    seen.add(item);
    if (Array.isArray(item)) {
      for (let index = 0; index < item.length; index += 1) {
        if (!(index in item)) throw new TypeError(`${location} contains a sparse array`);
        visit(item[index], `${location}[${index}]`);
      }
    } else {
      for (const [key, child] of Object.entries(item)) visit(child, `${location}.${key}`);
      if (Object.getOwnPropertySymbols(item).length) throw new TypeError(`${location} contains symbol keys`);
    }
    seen.delete(item);
  }
  visit(value, label);
  return value;
}

export function jsonClone(value, label = 'value') {
  assertJsonValue(value, label);
  return JSON.parse(JSON.stringify(value));
}

export function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function hashValue(value) {
  return sha256(canonicalize(value));
}
