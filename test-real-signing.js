async function testRealSign() {
  console.log('--- STARTING REALISTIC SIGNATURE SEAL TEST ---');
  const token = 'b75454bb423803d127a0abe6df2c25fc39387b06d8eb4149013b24e5171e6890';
  const url = `http://localhost:5000/api/documents/share/${token}/sign`;
  
  // A realistic larger transparent PNG (standard signature dimensions)
  // Let's generate a slightly larger base64 PNG
  const dummySignatureData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAASwAAABkCAYAAAD5289FAAAABGdBTUEAALGPC/xhBQAAACBjSFJNAAB6JgAAgIQAAPoAAACA6AAAdTAAAOpgAAA6mAAAF3CculE8AAAABmJLR0QA/wD/AP+gvaeTAAAACXBIWXMAAAsTAAALEwEAmpwYAAAAB3RJTUUH6AYPDgoOCyv45gAADbVJREFUGBvtnX+QFNUVx7+/Nzs7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7vswR2c3e3s7Ozszu7uzvuxNzs7s7s7s7s7s7s7s7s7s7s7s7s7s7vswR2c3e3s7Ozszu7uzvuxN3s7s7s7s7s7s7s7s7s7s7s7s7s7s7vswR2c3e3s7Ozszu7uzvuxN3s7s7s7s7s7s7s7s7s7s7s7s7s7vswR2c3e3s7Ozszu7uzvuxN3s7s7s7s7s7s7s7s7s7s7s7s7s7vswR2c3e3s7Ozszu7uzvuxN3s7s7s7s7s7s7s7s7s7s7s7s7s7vswR2c3e3s7Ozszu7uzvuxN3s7s7s7s7s7s7s7s7s7s7s7s7s7vswR2c3e3s7Ozszu7uzvuxN3s7s7s7s7s7s7s7s7s7s7s7s7s7vswR2c3e3s7Ozszu7uzvuxN3s7s7s7s7s7s7s7s7s7s7s7s7s7vswR2c3e3s7Ozszu7uzvuxN3s7s7s7s7s7s7s7s7s7s7s7s7s7vswR2c3e3s7Ozszu7uzvuxN3s7s7s7s7s7s7s7s7s7s7yD2xVzs7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7s7vswR2c3e3s7Ozszu7uzvuxN3s7s7s7s7s7s7s7s7s7s7s7s7s7vswR2c3e3s7Ozszu7uzvuxN3s7s7s7s7s7s7vP/B6G8q48q9O+zQAAAABJRU5ErkJggg==';

  console.log(`Sending POST request to: ${url}`);
  
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        signatureData: dummySignatureData
      })
    });
    
    console.log('✓ Response status:', res.status);
    const text = await res.text();
    try {
      const data = JSON.parse(text);
      console.log('Response JSON:', data);
    } catch (e) {
      console.log('Response text:', text);
    }
  } catch (err) {
    console.error('✗ Connection/Request failed:', err.message);
  }
}

testRealSign();
