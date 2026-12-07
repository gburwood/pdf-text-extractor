import * as pdfjsLib from 'pdfjs-dist';
import moment from 'moment';
import { readDocumentGeometry } from './geometry.mjs';
export { readPageGeometry, readDocumentGeometry, logicalPage } from './geometry.mjs';
export const VERSION = '0.3.0-alpha.1';

// The build copies this worker next to the bundled module.
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('./pdf.worker.min.mjs', import.meta.url).href;

function validateExtractionOptions(options) {
  if (!Number.isFinite(options.rowTolerance) || options.rowTolerance < 0) {
    throw new TypeError('rowTolerance must be a finite nonnegative number');
  }
  if (options.assignPersonalStatement != null && typeof options.assignPersonalStatement !== 'function') {
    throw new TypeError('assignPersonalStatement must be a function');
  }
  if (options.statementDate != null) {
    const date = options.statementDate;
    if (!Array.isArray(date) || !Number.isFinite(date[0]) || !Number.isFinite(date[1]) || date[0] > date[1] || typeof date[2] !== 'function') {
      throw new TypeError('statementDate must be [xMin, xMax, parser]');
    }
  }
}

function validateCSVOptions(options) {
  const templates = options.CSVColumns;
  if (!Array.isArray(templates) || templates.length === 0 || templates.some(t => !t || typeof t !== 'object' || Array.isArray(t))) {
    throw new TypeError('CSVColumns must be a nonempty array of line templates');
  }
  if (!options.csvOptions || typeof options.csvOptions.PK !== 'string' || !options.csvOptions.PK || !(options.csvOptions.PK in templates[0]) || typeof options.csvOptions.validRow !== 'function') {
    throw new TypeError('csvOptions requires a PK field in the first template and a validRow function');
  }
  if (typeof options.defaultTextFormatter !== 'function') throw new TypeError('defaultTextFormatter must be a function');
  if (!Number.isFinite(options.tableRowStart) || !Number.isFinite(options.tableRowEnd) || options.tableRowStart >= options.tableRowEnd) {
    throw new TypeError('tableRowStart and tableRowEnd must be increasing finite numbers');
  }
  if (typeof options.tableRowStartRegex !== 'string') throw new TypeError('tableRowStartRegex must be a regex source string');
  try { new RegExp(options.tableRowStartRegex); } catch { throw new TypeError('tableRowStartRegex must be a valid regex source'); }
  for (const template of templates) {
    for (const range of Object.values(template)) {
      if (!Array.isArray(range) || !Number.isFinite(range[0]) || !Number.isFinite(range[1]) || range[0] >= range[1] || (range[2] != null && typeof range[2] !== 'function')) {
        throw new TypeError('CSV column ranges must be [xMin, xMax, optionalFormatter]');
      }
    }
  }
}

