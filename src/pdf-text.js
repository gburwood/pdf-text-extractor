(function () {	
		var pdfText = {	
			Document: {
				options: {
					defaultTextFormatter: function (currentValue, t) {
						return (currentValue + " " + t).trim();
					},
					csvOptions: { 
						"PK": "",
						"validRow": function (c1, c2) {
							return (c1 != c2);
						}
					},
				}, 
				StatementDate: null,
				url: "",
				pdfDocument: null,
				GetDocumentText: function () {
					var text = "";
					that = this;
					that.PagesText.forEach((page, index) => {
						text += that.GetPageText(index);
					});
					return text;
				},
				GetPageText: function (pageNo) {
					var text = "__PAGE_" + (pageNo + 1) + "\n";
					that = this;
					that.PagesText[pageNo].row.forEach((row, index) => {
						text += that.GetLineText(pageNo, index);
					});
					return text;
				},
				GetLineText: function (pageNo, lineNo) {
					var text = "";
					that = this;
					that.PagesText[pageNo].row[lineNo].column.forEach((col, index) => {
						text += that.GetColumnText(pageNo, lineNo, index);
					});
					return text + "\n";
				},
				GetColumnText: function (pageNo, lineNo, colNo) {
					var text = "";
					that = this;
					text += that.PagesText[pageNo].row[lineNo].column[colNo].text;
					return text + " ";
				},
				GetDocumentJSON: function () {
					var text = "";
					that = this;
					return that.PagesText;
				},
				GetPageJSON: function (pageNo) {
					var text = "__PAGE_" + (pageNo + 1) + "\n";
					that = this;
					return that.PagesText[pageNo];
				},
				GetLineJSON: function (pageNo, lineNo) {
					var text = "";
					that = this;
					return that.PagesText[pageNo].row[lineNo];
				},
				GetColumnJSON: function (pageNo, lineNo, colNo) {
					var text = "";
					that = this;
					return that.PagesText[pageNo].row[lineNo].column[colNo];
				},		
				GetDocumentFlat: function () {
					that = this;
					return that.FlatPagesText;
				},
				GetPageFlat: function (pageNo) {
					that = this;
					return that.FlatPagesText.filter(p => p.PAGE_NO == pageNo);
				},
				GetLineFlat: function (pageNo, lineNo) {
					that = this;
					var page = GetPageFlat();
					return page?page.filter(l => l.ROW_INDEX == lineNo):page;
				},
				GetColumnFlat: function (pageNo, lineNo, colNo) {
					that = this;
					var line = GetLineFlat();
					return line?line.filter(c => c.COL_INDEX == colNo):line;
				},
				
				AssignPersonalStatement: function () {
					that = this;
					if (typeof that.options.assignPersonalStatement === 'function') {
						const fn = that.options.assignPersonalStatement.bind(that);
						fn();
						
					};
				},
				
				GetPersonalStatementJSON: function (user) {
					var userStatementText = []; 
					userStatementText =that.FlatPagesText.filter(t => t.USER && t.USER.indexOf(user) > -1);
					var distinctPages = [];
					if (userStatementText && userStatementText.length > 0) {
						distinctPages = [...new Set(userStatementText.map(t => t.PAGE_NO))];
					}
					var pdfPages = [];
					distinctPages.forEach(p => {
						pdfPages.push(JSON.parse(JSON.stringify(that.GetPageJSON(p-1))));
					});
					
					return pdfPages;
				},
				
				GetPersonalStatementFlat: function (user) {
					var userStatementText = []; 
					userStatementText =that.FlatPagesText.filter(t => t.USER && t.USER.indexOf(user) > -1);
					var distinctPages = [];
					if (userStatementText && userStatementText.length > 0) {
						distinctPages = [...new Set(userStatementText.map(t => t.PAGE_NO))];
					}
					var pdfPages = [];
					distinctPages.forEach(p => {
						pdfPages.push(JSON.parse(JSON.stringify(that.GetPageFlat(p))));
					});
					
					return pdfPages;
				},
								
				GetGenericCSV: function (user) {
					var csvTemplate = that.options.CSVColumns;
					var CSV = [];
					if (!user) {
						return CSV;
					}
					
					var validRow = that.options.csvOptions.validRow;					
					
					that = this;
                    
					class CSVRowObj {
						constructor() {
							for (const property in csvTemplate[0]) {
								this[property] = "";
							}
						}
					}
					
					var personalDoc = that.GetPersonalStatementJSON(user);
					
					var personalDocRows = [];
					personalDoc.forEach(p => {
						p.row.forEach(r => {
							if (r.ypos > that.options.tableRowStart &&
								r.ypos < that.options.tableRowEnd &&
								r.user.trim() == user.trim()) {
									personalDocRows.push(r); 
							}
						});
					});					
					
					var CSVRow = new CSVRowObj();
					var csvTemplateLineIndex = 0;
					var regex = new RegExp(that.options.tableRowStartRegex);
					
					personalDocRows.forEach((r, rIndex) => {
						
						if (regex.test(r.column[0].text)) {

							if (CSVRow[that.options.csvOptions.PK]??"" != "") {
								CSV.push(CSVRow);
							}
							
							CSVRow = new CSVRowObj();
							csvTemplateLineIndex = 0;
						}
						
						r.column.forEach(c => {									
							if (c.text.trim() != "") {
								for (const property in csvTemplate[csvTemplateLineIndex]) {
									if (csvTemplate[csvTemplateLineIndex][property] &&
										c.xpos >= csvTemplate[csvTemplateLineIndex][property][0] &&
										c.xpos < csvTemplate[csvTemplateLineIndex][property][1]) {
											if (csvTemplate[csvTemplateLineIndex][property][2] &&
												typeof csvTemplate[csvTemplateLineIndex][property][2] == "function") {
												var fn = csvTemplate[csvTemplateLineIndex][property][2].bind(that);										
												CSVRow[property] = (fn(r ,c.text, CSVRow, property)).trim();
											}
											else {
												var fn = that.options.defaultTextFormatter.bind(that); 
												CSVRow[property] = (fn(CSVRow[property],c.text.trim()));
											}
									}
								};
							}
						});	

						csvTemplateLineIndex++;
						
					});
					
					if (validRow(CSVRow[that.options.csvOptions.PK].trim()??"", user.trim()) && user != "") {
						CSV.push(CSVRow);
					}
					
					return CSV;
				},

				GetUsers: function () {
					var that = this;
					var distinctUsers = [];
					if (that.FlatPagesText && that.FlatPagesText.length > 0) {
						distinctUsers = [...new Set(that.FlatPagesText.map(t => t.USER))];
					}
					return distinctUsers;
				},
				
				PagesText: [],
				FlatPagesText: []
			},
			
            _ALL_TEXT: [],
			
			Init: async function (url) {
				var that = this;
				that._ALL_TEXT = [];
				that.Document.url = url;
				that.Document.PagesText = [];
				that.Document.FlatPagesText = [];
				that.Document.StatementDate = null;
				that.Document.pdfDocument = await pdfjsLib.getDocument(url,{fontExtraProperties: true}).promise;
			},
			
			ExtractText: function () {
				var that = this;
				return new Promise(function (resolve,reject) {
					var pagesPromises = [];
					
					// Add each page text to the _ALL_TEXT array  
					for (var i = 0; i < that.Document.pdfDocument.numPages; i++) {
						(function (pageNumber) {
							pagesPromises.push(that.getPageText(pageNumber));
						})(i + 1);
					}
					// and await the promises
					Promise.all(pagesPromises).then(function (pagesText) {
						
						that._ALL_TEXT.sort((a, b) => a.PAGE_NO - b.PAGE_NO || 
												 a.Y_POS - b.Y_POS || 
												 a.X_POS - b.X_POS);
						that.Document.FlatPagesText = that._ALL_TEXT;
						that.Document.AssignPersonalStatement();
						
						var statement = {};
						var document = {};
						var pages = [];
						var currentPage = 1;
						var currentRow = 0;
						var currentRowIndex = 0;
						var currentColIndex = 0;
						var page = {index: 1, row: []};
						var row = {column: []};
						
						// GB
						var statementDate;
						//that._ALL_TEXT.forEach(t => {
						that.Document.FlatPagesText.forEach(t => {
							if (!that.Document.StatementDate &&
								t.X_POS >= that.Document.options.statementDate[0] &&
								t.X_POS <= that.Document.options.statementDate[1]) {
								statementDate = moment(that.Document.options.statementDate[2](t,t.TEXT)) 
								// found the statement date?
								that.Document.StatementDate = statementDate.isValid()?statementDate.format("YYYY-MM-DD"):null;
							}
							if (t.Y_POS != currentRow) {

								if (currentRow != 0) {
									page.row.push(row);
									//currentRow = t.Y_POS;
									row = {column: []};
									row.user = t.USER;
									row.ypos = t.Y_POS;
									// GB - keyProps object
									row.Key = t.KEY;

									currentRowIndex++;
									currentColIndex = 0;
								}
								else {
									row.user = t.USER;
									row.ypos = t.Y_POS;
									// GB
									row.Key = t.KEY;
								}
							}
							
							if (t.PAGE_NO != currentPage) {
								pages.push(page);
								currentPage = t.PAGE_NO;
								//currentRow = 0;
								page = {};
								page.index = t.PAGE_NO;
								page.height = t.PAGE_HEIGHT;
								page.row = [];
								currentRowIndex = 0;
							}

							if (t.TEXT != "") {
								row.column.push({
									"text": t.TEXT, 
									"xpos": t.X_POS, 
									"ypos": t.Y_POS, 
									"width": t.WIDTH, 
									"fontsize": t.FONT_SIZE
								});
							}

							currentRow = t.Y_POS;
							t.ROW_INDEX = currentRowIndex;
							t.COL_INDEX = currentColIndex;
							currentColIndex++;
						});
						
						if (row.column.length > 0) {
							page.row.push(row);
							pages.push(page);
						}
						
						that.Document.PagesText = pages;
											
						resolve();
					});
				});
			},
		
			getPageText: function (pageNum) {
				that = this;
				// Return a Promise that is solved once the text of the page is retrieven
				return new Promise(function (resolve, reject) {
					that.Document.pdfDocument.getPage(pageNum).then(function (pdfPage) {
						// The main trick to obtain the text of the PDF page, use the getTextContent method
						pdfPage.getTextContent().then(function (textContent) {
							
							var textItems = textContent.items;
							var pageHeight = pdfPage._pageInfo.view[3];

							for (var i = 0; i < textItems.length; i++) {
								var item = textItems[i];
								var ypos = (pageHeight - +item.transform[5]);
								
								var textItem = {};
								
								textItem.PAGE_NO = pageNum;
								textItem.X_POS = item.transform[4];
								textItem.X_POS_END = item.transform[4] + item.width;
								textItem.TEXT = item.str;
								textItem.Y_POS = ypos;
								textItem.PAGE_HEIGHT = pageHeight;
								textItem.FONT_SIZE = item.transform[0];
								textItem.WIDTH = item.width;
														
								that._ALL_TEXT.push(textItem);
							}

							// Resolve promise
							resolve(true);
						});
					});
				});
			}
		};
		
		window["PdfText"] = pdfText;
	})();