# 🔧 Troubleshooting Guide

## Common Issues and Solutions

### Issue 1: Backend Not Running

**Symptoms:**
- Network errors in browser
- "Cannot connect to server"
- API calls failing

**Solution:**
```bash
# Navigate to backend folder
cd "C:\Users\Amrutha B\Desktop\Rental-App - Copy\Rental-App Backend"

# Start the server
node app.js

# You should see: "server is running on port 3030"
```

**Check if running:**
- Open browser: `http://localhost:3030`
- Should see some response (not 404)

---

### Issue 2: Frontend Not Running

**Symptoms:**
- Cannot access pages
- Blank screen
- "This site can't be reached"

**Solution:**
```bash
# Navigate to frontend folder
cd "C:\Users\Amrutha B\Desktop\Rental-App - Copy\rental-app-frontend"

# Start the frontend
npm start

# Should open browser at http://localhost:3000
```

---

### Issue 3: Driver Bookings Not Showing

**Symptoms:**
- Empty page
- "No bookings" message
- Loading forever

**Possible Causes & Solutions:**

**A. Not logged in as driver:**
```javascript
// Check sessionStorage
console.log(sessionStorage.getItem("driverId"));
// Should show driver ID, not null
```

**B. No bookings assigned:**
- Create a booking as user
- Select this driver
- Then check driver bookings

**C. API endpoint issue:**
```javascript
// Check browser console (F12)
// Look for network errors
// Check: GET http://localhost:3030/booking/driver/:id
```

---

### Issue 4: Accept/Reject Not Working

**Symptoms:**
- Buttons don't respond
- Error after clicking
- Status doesn't update

**Solutions:**

**A. Check browser console for errors:**
```
F12 → Console tab
Look for red error messages
```

**B. Verify API endpoint:**
```javascript
// Should be:
PUT http://localhost:3030/booking/:bookingId/status

// Body should include:
{
  "status": "accepted",
  "driverId": "driver_id"
}
```

**C. Check if driverId is in sessionStorage:**
```javascript
console.log(sessionStorage.getItem("driverId"));
```

---

### Issue 5: User Bookings Not Showing Driver Details

**Symptoms:**
- Driver details show "N/A"
- Missing driver information

**Possible Causes:**

**A. Driver not assigned:**
- Check if booking has `needDriver: true`
- Check if `driverId` is set

**B. Driver data not populated:**
- Backend should populate driverId
- Check API response in Network tab

---

### Issue 6: Email Notifications Not Sending

**Symptoms:**
- No emails received
- Email errors in console

**Solutions:**

**A. Configure email credentials:**
```bash
# Create .env file in backend folder
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
```

**B. Get Gmail App Password:**
1. Go to Google Account → Security
2. Enable 2-Step Verification
3. Generate App Password
4. Use 16-character password in .env

**C. Emails work but system still functions:**
- Email errors won't break booking system
- Bookings will still work without emails

---

### Issue 7: CORS Errors

**Symptoms:**
- "CORS policy" error in console
- API calls blocked

**Solution:**
Backend already has CORS enabled:
```javascript
app.use(Cors())
```

If still having issues:
```javascript
// In app.js, update CORS:
app.use(Cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
```

---

### Issue 8: MongoDB Connection Error ✅ FIXED

**Symptoms:**
- `MongoServerSelectionError: getaddrinfo ENOTFOUND`
- "Cannot save/fetch data"
- DNS resolution errors

**Root Cause:**
This DNS error occurs when:
1. **MongoDB Atlas IP Whitelist** - Your IP is not allowed (MOST COMMON)
2. **Network connectivity issues** - No internet or unstable connection
3. **Firewall/VPN blocking** - Corporate firewall blocking MongoDB Atlas

**✅ Code Fixes Applied:**

1. **Enhanced error handling in `app.js`:**
```javascript
const connectDB = async () => {
  try {
    await Mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    console.log("✅ MongoDB connected successfully");
  } catch (error) {
    console.error("❌ MongoDB connection error:", error.message);
    // Shows helpful solutions in console
  }
};
```

