import fs from 'fs';
import path from 'path';
import { PDFDocument } from 'pdf-lib';
import { connectDB, Document } from './models.js';

async function testSign() {
  console.log('--- DIAGNOSTIC SIGN TEST START ---');
  try {
    await connectDB();
    
    // Find the pending document
    const token = '66e743683e4de950f59b8fb36dd0843dc83e511e767f713cbfac698131844c70';
    console.log(`Searching for document with token: ${token}`);
    
    const document = await Document.findOne({ signingToken: token });
    if (!document) {
      console.error('✗ Error: Document not found in database!');
      return;
    }
    
    console.log('✓ Found Document:', document.title);
    console.log('- File Name:', document.fileName);
    console.log('- File Path:', document.filePath);
    
    // Check if the file exists
    const resolvedPath = path.resolve(document.filePath);
    console.log('- Resolved Path:', resolvedPath);
    if (!fs.existsSync(resolvedPath)) {
      console.error('✗ Error: Physical PDF file does NOT exist at resolved path!');
      return;
    }
    console.log('✓ Physical PDF exists.');
    
    // Load PDF
    console.log('Loading PDF bytes...');
    const pdfBytes = fs.readFileSync(resolvedPath);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    console.log('✓ PDF loaded successfully in pdf-lib.');
    console.log(`- Page Count: ${pdfDoc.getPageCount()}`);
    
    // Embed a tiny PNG signature image
    console.log('Embedding tiny PNG...');
    const dummyPngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const sigImageBuffer = Buffer.from(dummyPngBase64, 'base64');
    const signatureImage = await pdfDoc.embedPng(sigImageBuffer);
    console.log('✓ PNG embedded successfully.');
    
    // Process placement
    const placement = document.signer.signaturePlacement;
    console.log('Placement coordinates:', placement);
    const pageIndex = Math.max(0, (placement.page || 1) - 1);
    
    if (pageIndex >= pdfDoc.getPageCount()) {
      console.error(`✗ Error: Page index ${pageIndex} is out of bounds (Page count: ${pdfDoc.getPageCount()})`);
      return;
    }
    
    const page = pdfDoc.getPage(pageIndex);
    const { width: pageWidth, height: pageHeight } = page.getSize();
    console.log(`- PDF Page Size: ${pageWidth}x${pageHeight} pt`);
    
    const widthPts = placement.width || 150;
    const heightPts = placement.height || 60;
    const xPts = (placement.x / 100) * pageWidth;
    const yPts = pageHeight - ((placement.y / 100) * pageHeight) - heightPts;
    console.log(`- Calculated PDF points: X: ${xPts}, Y: ${yPts}, W: ${widthPts}, H: ${heightPts}`);
    
    page.drawImage(signatureImage, {
      x: xPts,
      y: yPts,
      width: widthPts,
      height: heightPts,
    });
    console.log('✓ Drew image onto page.');
    
    const signedBytes = await pdfDoc.save();
    console.log('✓ Saved signed PDF bytes.');
    
    console.log('--- DIAGNOSTIC SIGN TEST SUCCESSFUL ---');
  } catch (err) {
    console.error('✗ Failure: Diagnostic sign test threw error:');
    console.error(err);
  }
}

testSign();
