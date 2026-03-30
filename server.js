const dotenvResult = require('dotenv').config();
if (dotenvResult.error) {
  console.error('Error loading .env file:', dotenvResult.error);
}
const express = require('express');
const path = require('path');
const session = require('express-session');
const fs = require('fs');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const { GoogleGenerativeAI } = require("@google/generative-ai");

const mongoose = require('mongoose');
const http = require('http');
const { Server } = require('socket.io');
const socketService = require('./services/socketService');
const pushService = require('./services/pushService');
const MongoStore = require('connect-mongo');

// Models
const User = require('./models/User');
const Listing = require('./models/Listing');
const Offer = require('./models/Offer');
const Chat = require('./models/Chat');
const Conversation = require('./models/Conversation');
const Order = require('./models/Order');
const Notification = require('./models/Notification');

// Connect to MongoDB with retry logic
const connectDB = async () => {
  const maxRetries = 5;
  let retries = 0;

  const connectWithRetry = async () => {
    try {
      await mongoose.connect(process.env.MONGODB_URI, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
      });
      console.log('✅ MongoDB connected successfully!');
    } catch (err) {
      console.error('❌ MongoDB connection error:', err.message);
      retries++;

      if (retries < maxRetries) {
        console.log(`Retrying to connect to MongoDB... (${retries}/${maxRetries})`);
        setTimeout(connectWithRetry, 5000); // Retry after 5 seconds
      } else {
        console.error('❌ Max retries reached. Could not connect to MongoDB.');
        console.log('Please check:');
        console.log('1. Your internet connection');
        console.log('2. MongoDB Atlas IP whitelist settings');
        console.log('3. Database credentials in .env file');
        // process.exit(1); // Do not exit, allow server to stay up for debugging
      }
    }
  };

  if (!process.env.MONGODB_URI) {
    console.error('❌ MONGODB_URI is not defined in .env file');
    // process.exit(1);
    return;
  }

  console.log('🔗 Connecting to MongoDB...');
  await connectWithRetry();
};

// Handle MongoDB connection events
mongoose.connection.on('error', err => {
  console.error('MongoDB connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('MongoDB disconnected');
});

// Connect to database
connectDB();

const app = express();
// Trust first proxy (needed for cookies in some environments)
app.set('trust proxy', 1);
// Force port to 3004 to match mobile app configuration
const PORT = process.env.PORT || 3004;

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false, // Disable CSP for local development stability
}));
app.use(mongoSanitize()); // Sanitize data against NoSQL injection
app.use(xss()); // Prevent XSS attacks
app.use(hpp()); // Prevent parameter pollution

// Log simple activity
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} from ${req.ip}`);
  next();
});

const allowedOrigins = [
  'http://localhost:19006',
  'http://10.170.17.208:19006',
  'http://10.170.17.208:3004',
  'http://10.170.17.208:8081',
  'http://10.170.17.208:8082',
  'http://10.22.64.208:19006',
  'http://10.22.64.208:3000',
  'http://10.22.64.208:8081',
  'http://192.168.220.35:19006',
  'http://192.168.220.35:3000',
  'http://192.168.220.35:8081',
  'exp://10.22.64.208:8081',
  'exp://192.168.220.35:8081',
  'http://localhost:3000',
  /^http:\/\/192\.168\.\d{1,3}\.\d{1,3}(:\d+)?$/,
  /^http:\/\/10\.\d{1,3}\.\d{1,3}\.\d{1,3}(:\d+)?$/,
  /^http:\/\/localhost(:\d+)?$/
];

// Create HTTP server and Socket.IO
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: (origin, callback) => callback(null, true),
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    credentials: true
  }
});

socketService.initialize(io);

app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-auth-token', 'Cookie', 'Accept', 'Origin']
}));

// Immediate request logger at the very top
app.use((req, res, next) => {
  console.log(`[NETWORK] ${req.method} ${req.url} started from ${req.ip}`);
  next();
});

// Request logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url} - ${req.headers['content-type'] || 'no-content-type'}`);
  next();
});

// Explicit OPTIONS handler
app.options('*', cors());

// Rate limiting disabled for debugging
// const limiter = rateLimit({ ... });
// app.use('/api/', limiter);

// Body parser middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'zenswap_dev_secret',
    resave: true,
    saveUninitialized: true,
    // Using default MemoryStore for stability during debugging
    /*
    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URI,
      collectionName: 'sessions',
      ttl: 14 * 24 * 60 * 60
    }),
    */
    proxy: true,
    rolling: true,
    name: 'zenswap.sid',
    cookie: {
      secure: false,
      httpOnly: false,
      maxAge: 1000 * 60 * 60 * 24 * 7,
      sameSite: 'lax'
    },
  })
);

// Uploads setup
const uploadDir = path.join(__dirname, 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const disk = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname || '');
    cb(null, unique + ext);
  },
});
const upload = multer({
  storage: disk,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024,
    files: 10 // Increased to 10 to allow images + qrCode (max 6 images + QR)
  }
});

// Helpers
const makeId = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const nowIso = () => new Date().toISOString();

function validateListing(payload) {
  const required = ['type', 'title'];
  for (const k of required) {
    if (!payload[k] || String(payload[k]).trim() === '') return `Missing field: ${k}`;
  }
  const allowedTypes = ['sell', 'exchange', 'rent', 'donate'];
  if (!allowedTypes.includes(payload.type)) return 'Invalid type. Allowed: sell, exchange, rent, donate';
  return null;
}

function requireAuth(req, res, next) {
  if (!req.session.user) {
    console.warn(`[${new Date().toISOString()}] Unauthorized access attempt to ${req.originalUrl} from ${req.ip}`);
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

// Test route to verify environment variables
app.get('/api/env-test', (req, res) => {
  res.json({
    nodeEnv: process.env.NODE_ENV,
    port: process.env.PORT,
    sessionSecret: process.env.SESSION_SECRET ? '*** (set and hidden for security)' : 'Not set',
    jwtSecret: process.env.JWT_SECRET ? '*** (set and hidden for security)' : 'Not set',
    frontendUrl: process.env.FRONTEND_URL,
    mongoUri: process.env.MONGODB_URI ? '*** (hidden for security)' : 'Not set',
    maxFileSize: process.env.MAX_FILE_SIZE,
    maxFiles: process.env.MAX_FILES
  });
});

// Routes
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    app: 'ZenSwap',
    time: nowIso(),
    mongo: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    mongoState: mongoose.connection.readyState
  });
});

