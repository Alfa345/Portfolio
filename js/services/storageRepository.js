// js/services/storageRepository.js
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.StorageRepository = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  const KEYS = {
    PORTFOLIO: 'vc_intel_portfolio_v1',
    DEALS: 'vc_intel_deals_v1',
    DEALS_META: 'vc_intel_deals_meta_v1',
    API_CACHE: 'vc_intel_api_cache_v1'
  };

  function createMemoryStorage() {
    const store = new Map();
    return {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)); },
      removeItem: k => { store.delete(k); }
    };
  }

  function resolveStorage(customStorage) {
    if (customStorage) return customStorage;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage;
      }
    } catch (_) {
      // Blocked storage (e.g. private browsing) falls back to memory
    }
    return createMemoryStorage();
  }

  function createLocalStore(storageOverride) {
    const storage = resolveStorage(storageOverride);

    function readJson(key, fallback) {
      try {
        const raw = storage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (_) {
        return fallback;
      }
    }

    function writeJson(key, value) {
      storage.setItem(key, JSON.stringify(value));
    }

    const portfolioRepo = {
      list() {
        const items = readJson(KEYS.PORTFOLIO, null);
        return Array.isArray(items) ? items : [];
      },
      saveAll(companies) {
        writeJson(KEYS.PORTFOLIO, Array.isArray(companies) ? companies : []);
        return this.list();
      },
      upsert(company) {
        const current = this.list();
        const idx = current.findIndex(c => c.id === company.id);
        if (idx >= 0) current[idx] = company;
        else current.push(company);
        return this.saveAll(current);
      },
      remove(id) {
        return this.saveAll(this.list().filter(c => c.id !== id));
      },
      clear() {
        storage.removeItem(KEYS.PORTFOLIO);
        return [];
      }
    };

    const dealsRepo = {
      list() {
        const items = readJson(KEYS.DEALS, null);
        return Array.isArray(items) ? items : [];
      },
      getMeta() {
        return readJson(KEYS.DEALS_META, null);
      },
      saveDataset(deals, meta) {
        writeJson(KEYS.DEALS, Array.isArray(deals) ? deals : []);
        if (meta) writeJson(KEYS.DEALS_META, meta);
        return { deals: this.list(), meta: this.getMeta() };
      },
      clear() {
        storage.removeItem(KEYS.DEALS);
        storage.removeItem(KEYS.DEALS_META);
        return { deals: [], meta: null };
      }
    };

    const cacheRepo = {
      get(cacheKey) {
        const all = readJson(KEYS.API_CACHE, {});
        const entry = all[cacheKey];
        if (!entry) return null;
        if (Date.now() > entry.expiresAt) {
          delete all[cacheKey];
          writeJson(KEYS.API_CACHE, all);
          return null;
        }
        return entry.payload;
      },
      set(cacheKey, payload, ttlMs = 30 * 60 * 1000) {
        const all = readJson(KEYS.API_CACHE, {});
        all[cacheKey] = { payload, cachedAt: new Date().toISOString(), expiresAt: Date.now() + ttlMs };
        // Keep cache bounded
        const keys = Object.keys(all);
        if (keys.length > 25) {
          keys.sort((a, b) => all[a].expiresAt - all[b].expiresAt);
          delete all[keys[0]];
        }
        writeJson(KEYS.API_CACHE, all);
      },
      clear() {
        storage.removeItem(KEYS.API_CACHE);
      }
    };

    return { KEYS, portfolioRepo, dealsRepo, cacheRepo };
  }

  return { createLocalStore, createMemoryStorage };
}));