function createDocument() {
  return {
    options: {
      rowTolerance: 0,
      defaultTextFormatter(currentValue, text) { return (currentValue + ' ' + text).trim(); },
      csvOptions: { PK: '', validRow(c1, c2) { return c1 != c2; } }
    },
    StatementDate: null, url: '', pdfDocument: null, PagesText: [], FlatPagesText: [],
    GetDocumentText() { return this.PagesText.map((_, i) => this.GetPageText(i)).join(''); },
    GetPageText(pageNo) { return '__PAGE_' + (pageNo + 1) + '\n' + this.PagesText[pageNo].row.map((_, i) => this.GetLineText(pageNo, i)).join(''); },
    GetLineText(pageNo, lineNo) { return this.PagesText[pageNo].row[lineNo].column.map((_, i) => this.GetColumnText(pageNo, lineNo, i)).join('') + '\n'; },
    GetColumnText(pageNo, lineNo, colNo) { return this.PagesText[pageNo].row[lineNo].column[colNo].text + ' '; },
    GetDocumentJSON() { return this.PagesText; },
    GetPageJSON(pageNo) { return this.PagesText[pageNo]; },
    GetLineJSON(pageNo, lineNo) { return this.PagesText[pageNo].row[lineNo]; },
    GetColumnJSON(pageNo, lineNo, colNo) { return this.PagesText[pageNo].row[lineNo].column[colNo]; },
    GetDocumentFlat() { return this.FlatPagesText; },
    GetPageFlat(pageNo) { return this.FlatPagesText.filter(p => p.PAGE_NO == pageNo); },
    GetLineFlat(pageNo, lineNo) { return this.GetPageFlat(pageNo).filter(p => p.ROW_INDEX == lineNo); },
    GetColumnFlat(pageNo, lineNo, colNo) { return this.GetLineFlat(pageNo, lineNo).filter(p => p.COL_INDEX == colNo); },
    AssignPersonalStatement() { return this.options.assignPersonalStatement?.call(this); },
    GetUsers() { return [...new Set(this.FlatPagesText.map(t => t.USER))]; },
    GetPersonalStatementJSON(user) {
      const pages = [...new Set(this.FlatPagesText.filter(t => t.USER && t.USER.indexOf(user) > -1).map(t => t.PAGE_NO))];
      return pages.map(p => JSON.parse(JSON.stringify(this.GetPageJSON(p - 1))));
    },
    GetPersonalStatementFlat(user) {
      const pages = [...new Set(this.FlatPagesText.filter(t => t.USER && t.USER.indexOf(user) > -1).map(t => t.PAGE_NO))];
      return pages.map(p => JSON.parse(JSON.stringify(this.GetPageFlat(p))));
    },
    GetGenericCSV(user) {
      if (!user) return [];
      if (typeof user !== 'string') throw new TypeError('user must be a string');
      validateCSVOptions(this.options);
      const options = this.options;
      const templates = options.CSVColumns;
      const makeRow = () => Object.fromEntries(Object.keys(templates[0]).map(key => [key, '']));
      const rows = this.GetPersonalStatementJSON(user).flatMap(p => p.row).filter(r => r.ypos > options.tableRowStart && r.ypos < options.tableRowEnd && typeof r.user === 'string' && r.user.trim() === user.trim());
      const regex = new RegExp(options.tableRowStartRegex);
      const result = [];
      let record = makeRow();
      let line = 0;
      for (const row of rows) {
        if (row.column.length && regex.test(row.column[0].text)) {
          if ((record[options.csvOptions.PK] ?? '') !== '') result.push(record);
          record = makeRow();
          line = 0;
        }
        for (const column of row.column) {
          if (!column.text.trim()) continue;
          for (const [field, range] of Object.entries(templates[line] || {})) {
            if (column.xpos >= range[0] && column.xpos < range[1]) {
              const value = range[2] ? range[2].call(this, row, column.text, record, field) : options.defaultTextFormatter.call(this, record[field] ?? '', column.text.trim());
              if (typeof value !== 'string') throw new TypeError('CSV formatter must return a string');
              record[field] = range[2] ? value.trim() : value;
            }
          }
        }
        line++;
      }
      if (options.csvOptions.validRow((record[options.csvOptions.PK] ?? '').trim(), user.trim()) && user !== '') result.push(record);
      return result;
    }
  };
}

