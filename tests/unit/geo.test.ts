import assert from 'node:assert/strict';
import test from 'node:test';
import { bearing, dms, isDay, km, land, sunDial, tokens } from '../../site/geo.js';

const london = { lat: 51.5073, lon: -0.1276 };
const paris = { lat: 48.8566, lon: 2.3522 };
const northPole = { lat: 89, lon: 0 };

test('the distance from London to Paris is about 344 km', () => {
  assert.equal(Math.round(km(london, paris)), 344);
});

test('the distance from a place to itself is zero', () => {
  assert.equal(km(london, london), 0);
});

test('Paris is to the south-east of London', () => {
  assert.equal(Math.round(bearing(london, paris)), 148);
});

test('a point south and west is marked with S and W', () => {
  assert.equal(dms(-0.5, 'N', 'S'), '0° 30′ 0″ S');
  assert.equal(dms(-21.5, 'E', 'W'), '21° 30′ 0″ W');
});

test('a country code is shown as the name of the country', () => {
  assert.equal(land('IS'), 'Iceland');
});

test('the side of the Earth that faces the sun is in daylight', () => {
  const sunOverGreenwich = { lat: 0, lon: 0 };

  assert.equal(isDay(0, 0, sunOverGreenwich), true);
  assert.equal(isDay(0, 180, sunOverGreenwich), false);
});

test('near the North Pole the sun stays down in December', (context) => {
  context.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 11, 21, 12) });

  assert.equal(sunDial(northPole, 12).text, 'The sun stays down today');
});

test('near the North Pole the sun stays up in June', (context) => {
  context.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 5, 21, 12) });

  assert.equal(sunDial(northPole, 12).text, 'The sun stays up today');
});

test('colouring code keeps every character', () => {
  const code = 'const url = "https://example.com/data/EG.json";';
  const pieces = tokens(code, { t: '', s: 's', k: 'k', n: 'n' });

  assert.equal(pieces.map((piece) => piece.t).join(''), code);
});
