function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  
  // Handling different content types
  var data;
  try {
      data = JSON.parse(e.postData.contents);
  } catch (error) {
      // Fallback if parsing fails or structure is different
      return ContentService.createTextOutput(JSON.stringify({
          status: 'error',
          message: 'Invalid JSON data',
          error: error.toString()
      })).setMimeType(ContentService.MimeType.JSON);
  }

  var name = data.name;
  var amount = parseInt(data.amount);
  var timestamp = new Date();

  // Append the new transaction
  sheet.appendRow([timestamp, name, amount]);

  // Calculate totals
  var range = sheet.getDataRange();
  var values = range.getValues();
  var totalPerPerson = {};
  var grandTotal = 0;

  // Start from row 1 (assuming row 0 is header)
  for (var i = 1; i < values.length; i++) {
    var rowName = values[i][1];
    var rowAmount = parseInt(values[i][2]);
    
    if (rowName && !isNaN(rowAmount)) {
      if (!totalPerPerson[rowName]) {
        totalPerPerson[rowName] = 0;
      }
      totalPerPerson[rowName] += rowAmount;
      grandTotal += rowAmount;
    }
  }

  var result = {
    status: 'success',
    totalPerPerson: totalPerPerson,
    grandTotal: grandTotal,
    newTransaction: {
      name: name,
      amount: amount,
      timestamp: timestamp
    }
  };

  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

function setup() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  sheet.appendRow(["Timestamp", "Nama", "Nominal"]);
}

/* 
FUNGSI TESTING MANUAL
Gunakan fungsi ini jika ingin mengetes kode langsung di editor Apps Script
tanpa harus mengirim data dari website.
*/
function testDoPost() {
  var e = {
    postData: {
      contents: JSON.stringify({
        name: "Test User Manual",
        amount: "5000"
      })
    }
  };
  
  var result = doPost(e);
  Logger.log(result.getContent());
}
