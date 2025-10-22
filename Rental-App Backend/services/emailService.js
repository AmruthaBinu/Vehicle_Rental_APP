const nodemailer = require('nodemailer');

// Load email credentials from environment variables
const EMAIL_USER = process.env.EMAIL_USER;
const EMAIL_PASS = process.env.EMAIL_PASS;

// Initialize Nodemailer transporter
let transporter = null;

if (EMAIL_USER && EMAIL_PASS) {
  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS,
    },
  });
  console.log('✅ Nodemailer email service initialized');
} else {
  console.warn('⚠️  Email credentials not found. Email notifications will be disabled.');
  console.warn('   Add EMAIL_USER and EMAIL_PASS to your .env file to enable email sending.');
}

// Send booking confirmation to user
const sendBookingConfirmation = async (userEmail, userName, bookingDetails) => {
  if (!transporter) {
    console.log('📧 Email sending disabled - Would send booking confirmation to:', userEmail);
    return { success: false, message: 'Email service not configured' };
  }
  
  try {
    const mailOptions = {
      from: EMAIL_USER,
      to: userEmail,
      subject: '✅ Booking Received - Vehicle Rental',
      html: `
        <h2>Booking Received!</h2>
        <p>Dear ${userName},</p>
        <p>Your booking has been received successfully.</p>
        
        <h3>Booking Details:</h3>
        <ul>
          <li><strong>Vehicle:</strong> ${bookingDetails.vehicleName}</li>
          <li><strong>Start Date:</strong> ${bookingDetails.startDate}</li>
          <li><strong>End Date:</strong> ${bookingDetails.endDate}</li>
          <li><strong>Pickup Location:</strong> ${bookingDetails.pickupLocation}</li>
          <li><strong>Total Price:</strong> ₹${bookingDetails.totalPrice}</li>
          ${bookingDetails.driverName ? `<li><strong>Driver:</strong> ${bookingDetails.driverName}</li>` : ''}
        </ul>
        
        <p>Your booking status is currently: <strong>Pending</strong></p>
        ${bookingDetails.driverName ? '<p>The driver will review your booking and respond soon.</p>' : '<p>Please proceed with payment to confirm your booking.</p>'}
        
        <p>Thank you for choosing our service!</p>
        <p>Best regards,<br>Vehicle Rental Team</p>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log(`✅ Email sent successfully to ${userEmail}`);
    return { success: true, message: 'Email sent successfully' };
  } catch (error) {
    console.error('❌ Email send failed:', error);
    return { success: false, message: error.message };
  }
};

// Send booking notification to driver
const sendDriverNotification = async (driverEmail, driverName, bookingDetails) => {
  if (!transporter) {
    console.log('📧 Email sending disabled - Would send driver notification to:', driverEmail);
    return { success: false, message: 'Email service not configured' };
  }
  
  try {
    const mailOptions = {
      from: EMAIL_USER,
      to: driverEmail,
      subject: '🚗 New Booking Assignment - Vehicle Rental',
      html: `
        <h2>New Booking Assignment!</h2>
        <p>Dear ${driverName},</p>
        <p>You have been assigned to a new booking.</p>
        
        <h3>Booking Details:</h3>
        <ul>
          <li><strong>Vehicle:</strong> ${bookingDetails.vehicleName}</li>
          <li><strong>Customer:</strong> ${bookingDetails.userName}</li>
          <li><strong>Customer Phone:</strong> ${bookingDetails.userPhone}</li>
          <li><strong>Start Date:</strong> ${bookingDetails.startDate}</li>
          <li><strong>End Date:</strong> ${bookingDetails.endDate}</li>
          <li><strong>Pickup Location:</strong> ${bookingDetails.pickupLocation}</li>
          <li><strong>Dropoff Location:</strong> ${bookingDetails.dropoffLocation}</li>
        </ul>
        
        <p>Please log in to your dashboard to accept or reject this booking.</p>
        
        <p>Best regards,<br>Vehicle Rental Team</p>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log(`✅ Email sent successfully to ${driverEmail}`);
    return { success: true, message: 'Email sent successfully' };
  } catch (error) {
    console.error('❌ Email send failed:', error);
    return { success: false, message: error.message };
  }
};

// Send booking acceptance notification to user
const sendBookingAccepted = async (userEmail, userName, bookingDetails) => {
  if (!transporter) {
    console.log('📧 Email sending disabled - Would send booking acceptance to:', userEmail);
    return { success: false, message: 'Email service not configured' };
  }
  
  try {
    const mailOptions = {
      from: EMAIL_USER,
      to: userEmail,
      subject: '✅ Booking Accepted - Vehicle Rental',
      html: `
        <h2>Great News! Your Booking Has Been Accepted</h2>
        <p>Dear ${userName},</p>
        <p>Your driver has accepted your booking request.</p>
        
        <h3>Booking Details:</h3>
        <ul>
          <li><strong>Vehicle:</strong> ${bookingDetails.vehicleName}</li>
          <li><strong>Driver:</strong> ${bookingDetails.driverName}</li>
          <li><strong>Driver Phone:</strong> ${bookingDetails.driverPhone}</li>
          <li><strong>Start Date:</strong> ${bookingDetails.startDate}</li>
          <li><strong>Pickup Location:</strong> ${bookingDetails.pickupLocation}</li>
        </ul>
        
        <p>Your booking is now confirmed. The driver will contact you before the trip.</p>
        
        <p>Have a great trip!</p>
        <p>Best regards,<br>Vehicle Rental Team</p>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log(`✅ Email sent successfully to ${userEmail}`);
    return { success: true, message: 'Email sent successfully' };
  } catch (error) {
    console.error('❌ Email send failed:', error);
    return { success: false, message: error.message };
  }
};

// Send booking rejection notification to user
const sendBookingRejected = async (userEmail, userName, bookingDetails) => {
  if (!transporter) {
    console.log('📧 Email sending disabled - Would send booking rejection to:', userEmail);
    return { success: false, message: 'Email service not configured' };
  }
  
  try {
    const mailOptions = {
      from: EMAIL_USER,
      to: userEmail,
      subject: '❌ Booking Update - Vehicle Rental',
      html: `
        <h2>Booking Status Update</h2>
        <p>Dear ${userName},</p>
        <p>Unfortunately, your driver is unable to accept your booking at this time.</p>
        
        <h3>Booking Details:</h3>
        <ul>
          <li><strong>Vehicle:</strong> ${bookingDetails.vehicleName}</li>
          <li><strong>Start Date:</strong> ${bookingDetails.startDate}</li>
        </ul>
        
        <p>Don't worry! You can:</p>
        <ul>
          <li>Select another available driver for this booking</li>
          <li>Or create a new booking</li>
        </ul>
        
        <p>We apologize for any inconvenience.</p>
        <p>Best regards,<br>Vehicle Rental Team</p>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log(`✅ Email sent successfully to ${userEmail}`);
    return { success: true, message: 'Email sent successfully' };
  } catch (error) {
    console.error('❌ Email send failed:', error);
    return { success: false, message: error.message };
  }
};

module.exports = {
  sendBookingConfirmation,
  sendDriverNotification,
  sendBookingAccepted,
  sendBookingRejected
};
