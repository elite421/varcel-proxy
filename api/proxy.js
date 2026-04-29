export default async function handler(req, res) {
  // Add CORS headers to allow cross-origin requests
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, x-api-key'
  );

  // Handle OPTIONS method for CORS preflight
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // The destination server (Your GoDaddy API)
  const TARGET_URL = 'https://app.payatupi.com';
  
  // Construct the full destination URL
  // req.url includes the path and query string from the client
  const url = `${TARGET_URL}${req.url}`;

  try {
    const fetchOptions = {
      method: req.method,
      headers: {
        'Content-Type': req.headers['content-type'] || 'application/json',
        'Accept': req.headers['accept'] || 'application/json',
        'x-api-key': req.headers['x-api-key'] || '',
        'x-forwarded-for': req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '',
      },
      // Do not include body for GET or HEAD requests
      body: ['POST', 'PUT', 'PATCH'].includes(req.method) && req.body ? JSON.stringify(req.body) : undefined,
    };

    // Forward the exact request to GoDaddy
    const response = await fetch(url, fetchOptions);

    // Try to parse JSON response, fallback to text if not JSON
    let data;
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      data = await response.json();
    } else {
      data = await response.text();
      // If it's pure text but we still want to return a JSON response, wrap it
      if (typeof data === 'string') {
        data = { responseText: data };
      }
    }

    // Send the exact status code and response payload back to Hostinger
    res.status(response.status).json(data);
    
  } catch (error) {
    console.error('Proxy Error:', error);
    res.status(500).json({ 
      status: false, 
      message: 'Proxy failed to reach Payatupi Server', 
      error: error.message 
    });
  }
}
