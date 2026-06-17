import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { connectDB, Document, AuditLog } from './models.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function run() {
  await connectDB();

  const uploadsDir = path.join(__dirname, 'uploads');
  const sourcePdf = path.join(uploadsDir, 'sample.pdf');

  if (!fs.existsSync(sourcePdf)) {
    console.error(`Source PDF not found at ${sourcePdf}. Generating a dummy one...`);
    // Create a dummy pdf content
    fs.writeFileSync(sourcePdf, '%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >>\nendobj\nxref\n0 4\n0000000000 65535 f\n0000000009 00000 n\n0000000056 00000 n\n0000000111 00000 n\ntrailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n190\n%%EOF\n');
  }

  const timestamp = Date.now();
  const testFileName = `test-sample-${timestamp}.pdf`;
  const testFilePath = path.join(uploadsDir, testFileName);

  // Copy sample to test file
  fs.copyFileSync(sourcePdf, testFilePath);

  const token = crypto.randomBytes(32).toString('hex');
  const doc = await Document.create({
    title: 'Test Verification Agreement',
    fileName: testFileName,
    filePath: testFilePath,
    ownerId: 'vmufuqtei24957',
    status: 'pending',
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    signer: {
      name: 'Test Signer',
      email: 'test@example.com',
      status: 'pending',
      signaturePlacement: {
        page: 1,
        x: 40,
        y: 70,
        width: 160,
        height: 60
      }
    },
    signingToken: token
  });

  await AuditLog.create({
    documentId: doc._id,
    userId: 'vmufuqtei24957',
    action: 'created',
    details: 'Test document created via CLI diagnostic script',
    ipAddress: '127.0.0.1'
  });

  console.log('\n==================================================================');
  console.log('✓ Success! A fresh testing signature envelope has been created.');
  console.log('------------------------------------------------------------------');
  console.log('Copy and open this link in your browser to sign:');
  console.log(`http://localhost:5173/sign/${token}`);
  console.log('==================================================================\n');
  
  process.exit(0);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
