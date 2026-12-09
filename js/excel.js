/**
 * Pouchen Myanmar Adidas — Internal System Gallery
 * Pure Vanilla JavaScript Excel (.xlsx) Exporter & Importer
 * Zero external libraries, zero bundler, zero npm dependencies.
 * Uses native DataView, TextEncoder/Decoder, and browser DecompressionStream.
 */

(function () {
  'use strict';

  var crcTable = (function () {
    var c;
    var table = [];
    for (var n = 0; n < 256; n++) {
      c = n;
      for (var k = 0; k < 8; k++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[n] = c >>> 0;
    }
    return table;
  })();

  function crc32(buf) {
    var crc = 0 ^ (-1);
    for (var i = 0; i < buf.length; i++) {
      crc = (crc >>> 8) ^ crcTable[(crc ^ buf[i]) & 0xFF];
    }
    return (crc ^ (-1)) >>> 0;
  }

  function escapeXml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function colToLetter(colIndex) {
    var temp = colIndex;
    var letter = '';
    while (temp >= 0) {
      letter = String.fromCharCode((temp % 26) + 65) + letter;
      temp = Math.floor(temp / 26) - 1;
    }
    return letter;
  }

  function buildContentTypesXml(sheetNames) {
    var xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">\n' +
      '  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>\n' +
      '  <Default Extension="xml" ContentType="application/xml"/>\n' +
      '  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>\n' +
      '  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>\n';
    sheetNames.forEach(function (_, idx) {
      xml += '  <Override PartName="/xl/worksheets/sheet' + (idx + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>\n';
    });
    xml += '</Types>';
    return xml;
  }

  function buildRootRelsXml() {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n' +
      '  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>\n' +
      '</Relationships>';
  }

  function buildWorkbookXml(sheetNames) {
    var xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">\n' +
      '  <sheets>\n';
    sheetNames.forEach(function (name, idx) {
      xml += '    <sheet name="' + escapeXml(name) + '" sheetId="' + (idx + 1) + '" r:id="rId' + (idx + 1) + '"/>\n';
    });
    xml += '  </sheets>\n</workbook>';
    return xml;
  }

  function buildWorkbookRelsXml(sheetNames) {
    var xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n';
    sheetNames.forEach(function (_, idx) {
      xml += '  <Relationship Id="rId' + (idx + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (idx + 1) + '.xml"/>\n';
    });
    xml += '  <Relationship Id="rId' + (sheetNames.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>\n';
    xml += '</Relationships>';
    return xml;
  }

  function buildStylesXml() {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">\n' +
      '  <fonts count="2">\n' +
      '    <font><name val="Segoe UI"/><sz val="11"/></font>\n' +
      '    <font><b/><name val="Segoe UI"/><sz val="11"/><color rgb="FF0F172A"/></font>\n' +
      '  </fonts>\n' +
      '  <fills count="3">\n' +
      '    <fill><patternFill patternType="none"/></fill>\n' +
      '    <fill><patternFill patternType="gray125"/></fill>\n' +
      '    <fill><patternFill patternType="solid"><fgColor rgb="FFF1F5F9"/></patternFill></fill>\n' +
      '  </fills>\n' +
      '  <borders count="1">\n' +
      '    <border><left/><right/><top/><bottom/></border>\n' +
      '  </borders>\n' +
      '  <cellStyleXfs count="1">\n' +
      '    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>\n' +
      '  </cellStyleXfs>\n' +
      '  <cellXfs count="2">\n' +
      '    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>\n' +
      '    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>\n' +
      '  </cellXfs>\n' +
      '</styleSheet>';
  }

  function buildSheetXml(headers, rows) {
    var xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">\n' +
      '  <cols>\n' +
      '    <col min="1" max="' + headers.length + '" width="24" customWidth="1"/>\n' +
      '  </cols>\n' +
      '  <sheetData>\n' +
      '    <row r="1">\n';

    headers.forEach(function (h, idx) {
      var cellRef = colToLetter(idx) + '1';
      xml += '      <c r="' + cellRef + '" s="1" t="inlineStr"><is><t>' + escapeXml(h) + '</t></is></c>\n';
    });
    xml += '    </row>\n';

    rows.forEach(function (r, rIdx) {
      var rowNum = rIdx + 2;
      xml += '    <row r="' + rowNum + '">\n';
      r.forEach(function (val, cIdx) {
        if (val !== null && val !== undefined && val !== '') {
          var cellRef = colToLetter(cIdx) + rowNum;
          xml += '      <c r="' + cellRef + '" t="inlineStr"><is><t>' + escapeXml(val) + '</t></is></c>\n';
        }
      });
      xml += '    </row>\n';
    });

    xml += '  </sheetData>\n</worksheet>';
    return xml;
  }

  function createZip(files) {
    var encoder = new TextEncoder();
    var fileEntries = files.map(function (f) {
      var nameBytes = encoder.encode(f.name);
      var dataBytes = typeof f.data === 'string' ? encoder.encode(f.data) : f.data;
      var crc = crc32(dataBytes);
      return {
        name: f.name,
        nameBytes: nameBytes,
        dataBytes: dataBytes,
        crc: crc,
        size: dataBytes.length
      };
    });

    var totalSize = 0;
    fileEntries.forEach(function (f) {
      totalSize += 30 + f.nameBytes.length + f.size;
      totalSize += 46 + f.nameBytes.length;
    });
    totalSize += 22;

    var buf = new Uint8Array(totalSize);
    var view = new DataView(buf.buffer);
    var offset = 0;

    // 1. Local headers + file data
    fileEntries.forEach(function (f) {
      f.headerOffset = offset;
      view.setUint32(offset, 0x04034b50, true);
      view.setUint16(offset + 4, 20, true);
      view.setUint16(offset + 6, 0x0800, true); // UTF-8
      view.setUint16(offset + 8, 0, true); // STORE
      view.setUint16(offset + 10, 0, true);
      view.setUint16(offset + 12, 0, true);
      view.setUint32(offset + 14, f.crc, true);
      view.setUint32(offset + 18, f.size, true);
      view.setUint32(offset + 22, f.size, true);
      view.setUint16(offset + 26, f.nameBytes.length, true);
      view.setUint16(offset + 28, 0, true);
      offset += 30;

      buf.set(f.nameBytes, offset);
      offset += f.nameBytes.length;

      buf.set(f.dataBytes, offset);
      offset += f.size;
    });

    var centralDirStart = offset;

    // 2. Central Directory
    fileEntries.forEach(function (f) {
      view.setUint32(offset, 0x02014b50, true);
      view.setUint16(offset + 4, 20, true);
      view.setUint16(offset + 6, 20, true);
      view.setUint16(offset + 8, 0x0800, true);
      view.setUint16(offset + 10, 0, true);
      view.setUint16(offset + 12, 0, true);
      view.setUint16(offset + 14, 0, true);
      view.setUint32(offset + 16, f.crc, true);
      view.setUint32(offset + 20, f.size, true);
      view.setUint32(offset + 24, f.size, true);
      view.setUint16(offset + 28, f.nameBytes.length, true);
      view.setUint16(offset + 30, 0, true);
      view.setUint16(offset + 32, 0, true);
      view.setUint16(offset + 34, 0, true);
      view.setUint16(offset + 36, 0, true);
      view.setUint32(offset + 38, 0, true);
      view.setUint32(offset + 42, f.headerOffset, true);
      offset += 46;

      buf.set(f.nameBytes, offset);
      offset += f.nameBytes.length;
    });

    var centralDirSize = offset - centralDirStart;

    // 3. End of Central Directory
    view.setUint32(offset, 0x06054b50, true);
    view.setUint16(offset + 4, 0, true);
    view.setUint16(offset + 6, 0, true);
    view.setUint16(offset + 8, fileEntries.length, true);
    view.setUint16(offset + 10, fileEntries.length, true);
    view.setUint32(offset + 12, centralDirSize, true);
    view.setUint32(offset + 16, centralDirStart, true);
    view.setUint16(offset + 20, 0, true);

    return buf;
  }

  // ZIP Unpacking
  function unzip(arrayBuffer) {
    var view = new DataView(arrayBuffer);
    var len = arrayBuffer.byteLength;

    var eocdOffset = -1;
    for (var i = len - 22; i >= Math.max(0, len - 65557); i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset === -1) {
      return Promise.reject(new Error('Invalid file format. Not a valid Excel .xlsx workbook.'));
    }

    var totalEntries = view.getUint16(eocdOffset + 10, true);
    var cdOffset = view.getUint32(eocdOffset + 16, true);

    var entries = [];
    var cur = cdOffset;
    var decoder = new TextDecoder();

    for (var j = 0; j < totalEntries; j++) {
      if (view.getUint32(cur, true) !== 0x02014b50) break;
      var method = view.getUint16(cur + 10, true);
      var compSize = view.getUint32(cur + 20, true);
      var uncompSize = view.getUint32(cur + 24, true);
      var nameLen = view.getUint16(cur + 28, true);
      var extraLen = view.getUint16(cur + 30, true);
      var commentLen = view.getUint16(cur + 32, true);
      var localHeaderOffset = view.getUint32(cur + 42, true);

      var nameBytes = new Uint8Array(arrayBuffer, cur + 46, nameLen);
      var filename = decoder.decode(nameBytes);

      var locNameLen = view.getUint16(localHeaderOffset + 26, true);
      var locExtraLen = view.getUint16(localHeaderOffset + 28, true);
      var dataOffset = localHeaderOffset + 30 + locNameLen + locExtraLen;

      var dataBytes = new Uint8Array(arrayBuffer, dataOffset, compSize);

      entries.push({
        filename: filename,
        method: method,
        dataBytes: dataBytes
      });

      cur += 46 + nameLen + extraLen + commentLen;
    }

    var files = {};
    var promises = entries.map(function (entry) {
      if (entry.method === 0) {
        files[entry.filename] = decoder.decode(entry.dataBytes);
        return Promise.resolve();
      } else if (entry.method === 8) {
        if (typeof DecompressionStream !== 'undefined') {
          var ds = new DecompressionStream('deflate-raw');
          var writer = ds.writable.getWriter();
          writer.write(entry.dataBytes);
          writer.close();
          return new Response(ds.readable).text().then(function (text) {
            files[entry.filename] = text;
          });
        } else {
          return Promise.reject(new Error('Browser does not support DecompressionStream for .xlsx unpacking.'));
        }
      } else {
        return Promise.resolve();
      }
    });

    return Promise.all(promises).then(function () {
      return files;
    });
  }

  function parseExcelSerial(val, fallback) {
    if (val === null || val === undefined || val === '') return fallback;
    var n = Number(val);
    return isFinite(n) ? n : fallback;
  }

  function sortBySerial(list, keepAllFirst) {
    var indexed = (list || []).map(function (item, idx) {
      var serialVal = (keepAllFirst && item.id === 'all')
        ? 0
        : parseExcelSerial(item.serial, idx + (keepAllFirst ? 0 : 1));
      return { item: Object.assign({}, item, { serial: serialVal }), idx: idx };
    });
    indexed.sort(function (a, b) {
      if (keepAllFirst) {
        if (a.item.id === 'all' && b.item.id !== 'all') return -1;
        if (b.item.id === 'all' && a.item.id !== 'all') return 1;
      }
      var diff = Number(a.item.serial) - Number(b.item.serial);
      return diff !== 0 ? diff : (a.idx - b.idx);
    });
    return indexed.map(function (e) { return e.item; });
  }

  // Generate multi-sheet workbook
  function exportToExcel(area, catalogData) {
    area = (area || 'MM').toUpperCase();
    catalogData = catalogData || {};

    var sheetNames = ['Systems', 'Categories', 'Tags', 'Members', 'Icons'];

    // 1. Systems Sheet
    var sysHeaders = [
      'Serial',
      'System ID',
      'System Name (EN)',
      'System Name (MY)',
      'System Name (ZH-TW)',
      'System Name (VI)',
      'Category',
      'URL',
      'Icon',
      'Status',
      'Tags',
      'Handled By',
      'Backup By',
      'Hide From ALL',
      'Hide From Member Card',
      'Cross Region Support',
      'Added Date'
    ];
    var sysRows = sortBySerial(catalogData.systems || [], false).map(function (sys, idx) {
      var n = sys.name || {};
      var nameEn = typeof n === 'string' ? n : (n.en || sys.id);
      var nameMy = typeof n === 'string' ? '' : (n.my || '');
      var nameZh = typeof n === 'string' ? '' : (n['zh-TW'] || '');
      var nameVi = typeof n === 'string' ? '' : (n.vi || '');

      return [
        String(parseExcelSerial(sys.serial, idx + 1)),
        sys.id || '',
        nameEn,
        nameMy,
        nameZh,
        nameVi,
        sys.category || 'production',
        sys.url || '',
        sys.icon || '',
        sys.status || 'active',
        (sys.tags || []).join(', '),
        sys.handledBy || '',
        (sys.backupBy || []).join(', '),
        sys.hideFromAll ? 'YES' : 'NO',
        sys.hideFromMemberCard ? 'YES' : 'NO',
        sys.crossRegion ? 'YES' : 'NO',
        sys.addedAt || ''
      ];
    });

    // 2. Categories Sheet
    var catHeaders = [
      'Serial',
      'Category ID',
      'Translation Key',
      'Label (EN)',
      'Label (MY)',
      'Label (ZH-TW)',
      'Label (VI)'
    ];
    var catRows = sortBySerial(catalogData.categories || [], true).map(function (cat, idx) {
      var lbl = cat.label || {};
      var serialVal = cat.id === 'all' ? 0 : parseExcelSerial(cat.serial, idx);
      return [
        String(serialVal),
        cat.id || '',
        cat.key || ('category.' + cat.id),
        lbl.en || cat.id || '',
        lbl.my || '',
        lbl['zh-TW'] || '',
        lbl.vi || ''
      ];
    });

    // 3. Tags Sheet
    var tagHeaders = [
      'Serial',
      'Tag ID',
      'Translation Key',
      'Label (EN)',
      'Label (MY)',
      'Label (ZH-TW)',
      'Label (VI)',
      'Border Color',
      'Border Px'
    ];
    var tagRows = sortBySerial(catalogData.tags || [], false).map(function (tag, idx) {
      var lbl = tag.label || {};
      var bColor = String(tag.borderColor || '').trim();
      var bPxNum = parseInt(tag.borderPx, 10);
      var hasBorder = Boolean(bColor) && !isNaN(bPxNum) && bPxNum > 0;
      return [
        String(parseExcelSerial(tag.serial, idx + 1)),
        tag.id || '',
        tag.key || ('tag.' + tag.id),
        lbl.en || tag.id || '',
        lbl.my || '',
        lbl['zh-TW'] || '',
        lbl.vi || '',
        hasBorder ? bColor : 'none',
        hasBorder ? String(bPxNum) : 'none'
      ];
    });

    // 4. Members Sheet
    var memHeaders = [
      'Serial',
      'Member ID',
      'Full Name',
      'Nickname',
      'Plant / Team',
      'Extension',
      'Mobile',
      'Email',
      'Teams',
      'Website',
      'Avatar',
      'Color',
      'Languages',
      'Main Systems',
      'Backup Systems'
    ];
    var memRows = sortBySerial(catalogData.team || [], false).map(function (m, idx) {
      return [
        String(parseExcelSerial(m.serial, idx + 1)),
        m.id || '',
        m.name || '',
        m.nickname || '',
        m.plant || '',
        m.extension || '',
        m.mobile || '',
        m.email || '',
        m.teams || '',
        m.website || '',
        m.avatar || '',
        m.color || '',
        (m.languages || []).join(', '),
        (m.mainSystems || []).join(', '),
        (m.backupSystems || []).join(', ')
      ];
    });

    // 5. Icons Sheet
    var dm = (typeof window !== 'undefined' && window.POUCHEN_DATA_MANAGER) ? window.POUCHEN_DATA_MANAGER : null;
    var iconsList = Array.isArray(catalogData.icons)
      ? catalogData.icons
      : (dm && dm.getIcons ? dm.getIcons() : []);
    var iconHeaders = [
      'Serial',
      'Icon Name',
      'Path',
      'Status',
      'Used By',
      'Used Files'
    ];
    var iconRows = iconsList.map(function (ic, idx) {
      var icName = typeof ic === 'string' ? ic.split('/').pop() : (ic.name || '');
      var icPath = typeof ic === 'string' ? ic : (ic.path || ('assets/icons/' + icName));
      var usages = (dm && dm.getIconUsages) ? dm.getIconUsages(icPath || icName) : [];
      var fileSeen = {};
      var usedFiles = [];
      var usedByList = usages.map(function (u) {
        var baseFile = (u.file || '').split('/').pop();
        if (baseFile && !fileSeen[baseFile]) {
          fileSeen[baseFile] = true;
          usedFiles.push(baseFile);
        }
        return (u.label || u.id || '') + (baseFile ? ' [' + fileFileLabel(baseFile) + ']' : '');
      });
      function fileFileLabel(f) { return f; }
      return [
        String(parseExcelSerial(ic.serial, idx + 1)),
        icName,
        icPath,
        ic.status || 'synced',
        usedByList.join(', '),
        usedFiles.join(', ')
      ];
    });

    var files = [
      { name: '[Content_Types].xml', data: buildContentTypesXml(sheetNames) },
      { name: '_rels/.rels', data: buildRootRelsXml() },
      { name: 'xl/workbook.xml', data: buildWorkbookXml(sheetNames) },
      { name: 'xl/_rels/workbook.xml.rels', data: buildWorkbookRelsXml(sheetNames) },
      { name: 'xl/styles.xml', data: buildStylesXml() },
      { name: 'xl/worksheets/sheet1.xml', data: buildSheetXml(sysHeaders, sysRows) },
      { name: 'xl/worksheets/sheet2.xml', data: buildSheetXml(catHeaders, catRows) },
      { name: 'xl/worksheets/sheet3.xml', data: buildSheetXml(tagHeaders, tagRows) },
      { name: 'xl/worksheets/sheet4.xml', data: buildSheetXml(memHeaders, memRows) },
      { name: 'xl/worksheets/sheet5.xml', data: buildSheetXml(iconHeaders, iconRows) }
    ];

    var zipBytes = createZip(files);
    var blob = new Blob([zipBytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    var filename = area.toLowerCase() + '_catalog_template.xlsx';

    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);

    return { filename: filename, size: zipBytes.length };
  }

  // Parse OpenXML Sheets
  function parseXmlDom(xmlStr) {
    return new DOMParser().parseFromString(xmlStr, 'application/xml');
  }

  function getSharedStrings(files) {
    var ssXml = files['xl/sharedStrings.xml'];
    if (!ssXml) return [];
    var doc = parseXmlDom(ssXml);
    var items = doc.querySelectorAll('si');
    var list = [];
    items.forEach(function (si) {
      // Direct <t> or rich text <r><t>
      var texts = [];
      si.querySelectorAll('t').forEach(function (t) { texts.push(t.textContent || ''); });
      list.push(texts.join(''));
    });
    return list;
  }

  function parseSheetData(sheetXml, sharedStrings) {
    if (!sheetXml) return [];
    var doc = parseXmlDom(sheetXml);
    var rowNodes = doc.querySelectorAll('row');
    var rows = [];

    rowNodes.forEach(function (row) {
      var cells = row.querySelectorAll('c');
      var rowData = [];
      cells.forEach(function (c) {
        var rRef = c.getAttribute('r') || '';
        var colLetters = rRef.replace(/[0-9]/g, '');
        var colIdx = 0;
        for (var i = 0; i < colLetters.length; i++) {
          colIdx = colIdx * 26 + (colLetters.charCodeAt(i) - 64);
        }
        colIdx = Math.max(0, colIdx - 1);

        var type = c.getAttribute('t');
        var val = '';
        if (type === 's') {
          var vNode = c.querySelector('v');
          var sIdx = vNode ? parseInt(vNode.textContent, 10) : -1;
          val = (sIdx >= 0 && sharedStrings[sIdx] !== undefined) ? sharedStrings[sIdx] : '';
        } else if (type === 'inlineStr') {
          var isNode = c.querySelector('is t');
          val = isNode ? isNode.textContent : '';
        } else {
          var vN = c.querySelector('v');
          val = vN ? vN.textContent : '';
        }
        rowData[colIdx] = val.trim();
      });

      // Fill in undefined slots with empty string
      for (var k = 0; k < rowData.length; k++) {
        if (rowData[k] === undefined) rowData[k] = '';
      }
      if (rowData.length > 0) rows.push(rowData);
    });

    return rows;
  }

  function rowsToObjects(rows) {
    if (!rows || rows.length < 2) return [];
    var headers = rows[0].map(function (h) { return String(h || '').toLowerCase().trim(); });
    var items = [];
    for (var i = 1; i < rows.length; i++) {
      var row = rows[i];
      var hasData = row.some(function (v) { return Boolean(v); });
      if (!hasData) continue;
      var obj = {};
      headers.forEach(function (h, idx) {
        if (h) obj[h] = row[idx] || '';
      });
      items.push(obj);
    }
    return items;
  }

  function importFromExcel(arrayBuffer) {
    return unzip(arrayBuffer).then(function (files) {
      var sharedStrings = getSharedStrings(files);

      // Map sheet names to sheet files via workbook.xml and workbook.xml.rels
      var wbXml = files['xl/workbook.xml'];
      var relsXml = files['xl/_rels/workbook.xml.rels'];
      if (!wbXml) throw new Error('Invalid Excel file: missing xl/workbook.xml.');

      var wbDoc = parseXmlDom(wbXml);
      var relsDoc = relsXml ? parseXmlDom(relsXml) : null;

      var sheetFileMap = {}; // name -> 'xl/worksheets/sheet1.xml'
      var sheetNodes = wbDoc.querySelectorAll('sheet');
      sheetNodes.forEach(function (s, idx) {
        var sName = (s.getAttribute('name') || '').trim();
        var rId = s.getAttribute('r:id') || s.getAttribute('id') || ('rId' + (idx + 1));
        var target = 'worksheets/sheet' + (idx + 1) + '.xml';
        if (relsDoc) {
          var rel = relsDoc.querySelector('Relationship[Id="' + rId + '"]');
          if (rel && rel.getAttribute('Target')) {
            target = rel.getAttribute('Target');
          }
        }
        var fullPath = (target.indexOf('xl/') === 0) ? target : ('xl/' + target);
        sheetFileMap[sName.toLowerCase()] = fullPath;
      });

      // Find sheets
      function getSheetRows(nameCandidate) {
        var path = sheetFileMap[nameCandidate.toLowerCase()];
        if (!path) {
          // Fallback search keys
          var key = Object.keys(sheetFileMap).find(function (k) { return k.indexOf(nameCandidate.toLowerCase()) !== -1; });
          if (key) path = sheetFileMap[key];
        }
        if (!path || !files[path]) return [];
        return parseSheetData(files[path], sharedStrings);
      }

      var sysRows = getSheetRows('systems');
      var catRows = getSheetRows('categories');
      var tagRows = getSheetRows('tags');
      var memRows = getSheetRows('members');
      var iconRows = getSheetRows('icons');

      var parsedSystems = null;
      var parsedCategories = null;
      var parsedTags = null;
      var parsedTeam = null;
      var parsedIcons = null;

      // 1. Systems
      if (sysRows.length >= 2) {
        var sysObjs = rowsToObjects(sysRows);
        parsedSystems = sortBySerial(sysObjs.map(function (o, idx) {
          var id = o['system id'] || o['id'] || ('sys-' + Date.now());
          var serial = parseExcelSerial(o['serial'] || o['seq'] || o['sort'] || o['order'] || o['no'], idx + 1);
          var nameEn = o['system name (en)'] || o['name (en)'] || o['name'] || id;
          var nameMy = o['system name (my)'] || o['name (my)'] || nameEn;
          var nameZh = o['system name (zh-tw)'] || o['name (zh-tw)'] || o['name (zh)'] || nameEn;
          var nameVi = o['system name (vi)'] || o['name (vi)'] || nameEn;
          var tagsStr = o['tags'] || '';
          var backupStr = o['backup by'] || o['backupby'] || o['backups'] || '';
          var hideVal = (o['hide from all'] || o['hide'] || '').toLowerCase();
          var isHide = hideVal === 'yes' || hideVal === 'true' || hideVal === '1';
          var hideMemberVal = (o['hide from member card'] || o['hidefrommembercard'] || '').toLowerCase();
          var isHideMember = hideMemberVal === 'yes' || hideMemberVal === 'true' || hideMemberVal === '1';
          var crossVal = (o['cross region support'] || o['cross region'] || o['crossregion'] || '').toLowerCase();
          var isCross = crossVal === 'yes' || crossVal === 'true' || crossVal === '1';

          return {
            serial: serial,
            id: id,
            name: { en: nameEn, my: nameMy, 'zh-TW': nameZh, vi: nameVi },
            url: o['url'] || o['link'] || 'https://',
            category: o['category'] || 'production',
            tags: tagsStr ? tagsStr.split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean) : [],
            status: o['status'] || 'active',
            icon: o['icon'] || 'assets/icons/system.png',
            handledBy: o['handled by'] || o['handledby'] || o['handler'] || '',
            backupBy: backupStr ? backupStr.split(',').map(function (s) { return s.trim(); }).filter(Boolean) : [],
            hideFromAll: isHide,
            hideFromMemberCard: isHideMember,
            crossRegion: isCross,
            addedAt: o['added date'] || o['addedat'] || new Date().toISOString().split('T')[0]
          };
        }).filter(function (s) { return Boolean(s.id); }), false);
      }

      // 2. Categories
      if (catRows.length >= 2) {
        var catObjs = rowsToObjects(catRows);
        parsedCategories = catObjs.map(function (o, idx) {
          var id = (o['category id'] || o['id'] || '').toLowerCase().trim();
          var serial = id === 'all' ? 0 : parseExcelSerial(o['serial'] || o['seq'] || o['sort'] || o['order'] || o['no'], idx + 1);
          var key = o['translation key'] || o['key'] || ('category.' + id);
          var lblEn = o['label (en)'] || o['name (en)'] || o['label'] || id;
          var lblMy = o['label (my)'] || o['name (my)'] || lblEn;
          var lblZh = o['label (zh-tw)'] || o['name (zh-tw)'] || o['label (zh)'] || lblEn;
          var lblVi = o['label (vi)'] || o['name (vi)'] || lblEn;
          return {
            serial: serial,
            id: id,
            key: key,
            label: { en: lblEn, my: lblMy, 'zh-TW': lblZh, vi: lblVi }
          };
        }).filter(function (c) { return Boolean(c.id); });

        // Ensure 'all' category always exists
        if (!parsedCategories.some(function (c) { return c.id === 'all'; })) {
          parsedCategories.unshift({
            serial: 0,
            id: 'all',
            key: 'category.all',
            label: { en: 'All', my: 'အားလုံး', 'zh-TW': '全部' }
          });
        }
        parsedCategories = sortBySerial(parsedCategories, true);
      }

      // 3. Tags
      if (tagRows.length >= 2) {
        var tagObjs = rowsToObjects(tagRows);
        parsedTags = sortBySerial(tagObjs.map(function (o, idx) {
          var id = (o['tag id'] || o['id'] || '').toLowerCase().trim();
          var serial = parseExcelSerial(o['serial'] || o['seq'] || o['sort'] || o['order'] || o['no'], idx + 1);
          var key = o['translation key'] || o['key'] || ('tag.' + id);
          var lblEn = o['label (en)'] || o['name (en)'] || o['label'] || id.toUpperCase();
          var lblMy = o['label (my)'] || o['name (my)'] || lblEn;
          var lblZh = o['label (zh-tw)'] || o['name (zh-tw)'] || o['label (zh)'] || lblEn;
          var lblVi = o['label (vi)'] || o['name (vi)'] || lblEn;

          var hasBorderCols = Object.prototype.hasOwnProperty.call(o, 'border color') ||
            Object.prototype.hasOwnProperty.call(o, 'bordercolor') ||
            Object.prototype.hasOwnProperty.call(o, 'card border color') ||
            Object.prototype.hasOwnProperty.call(o, 'border px') ||
            Object.prototype.hasOwnProperty.call(o, 'borderpx') ||
            Object.prototype.hasOwnProperty.call(o, 'border width') ||
            Object.prototype.hasOwnProperty.call(o, 'border width (px)');

          var borderColor = '';
          var borderPx = 0;

          if (!hasBorderCols) {
            if (id === 'prd') {
              borderColor = '#10b981';
              borderPx = 2;
            } else if (id === 'qas') {
              borderColor = '#f59e0b';
              borderPx = 2;
            }
          } else {
            var rawColor = String(o['border color'] || o['bordercolor'] || o['card border color'] || '').trim();
            if (rawColor && !/^(none|null|default|unset|-)$/i.test(rawColor)) {
              if (rawColor.charAt(0) !== '#' && /^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(rawColor)) {
                rawColor = '#' + rawColor;
              }
              if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(rawColor)) {
                borderColor = (rawColor.length === 4
                  ? '#' + rawColor.charAt(1) + rawColor.charAt(1) + rawColor.charAt(2) + rawColor.charAt(2) + rawColor.charAt(3) + rawColor.charAt(3)
                  : rawColor
                ).toLowerCase();
              }
            }

            var rawPx = String(o['border px'] || o['borderpx'] || o['border width'] || o['border width (px)'] || '').trim().toLowerCase().replace(/px$/i, '').trim();
            if (/^(none|null|default|unset|-|0)$/i.test(rawPx)) {
              borderPx = 0;
            } else if (!rawPx) {
              borderPx = borderColor ? 2 : 0;
            } else {
              var parsedPx = parseInt(rawPx, 10);
              borderPx = (!isNaN(parsedPx) && parsedPx > 0) ? Math.min(12, Math.max(1, parsedPx)) : 0;
            }
            if (!borderColor || !borderPx) {
              borderColor = '';
              borderPx = 0;
            }
          }

          return {
            serial: serial,
            id: id,
            key: key,
            label: { en: lblEn, my: lblMy, 'zh-TW': lblZh, vi: lblVi },
            borderColor: borderColor,
            borderPx: borderPx
          };
        }).filter(function (t) { return Boolean(t.id); }), false);
      }

      // 4. Members
      if (memRows.length >= 2) {
        var memObjs = rowsToObjects(memRows);
        parsedTeam = sortBySerial(memObjs.map(function (o, idx) {
          var id = (o['member id'] || o['id'] || '').trim();
          var serial = parseExcelSerial(o['serial'] || o['seq'] || o['sort'] || o['order'] || o['no'], idx + 1);
          var name = o['full name'] || o['name'] || id;
          var mainStr = o['main systems'] || o['mainsystems'] || '';
          var backStr = o['backup systems'] || o['backupsystems'] || '';
          var langStr = o['languages'] || o['lang'] || 'EN';

          return {
            serial: serial,
            id: id,
            name: name,
            nickname: o['nickname'] || '',
            plant: o['plant / team'] || o['plant'] || 'IT Team',
            extension: o['extension'] || o['ext'] || '',
            mobile: o['mobile'] || o['phone'] || '',
            email: o['email'] || '',
            teams: o['teams'] || '',
            website: o['website'] || o['website url'] || o['web'] || '',
            avatar: o['avatar'] || 'assets/icons/avatar.svg',
            color: o['color'] || '#0b6bcb',
            languages: langStr ? langStr.split(',').map(function (s) { return s.trim().toUpperCase(); }).filter(Boolean) : ['EN'],
            mainSystems: mainStr ? mainStr.split(',').map(function (s) { return s.trim(); }).filter(Boolean) : [],
            backupSystems: backStr ? backStr.split(',').map(function (s) { return s.trim(); }).filter(Boolean) : []
          };
        }).filter(function (m) { return Boolean(m.id); }), false);
      }

      // 5. Icons
      if (iconRows.length >= 2) {
        var iconObjs = rowsToObjects(iconRows);
        parsedIcons = sortBySerial(iconObjs.map(function (o, idx) {
          var rawName = (o['icon name'] || o['name'] || o['filename'] || '').trim();
          var rawPath = (o['path'] || o['icon path'] || '').trim();
          var name = rawName || (rawPath ? rawPath.split('/').pop() : '');
          if (!name) return null;
          return {
            serial: parseExcelSerial(o['serial'] || o['seq'] || o['sort'] || o['order'] || o['no'], idx + 1),
            name: name,
            path: rawPath || ('assets/icons/' + name)
          };
        }).filter(Boolean), false);
      }

      return {
        systems: parsedSystems,
        categories: parsedCategories,
        tags: parsedTags,
        team: parsedTeam,
        icons: parsedIcons,
        stats: {
          systems: parsedSystems ? parsedSystems.length : 0,
          categories: parsedCategories ? parsedCategories.length : 0,
          tags: parsedTags ? parsedTags.length : 0,
          team: parsedTeam ? parsedTeam.length : 0,
          icons: parsedIcons ? parsedIcons.length : 0
        }
      };
    });
  }

  window.POUCHEN_EXCEL = {
    exportToExcel: exportToExcel,
    importFromExcel: importFromExcel
  };
})();