2. **Environment variables configured:**
   - Created `.env` and updated `Token.env`
   - Added `MONGODB_URI` variable

**🔧 Network Fix Required (Choose One):**

**Option 1: Allow Access from Anywhere (Recommended for Testing)**
1. Go to [MongoDB Atlas](https://cloud.mongodb.com/)
2. Click **Network Access** (left sidebar)
3. Click **Add IP Address**
4. Select **Allow Access from Anywhere** (0.0.0.0/0)
5. Click **Confirm**
6. Wait 1-2 minutes for changes to apply

⚠️ **Note:** Only use `0.0.0.0/0` for development. For production, use specific IPs.

**Option 2: Add Your Current IP**
1. Go to [MongoDB Atlas](https://cloud.mongodb.com/)
2. Click **Network Access**
3. Click **Add IP Address** → **Add Current IP Address**
4. Click **Confirm**

**Option 3: Check Connectivity**
```powershell
# Test DNS resolution
nslookup ac-h4ycdmw-shard-00-01.bwn2sfy.mongodb.net

# Test internet connection
ping google.com
```

**After Fixing Network Access:**
1. Restart backend server
2. Look for: `✅ MongoDB connected successfully`
3. Test API endpoints

---

## Quick Diagnostic Steps

### Step 1: Check Backend
```bash
cd "Rental-App Backend"
node app.js
```
**Expected:** "server is running on port 3030"

### Step 2: Test Backend API
Open browser: `http://localhost:3030/booking/driver/test`
**Expected:** Some JSON response (even if error)

### Step 3: Check Frontend
```bash
cd rental-app-frontend
npm start
```
**Expected:** Browser opens at localhost:3000

### Step 4: Check Browser Console
Press F12 → Console tab
**Look for:** Red error messages

### Step 5: Check Network Tab
Press F12 → Network tab
**Look for:** Failed requests (red)

---

## Specific Feature Checks

### Check Driver Bookings:
1. Login as driver
2. Note the driverId in sessionStorage
3. Go to: `/driverbook`
4. Open Console (F12)
5. Check network request: `GET /booking/driver/:id`
6. Verify response has bookings array

### Check User Bookings:
1. Login as user
2. Note the userId in sessionStorage
3. Go to: `/mybooking`
4. Open Console (F12)
5. Check network request: `GET /booking/user/:id`
6. Verify response has bookings array

### Check Accept/Reject:
1. Go to driver bookings
2. Find pending booking
3. Click Accept
4. Open Network tab (F12)
5. Check request: `PUT /booking/:id/status`
6. Verify response status: "success"

---

## Common Error Messages

### "Cannot read property 'name' of undefined"
**Cause:** Data not populated from database
**Solution:** Check if booking has vehicleId, userId, driverId

### "Network Error"
**Cause:** Backend not running
**Solution:** Start backend with `node app.js`

### "404 Not Found"
**Cause:** Route not registered
**Solution:** Check app.js has all routes

### "Unauthorized" or "403"
**Cause:** Driver trying to update wrong booking
**Solution:** Ensure driverId matches booking.driverId

---

## Reset Steps (If All Else Fails)

### 1. Stop all servers:
```bash
# Kill all node processes
taskkill /F /IM node.exe
```

### 2. Restart backend:
```bash
cd "Rental-App Backend"
node app.js
```

### 3. Restart frontend:
```bash
cd rental-app-frontend
npm start
```

### 4. Clear browser cache:
- Press Ctrl+Shift+Delete
- Clear cached images and files
- Reload page

### 5. Check sessionStorage:
```javascript
// In browser console:
console.log(sessionStorage);
// Should show userId or driverId
```

---

## Still Not Working?

Please provide:
1. **Error message** from browser console
2. **Which page/feature** is not working
3. **What happens** when you try to use it
4. **Screenshot** of the error (if possible)

Then I can provide specific fixes!
