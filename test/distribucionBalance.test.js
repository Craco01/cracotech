'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { balance } = require('../js/deposito-distribucion-balance');

test('distributes unlocated articles individually to equalize the located workload', () => {
  const rows = [
    ...Array.from({ length: 4 }, (_, index) => ({ Codigo: `A${index}`, Ubicacion: `Rack ${index}` })),
    ...Array.from({ length: 12 }, (_, index) => ({ Codigo: `U${index}`, Ubicacion: '' }))
  ];
  const result = balance(rows, 4);

  assert.deepEqual(result.teams.map(team => team.load), [4, 4, 4, 4]);
  assert.deepEqual(result.teams.map(team => team.unlocatedCodes.length), [3, 3, 3, 3]);
  assert.equal(result.locations.filter(location => !location.sinUbicacion).length, 4);
  assert.equal(result.locations.filter(location => location.sinUbicacion).length, 4);
});

test('retains complete located groups when the missing-location pool cannot eliminate their imbalance', () => {
  const rows = [
    ...Array.from({ length: 8 }, (_, index) => ({ Codigo: `A${index}`, Ubicacion: 'Large Rack' })),
    ...Array.from({ length: 3 }, (_, index) => ({ Codigo: `U${index}`, Ubicacion: null }))
  ];
  const result = balance(rows, 2);

  assert.deepEqual(result.teams.map(team => team.load), [8, 3]);
  assert.equal(result.teams.flatMap(team => team.locations).find(location => location.name === 'Large Rack').count, 8);
});
