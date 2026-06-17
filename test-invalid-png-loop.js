import { PDFDocument } from 'pdf-lib';

async function test() {
  console.log('Loading blank doc...');
  const pdfDoc = await PDFDocument.create();
  console.log('Embedding malformed PNG...');
  const dummySignatureData = 'iVBORw0KGgoAAAANSUhEUgAAASwAAABkCAYAAAD5289FAAAABGdBTUEAALGPC/xhBQAAACBjSFJNAAB6JgAAgIQAAPoAAACA6AAAdTAAAOpgAAA6mAAAF3CculE8AAAABmJLR0QA/wD/AP+gvaeTAAAACXBIWXMAAAsTAAALEwEAmpwYAAAAB3RJTUUH6AYPDgoOCyv45gAADbVJREFUGBvtnX+QFNUVx7+/Nzs7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7vswR2c3e3s7Ozszu7uzvuxNzs7s7s7s7s7s7s7s7s7s7s7s7s7s7vswR2c3e3s7Ozszu7uzvuxN3s7s7s7s7s7s7vP/B6G8q48q9O+zQAAAABJRU5ErkJggg==';
  const buffer = Buffer.from(dummySignatureData, 'base64');
  try {
    await pdfDoc.embedPng(buffer);
    console.log('Done!');
  } catch (e) {
    console.log('Error:', e.message);
  }
}
test();