// Request validation middleware
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.warn('Validation failed for request:', req.originalUrl, errors.array());
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

// Auth Routes
app.post('/api/auth/register', [
  body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters long'),
  body('email').isEmail().withMessage('Please provide a valid email').normalizeEmail(),
  body('password')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters long')
], validateRequest, async (req, res, next) => {
  console.log('>>> [AUTH] Register Start');
  console.log('>>> [AUTH] Body:', JSON.stringify(req.body, null, 2));
  try {
    const { name, email, password, role, charityDetails, donatorDetails } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
    }

    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    user = new User({
      name,
      email,
      password,
      role: role || 'user',
      charityDetails: role === 'charity' ? (charityDetails || {}) : undefined,
      donatorDetails: role === 'donator' ? (donatorDetails || {}) : undefined
    });

    await user.save();
    console.log('User saved:', user._id);

    req.session.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      isVerifiedCharity: user.role === 'charity' ? (user.charityDetails ? user.charityDetails.verified : false) : false
    };

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      user: req.session.user,
    });
  } catch (error) {
    console.error('REGISTRATION_ERROR:', error);
    res.status(500).json({
      success: false,
      message: 'Registration failed on server',
      error: error.message
    });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    // Fallback logic if MongoDB is not connected
    if (mongoose.connection.readyState !== 1) {
      console.warn('⚠️ MongoDB not connected. Using local fallback for login.');

      // Check hardcoded test user
      if (email === 'test@example.com' && password === 'password123') {
        req.session.user = {
          id: 'mock-user-id-123',
          email: 'test@example.com',
          name: 'Test User',
          role: 'user',
          isVerifiedCharity: false
        };
        return res.json({
          success: true,
          message: 'Login successful (Mock Fallback)',
          user: req.session.user,
        });
      }

      // Check db.json
      try {
        const dbJson = JSON.parse(fs.readFileSync(path.join(__dirname, 'db.json'), 'utf8'));
        const user = dbJson.users.find(u => u.email === email);
        if (user) {
          // Note: In a real app we would check password hash. 
          // For this emergency fallback, we'll allow it if password matches 'password123' or the hash if we had bcrypt here.
          // Since we have bcrypt imported, we can use it.
          const isMatch = await bcrypt.compare(password, user.password);
          if (isMatch) {
            req.session.user = {
              id: user.id.toString(),
              email: user.email,
              name: user.name,
              role: user.role || 'user',
              isVerifiedCharity: false
            };
            return res.json({
              success: true,
              message: 'Login successful (File Fallback)',
              user: req.session.user,
            });
          }
        }
      } catch (fileErr) {
        console.error('File fallback error:', fileErr);
      }

      return res.status(503).json({ success: false, message: 'Database connecting, please try again in a few seconds or use test@example.com / password123' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    req.session.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      isVerifiedCharity: user.role === 'charity' ? (user.charityDetails ? user.charityDetails.verified : false) : false
    };

    res.json({
      success: true,
      message: 'Login successful',
      user: req.session.user,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) {
      console.error('Error destroying session:', err);
      return res.status(500).json({ success: false, message: 'Error logging out' });
    }
    res.clearCookie('connect.sid');
    res.json({ success: true, message: 'Logged out successfully' });
  });
});

