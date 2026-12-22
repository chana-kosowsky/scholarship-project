import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTz } from '../api/utils/normalizeTz.js';

test('מסיר רווחים מתעודת הזהות', () => {
    assert.equal(normalizeTz('  000000018 '), '000000018');
});

test('משלים אפסים ל-9 ספרות', () => {
    assert.equal(normalizeTz('18'), '000000018');
    assert.equal(normalizeTz(18), '000000018');
});

test('ערך ריק נשאר ריק, כדי שבדיקת שדה החובה תתפוס אותו', () => {
    assert.equal(normalizeTz(''), '');
    assert.equal(normalizeTz('   '), '');
    assert.equal(normalizeTz(undefined), '');
});
