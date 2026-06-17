async function testApiSign() {
  console.log('--- DIAGNOSTIC API SIGN START (using native fetch) ---');
  const token = '039ef2f5ec2f23deb039f3c3f3f6df0c48f7596ae1226d552d911378a0da63cd';
  const url = `http://localhost:5000/api/documents/share/${token}/sign`;
  
  console.log(`Sending POST request to: ${url}`);
  
  const dummyPngBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        signatureData: dummyPngBase64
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
    console.error('✗ Connection failed:', err.message);
    if (err.message.includes('fetch failed')) {
      console.error('This means the backend server is NOT running on port 5000. Please start it using "npm run start" in the backend directory!');
    }
  }
}

testApiSign();
