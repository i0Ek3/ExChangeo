const express = require('express');
const cors = require('cors');
const { Resend } = require('resend');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Initialize Resend（use API Key）
const resend = new Resend(process.env.RESEND_API_KEY);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Email service is running' });
});

app.post('/api/send-email', async (req, res) => {
  const { to, subject, message } = req.body;

  if (!to || !subject || !message) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    // use Resend service to send email
    if (process.env.RESEND_API_KEY === '' || !process.env.RESEND_API_KEY) {
      console.log('⚠️  Mocking email send (Invalid/Missing API Key)');
      console.log(`To: ${to}, Subject: ${subject}, Message: ${message}`);
      await new Promise(r => setTimeout(r, 1000)); // Simulate delay
      return res.json({ success: true, messageId: 'mock_id_' + Date.now() });
    }

    const data = await resend.emails.send({
      from: 'exchangeo <onboarding@resend.dev>',
      to: [to],
      subject: subject,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; margin: 0; padding: 0; background: #f5f5f5; }
            .container { max-width: 600px; margin: 40px auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 30px; text-align: center; }
            .header h1 { color: white; margin: 0; font-size: 28px; font-weight: 600; }
            .icon { font-size: 48px; margin-bottom: 10px; }
            .content { padding: 40px 30px; }
            .alert-box { background: #f0f7ff; border-left: 4px solid #667eea; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .alert-box p { margin: 0; font-size: 16px; color: #1a202c; line-height: 1.6; }
            .footer { background: #f9fafb; padding: 20px 30px; text-align: center; color: #718096; font-size: 13px; }
            .timestamp { color: #a0aec0; font-size: 12px; margin-top: 15px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="icon">📊</div>
              <h1>Currency Rate Alert</h1>
            </div>
            <div class="content">
              <div class="alert-box">
                <p><strong>🔔 Alert Triggered:</strong></p>
                <p style="margin-top: 10px;">${message}</p>
              </div>
              <p style="color: #4a5568; line-height: 1.8;">
                This is an automated notification from your Currency Converter application. 
                The exchange rate you set has reached your target threshold.
              </p>
              <div class="timestamp">
                📅 ${new Date().toLocaleString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })}
              </div>
            </div>
            <div class="footer">
              <p>You're receiving this because you set up an alert in Currency Converter.</p>
              <p style="margin-top: 5px;">© ${new Date().getFullYear()} Currency Converter</p>
            </div>
          </div>
        </body>
        </html>
      `
    });

    console.log('✅ Email sent:', data.id);
    res.json({ success: true, messageId: data.id });

  } catch (error) {
    console.error('❌ Email error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to send email',
      details: error.message
    });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`🚀 Email service running on http://localhost:${PORT}`);
  console.log(`📧 Using Resend API`);
});