const crypto = require('crypto');

// Generate random token
const generateToken = (length = 32) => {
    return crypto.randomBytes(length).toString('hex');
};

// Generate OTP
const generateOTP = (length = 6) => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

module.exports = {
    generateToken,
    generateOTP
};
