'use strict';

(() => {
  function exportarReporteDepositoExcel({ filename, sheetName, headers, rows, widths }) {
    if (!window.XLSX) {
      throw new Error('No se pudo cargar el exportador de Excel. Recarga la página e inténtalo de nuevo.');
    }
    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    worksheet['!cols'] = widths.map(wch => ({ wch }));
    worksheet['!autofilter'] = { ref: XLSX.utils.encode_range({
      s: { r: 0, c: 0 },
      e: { r: rows.length, c: headers.length - 1 }
    }) };
    worksheet['!freeze'] = { xSplit: 0, ySplit: 1, topLeftCell: 'A2', activePane: 'bottomLeft', state: 'frozen' };
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
    XLSX.writeFile(workbook, filename, { compression: true });
  }

  window.exportarReporteDepositoExcel = exportarReporteDepositoExcel;
})();
