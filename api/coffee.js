module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const accessKey = process.env.WEB3FORMS_KEY;
  if (!accessKey) {
    // Gracefully triggers frontend fallback if env var isn't set yet
    return res.status(501).json({ fallback: true });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const { name, email, topic, message } = body;

    if (!name || !email || !message) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        access_key: accessKey,
        subject: `[Portfolio Coffee Chat] ${name} — ${topic}`,
        from_name: name,
        replyto: email,
        message
      })
    });

    if (!response.ok) {
      return res.status(502).json({ error: 'Upstream form provider error' });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: 'Server error' });
  }
};