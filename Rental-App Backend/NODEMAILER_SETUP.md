# 📧 Nodemailer Email Setup Guide

## ✅ Migration Complete
SendGrid has been successfully replaced with Nodemailer!

## 🔧 Setup Instructions

### Step 1: Get Gmail App Password

1. Go to your Google Account: https://myaccount.google.com/
2. Click on **Security** in the left sidebar
3. Enable **2-Step Verification** (if not already enabled)
4. After enabling 2FA, go back to Security
5. Scroll down to **App passwords** section
6. Click on **App passwords**
7. Select **Mail** and **Windows Computer** (or Other)
8. Click **Generate**
9. Copy the 16-character password (it will look like: `abcd efgh ijkl mnop`)

### Step 2: Update .env File

Open your `.env` file and update these values:

```env
# Nodemailer Email Configuration
EMAIL_USER=your_actual_email@gmail.com
EMAIL_PASS=your_16_character_app_password
```

**Example:**
```env
EMAIL_USER=amruthabinu133@gmail.com
EMAIL_PASS=abcd efgh ijkl mnop
```

### Step 3: Restart Your Server

After updating the `.env` file:
1. Stop your backend server (Ctrl+C)
2. Start it again: `node index.js`
3. You should see: `✅ Nodemailer email service initialized`

## 📨 Email Notifications

Your app will now send emails for:

1. **Booking Confirmation** - Sent to user when booking is created
2. **Driver Notification** - Sent to driver when assigned to a booking
3. **Booking Accepted** - Sent to user when driver accepts
4. **Booking Rejected** - Sent to user when driver rejects

## 🧪 Testing

To test email sending:
1. Create a new booking through your app
2. Check the terminal for:
   - `✅ Email sent successfully to [email]` (success)
   - `❌ Email send failed` (error)
3. Check the recipient's inbox

## 🔒 Security Notes

- **Never commit** your `.env` file to Git
- Use **App Password**, not your regular Gmail password
- Keep your credentials secure

## 🌐 Using Other Email Services

To use a different email service (not Gmail), update `emailService.js`:

```javascript
const transporter = nodemailer.createTransport({
  host: 'smtp.example.com',  // Your SMTP host
  port: 587,                  // SMTP port
  secure: false,              // true for 465, false for other ports
  auth: {
    user: EMAIL_USER,
    pass: EMAIL_PASS,
  },
});
```

## ❓ Troubleshooting

### Warning: "Email credentials not found"
- Make sure `.env` file has `EMAIL_USER` and `EMAIL_PASS`
- Restart the server after updating `.env`

### Error: "Invalid login"
- Use App Password, not regular password
- Enable 2-Step Verification on Google Account
- Generate a new App Password

### Emails not received
- Check spam/junk folder
- Verify email address is correct
- Check terminal for error messages

## 📝 Changes Made

1. ✅ Replaced `@sendgrid/mail` with `nodemailer`
2. ✅ Updated all email functions in `services/emailService.js`
3. ✅ Updated `.env` file with new credentials
4. ✅ Removed all SendGrid references
5. ✅ Added console logging for email status

## 🎉 Benefits of Nodemailer

- ✅ Free to use (no API limits)
- ✅ Works with any SMTP service
- ✅ No external API dependencies
- ✅ Simple configuration
- ✅ Better for development and testing
