import fs from 'fs';
import { PDFDocument } from 'pdf-lib';

async function testPdfGeneration() {
  console.log('Starting PDF generation verification test...');
  try {
    // 1. Create a fresh new PDF document
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([600, 800]);
    const { width, height } = page.getSize();
    console.log(`- Created blank page: ${width}x${height} pt`);

    // Draw some layout text helper to simulate document structure
    page.drawText('SignFlow Cryptographic Verification Envelope Test', {
      x: 50,
      y: 750,
      size: 16,
    });
    page.drawText('This is a blank testing page generated to verify the server pdf-lib functionality.', {
      x: 50,
      y: 720,
      size: 10,
    });

    // 2. Dummy 1x1 transparent/red PNG base64 string
    // A tiny valid 1x1 red PNG
    const dummyPngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const sigImageBuffer = Buffer.from(dummyPngBase64, 'base64');
    
    // 3. Embed signature image
    const signatureImage = await pdfDoc.embedPng(sigImageBuffer);
    console.log('- Embedded 1x1 PNG signature image');

    // 4. Draw signature on page at bottom-left coordinates
    page.drawImage(signatureImage, {
      x: 100,
      y: 200,
      width: 150,
      height: 60,
    });
    console.log('- Drew signature image at X:100, Y:200 with W:150, H:60');

    // Draw a rectangle border around the signature area to represent placement box
    page.drawRectangle({
      x: 100,
      y: 200,
      width: 150,
      height: 60,
      borderColor: undefined,
      borderWidth: 1,
      opacity: 0.2,
    });

    // 5. Save PDF bytes
    const pdfBytes = await pdfDoc.save();
    fs.writeFileSync('./test-output.pdf', pdfBytes);
    console.log('✓ Success! test-output.pdf written to disk successfully.');

    // Clean up test file
    if (fs.existsSync('./test-output.pdf')) {
      fs.unlinkSync('./test-output.pdf');
      console.log('- Test file cleaned up from directory.');
    }
  } catch (error) {
    console.error('✗ Failure: PDF generation test failed with error:', error.message);
    process.exit(1);
  }
}

testPdfGeneration();
