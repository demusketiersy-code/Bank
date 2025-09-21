const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const axios = require('axios');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/bankapp', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// Models
const User = require('./models/User');
const Account = require('./models/Account');
const Transaction = require('./models/Transaction');
const CryptoHolding = require('./models/CryptoHolding');
const StockHolding = require('./models/StockHolding');

// Auth middleware
const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'No token, authorization denied' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'bankappsecret');
    req.user = await User.findById(decoded.userId);
    next();
  } catch (error) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};

// Admin middleware
const adminAuth = async (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

// Routes

// Auth routes
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = new User({
      name,
      email,
      password: hashedPassword,
      phone,
      role: 'user'
    });

    await user.save();

    // Create account for new user
    const account = new Account({
      userId: user._id,
      accountNumber: generateAccountNumber(),
      balance: 100, // Starting bonus
      type: 'checking'
    });

    await account.save();

    // Create token
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET || 'bankappsecret',
      { expiresIn: '24h' }
    );

    res.status(201).json({
      message: 'User created successfully with bonus account!',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      },
      account: {
        accountNumber: account.accountNumber,
        balance: account.balance
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET || 'bankappsecret',
      { expiresIn: '24h' }
    );

    const account = await Account.findOne({ userId: user._id });

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      },
      account: account ? {
        accountNumber: account.accountNumber,
        balance: account.balance
      } : null
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Account routes
app.get('/api/account', auth, async (req, res) => {
  try {
    const account = await Account.findOne({ userId: req.user._id });
    res.json(account);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Transaction routes
app.get('/api/transactions', auth, async (req, res) => {
  try {
    const account = await Account.findOne({ userId: req.user._id });
    const transactions = await Transaction.find({
      $or: [
        { fromAccount: account.accountNumber },
        { toAccount: account.accountNumber }
      ]
    }).sort({ createdAt: -1 });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

app.post('/api/transactions/transfer', auth, async (req, res) => {
  try {
    const { toAccount, amount, description } = req.body;
    
    const fromAccount = await Account.findOne({ userId: req.user._id });
    const toAccountDoc = await Account.findOne({ accountNumber: toAccount });

    if (!fromAccount || !toAccountDoc) {
      return res.status(400).json({ message: 'Account not found' });
    }

    if (fromAccount.balance < amount) {
      return res.status(400).json({ message: 'Insufficient funds' });
    }

    // Update balances
    fromAccount.balance -= amount;
    toAccountDoc.balance += amount;

    await fromAccount.save();
    await toAccountDoc.save();

    // Create transaction
    const transaction = new Transaction({
      fromAccount: fromAccount.accountNumber,
      toAccount,
      amount,
      description,
      type: 'transfer'
    });

    await transaction.save();

    // Check if this is user's first payment and give bonus
    const userTransactions = await Transaction.countDocuments({
      $or: [
        { fromAccount: fromAccount.accountNumber },
        { toAccount: fromAccount.accountNumber }
      ]
    });

    if (userTransactions === 1 && req.user.role === 'user') {
      const bonusAmount = 50;
      fromAccount.balance += bonusAmount;
      await fromAccount.save();

      const bonusTransaction = new Transaction({
        fromAccount: 'BANK_BONUS',
        toAccount: fromAccount.accountNumber,
        amount: bonusAmount,
        description: 'First payment bonus!',
        type: 'bonus'
      });

      await bonusTransaction.save();
    }

    io.emit('transactionUpdate', { userId: req.user._id });
    res.json({ message: 'Transfer successful', transaction });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Crypto routes
app.get('/api/crypto/prices', async (req, res) => {
  try {
    const response = await axios.get('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,cardano,solana,chainlink&vs_currencies=eur');
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching crypto prices' });
  }
});

app.post('/api/crypto/buy', auth, async (req, res) => {
  try {
    const { symbol, amount, price } = req.body;
    
    const account = await Account.findOne({ userId: req.user._id });
    const totalCost = amount * price;

    if (account.balance < totalCost) {
      return res.status(400).json({ message: 'Insufficient funds' });
    }

    account.balance -= totalCost;
    await account.save();

    // Add or update crypto holding
    let holding = await CryptoHolding.findOne({ userId: req.user._id, symbol });
    if (holding) {
      holding.amount += amount;
    } else {
      holding = new CryptoHolding({
        userId: req.user._id,
        symbol,
        amount
      });
    }
    await holding.save();

    // Create transaction
    const transaction = new Transaction({
      fromAccount: account.accountNumber,
      toAccount: 'CRYPTO_TRADE',
      amount: totalCost,
      description: `Bought ${amount} ${symbol}`,
      type: 'crypto_purchase'
    });

    await transaction.save();
    io.emit('transactionUpdate', { userId: req.user._id });
    res.json({ message: 'Crypto purchase successful', holding });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

app.get('/api/crypto/holdings', auth, async (req, res) => {
  try {
    const holdings = await CryptoHolding.find({ userId: req.user._id });
    res.json(holdings);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Stock routes
app.get('/api/stocks/prices', async (req, res) => {
  try {
    // Mock stock data for demo
    const stocks = {
      'AAPL': { price: 175.43, change: 2.15 },
      'GOOGL': { price: 2850.12, change: -15.32 },
      'TSLA': { price: 248.50, change: 8.75 },
      'MSFT': { price: 378.85, change: 1.25 },
      'AMZN': { price: 3125.67, change: -5.43 }
    };
    res.json(stocks);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching stock prices' });
  }
});

app.post('/api/stocks/buy', auth, async (req, res) => {
  try {
    const { symbol, shares, price } = req.body;
    
    const account = await Account.findOne({ userId: req.user._id });
    const totalCost = shares * price;

    if (account.balance < totalCost) {
      return res.status(400).json({ message: 'Insufficient funds' });
    }

    account.balance -= totalCost;
    await account.save();

    // Add or update stock holding
    let holding = await StockHolding.findOne({ userId: req.user._id, symbol });
    if (holding) {
      holding.shares += shares;
    } else {
      holding = new StockHolding({
        userId: req.user._id,
        symbol,
        shares
      });
    }
    await holding.save();

    // Create transaction
    const transaction = new Transaction({
      fromAccount: account.accountNumber,
      toAccount: 'STOCK_TRADE',
      amount: totalCost,
      description: `Bought ${shares} shares of ${symbol}`,
      type: 'stock_purchase'
    });

    await transaction.save();
    io.emit('transactionUpdate', { userId: req.user._id });
    res.json({ message: 'Stock purchase successful', holding });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

app.get('/api/stocks/holdings', auth, async (req, res) => {
  try {
    const holdings = await StockHolding.find({ userId: req.user._id });
    res.json(holdings);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Admin routes
app.get('/api/admin/users', auth, adminAuth, async (req, res) => {
  try {
    const users = await User.find({ role: 'user' });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

app.get('/api/admin/accounts', auth, adminAuth, async (req, res) => {
  try {
    const accounts = await Account.find().populate('userId', 'name email');
    res.json(accounts);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

app.post('/api/admin/accounts/:accountId/balance', auth, adminAuth, async (req, res) => {
  try {
    const { amount } = req.body;
    const account = await Account.findById(req.params.accountId);
    
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }

    account.balance += amount;
    await account.save();

    // Create transaction
    const transaction = new Transaction({
      fromAccount: 'ADMIN_ADJUSTMENT',
      toAccount: account.accountNumber,
      amount,
      description: `Admin balance adjustment: ${amount > 0 ? '+' : ''}${amount}`,
      type: 'admin_adjustment'
    });

    await transaction.save();
    res.json({ message: 'Balance updated successfully', account });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

app.delete('/api/admin/users/:userId', auth, adminAuth, async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.userId);
    await Account.deleteMany({ userId: req.params.userId });
    await Transaction.deleteMany({
      $or: [
        { fromAccount: { $in: await Account.find({ userId: req.params.userId }).distinct('accountNumber') } },
        { toAccount: { $in: await Account.find({ userId: req.params.userId }).distinct('accountNumber') } }
      ]
    });
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create admin account endpoint
app.post('/api/admin/create-admin', auth, adminAuth, async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    
    if (!name || !email || !password || !phone) {
      return res.status(400).json({ message: 'Alle velden zijn verplicht' });
    }

    const adminData = {
      name,
      email,
      password,
      phone
    };

    const success = await createAdminAccount(adminData);
    
    if (success) {
      res.json({ 
        message: 'Admin account succesvol aangemaakt',
        admin: {
          name,
          email,
          phone
        }
      });
    } else {
      res.status(400).json({ message: 'Admin account bestaat al of kon niet aangemaakt worden' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Utility functions
function generateAccountNumber() {
  return Math.floor(1000000000 + Math.random() * 9000000000).toString();
}

// Socket.io connection
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Admin management functions
const deleteDemoAccount = async () => {
  try {
    const demoAdmin = await User.findOne({ email: 'admin@bankapp.com' });
    if (demoAdmin) {
      await User.findByIdAndDelete(demoAdmin._id);
      await Account.deleteMany({ userId: demoAdmin._id });
      console.log('Demo admin account verwijderd');
    }
  } catch (error) {
    console.error('Error deleting demo account:', error);
  }
};

const createAdminAccount = async (adminData) => {
  try {
    // Check if admin already exists
    const adminExists = await User.findOne({ email: adminData.email });
    if (adminExists) {
      console.log('Admin account bestaat al:', adminData.email);
      return false;
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(adminData.password, salt);
    
    // Create admin user
    const admin = new User({
      name: adminData.name,
      email: adminData.email,
      password: hashedPassword,
      phone: adminData.phone,
      role: 'admin'
    });
    
    await admin.save();
    
    // Create admin account
    const adminAccount = new Account({
      userId: admin._id,
      accountNumber: generateAccountNumber(),
      balance: 10000, // Admin gets 10,000 EUR
      type: 'admin'
    });
    
    await adminAccount.save();
    
    console.log('Admin account aangemaakt:');
    console.log('Email:', adminData.email);
    console.log('Wachtwoord:', adminData.password);
    console.log('Rekening:', adminAccount.accountNumber);
    console.log('Saldo:', adminAccount.balance);
    
    return true;
  } catch (error) {
    console.error('Error creating admin account:', error);
    return false;
  }
};

// Admin account setup
const setupAdminAccount = async () => {
  // Delete demo account first
  await deleteDemoAccount();
  
  // Create new admin account
  const adminData = {
    name: 'Bank Administrator',
    email: 'admin@bankapp.com',
    password: 'Admin123!',
    phone: '+31 6 12345678'
  };
  
  await createAdminAccount(adminData);
};

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  setupAdminAccount();
});
