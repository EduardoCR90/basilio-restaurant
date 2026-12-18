import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dishAllergenLabels } from '../src/types/allergens';

test('preserves additional allergen details alongside structured codes', () => {
  assert.deepEqual(dishAllergenLabels([], ['Leche', 'Detalle de ensayo']), ['Leche', 'Detalle de ensayo']);
  assert.deepEqual(dishAllergenLabels(['milk'], ['Leche', 'Detalle de ensayo']), ['Leche', 'Detalle de ensayo']);
  assert.deepEqual(dishAllergenLabels(undefined, ['Huevo']), ['Huevo']);
  assert.deepEqual(dishAllergenLabels([], []), []);
});
