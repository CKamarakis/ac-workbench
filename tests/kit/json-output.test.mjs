// The shared reader for JSON in a command's output (health review: next.mjs read from the first '{').
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jsonFromOutput } from '../../plugins/kit/scripts/json-output.mjs';

test('a banner line with { before the JSON is skipped', () => {
  assert.deepEqual(jsonFromOutput('OpenSpec {beta} ready\n{\n  "changes": []\n}\n'), { changes: [] });
});

test('a notice after the JSON is cut off, also with CRLF', () => {
  assert.deepEqual(jsonFromOutput('{\r\n  "a": 1\r\n}\r\nnpm notice New version {x}\r\n'), { a: 1 });
});

test('no object, or a broken one, gives null', () => {
  assert.equal(jsonFromOutput('nothing here'), null);
  assert.equal(jsonFromOutput('{\n  "a": \n'), null);
  assert.equal(jsonFromOutput(undefined), null);
});