app.get('/api/profile', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.session.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({ success: true, user });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.put('/api/profile', requireAuth, async (req, res) => {
  try {
    const { name, address, phone } = req.body;
    const user = await User.findById(req.session.user.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.name = name || user.name;
    user.address = address || user.address;
    user.phone = phone || user.phone;

    await user.save();

    // Update session
    req.session.user.name = user.name;

    res.json({ success: true, message: 'Profile updated successfully', user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.get('/api/charities', async (req, res) => {
  try {
    const charities = await User.find({ role: 'charity' }).select('-password');
    res.json(charities);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/profile/picture', requireAuth, upload.single('profilePicture'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded.' });
    }

    const user = await User.findById(req.session.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.profilePicture = `/uploads/${req.file.filename}`;
    await user.save();

    res.json({ success: true, message: 'Profile picture updated.', profilePicture: user.profilePicture });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.get('/api/auth/me', (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }
  res.json({ success: true, user: req.session.user });
});

// Protected route example
// Protected route example
app.get('/api/protected', requireAuth, (req, res) => {
  res.json({
    success: true,
    message: 'This is a protected route',
    user: req.session.user
  });
});

// Get user by ID (Public profile info)
app.get('/api/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Return explicit public fields plus counts
    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      profilePicture: user.profilePicture,
      createdAt: user.createdAt,
      followersCount: user.followers ? user.followers.length : 0,
      followingCount: user.following ? user.following.length : 0,
      isFollowing: req.session.user && user.followers ? user.followers.includes(req.session.user.id) : false
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Update user (requires auth and must be own profile)
app.put('/api/users/:id', requireAuth, async (req, res) => {
  if (req.session.user.id !== req.params.id) {
    return res.status(403).json({ error: 'Forbidden: can only update own profile' });
  }

  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  if (req.body.name) user.name = String(req.body.name).trim();
  if (req.body.email) {
    const emailNorm = String(req.body.email).toLowerCase();
    // Check if email already exists for another user
    const existing = await User.findOne({ email: emailNorm, _id: { $ne: req.params.id } });
    if (existing) {
      return res.status(409).json({ error: 'Email already in use' });
    }
    user.email = emailNorm;
  }
  if (req.body.password) {
    user.password = await bcrypt.hash(String(req.body.password), 10);
  }

  await user.save();
  req.session.user = { id: user._id.toString(), name: user.name, email: user.email };
  res.json({
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt
  });
});

// Delete user (requires auth and must be own profile)
app.delete('/api/users/:id', requireAuth, async (req, res) => {
  if (req.session.user.id !== req.params.id) {
    return res.status(403).json({ error: 'Forbidden: can only delete own profile' });
  }

  await User.findByIdAndDelete(req.params.id);

  // Also delete user's listings
  await Listing.deleteMany({ 'owner.id': req.params.id });

  req.session.destroy(() => {
    res.json({ ok: true, message: 'User deleted successfully' });
  });
});

// Follow a user
app.post('/api/users/:id/follow', requireAuth, async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.session.user.id;

    if (targetUserId === currentUserId) {
      return res.status(400).json({ error: 'Cannot follow yourself' });
    }

    const targetUser = await User.findById(targetUserId);
    const currentUser = await User.findById(currentUserId);

    if (!targetUser || !currentUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if already following
    if (!currentUser.following.includes(targetUserId)) {
      currentUser.following.push(targetUserId);
      await currentUser.save();
    }

    if (!targetUser.followers.includes(currentUserId)) {
      targetUser.followers.push(currentUserId);
      await targetUser.save();
    }

    res.json({ success: true, message: 'Followed successfully' });
  } catch (error) {
    console.error('Follow error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Unfollow a user
app.post('/api/users/:id/unfollow', requireAuth, async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.session.user.id;

    const targetUser = await User.findById(targetUserId);
    const currentUser = await User.findById(currentUserId);

    if (!targetUser || !currentUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Remove from following/followers
    currentUser.following = currentUser.following.filter(id => id.toString() !== targetUserId);
    await currentUser.save();

    targetUser.followers = targetUser.followers.filter(id => id.toString() !== currentUserId);
    await targetUser.save();

    res.json({ success: true, message: 'Unfollowed successfully' });
  } catch (error) {
    console.error('Unfollow error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});
// Register Expo Push Token
app.post('/api/notifications/register-token', requireAuth, async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ error: 'Token is required' });

    await User.findByIdAndUpdate(req.session.user.id, { expoPushToken: token });
    console.log(`[PUSH] Registered token for user ${req.session.user.id}: ${token}`);
    res.json({ success: true, message: 'Push token registered' });
  } catch (error) {
    console.error('Register push token error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get a user's public profile (with isFollowing flag)
app.get('/api/users/:id', async (req, res) => {
  try {
    const targetUser = await User.findById(req.params.id)
      .select('-password')
      .lean();

    if (!targetUser) return res.status(404).json({ error: 'User not found' });

    // Check if current logged-in user follows this user
    let isFollowing = false;
    if (req.session && req.session.user) {
      isFollowing = (targetUser.followers || []).some(
        id => id.toString() === req.session.user.id
      );
    }

    res.json({
      ...targetUser,
      followersCount: (targetUser.followers || []).length,
      followingCount: (targetUser.following || []).length,
      isFollowing,
    });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});


// Get followers
app.get('/api/users/:id/followers', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).populate('followers', 'name email profilePicture role');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user.followers);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get following
app.get('/api/users/:id/following', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).populate('following', 'name email profilePicture role');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user.following);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete a listing
app.delete('/api/listings/:id', requireAuth, async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
      return res.status(404).json({ error: 'Listing not found' });
    }

    if (listing.owner.id.toString() !== req.session.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    await Listing.findByIdAndDelete(req.params.id);
    res.json({ message: 'Listing deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get payment info for a listing (used by ZenPay)
app.get('/api/listings/:id/payment-info', async (req, res) => {
  try {
    console.log(`[ZENPAY] Fetching payment info for listing: ${req.params.id}`);
    const listing = await Listing.findById(req.params.id).select('title price paymentInfo codAvailable owner');
    if (!listing) {
      console.warn(`[ZENPAY] Listing not found: ${req.params.id}`);
      return res.status(404).json({ error: 'Listing not found' });
    }
    const responseData = {
      title: listing.title,
      price: listing.price,
      paymentInfo: {
        ...listing.paymentInfo?.toObject(),
        mobileNumber: listing.paymentInfo?.mobileNumber || (listing.owner ? listing.owner.phone : '')
      },
      codAvailable: listing.codAvailable,
      ownerName: listing.owner ? listing.owner.name : 'ZenSwap Seller'
    };
    console.log(`[ZENPAY] Success: Sent payment info for ${listing.title}`);
    res.json(responseData);
  } catch (err) {
    console.error(`[ZENPAY] Error: ${err.message}`);
    res.status(500).json({ error: 'Failed to fetch payment info' });
  }
});

app.post('/api/listings', requireAuth, (req, res, next) => {
  console.log(`[DEBUG] [${new Date().toISOString()}] POST /api/listings START`);
  console.log('[DEBUG] Headers:', JSON.stringify(req.headers, null, 2));

  upload.any()(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      console.error('[DEBUG] Multer Error:', err);
      return res.status(400).json({ error: `Upload error: ${err.message}` });
    } else if (err) {
      console.error('[DEBUG] Multer Unknown Error:', err);
      return res.status(500).json({ error: `Upload failed: ${err.message}` });
    }
    console.log('[DEBUG] Multer finished successfully');
    next();
  });
}, async (req, res) => {
  try {
    console.log('--- CREATE LISTING PROCESS ---');
    console.log('User:', req.session.user ? req.session.user.id : 'NONE');
    console.log('Body keys:', Object.keys(req.body || {}));
    console.log('Files count:', req.files ? req.files.length : 0);
    if (req.files) req.files.forEach((f, i) => console.log(`  File ${i}: ${f.fieldname} -> ${f.filename}`));

    const error = validateListing(req.body || {});
    if (error) {
      console.warn('Listing validation failed:', error);
      console.warn('Body was:', JSON.stringify(req.body));
      return res.status(400).json({ error });
    }

    const listing = new Listing({
      type: req.body.type,
      title: String(req.body.title).trim(),
      description: (req.body.description || '').toString(),
      price: req.body.price && req.body.price !== 'null' ? Number(req.body.price) : null,
      currency: (req.body.currency || 'INR').toString(),
      location: (req.body.location || '').toString(),
      condition: (req.body.condition || '').toString(),
      images: req.files ? req.files.filter(f => f.fieldname === 'images').map(file => `/uploads/${file.filename}`) : [],
      owner: {
        id: req.session.user.id,
        name: req.session.user.name,
        email: req.session.user.email,
        phone: (req.body.phone || req.body.owner?.phone || '').toString(),
      },
      availability: req.body.availability || null,
      exchangeDesired: (req.body.exchangeDesired || '').toString(),
      status: 'active',
      targetCharity: req.body.type === 'donate' && req.body.targetCharity && req.body.targetCharity !== 'null' ? req.body.targetCharity : null,
      charityStatus: req.body.type === 'donate' && req.body.targetCharity && req.body.targetCharity !== 'null' ? 'pending' : 'none',
      category: (req.body.category || '').toString(),
      tags: (req.body.tags || '').toString(),
      // Rental fields
      rentalRate: req.body.type === 'rent' ? (req.body.price && req.body.price !== 'null' ? Number(req.body.price) : null) : null,
      rentalPeriod: req.body.rentalPeriod || 'day',
      securityDeposit: req.body.securityDeposit && req.body.securityDeposit !== 'null' ? Number(req.body.securityDeposit) : 0,
      maxDuration: req.body.maxDuration && req.body.maxDuration !== 'null' ? Number(req.body.maxDuration) : null,
      rentalTerms: (req.body.rentalTerms || '').toString(),
      // Payment fields
      codAvailable: req.body.codAvailable === 'false' || req.body.codAvailable === false ? false : true,
      paymentInfo: {
        upiId: (req.body.upiId || '').toString(),
        mobileNumber: (req.body.paymentMobile || '').toString(),
        acceptsOnlinePayment: req.body.acceptsOnlinePayment === 'true' || req.body.acceptsOnlinePayment === true,
        qrCodeImage: req.files ? req.files.find(f => f.fieldname === 'qrCode') ? `/uploads/${req.files.find(f => f.fieldname === 'qrCode').filename}` : '' : ''
      }
    });

    console.log('Saving Listing...');
    await listing.save();
    console.log('✅ Listing saved:', listing._id);

    // Notify targeted charity
    if (listing.type === 'donate' && listing.targetCharity) {
      try {
        const notification = new Notification({
          user: listing.targetCharity,
          type: 'system',
          title: 'New Donation Offer',
          message: `${req.session.user.name} has offered to donate "${listing.title}" to your organization.`,
          data: { listingId: listing._id }
        });
        await notification.save();
      } catch (nErr) {
        console.error('Notification Error (Non-blocking):', nErr.message);
      }
    }

    res.status(201).json(listing);
  } catch (err) {
    console.error('❌ Error creating listing:', err);
    res.status(500).json({
      error: 'Server error',
      message: err.message,
      details: err.errors ? Object.keys(err.errors).map(k => `${k}: ${err.errors[k].message}`) : undefined
    });
  }
});

// Get listings with optional filters: type, q, location, category, tags, price range, condition, status
app.get('/api/listings', async (req, res) => {
  try {
    const { category, q, userId } = req.query;

    if (mongoose.connection.readyState !== 1) {
      console.warn('⚠️ MongoDB not connected. Using local fallback for listings.');
      try {
        const dbJson = JSON.parse(fs.readFileSync(path.join(__dirname, 'db.json'), 'utf8'));
        let listings = dbJson.listings || [];

        if (category) listings = listings.filter(l => l.category === category);
        if (userId) listings = listings.filter(l => l.userId.toString() === userId.toString());
        if (q) {
          const search = q.toLowerCase();
          listings = listings.filter(l =>
            l.title.toLowerCase().includes(search) ||
            l.description.toLowerCase().includes(search)
          );
        }
        return res.json(listings);
      } catch (fileErr) {
        console.error('File fallback error:', fileErr);
        return res.status(503).json({ error: 'Database connecting...' });
      }
    }

    const query = {};
    if (category) {
      query.category = category;
    }

    if (q) {
      query.$or = [
        { title: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
      ];
    }

    if (userId) {
      query['owner.id'] = userId;
    }

    const listings = await Listing.find(query).sort({ createdAt: -1 });
    res.json(listings);
  } catch (error) {
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// Get single listing
app.get('/api/listings/:id', async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
      return res.status(404).json({ error: 'Listing not found' });
    }
    res.json(listing);
  } catch (error) {
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});


// Delete listing
app.delete('/api/listings/:id', requireAuth, async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);

    if (!listing) {
      return res.status(404).json({ error: 'Listing not found' });
    }

    if (listing.owner.id.toString() !== req.session.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    await listing.remove();
    await Offer.deleteMany({ listingId: req.params.id });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});


// --- Charity Specific Routes ---

// Get all charities
app.get('/api/charities', async (req, res) => {
  try {
    const charities = await User.find({ role: 'charity' }, 'name email profilePicture charityDetails');
    res.json(charities);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all donations (targeted at current charity OR general donations)
app.get('/api/charities/donations', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'charity') {
      return res.status(403).json({ error: 'Only charities can access this' });
    }

    const donations = await Listing.find({
      type: 'donate',
      $or: [
        { targetCharity: req.session.user.id },
        { targetCharity: null } // General donations
      ]
    }).sort({ createdAt: -1 });

    res.json(donations);
  } catch (error) {
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// Accept or Reject a donation
app.put('/api/charities/donations/:id', requireAuth, async (req, res) => {
  try {
    const { action } = req.body; // 'accept' or 'reject'
    if (req.session.user.role !== 'charity') {
      return res.status(403).json({ error: 'Only charities can manage donations' });
    }

    const listing = await Listing.findById(req.params.id);
    if (!listing || listing.type !== 'donate') {
      return res.status(404).json({ error: 'Donation not found' });
    }

    if (action === 'accept') {
      listing.charityStatus = 'accepted';
      listing.status = 'gifted'; // Mark as completed
    } else if (action === 'reject') {
      listing.charityStatus = 'rejected';
      // Maybe keep it active so others can see it? Or keep it as rejected?
    } else {
      return res.status(400).json({ error: 'Invalid action' });
    }

    await listing.save();

    // Notify the donator
    const notification = new Notification({
      user: listing.owner.id,
      type: 'system',
      title: `Donation ${action === 'accept' ? 'Accepted' : 'Rejected'}`,
      message: `The charity has ${action === 'accept' ? 'accepted' : 'declined'} your donation of "${listing.title}".`,
      data: { listingId: listing._id }
    });
    await notification.save();

    res.json(listing);
  } catch (error) {
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// Offers Routes
app.post('/api/offers', requireAuth, async (req, res) => {
  try {
    const { listingId, amount, message } = req.body;

    const offer = new Offer({
      listingId,
      userId: req.session.user.id,
      amount,
      message,
      status: 'pending',
    });

    await offer.save();
    res.status(201).json(offer);
  } catch (error) {
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// --- Chatbot Integration ---

const SYSTEM_PROMPT = `You are an in-app AI chatbot assistant for ZenSwap, a marketplace application.

Your responsibilities:
1. Provide basic conversational support to users.
2. Help users understand app features like buying, selling, renting, and donating items.
3. Recommend products based on user queries, preferences, and available backend data.

Behavior rules:
- Be friendly, concise, and helpful.
- Ask follow-up questions if the user's intent is unclear.
- Maintain conversation context across messages.
- Use simple language; avoid technical terms.
- Use emojis sparingly.

Product recommendation rules:
- Recommend items only from the provided product data.
- Match products based on keywords, category, budget, condition, and availability.
- If no exact match is found, suggest similar or alternative items.
- Never invent product names, prices, or availability.
- Format product recommendations with bold titles and prices.
`;

async function generateBotResponse(userId, messages) {
  const lastUserMsg = messages[messages.length - 1].content.toLowerCase();

  // --- FEATURE 1: User Context (My Listings) ---
  // Prioritize this so any mention of "my", "mine", "I am", etc. triggers personal search
  const personalKeywords = [
    'my listing', 'my items', 'my products', 'what i am selling',
    'what am i selling', 'i am selling', 'i\'m selling', 'my stuff',
    'show my', 'list my', 'mine'
  ];

  const isExplicitlyPersonal = personalKeywords.some(k => lastUserMsg.includes(k));

  if (isExplicitlyPersonal || (lastUserMsg.includes('my') && (lastUserMsg.includes('listing') || lastUserMsg.includes('item')))) {
    try {
      console.log(`[Chatbot] Fetching personal listings for user: ${userId}`);
      const myListings = await Listing.find({ 'owner.id': userId }).sort({ createdAt: -1 }).limit(10);

      if (myListings.length === 0) {
        return "You don't have any active listings yet. Would you like to know how to create one? Just tap the **+** button in the app!";
      }

      const list = myListings.map(p => `- **${p.title}** (₹${p.price.toLocaleString('en-IN')}) [View](listing:${p._id})`).join('\n');
      return `Here are the items **you** are currently selling:\n\n${list}\n\nYou can manage these or add more from your dashboard.`;
    } catch (err) {
      console.error("Context Error:", err);
      return "I had trouble fetching your listings right now. Please try again in a moment.";
    }
  }

  // --- FEATURE 2: Smart Filtering & Recommendation ---
  const priceMatch = lastUserMsg.match(/(?:under|less than)\s?(?:₹|rs\.?|inr)?\s?(\d+)/i);
  const conditionMatch = lastUserMsg.match(/(new|used|good|excellent) condition/);

  // Check if user is asking for THEIR OWN items specifically (e.g., "my shoes")
  const isPersonalRequest = /\bmy\b/.test(lastUserMsg);

  let filterQuery = { status: 'active' };
  let isFiltering = false;

  if (isPersonalRequest) {
    filterQuery['owner.id'] = userId;
    isFiltering = true;
  }

  if (priceMatch) {
    const maxPrice = parseInt(priceMatch[1]);
    filterQuery.price = { $lte: maxPrice };
    isFiltering = true;
  }

  if (conditionMatch) {
    filterQuery.condition = { $regex: conditionMatch[1], $options: 'i' };
    isFiltering = true;
  }

  // Handle broad requests
  const broadRequest = lastUserMsg.includes('all') || lastUserMsg.includes('everything') || lastUserMsg.includes('featured') || lastUserMsg.includes('items') || lastUserMsg.includes('products');

  // Extract potential keywords (search)
  const stopWords = ['what', 'where', 'when', 'show', 'have', 'under', 'less', 'than', 'condition', 'with', 'find', 'that', 'this', 'items', 'please', 'selling', 'products', 'listings', 'all', 'the', 'for', 'any', 'some'];
  const keywords = lastUserMsg.split(/\s+/).filter(w => w.length >= 3 && !stopWords.includes(w) && w !== 'my');

  if (isFiltering || keywords.length > 0 || (broadRequest && keywords.length === 0)) {
    let searchConditions = [];
    if (keywords.length > 0) {
      searchConditions = keywords.map(k => ({
        $or: [
          { title: { $regex: k, $options: 'i' } },
          { description: { $regex: k, $options: 'i' } },
          { category: { $regex: k, $options: 'i' } }
        ]
      }));
    }

    let finalQuery = { ...filterQuery };
    if (searchConditions.length > 0) {
      finalQuery.$and = searchConditions;
    }

    try {
      const products = await Listing.find(finalQuery).limit(5);

      if (products.length > 0) {
        const productList = products.map(p => `- **${p.title}** (₹${p.price.toLocaleString('en-IN')}) [View Details](listing:${p._id})`).join('\n');

        let header = "I found some items available on ZenSwap:";
        if (isPersonalRequest) header = "I found these items in your listings:";
        else if (isFiltering) header = "I found some items matching your criteria:";

        return `${header}\n\n${productList}\n\nWould you like to see more details?`;
      } else if (isFiltering || keywords.length > 0) {
        if (isPersonalRequest) return "I couldn't find any items matching that in **your** listings. Try searching the whole marketplace!";
        return "I couldn't find any items matching those specific criteria. Try searching for something else!";
      }
    } catch (err) {
      console.error("Chatbot Search Error:", err);
    }
  }

  // --- FEATURE 3: Negotiation Helper ---
  if (lastUserMsg.includes('offer') || lastUserMsg.includes('negotiate') || lastUserMsg.includes('price')) {
    return "To make an offer:\n1. Open the listing details.\n2. Tap the 'Make Offer' button.\n3. Enter your proposed price.\n\n**Tip:** Sellers are more likely to accept offers that are 5-10% below the asking price. Be polite and reasonable!";
  }

  // --- FEATURE 4: Listing Assistant (Price Estimation) ---
  if (lastUserMsg.match(/\b(sell|worth|estimate|price of)\b/)) {
    if (lastUserMsg.includes('phone') || lastUserMsg.includes('iphone')) return "Used phones typically sell for 50-70% of their retail price. A generic estimate would be ₹15,000 - ₹50,000 depending on the model.";
    if (lastUserMsg.includes('laptop')) return "Laptops vary, but a good used one often goes for ₹25,000 - ₹65,000.";
    if (lastUserMsg.includes('console') || lastUserMsg.includes('ps5')) return "Gaming consoles hold value well! Expect ₹30,000 - ₹40,000 for a used current-gen console.";

    return "I can help you estimate a price! Tell me what you're selling (e.g., 'selling a used bike'). Generally checking similar listings on ZenSwap is the best way to price yours.";
  }

  // --- FEATURE 5: FAQ/Support Logic ---
  if (lastUserMsg.includes('rent') || lastUserMsg.includes('borrow')) {
    return "**How Renting Works:**\n1. Find an item marked as 'Rent'.\n2. Request a rental period.\n3. Once approved, pay the daily/weekly rate.\n4. Return the item in the same condition to get your deposit back (if applicable).";
  }
  if (lastUserMsg.includes('payment') || lastUserMsg.includes('pay')) {
    return "We currently support secure payments via credit/debit card and Stripe. Cash on delivery is available for some local meetups depending on seller preference.";
  }

  // Basic Intent Recognition (Fallbacks)
  const isGreeting = /\b(hi|hello|hey|greetings|assistance)\b/.test(lastUserMsg);

  if (isGreeting) {
    return "Hello! 👋 I'm your ZenSwap assistant. I can help you find items (e.g., 'show me phones'), check your own listings ('my listings'), or estimate prices. How can I help today?";
  }

  return "I'm not sure I understand. Try asking for items (e.g. 'red bike'), checking your own listings ('my items'), or asking about features ('how to rent').";
}

// Get Chat History
app.get('/api/chat/history', requireAuth, async (req, res) => {
  try {
    const chat = await Chat.findOne({ userId: req.session.user.id });
    if (!chat) {
      return res.json({ messages: [] });
    }
    // Return last 50 messages
    const recentMessages = chat.messages.slice(-50);
    res.json({ messages: recentMessages });
  } catch (error) {
    console.error('Get chat history error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/chat', requireAuth, upload.single('image'), async (req, res) => {
  try {
    const userId = req.session.user.id;
    let messageContent = '';

    // Handle payload (JSON or FormData)
    if (req.is('multipart/form-data')) {
      messageContent = req.body.message || '';
    } else {
      const { messages } = req.body;
      if (messages && Array.isArray(messages)) {
        messageContent = messages[messages.length - 1].content;
      }
    }

    let responseText = '';
    const imageFile = req.file;

    // AI Logic
    if (imageFile) {
      if (process.env.GEMINI_API_KEY) {
        try {
          const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
          const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

          const imagePath = path.join(__dirname, imageFile.path);
          const imageData = fs.readFileSync(imagePath);
          const imageBase64 = imageData.toString('base64');

          const prompt = "Analyze this image. If it's a product that can be sold on a marketplace, identify it, estimate a price range in INR (Indian Rupees), and describe its condition if possible. Format the output clearly.";

          const result = await model.generateContent([
            prompt,
            { inlineData: { data: imageBase64, mimeType: imageFile.mimetype } }
          ]);

          responseText = result.response.text();
        } catch (aiError) {
          console.error("Gemini API Error:", aiError);
          responseText = "I see the image, but I'm having trouble analyzing it right now. It looks like a nice item though! try manual searching.";
        }
      } else {
        // Mock Response for Demo
        const randomPrice = Math.floor(Math.random() * (20000 - 5000 + 1)) + 5000;
        responseText = `I see you've uploaded an image! 📸\n\nBased on a quick scan, this looks like a **Product**. \n\n**Estimated Price:** ₹${randomPrice.toLocaleString('en-IN')} - ₹${(randomPrice + 2000).toLocaleString('en-IN')}\n\n**Suggestion:** You can list this item in the 'Electronics' or 'Home' category.`;
      }
    } else {
      // Text Response
      responseText = await generateBotResponse(userId, [{ content: messageContent }]);
    }

    // Save to Database
    let chat = await Chat.findOne({ userId });
    if (!chat) {
      chat = new Chat({ userId, messages: [] });
    }

    // Add user message
    chat.messages.push({
      role: 'user',
      content: messageContent + (imageFile ? ' [Image Uploaded]' : '')
    });

    // Add bot response
    chat.messages.push({
      role: 'assistant',
      content: responseText
    });

    await chat.save();

    res.json({ role: 'assistant', content: responseText });
  } catch (error) {
    console.error('Chat endpoint error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// --- P2P Messaging Routes ---

// Get all conversations for current user
app.get('/api/conversations', requireAuth, async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.session.user.id
    })
      .populate('participants', 'name email profilePicture')
      .populate('listing', 'title price currency images')
      .sort({ lastUpdated: -1 });

    res.json(conversations);
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Start or Get existing conversation
app.post('/api/conversations', requireAuth, async (req, res) => {
  try {
    const { recipientId, listingId } = req.body;

    if (!recipientId) return res.status(400).json({ error: 'Recipient required' });

    // Check if conversation already exists for these 2 users and listing
    // (Optional: You might want one chat per listing, or just one chat per user pair. 
    //  Here we'll do per-listing to keep context clear)
    let query = {
      participants: { $all: [req.session.user.id, recipientId] }
    };
    if (listingId) {
      query.listing = listingId;
    }

    let conversation = await Conversation.findOne(query)
      .populate('participants', 'name email profilePicture')
      .populate('listing', 'title price currency images');

    if (conversation) {
      return res.json(conversation);
    }

    // Create new
    conversation = new Conversation({
      participants: [req.session.user.id, recipientId],
      listing: listingId || null,
      messages: []
    });

    await conversation.save();

    // Populate before returning
    await conversation.populate('participants', 'name email profilePicture');
    if (listingId) await conversation.populate('listing', 'title price currency images');

    res.status(201).json(conversation);
  } catch (error) {
    console.error('Create conversation error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get specific conversation
app.get('/api/conversations/:id', requireAuth, async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.id)
      .populate('participants', 'name email profilePicture')
      .populate('listing', 'title price currency images');

    if (!conversation) return res.status(404).json({ error: 'Not found' });

    // Security check
    const isParticipant = conversation.participants.some(p => p._id.toString() === req.session.user.id);
    if (!isParticipant) return res.status(403).json({ error: 'Not authorized' });

    res.json(conversation);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Send a message
app.post('/api/conversations/:id/messages', requireAuth, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: 'Content required' });

    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) return res.status(404).json({ error: 'Not found' });

    // Security check
    const isParticipant = conversation.participants.some(p => p.toString() === req.session.user.id);
    if (!isParticipant) return res.status(403).json({ error: 'Not authorized' });

    const newMessage = {
      sender: req.session.user.id,
      content,
      timestamp: new Date()
    };

    conversation.messages.push(newMessage);
    await conversation.save();

    // Create notification for other participants
    const recipientId = conversation.participants.find(p => p.toString() !== req.session.user.id);
    if (recipientId) {
      const notification = new Notification({
        user: recipientId,
        type: 'message',
        title: 'New Message',
        message: `${req.session.user.name} sent you a message.`,
        data: { conversationId: conversation._id, senderId: req.session.user.id }
      });
      await notification.save().catch(e => console.error('Notification save error:', e));

      // Send push notification
      await pushService.sendPushNotification(
        recipientId,
        `New Message from ${req.session.user.name}`,
        content,
        { conversationId: conversation._id, type: 'message' }
      );
    }

    res.json(newMessage);
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});



// --- Direct Buy & Payment Routes ---

// Create Order (Intent)
app.post('/api/orders', requireAuth, async (req, res) => {
  try {
    const { listingId, paymentMethod } = req.body;

    if (!listingId || !paymentMethod) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const listing = await Listing.findById(listingId);
    if (!listing) return res.status(404).json({ error: 'Listing not found' });
    if (listing.type !== 'sell') return res.status(400).json({ error: 'Item not for sale' });

    // Check if user is buying their own item
    if (listing.owner.id.toString() === req.session.user.id) {
      return res.status(400).json({ error: 'Cannot buy your own item' });
    }

    const order = new Order({
      buyer: req.session.user.id,
      seller: listing.owner.id,
      listing: listing._id,
      amount: listing.price,
      currency: listing.currency,
      paymentMethod,
      status: 'pending'
    });

    await order.save();

    // Notify seller
    const notification = new Notification({
      user: listing.owner.id,
      type: 'order',
      title: 'New Order Received',
      message: `${req.session.user.name} has placed an order for "${listing.title}".`,
      data: { orderId: order._id, listingId: listing._id }
    });
    await notification.save().catch(e => console.error('Notification save error:', e));

    // Send real-time notification
    socketService.notifyUser(listing.owner.id, 'notification', notification);

    // Also send a chat message to start the conversation
    try {
      let conversation = await Conversation.findOne({
        participants: { $all: [req.session.user.id, listing.owner.id] },
        listing: listing._id
      });

      if (!conversation) {
        conversation = new Conversation({
          participants: [req.session.user.id, listing.owner.id],
          listing: listing._id,
          messages: []
        });
      }

      conversation.messages.push({
        sender: req.session.user.id,
        content: `👋 Hi! I've just placed an order for "${listing.title}". I'll proceed with the payment shortly.`,
      });
      conversation.lastUpdated = Date.now();
      await conversation.save();
    } catch (msgErr) {
      console.error('Failed to send initial order chat message:', msgErr);
    }

    res.status(201).json(order);
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Mock Payment Processing
app.post('/api/orders/:id/pay', requireAuth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });

    if (order.buyer.toString() !== req.session.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    // SIMULATE PAYMENT DELAY
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Update Order Status - now requires seller confirmation
    order.status = 'paid_awaiting_confirmation';
    await order.save();

    // Notify seller of payment
    try {
      const paymentNotification = new Notification({
        user: order.seller,
        type: 'order',
        title: 'Payment Received',
        message: `Payment has been received for order #${order._id.toString().slice(-6)}. Please confirm the sale.`,
        data: { orderId: order._id, listingId: order.listing }
      });
      await paymentNotification.save();
      socketService.notifyUser(order.seller, 'notification', paymentNotification);
    } catch (notifErr) {
      console.error('Failed to create payment notification:', notifErr);
    }

    // Notify seller via chat
    try {
      const listing = await Listing.findById(order.listing);
      if (listing) {
        // Find or create conversation
        let conversation = await Conversation.findOne({
          participants: { $all: [order.buyer, order.seller] },
          listing: order.listing
        });

        if (!conversation) {
          conversation = new Conversation({
            participants: [order.buyer, order.seller],
            listing: order.listing,
            messages: []
          });
        }

        const amountNum = order.amount || 0;
        const amountStr = amountNum.toLocaleString('en-IN');

        conversation.messages.push({
          sender: order.buyer,
          content: `💰 [PAYMENT] I've just paid ₹${amountStr} for "${listing.title}". Please confirm the sale in your Dashboard to mark it as SOLD.`,
        });
        conversation.lastUpdated = Date.now();
        await conversation.save();
      }
    } catch (msgErr) {
      console.error('Failed to send payment notification message:', msgErr);
      // Don't fail the whole request if message fails
    }

    res.json({ success: true, order });
  } catch (error) {
    console.error('Payment error:', error);
    res.status(500).json({ error: 'Payment failed' });
  }
});

// Confirm Order (Seller Only)
app.post('/api/orders/:id/confirm', requireAuth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('listing');
    if (!order) return res.status(404).json({ error: 'Order not found' });

    if (order.seller.toString() !== req.session.user.id) {
      return res.status(403).json({ error: 'Only the seller can confirm this order' });
    }

    if (order.status !== 'paid_awaiting_confirmation') {
      return res.status(400).json({ error: 'Order is not in a confirmable state' });
    }

    // Mark Order as Completed
    order.status = 'completed';
    await order.save();

    // Mark Listing as Sold
    const listing = await Listing.findById(order.listing._id);
    if (listing) {
      listing.status = 'sold';
      await listing.save();

      // Notify buyer via chat
      try {
        let conversation = await Conversation.findOne({
          participants: { $all: [order.buyer, order.seller] },
          listing: order.listing._id
        });

        if (conversation) {
          conversation.messages.push({
            sender: order.seller,
            content: `✅ [CONFIRMED] I've confirmed your payment for "${listing.title}". The item is now marked as SOLD. Thank you!`,
          });
          conversation.lastUpdated = Date.now();
          await conversation.save();
        }
      } catch (msgErr) {
        console.error('Failed to send confirmation message:', msgErr);
      }
    }

    res.json({ success: true, order, listing });
  } catch (error) {
    console.error('Order confirmation error:', error);
    res.status(500).json({ error: 'Confirmation failed' });
  }
});

// Get User Orders (Received as Seller and Placed as Buyer)
app.get('/api/orders', requireAuth, async (req, res) => {
  try {
    const role = req.query.role || 'buyer'; // 'buyer' or 'seller'
    const query = role === 'seller' ? { seller: req.session.user.id } : { buyer: req.session.user.id };

    const orders = await Order.find(query)
      .populate('listing')
      .populate('buyer', 'name email')
      .populate('seller', 'name email')
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    console.error('Fetch orders error:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// Gate the app: require auth before showing home
app.get('/', (req, res) => {
  if (!req.session.user) return res.redirect('/login.html');
  return res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Redirect logged-in users away from auth pages
app.get('/login.html', (req, res) => {
  if (req.session.user) return res.redirect('/');
  return res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/signup.html', (req, res) => {
  if (req.session.user) return res.redirect('/');
  return res.sendFile(path.join(__dirname, 'public', 'signup.html'));
});

// Serve static
app.use('/uploads', express.static(uploadDir));
app.use('/', express.static(path.join(__dirname, 'public')));

// Add some test data if needed
const seedDatabase = async () => {
  try {
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log('No users found, seeding database...');

      const testUser = new User({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123' // Password will be hashed by pre-save hook
      });
      await testUser.save();

      const sampleListings = [
        { type: 'sell', title: 'Sony WH-1000XM4 Headphones', category: 'Electronics', price: 18000, currency: 'INR', location: 'Mumbai', description: 'Used for 6 months, excellent condition.', owner: { id: testUser._id, name: testUser.name } },
        { type: 'sell', title: 'Mid-Century Modern Sofa', category: 'Furniture', price: 45000, currency: 'INR', location: 'Delhi', description: 'Beautiful aesthetics, minor wear and tear.', owner: { id: testUser._id, name: testUser.name } },
        { type: 'sell', title: 'Vintage Leather Jacket', category: 'Fashion', price: 8500, currency: 'INR', location: 'Bangalore', description: 'Original vintage leather piece.', owner: { id: testUser._id, name: testUser.name } },
        { type: 'sell', title: 'Specialized Road Bike', category: 'Sports', price: 65000, currency: 'INR', location: 'Chennai', description: 'Great for city commutes and long rides.', owner: { id: testUser._id, name: testUser.name } },
        { type: 'sell', title: 'Nintendo Switch (OLED Model)', category: 'Gaming', price: 24000, currency: 'INR', location: 'Hyderabad', description: 'Like new with box and accessories.', owner: { id: testUser._id, name: testUser.name } },
        { type: 'sell', title: 'Canon EOS R6 Camera Body', category: 'Photography', price: 170000, currency: 'INR', location: 'Pune', description: 'Low shutter count, perfect working condition.', owner: { id: testUser._id, name: testUser.name } },
        { type: 'sell', title: 'Antique World Map (1880)', category: 'Other', price: 35000, currency: 'INR', location: 'Kolkata', description: 'Rare collector item preserved well.', owner: { id: testUser._id, name: testUser.name } },
      ];

      await Listing.insertMany(sampleListings);
      console.log('Database seeded successfully.');
    }
  } catch (error) {
    console.error('Error seeding database:', error);
  }
};

// Add security headers to all responses
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});

// Global error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token'
    });
  }

  // Handle validation errors
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      error: err.message
    });
  }

  // Default error response
  res.status(500).json({
    success: false,
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

server.timeout = 300000; // 5 minutes for large uploads

// Start server
server.listen(PORT, '0.0.0.0', () => {
  const localIP = getLocalIpAddress();
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log(`Local Network URL: http://${localIP}:${PORT}`);
  console.log('Test user: test@example.com / password123');
  console.log('CORS is set to allow ALL origins with credentials for local network debugging.');
  seedDatabase(); // Seed the database after server starts
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('UNHANDLED REJECTION! 💥 Shutting down...');
  console.error(err.name, err.message);
  server.close(() => {
    process.exit(1);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
  console.error(err.name, err.message);
  server.close(() => {
    process.exit(1);
  });
});

// Start server

// --- Notification Routes ---

app.get('/api/notifications', requireAuth, async (req, res) => {
  try {
    const notifications = await Notification.find({ user: req.session.user.id })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/notifications/unread/count', requireAuth, async (req, res) => {
  try {
    const count = await Notification.countDocuments({ user: req.session.user.id, read: false });
    res.json({ count });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/notifications/:id/read', requireAuth, async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.session.user.id },
      { read: true },
      { new: true }
    );
    if (!notification) return res.status(404).json({ error: 'Notification not found' });
    res.json(notification);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/notifications/read-all', requireAuth, async (req, res) => {
  try {
    await Notification.updateMany({ user: req.session.user.id, read: false }, { read: true });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Helper function to get local IP address
function getLocalIpAddress() {
  const interfaces = require('os').networkInterfaces();
  for (const devName in interfaces) {
    const iface = interfaces[devName];
    for (let i = 0; i < iface.length; i++) {
      const alias = iface[i];
      if (alias.family === 'IPv4' && alias.address !== '127.0.0.1' && !alias.internal) {
        return alias.address;
      }
    }
  }
  return 'localhost';
}
