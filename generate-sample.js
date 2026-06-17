import fs from 'fs';
import path from 'path';
import { PDFDocument, rgb } from 'pdf-lib';

async function generateSample() {
  const uploadsDir = './uploads';
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const samplePath = path.join(uploadsDir, 'sample.pdf');

  try {
    const pdfDoc = await PDFDocument.create();
    
    // Add page 1
    const page = pdfDoc.addPage([600, 800]);
    const { width, height } = page.getSize();

    // Draw clean sample business agreement structure
    page.drawText('MUTUAL NON-DISCLOSURE AGREEMENT', {
      x: 120,
      y: 730,
      size: 20,
      color: rgb(0.05, 0.1, 0.25),
    });

    page.drawText('This Mutual Non-Disclosure Agreement ("Agreement") is entered into by and between the parties hereto', {
      x: 50,
      y: 680,
      size: 9,
    });
    
    page.drawText('to safeguard certain proprietary information disclosed for evaluation purposes.', {
      x: 50,
      y: 665,
      size: 9,
    });

    page.drawText('1. CONFIDENTIAL INFORMATION', {
      x: 50,
      y: 620,
      size: 11,
      color: rgb(0.1, 0.15, 0.3),
    });

    page.drawText('Confidential Information refers to any proprietary information disclosed by either party that is marked', {
      x: 50,
      y: 595,
      size: 9,
    });
    page.drawText('as confidential or proprietary at the time of disclosure, or which should reasonably be understood to be', {
      x: 50,
      y: 580,
      size: 9,
    });
    page.drawText('confidential given the nature of the information and surrounding circumstances.', {
      x: 50,
      y: 565,
      size: 9,
    });

    page.drawText('2. TERM AND OBLIGATIONS', {
      x: 50,
      y: 520,
      size: 11,
      color: rgb(0.1, 0.15, 0.3),
    });

    page.drawText('The receiving party agrees to hold the disclosing party\'s confidential information in strict confidence', {
      x: 50,
      y: 495,
      size: 9,
    });
    page.drawText('for a period of three (3) years from the date of disclosure. The receiving party shall restrict access', {
      x: 50,
      y: 480,
      size: 9,
    });
    page.drawText('to confidential information to employees or advisors requiring access for evaluation.', {
      x: 50,
      y: 465,
      size: 9,
    });

    page.drawText('3. SIGNATURES AND EXECUTION', {
      x: 50,
      y: 400,
      size: 11,
      color: rgb(0.1, 0.15, 0.3),
    });

    page.drawText('IN WITNESS WHEREOF, the parties have executed this Mutual Non-Disclosure Agreement as of the date', {
      x: 50,
      y: 375,
      size: 9,
    });
    page.drawText('first set forth. The digital audit trails appended to this signature request serve as primary evidence.', {
      x: 50,
      y: 360,
      size: 9,
    });

    page.drawText('OWNER PARTY:', {
      x: 80,
      y: 280,
      size: 10,
      color: rgb(0.4, 0.4, 0.4),
    });

    page.drawText('SignFlow Corporation (Representative)', {
      x: 80,
      y: 260,
      size: 9,
    });

    page.drawText('RECIPIENT PARTY:', {
      x: 350,
      y: 280,
      size: 10,
      color: rgb(0.4, 0.4, 0.4),
    });

    page.drawText('Signer Invitee', {
      x: 350,
      y: 260,
      size: 9,
    });

    // Draw line dividers
    page.drawLine({
      start: { x: 80, y: 190 },
      end: { x: 230, y: 190 },
      thickness: 1,
      color: rgb(0.8, 0.8, 0.8),
    });

    page.drawLine({
      start: { x: 350, y: 190 },
      end: { x: 500, y: 190 },
      thickness: 1,
      color: rgb(0.8, 0.8, 0.8),
    });

    page.drawText('Date Signed', {
      x: 80,
      y: 175,
      size: 8,
      color: rgb(0.6, 0.6, 0.6),
    });

    page.drawText('Date Signed', {
      x: 350,
      y: 175,
      size: 8,
      color: rgb(0.6, 0.6, 0.6),
    });

    const pdfBytes = await pdfDoc.save();
    fs.writeFileSync(samplePath, pdfBytes);
    console.log(`✓ Generated sample PDF file at: ${samplePath}`);
  } catch (error) {
    console.error('Failed to generate sample PDF:', error.message);
  }
}

generateSample();
