const dns = require('dns');

// Test DNS resolution
const hostname = 'ac-h4ycdmw-shard-00-01.bwn2sfy.mongodb.net';

console.log('Testing DNS resolution for MongoDB Atlas...\n');

// Try with system DNS
dns.lookup(hostname, (err, address, family) => {
  if (err) {
    console.error('❌ System DNS lookup failed:', err.message);
  } else {
    console.log('✅ System DNS resolved:', address);
  }
});

// Try with Google DNS
dns.setServers(['8.8.8.8', '8.8.4.4']);
dns.lookup(hostname, (err, address, family) => {
  if (err) {
    console.error('❌ Google DNS lookup failed:', err.message);
  } else {
    console.log('✅ Google DNS resolved:', address);
  }
});

// Test internet connectivity
dns.lookup('google.com', (err, address) => {
  if (err) {
    console.error('❌ Internet connectivity test failed');
  } else {
    console.log('✅ Internet is working (google.com resolved)');
  }
});
