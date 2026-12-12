import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Key Vault control-plane API versions before 2026-02-01 stop working on 2027-02-27.
// Child types such as vaults/secrets declare their own version, so every pin counts.

const INFRASTRUCTURE = fileURLToPath(new URL('../../infrastructure/', import.meta.url));
const KEY_VAULT_PIN = /'Microsoft\.KeyVault\/[\w/]+@([^']+)'/g;

function keyVaultPins(): string[] {
  return readdirSync(INFRASTRUCTURE)
    .filter((name) => name.endsWith('.bicep'))
    .sort()
    .flatMap((name) =>
      [...readFileSync(join(INFRASTRUCTURE, name), 'utf8').matchAll(KEY_VAULT_PIN)].map(
        (match) => `${name}@${match[1]}`,
      ),
    );
}

describe('Key Vault control-plane API versions', () => {
  it('are stable and no older than 2026-02-01 in every Bicep file', () => {
    const pins = keyVaultPins();
    // main.bicep and database.bicep each declare the vault; an empty scan would pass vacuously.
    expect(pins.length).toBeGreaterThanOrEqual(2);

    const retiring = pins.filter((pin) => {
      const version = pin.split('@')[1];
      return version < '2026-02-01' || /preview/i.test(version);
    });
    expect(retiring).toStrictEqual([]);
  });
});
