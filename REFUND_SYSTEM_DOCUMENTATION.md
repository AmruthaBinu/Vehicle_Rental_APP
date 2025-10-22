# Refund System Documentation

## Overview
Implemented a comprehensive refund system that calculates cancellation fees based on when the user cancels their booking. The company retains a percentage as cancellation fee, and the remaining amount is refunded to the user.

## Cancellation Fee Structure

### Tiered Cancellation Fees
The cancellation fee is calculated based on how many days before the booking start date the cancellation is made:

| Days Before Booking | Cancellation Fee | Refund Percentage |
|---------------------|------------------|-------------------|
| 7+ days             | 10%              | 90%               |
| 3-7 days            | 25%              | 75%               |
| 1-3 days            | 40%              | 60%               |
| Less than 1 day     | Not Allowed      | -                 |

### Example Calculations

**Example 1: Cancel 10 days before**
- Total Booking: ₹5000
- Cancellation Fee (10%): ₹500
- **Refund Amount: ₹4500**

**Example 2: Cancel 5 days before**
- Total Booking: ₹5000
- Cancellation Fee (25%): ₹1250
- **Refund Amount: ₹3750**

**Example 3: Cancel 2 days before**
- Total Booking: ₹5000
- Cancellation Fee (40%): ₹2000
- **Refund Amount: ₹3000**

## Backend Changes

### Database Schema Updates (`models/booking.js`)
Added three new fields to the Booking model:

```javascript
cancellationFee: { type: Number, default: 0 }
refundAmount: { type: Number, default: 0 }
canceledAt: { type: Date, default: null }
```

### API Endpoint Updates (`routes/booking.js`)

#### Modified: `PUT /booking/cancel/:id`

**Request:**
```
PUT /booking/cancel/:id
```

**Response:**
```json
{
  "status": "success",
  "message": "Booking canceled successfully",
  "data": { /* booking object */ },
  "refundDetails": {
    "totalPrice": 5000,
    "cancellationFee": 500,
    "cancellationFeePercentage": 10,
    "refundAmount": 4500,
    "daysBeforeBooking": 10
  }
}
```

**Logic:**
1. Validates booking exists and is not already canceled
2. Checks if cancellation is at least 1 day before start date
3. Calculates days until booking start
4. Determines cancellation fee percentage based on tiered structure
5. Calculates refund amount
6. Updates booking with cancellation details
7. Frees up vehicle and driver
8. Returns refund details to frontend

## Frontend Changes

### MyBooking Component Updates

#### 1. Enhanced Cancel Function
- Shows detailed refund popup after successful cancellation
- Displays:
  - Total booking amount
  - Days before booking
  - Cancellation fee with percentage
  - Refund amount
  - Processing timeline (5-7 business days)

#### 2. Refund Popup Message
```
🎉 Booking Cancelled Successfully!

💰 Refund Details:
━━━━━━━━━━━━━━━━━━━━━━━━━━
📊 Total Booking Amount: ₹5000
📅 Days Before Booking: 10 days
💸 Cancellation Fee (10%): ₹500
━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ Refund Amount: ₹4500

💳 The refund will be processed to your original payment method within 5-7 business days.

Thank you for using our service! 🙏
```

#### 3. Booking Card Display
For canceled bookings, the card now shows:
- Cancellation status badge
- Cancellation fee amount
- Refund amount (highlighted in green)
- Processing timeline message

## User Experience Flow

### Cancellation Process
1. **User clicks "Cancel Booking"** button
2. **Confirmation prompt** appears
3. **System validates** cancellation eligibility
4. **Backend calculates** refund based on timing
5. **Popup displays** detailed refund breakdown
6. **Booking card updates** to show refund details
7. **Vehicle/Driver freed** for other bookings

### Visual Feedback
- ✅ Success message with refund details
- 💰 Clear breakdown of fees and refund
- 📅 Days before booking displayed
- 💳 Payment processing timeline
- Color-coded amounts (green for refund)

## Business Benefits

### For Company
1. **Revenue Protection**: Retains cancellation fees
2. **Fair Policy**: Tiered structure encourages early cancellations
3. **Automated Processing**: No manual calculation needed
4. **Transparent**: Clear communication builds trust

### For Users
1. **Flexibility**: Can cancel with partial refund
2. **Transparency**: Know exact refund amount upfront
3. **Fair Treatment**: More refund for early cancellations
4. **Clear Timeline**: Know when to expect refund

## Technical Features

### Validation
- ✅ Prevents cancellation less than 1 day before
- ✅ Prevents double cancellation
- ✅ Validates booking exists
- ✅ Checks booking status

### Calculations
- ✅ Accurate percentage-based fees
- ✅ Proper date/time calculations
- ✅ Rounds up days for user benefit
- ✅ Stores all financial details

### Data Integrity
- ✅ Atomic database updates
- ✅ Proper error handling
- ✅ Transaction-safe operations
- ✅ Audit trail (canceledAt timestamp)

## Testing Scenarios

### Test Case 1: Early Cancellation (7+ days)
- Book for 15 days from now
- Cancel immediately
- Expected: 10% fee, 90% refund

### Test Case 2: Medium Notice (3-7 days)
- Book for 5 days from now
- Cancel immediately
- Expected: 25% fee, 75% refund

### Test Case 3: Late Cancellation (1-3 days)
- Book for 2 days from now
- Cancel immediately
- Expected: 40% fee, 60% refund

### Test Case 4: Too Late
- Book for tomorrow (less than 1 day)
- Attempt to cancel
- Expected: Error message, no cancellation allowed

## Future Enhancements

### Potential Improvements
1. **Payment Gateway Integration**: Actual refund processing
2. **Email Notifications**: Send refund confirmation email
3. **Refund History**: Track all refunds for user
4. **Admin Dashboard**: View cancellation statistics
5. **Customizable Fees**: Admin can adjust fee percentages
6. **Partial Refunds**: Handle special cases
7. **Refund Status Tracking**: Show refund processing status

## Configuration

### Adjusting Cancellation Fees
To modify the fee structure, edit the cancellation logic in `routes/booking.js`:

```javascript
if (diffDays >= 7) {
  cancellationFeePercentage = 10;  // Change this value
} else if (diffDays >= 3) {
  cancellationFeePercentage = 25;  // Change this value
} else if (diffDays >= 1) {
  cancellationFeePercentage = 40;  // Change this value
}
```

## Support & Maintenance

### Monitoring
- Track cancellation rates
- Monitor refund amounts
- Analyze cancellation patterns
- Review fee effectiveness

### Customer Support
- Provide refund status updates
- Handle refund disputes
- Process manual refunds if needed
- Answer refund timeline questions
