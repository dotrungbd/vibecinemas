import assert from 'node:assert/strict';
import test from 'node:test';
import { detectPosterImageExtension } from './posterImages.js';

test('detects supported poster image signatures', () => {
  assert.equal(detectPosterImageExtension(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), 'png');
  assert.equal(detectPosterImageExtension(Buffer.from([0xff, 0xd8, 0xff, 0x00])), 'jpg');
  assert.equal(detectPosterImageExtension(Buffer.from('RIFF0000WEBP')), 'webp');
});

test('rejects unsupported or incorrectly signed poster files', () => {
  assert.equal(detectPosterImageExtension(Buffer.from('not an image')), null);
  assert.equal(detectPosterImageExtension(null), null);
});
