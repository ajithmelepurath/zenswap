const jwt = require('jsonwebtoken');

const requireAuth = (req, res, next) => {
  const token = req.header('x-auth-token') || req.session?.token;
  
  if (!token) {
    return res.status(401).json({ 
      success: false, 
      message: 'No token, authorization denied' 
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded.user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        success: false, 
        message: 'Session expired, please login again' 
      });
    }
    return res.status(401).json({ 
      success: false, 
      message: 'Token is not valid' 
    });
  }
};

const generateToken = (user) => {
  return jwt.sign(
    { user: { id: user.id, email: user.email } },
    process.env.JWT_SECRET,
    { expiresIn: '24h' } // Token expires in 24 hours
  );
};

module.exports = { requireAuth, generateToken };