// The factory permits isolated documents and injection of a PDF.js-compatible loader.
export function createPdfText(loader = pdfjsLib) {
  return {
    Document: createDocument(),
    _ALL_TEXT: [],
    async Init(url) {
      const doc = this.Document;
      this._ALL_TEXT = [];
      doc.url = url;
      doc.PagesText = [];
      doc.FlatPagesText = [];
      doc.StatementDate = null;
      doc.pdfDocument = null;
      doc.pdfDocument = await loader.getDocument({ url, fontExtraProperties: true }).promise;
    },
    // Opt-in geometry: leave the legacy rows, options and callbacks untouched.
    async ExtractGeometry() {
      const document = this.Document.pdfDocument;
      if (!document) throw new Error('Call Init before extracting geometry');
      return readDocumentGeometry(document);
    },
    async getPageText(pageNum) {
      if (!this.Document.pdfDocument) throw new Error('Call Init before extracting text');
      const page = await this.Document.pdfDocument.getPage(pageNum);
      const content = await page.getTextContent();
      const height = page.getViewport({ scale: 1 }).height;
      const items = content.items.filter(item => typeof item.str === 'string').map(item => ({
        PAGE_NO: pageNum, X_POS: item.transform[4], X_POS_END: item.transform[4] + item.width,
        TEXT: item.str, Y_POS: height - item.transform[5], PAGE_HEIGHT: height,
        FONT_SIZE: item.transform[0], WIDTH: item.width
      }));
      this._ALL_TEXT.push(...items);
      return true;
    },
    async ExtractText() {
      const doc = this.Document;
      if (!doc.pdfDocument) throw new Error('Call Init before extracting text');
      validateExtractionOptions(doc.options);
      this._ALL_TEXT = [];
      doc.FlatPagesText = [];
      doc.PagesText = [];
      doc.StatementDate = null;
      try {
        // Process sequentially so a failed extraction cannot leave late page writes behind.
        for (let p = 1; p <= doc.pdfDocument.numPages; p++) await this.getPageText(p);
        this._ALL_TEXT.sort((a, b) => a.PAGE_NO - b.PAGE_NO || a.Y_POS - b.Y_POS || a.X_POS - b.X_POS);
        doc.FlatPagesText = this._ALL_TEXT;
        await doc.AssignPersonalStatement();
        const pages = Array.from({ length: doc.pdfDocument.numPages }, (_, i) => ({ index: i + 1, row: [] }));
        let currentPage = 0;
        let row = null;
        let rowAnchor = 0;
        for (const item of doc.FlatPagesText) {
          if (!doc.StatementDate && doc.options.statementDate && item.X_POS >= doc.options.statementDate[0] && item.X_POS <= doc.options.statementDate[1]) {
            const date = moment(doc.options.statementDate[2](item, item.TEXT));
            doc.StatementDate = date.isValid() ? date.format('YYYY-MM-DD') : null;
          }
          const page = pages[item.PAGE_NO - 1];
          if (item.PAGE_NO !== currentPage) { currentPage = item.PAGE_NO; row = null; page.height = item.PAGE_HEIGHT; }
          if (!row || item.Y_POS - rowAnchor > doc.options.rowTolerance) {
            rowAnchor = item.Y_POS;
            row = { user: item.USER, ypos: item.Y_POS, Key: item.KEY, column: [] };
            page.row.push(row);
          }
          item.ROW_INDEX = page.row.length - 1;
          item.COL_INDEX = row.column.length;
          // Keep empty PDF text items as columns so flat and nested indices agree.
          row.column.push({ text: item.TEXT, xpos: item.X_POS, ypos: item.Y_POS, width: item.WIDTH, fontsize: item.FONT_SIZE });
        }
        // Within a tolerance cluster, reading order is left-to-right rather than by Y.
        for (const page of pages) {
          for (const row of page.row) {
            row.column.sort((a, b) => a.xpos - b.xpos);
            const items = doc.FlatPagesText.filter(t => t.PAGE_NO === page.index && t.ROW_INDEX === page.row.indexOf(row));
            items.sort((a, b) => a.X_POS - b.X_POS).forEach((item, i) => { item.COL_INDEX = i; });
          }
        }
        doc.PagesText = pages;
      } catch (error) {
        this._ALL_TEXT = [];
        doc.FlatPagesText = [];
        doc.PagesText = [];
        doc.StatementDate = null;
        throw error;
      }
    }
  };
}

const PdfText = createPdfText();
export default PdfText;
