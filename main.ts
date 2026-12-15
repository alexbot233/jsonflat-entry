'use strict';

const fs = require('fs');
const path = require('path');

function cellValue(value) {
	if (value === null) return '';
	const t = typeof value;
	if (t === 'string') return value;
	if (t === 'number') return JSON.stringify(value);
	if (t === 'boolean') return value ? 'true' : 'false';
	// arrays (and any other JSON values that are not plain objects)
	return JSON.stringify(value);
}

function csvField(s) {
	const len = s.length;
	if (len === 0) return '';
	// Fast scan for special chars
	let quotePos = -1;
	let needsQuote = false;
	for (let i = 0; i < len; i++) {
		const c = s.charCodeAt(i);
		if (c === 34) {
			needsQuote = true;
			quotePos = i;
			break;
		}
		if (c === 44 || c === 10 || c === 13) needsQuote = true;
	}
	if (!needsQuote) return s;
	if (quotePos === -1) return '"' + s + '"';
	// Has quote(s): must escape
	let out = '"';
	let start = 0;
	for (let i = quotePos; i < len; i++) {
		if (s.charCodeAt(i) === 34) {
			out += s.slice(start, i) + '""';
			start = i + 1;
		}
	}
	out += s.slice(start) + '"';
	return out;
}

function main() {
	const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
	const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

	const files = fs.readdirSync(inputDir);
	let inName = null;
	for (let i = 0; i < files.length; i++) {
		const name = files[i];
		if (name.endsWith('.in')) {
			inName = name;
			break;
		}
	}
	if (inName === null) {
		if (files.length === 1) inName = files[0];
		else throw new Error('No input .in file found in ' + inputDir);
	}

	const inPath = path.join(inputDir, inName);
	const base = inName.endsWith('.in') ? inName.slice(0, -3) : inName;
	const outPath = path.join(outputDir, base + '.out');

	const input = fs.readFileSync(inPath, 'utf8');
	const data = JSON.parse(input);
	if (!Array.isArray(data)) throw new Error('Top-level JSON must be an array');

	const colIndex = new Map();
	const columns = [];
	const rowCount = data.length;
	const rows = new Array(rowCount);

	function addCell(rowArr, name, value) {
		let idx = colIndex.get(name);
		if (idx === undefined) {
			idx = columns.length;
			colIndex.set(name, idx);
			columns.push(name);
		}
		rowArr[idx] = cellValue(value);
	}

	function flattenInto(obj, prefix, rowArr) {
		const keys = Object.keys(obj);
		for (let i = 0; i < keys.length; i++) {
			const key = keys[i];
			const value = obj[key];
			const name = prefix ? prefix + '.' + key : key;
			if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
				// JSON.parse produces plain objects only
				const vKeys = Object.keys(value);
				if (vKeys.length !== 0) flattenIntoKeys(value, name, rowArr, vKeys);
				// empty object names no column
			} else {
				addCell(rowArr, name, value);
			}
		}
	}

	function flattenIntoKeys(obj, prefix, rowArr, keys) {
		for (let i = 0; i < keys.length; i++) {
			const key = keys[i];
			const value = obj[key];
			const name = prefix + '.' + key;
			if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
				const vKeys = Object.keys(value);
				if (vKeys.length !== 0) flattenIntoKeys(value, name, rowArr, vKeys);
			} else {
				addCell(rowArr, name, value);
			}
		}
	}

	for (let r = 0; r < rowCount; r++) {
		const rowArr = [];
		const item = data[r];
		if (typeof item === 'object' && item !== null && !Array.isArray(item)) {
			flattenInto(item, '', rowArr);
		}
		// Non-object/array rows produce an empty row.
		rows[r] = rowArr;
	}

	const colCount = columns.length;

	// Special case: no columns at all.
	if (colCount === 0) {
		if (rowCount === 0) {
			fs.writeFileSync(outPath, '\n');
			return;
		}
		const parts = new Array(rowCount + 1);
		for (let i = 0; i <= rowCount; i++) parts[i] = '';
		fs.writeFileSync(outPath, parts.join('\n') + '\n');
		return;
	}

	// Sort raw column names using JS default sort (UTF-16 code units).
	const order = new Array(colCount);
	for (let i = 0; i < colCount; i++) order[i] = i;
	order.sort(function (a, b) {
		const na = columns[a];
		const nb = columns[b];
		if (na < nb) return -1;
		if (na > nb) return 1;
		return 0;
	});

	// Build output.
	// Use a single array and join once.
	const outParts = [];
	// Header
	let line = '';
	for (let c = 0; c < colCount; c++) {
		if (c) line += ',';
		line += csvField(columns[order[c]]);
	}
	outParts.push(line);
	// Rows
	for (let r = 0; r < rowCount; r++) {
		const rowArr = rows[r];
		line = '';
		for (let c = 0; c < colCount; c++) {
			if (c) line += ',';
			const v = rowArr[order[c]];
			if (v !== undefined) line += csvField(v);
		}
		outParts.push(line);
	}
	// Join with \n and add final \n
	fs.writeFileSync(outPath, outParts.join('\n') + '\n');
}

main();
