import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createLocalStorageRepository } from '../repository.ts';

class MemoryStorage implements Storage {
  private store = new Map<string, string>();
  get length(): number {
    return this.store.size;
  }
  clear(): void {
    this.store.clear();
  }
  getItem(key: string): string | null {
    return this.store.has(key) ? this.store.get(key)! : null;
  }
  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }
  removeItem(key: string): void {
    this.store.delete(key);
  }
  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
}

describe('LocalStorage ReadilyRepository', () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    const localStorage = new MemoryStorage();
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage },
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    if (originalWindow === undefined) {
      // @ts-expect-error restoring undefined window in Node test environment
      delete globalThis.window;
    } else {
      globalThis.window = originalWindow;
    }
  });

  it('initializes with clean-slate seed data and persists mutations', () => {
    const repo = createLocalStorageRepository();
    const initial = repo.load();
    assert.equal(initial.currentUserId, 'u-nadia');
    assert.ok(initial.competitions.length >= 4);
    assert.ok(initial.pods.length >= 6);
    assert.ok(initial.pods.some((p) => p.competitionId === null));

    const mutated = { ...initial, currentUserId: 'u-rafa' };
    repo.save(mutated);

    const reloaded = repo.load();
    assert.equal(reloaded.currentUserId, 'u-rafa');
  });

  it('self-heals when stored JSON is corrupted or invalid schema', () => {
    window.localStorage.setItem('readily_clean_slate_v1', '{broken-json');
    const repo = createLocalStorageRepository();
    const recovered = repo.load();
    assert.equal(recovered.currentUserId, 'u-nadia');
    assert.ok(Array.isArray(recovered.competitions));
    assert.ok(Array.isArray(recovered.pods));

    window.localStorage.setItem(
      'readily_clean_slate_v1',
      JSON.stringify({ wrong: true })
    );
    const recoveredSchema = repo.load();
    assert.equal(recoveredSchema.currentUserId, 'u-nadia');

    // Legacy state missing competitions array self-heals to Two-Tier seed
    const { competitions: _omit, ...noCompsState } = recoveredSchema;
    void _omit;
    window.localStorage.setItem(
      'readily_clean_slate_v1',
      JSON.stringify(noCompsState)
    );
    const recoveredComps = repo.load();
    assert.ok(recoveredComps.competitions.length >= 4);

    // Legacy non-competition category in stored pod self-heals to clean competition taxonomy
    const legacyState = {
      ...recoveredSchema,
      pods: [
        {
          ...recoveredSchema.pods[0],
          goalCategory: 'Research',
        },
      ],
    };
    window.localStorage.setItem(
      'readily_clean_slate_v1',
      JSON.stringify(legacyState)
    );
    const recoveredTaxonomy = repo.load();
    assert.ok(
      recoveredTaxonomy.pods.every((p) => p.goalCategory !== ('Research' as unknown))
    );
  });

  it('resets stored state back to clean seed state', () => {
    const repo = createLocalStorageRepository();
    const initial = repo.load();
    repo.save({ ...initial, currentUserId: 'u-dion', pods: [] });
    assert.equal(repo.load().pods.length, 0);

    const resetState = repo.reset();
    assert.equal(resetState.currentUserId, 'u-nadia');
    assert.ok(resetState.competitions.length >= 4);
    assert.ok(resetState.pods.length >= 6);
  });
});
