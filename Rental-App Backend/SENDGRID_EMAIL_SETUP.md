# SendGrid Email Setup Guide

## Overview
This guide explains how to enable real email sending using SendGrid in your Vehicle Rental application.

---

## Current Status

### ✅ Code Changes Applied

The email service has been updated to:
- **Enable SendGrid by default** when API key is provided
- **Remove [DISABLED] logs** - Now shows clear status messages
- **Improved error logging** with detailed SendGrid responses
- **Return status objects** for better error handling
- **Production-ready implementation**

---

## Setup Steps

### Step 1: Get SendGrid API Key

1. **Sign up for SendGrid** (if you haven't already):
   - Go to: https://signup.sendgrid.com/
   - Free tier includes **100 emails/day**

2. **Create an API Key**:
   - Log in to SendGrid: https://app.sendgrid.com/
   - Navigate to: **Settings** → **API Keys**
   - Click **Create API Key**
   - Name: `Vehicle-Rental-App`
   - Permissions: **Full Access** (or at minimum **Mail Send**)
   - Click **Create & View**
   - **Copy the API key** (you won't see it again!)

### Step 2: Verify Sender Email

SendGrid requires sender verification:

1. Go to: **Settings** → **Sender Authentication**
2. Click **Verify a Single Sender**
3. Fill in your details:
   - **From Name**: Vehicle Rental Team
   - **From Email**: amruthabinu133@gmail.com (or your email)
   - **Reply To**: Same as From Email
   - Address details (required by SendGrid)
4. Click **Create**
5. **Check your email** and click the verification link
6. Wait for verification (usually instant)

### Step 3: Configure Environment Variables

Update your `.env` or `Token.env` file:

```env
# SendGrid Email Configuration
SENDGRID_API_KEY=SG.your_actual_api_key_here
FROM_EMAIL=amruthabinu133@gmail.com
```

**Replace**:
- `SG.your_actual_api_key_here` with your actual SendGrid API key
- `amruthabinu133@gmail.com` with your verified sender email

### Step 4: Restart Backend Server

```powershell
cd "C:\Users\Amrutha B\Desktop\Rental-App - Copy\Rental-App Backend"
node app.js
```

**Expected output**:
```
✅ SendGrid email service initialized
✅ MongoDB connected successfully
server is running on port 3030
```

---

## Email Notifications

The system sends emails for these events:

### 1. **Booking Confirmation** (to User)
**Trigger**: When user creates a new booking  
**Subject**: ✅ Booking Confirmation - Vehicle Rental  
**Contains**:
- Booking details (vehicle, dates, location)
- Total price
- Driver information (if assigned)
- Pending status message

### 2. **Driver Notification** (to Driver)
**Trigger**: When booking is assigned to a driver  
**Subject**: 🚗 New Booking Assignment - Vehicle Rental  
**Contains**:
- Booking details
- Customer information
- Pickup/dropoff locations
- Link to dashboard for acceptance

### 3. **Booking Accepted** (to User)
**Trigger**: When driver accepts the booking  
**Subject**: ✅ Booking Accepted - Vehicle Rental  
**Contains**:
- Confirmation message
- Driver contact details
- Trip details

### 4. **Booking Rejected** (to User)
**Trigger**: When driver rejects the booking  
**Subject**: ❌ Booking Update - Vehicle Rental  
**Contains**:
- Rejection notification
- Options to select another driver
- Apology message

---

## Testing Email Sending

### Test 1: Create a Booking
1. Start backend server
2. Create a booking as a user
3. Check backend console for:
   ```
   ✅ Booking confirmation email sent successfully
      Recipient: user@example.com
      Booking: Toyota Camry
   ```
4. Check user's email inbox

### Test 2: Assign Driver
1. Create a booking with driver
2. Check backend console for:
   ```
   ✅ Driver notification email sent successfully
      Recipient: driver@example.com
      Driver: John Doe
   ```
3. Check driver's email inbox

### Test 3: Accept/Reject Booking
1. Driver accepts or rejects booking
2. Check backend console for success message
3. Check user's email inbox

---

## Console Output Examples

### ✅ Success (Email Enabled)
```
✅ SendGrid email service initialized
✅ Booking confirmation email sent successfully
   Recipient: user@example.com
   Booking: Toyota Camry
```

### ⚠️ Warning (No API Key)
```
⚠️  SendGrid API key not found. Email notifications will be disabled.
   Add SENDGRID_API_KEY to your .env file to enable email sending.
📧 Email sending disabled - Would send booking confirmation to: user@example.com
```

### ❌ Error (Invalid API Key or Network Issue)
```
❌ Failed to send booking confirmation email
   Recipient: user@example.com
   Error: Unauthorized
   SendGrid Response: { errors: [...] }
```

---

## Troubleshooting

### Issue 1: "SendGrid API key not found"
**Cause**: API key not in environment variables  
**Solution**:
1. Check `.env` or `Token.env` file
2. Ensure `SENDGRID_API_KEY=SG.your_key_here`
3. Restart backend server

### Issue 2: "Unauthorized" Error
**Cause**: Invalid or expired API key  
**Solution**:
1. Go to SendGrid → Settings → API Keys
2. Create a new API key
3. Update `.env` file
4. Restart backend server

### Issue 3: "Sender email not verified"
**Cause**: FROM_EMAIL not verified in SendGrid  
**Solution**:
1. Go to SendGrid → Settings → Sender Authentication
2. Verify your sender email
3. Check email for verification link
4. Wait for verification to complete

### Issue 4: Emails not received
**Possible Causes**:
- Check spam/junk folder
- Verify recipient email is correct
- Check SendGrid Activity Feed for delivery status
- Ensure SendGrid account is active

**Check SendGrid Activity**:
1. Go to: https://app.sendgrid.com/email_activity
2. View recent email attempts
3. Check delivery status and errors

### Issue 5: Rate limit exceeded
**Cause**: Exceeded free tier limit (100 emails/day)  
**Solution**:
- Wait 24 hours for reset
- Upgrade SendGrid plan
- Reduce test email frequency

---

## Code Changes Summary

### Before ❌
```javascript
const SENDGRID_ENABLED = process.env.SENDGRID_ENABLED === 'true' || false;
if (!SENDGRID_ENABLED) {
  console.log('📧 [DISABLED] Would send booking confirmation email to:', userEmail);
  return;
}
```

### After ✅
```javascript
const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
if (!SENDGRID_API_KEY) {
  console.log('📧 Email sending disabled - Would send booking confirmation to:', userEmail);
  return { success: false, message: 'Email service not configured' };
}

await sendgridMail.send(msg);
console.log('✅ Booking confirmation email sent successfully');
console.log('   Recipient:', userEmail);
console.log('   Booking:', bookingDetails.vehicleName);
return { success: true, message: 'Email sent successfully' };
```

---

## Security Best Practices

### 1. **Never Commit API Keys**
Add to `.gitignore`:
```
.env
Token.env
*.env
```

### 2. **Use Environment Variables**
- Never hardcode API keys in code
- Always use `process.env.SENDGRID_API_KEY`

### 3. **Rotate API Keys Regularly**
- Create new API keys periodically
- Delete old/unused keys

### 4. **Use Least Privilege**
- Only grant "Mail Send" permission if possible
- Avoid "Full Access" in production

### 5. **Monitor Usage**
- Check SendGrid dashboard regularly
- Set up alerts for unusual activity

---

## Production Deployment

### Environment-Specific Configuration

**Development** (`.env`):
```env
SENDGRID_API_KEY=SG.dev_key_here
FROM_EMAIL=dev@yourdomain.com
```

**Production** (Server environment variables):
```env
SENDGRID_API_KEY=SG.prod_key_here
FROM_EMAIL=noreply@yourdomain.com
```

### Recommended SendGrid Settings

1. **Enable Click Tracking**: Track email engagement
2. **Enable Open Tracking**: Monitor email opens
3. **Set up Webhooks**: Get real-time delivery updates
4. **Configure Unsubscribe Groups**: Allow users to opt-out
5. **Set up IP Warmup**: For high-volume sending

---

## Email Templates Customization

To customize email templates, edit `services/emailService.js`:

```javascript
const msg = {
  to: userEmail,
  from: FROM_EMAIL,
  subject: 'Your Custom Subject',
  html: `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #4CAF50;">Custom Header</h2>
      <p>Your custom content here</p>
    </div>
  `
};
```

---

## API Response Handling

All email functions now return status objects:

```javascript
const result = await sendBookingConfirmation(email, name, details);

if (result.success) {
  console.log('Email sent successfully');
} else {
  console.error('Email failed:', result.message);
}
```

---

## SendGrid Dashboard

Monitor your emails at: https://app.sendgrid.com/

**Key Sections**:
- **Dashboard**: Overview of email stats
- **Activity**: Real-time email delivery status
- **Statistics**: Detailed analytics
- **Suppressions**: Bounces, blocks, spam reports
- **Settings**: API keys, sender authentication

---

## Cost Considerations

### Free Tier
- **100 emails/day**
- Perfect for development and testing
- No credit card required

### Paid Plans
- **Essentials**: $19.95/month - 50,000 emails
- **Pro**: $89.95/month - 100,000 emails
- **Premier**: Custom pricing

**Recommendation**: Start with free tier, upgrade as needed

---

## Files Modified

1. ✅ `services/emailService.js` - Updated email sending logic
2. ✅ `.env` - Added SendGrid configuration
3. ✅ `Token.env` - Added SendGrid configuration

---

## Quick Start Checklist

- [ ] Sign up for SendGrid account
- [ ] Create API key
- [ ] Verify sender email
- [ ] Add `SENDGRID_API_KEY` to `.env`
- [ ] Add `FROM_EMAIL` to `.env`
- [ ] Restart backend server
- [ ] Test by creating a booking
- [ ] Check email inbox
- [ ] Verify console logs show success

---

## Support

### SendGrid Support
- Documentation: https://docs.sendgrid.com/
- Support: https://support.sendgrid.com/
- Status: https://status.sendgrid.com/

### Common SendGrid Errors
- **401 Unauthorized**: Invalid API key
- **403 Forbidden**: Sender not verified
- **429 Too Many Requests**: Rate limit exceeded
- **500 Internal Server Error**: SendGrid service issue

---

## Status: ✅ READY FOR PRODUCTION

The email service is now production-ready. Simply add your SendGrid API key to enable real email sending.

**Last Updated**: 2025-10-09  
**Version**: 2.0 (Production-Ready)
