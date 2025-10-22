# Booking Dates Display Feature

## Changes Made

### Backend Changes
**File:** `Rental-App Backend/routes/vehicle.js`

- Added `Booking` model import
- Modified `/getall` endpoint to fetch active booking information
- Returns `bookingInfo` object with `startDate`, `endDate`, and `bookedUntil` for booked vehicles

### Frontend Changes
**File:** `rental-app-frontend/src/components/GetallVehicle.jsx`

- Added console logging to debug vehicle data
- Display booking dates in a highlighted yellow alert box when vehicle is booked
- Shows "From" and "Until" dates in DD/MM/YYYY format
- Fallback message if booking info is not available

## How It Works

1. When a vehicle is booked, the backend finds the active booking
2. The booking dates are included in the vehicle data response
3. The frontend displays these dates in a prominent alert box below the vehicle details

## Display Format

```
📅 Booked:
From: 10/10/2025
Until: 15/10/2025
```

## To Test

1. **Restart the backend server:**
   ```powershell
   cd "Rental-App Backend"
   node app.js
   ```

2. **Refresh the frontend** (Ctrl+F5 to clear cache)

3. **Book a vehicle** - the dates will appear on the vehicle card

## Important Notes

- Dates are shown only for vehicles with status "booked"
- Dates are fetched from active bookings (pending, confirmed, or accepted status)
- If multiple bookings exist, the earliest upcoming booking is shown
- **You must restart the backend server for changes to take effect**
