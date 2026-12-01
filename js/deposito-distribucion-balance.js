'use strict';

(function exposeBalance(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.DepositoDistribucionBalance = api;
})(typeof globalThis === 'object' ? globalThis : this, () => {
  function balance(rows, count) {
    const groups = new Map();
    const withoutLocation = [];
    rows.forEach(row => {
      const location = String(row.Ubicacion ?? '').trim();
      if (!location) {
        withoutLocation.push(row);
        return;
      }
      if (!groups.has(location)) groups.set(location, []);
      groups.get(location).push(row);
    });

    const locations = [...groups].map(([name, items]) => ({ name, count: items.length, items }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'es'));
    const teams = Array.from({ length: count }, (_, index) => ({
      number: index + 1, load: 0, locations: [], unlocatedCodes: []
    }));
    const leastLoaded = () => teams.reduce((min, team) => team.load < min.load ? team : min);

    locations.forEach(location => {
      const team = leastLoaded();
      team.locations.push(location);
      team.load += location.count;
      location.team = team.number;
    });

    withoutLocation.sort((a, b) => String(a.Codigo).localeCompare(String(b.Codigo), 'es', { numeric: true }));
    withoutLocation.forEach(row => {
      const team = leastLoaded();
      team.unlocatedCodes.push(String(row.Codigo));
      team.load += 1;
    });

    teams.forEach(team => {
      if (!team.unlocatedCodes.length) return;
      const location = {
        name: 'Artículos sin ubicación (asignados individualmente)',
        count: team.unlocatedCodes.length,
        team: team.number,
        sinUbicacion: true
      };
      team.locations.push(location);
      locations.push(location);
    });

    return { teams, locations };
  }

  return { balance };
});
