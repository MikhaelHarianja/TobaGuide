import test from 'node:test';
import assert from 'node:assert/strict';
import { formatIndonesianPhone, normalizeIndonesianPhone } from './phone';

test('formats local Indonesian mobile numbers with +62', () => {
  assert.equal(formatIndonesianPhone('081265439810'), '+62 812-6543-9810');
});

test('formats stored international numbers with +62', () => {
  assert.equal(formatIndonesianPhone('+62 813 7412 8890'), '+62 813-7412-8890');
});

test('rejects empty or non-Indonesian mobile values', () => {
  assert.equal(formatIndonesianPhone(''), null);
  assert.equal(formatIndonesianPhone('0215551234'), null);
  assert.equal(formatIndonesianPhone('not-a-number'), null);
});

test('normalizes accepted mobile numbers to wa.me digits', () => {
  assert.equal(normalizeIndonesianPhone('0812-6543-9810'), '6281265439810');
  assert.equal(normalizeIndonesianPhone('+62 813 7412 8890'), '6281374128890');
});
