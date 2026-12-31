/**
 * Universal JSON data loader for Browser (fetch) and Node (fs).
 * Keeps Zero Build Tools compatibility across iOS Safari, Android WebView, and Node.js tests.
 */

const FILES = {
  catalog: 'data/catalog.json',
  traits: 'data/traits.json',
  arcs: 'data/arcs.json',
  interviews: 'data/interviews.json',
  chats: 'data/chats.json',
  banter: 'data/banter.json',
  soi: 'data/soi.json',
  soi9: 'data/soi9.json',
  secrets: 'data/secrets.json',
  whatsNew: 'data/whatsNew.json',
  version: 'version.json',
};

export async function loadDataInBrowser(baseUrl = './') {
  const prefix = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const entries = await Promise.all(
    Object.entries(FILES).map(async ([key, relPath]) => {
      if (key === 'version') {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          return [key, null];
        }
        try {
          const res = await fetch(`${prefix}${relPath}`, { cache: 'no-cache' });
          if (!res.ok) return [key, null];
          return [key, await res.json()];
        } catch {
          return [key, null];
        }
      }
      const res = await fetch(`${prefix}${relPath}`, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`Failed to load ${relPath}: HTTP ${res.status}`);
      return [key, await res.json()];
    })
  );
  return Object.fromEntries(entries);
}

export async function loadDataInNode() {
  const { readFileSync } = await import('node:fs');
  const { fileURLToPath } = await import('node:url');
  const { dirname, resolve } = await import('node:path');
  const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const out = {};
  for (const [key, relPath] of Object.entries(FILES)) {
    const abs = resolve(rootDir, relPath);
    out[key] = JSON.parse(readFileSync(abs, 'utf8'));
  }
  return out;
}
