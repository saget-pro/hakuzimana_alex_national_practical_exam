const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcrypt');
const session = require('express-session');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false,
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000
  }
}));

const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
});

db.connect((err) => {
  if (err) {
    console.error('Database connection failed:', err);
    return;
  }
  console.log('Connected to MySQL database');
});

const isAuthenticated = (req, res, next) => {
  if (req.session.user) {
    next();
  } else {
    res.status(401).json({ message: 'Unauthorized access' });
  }
};

const isAdmin = (req, res, next) => {
  if (req.session.user && req.session.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ message: 'Admin access required' });
  }
};

const formatDate = (dateString) => {
  if (!dateString) return new Date().toISOString().split('T')[0];
  if (dateString.includes('T')) {
    return dateString.split('T')[0];
  }
  return dateString;
};

const executeQuery = (query, params) => {
  return new Promise((resolve, reject) => {
    db.query(query, params, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
};

app.post('/api/auth/register', async (req, res) => {
  const { username, password, fullName, role } = req.body;

  if (!username || !password || !fullName) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const userRole = role || 'staff';

    const query = 'INSERT INTO Users (Username, Password, FullName, Role) VALUES (?, ?, ?, ?)';
    db.query(query, [username, hashedPassword, fullName, userRole], (err, result) => {
      if (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          return res.status(400).json({ message: 'Username already exists' });
        }
        return res.status(500).json({ message: 'Database error', error: err.message });
      }
      res.status(201).json({ message: 'User registered successfully', userId: result.insertId });
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password required' });
  }

  const query = 'SELECT * FROM Users WHERE Username = ?';
  db.query(query, [username], async (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }

    if (results.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const user = results[0];
    const isValidPassword = await bcrypt.compare(password, user.Password);

    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    req.session.user = {
      userId: user.UserID,
      username: user.Username,
      fullName: user.FullName,
      role: user.Role
    };

    res.json({
      message: 'Login successful',
      user: req.session.user
    });
  });
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ message: 'Logout failed' });
    }
    res.clearCookie('connect.sid');
    res.json({ message: 'Logout successful' });
  });
});

app.get('/api/auth/me', (req, res) => {
  if (req.session.user) {
    res.json({ user: req.session.user });
  } else {
    res.status(401).json({ message: 'Not authenticated' });
  }
});

app.get('/api/stockin', isAuthenticated, (req, res) => {
  const query = 'SELECT * FROM StockIn ORDER BY StockInID DESC';
  db.query(query, (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }
    res.json(results);
  });
});

app.post('/api/stockin', isAuthenticated, (req, res) => {
  try {
    const { ItemName, Description, QuantityIn, SupplierName, StockInDate } = req.body;

    if (!ItemName || !QuantityIn) {
      return res.status(400).json({ message: 'Item name and quantity are required' });
    }

    const formattedDate = formatDate(StockInDate);
    const totalQuantityIn = parseInt(QuantityIn);

    const query = `INSERT INTO StockIn (ItemName, Description, QuantityIn, TotalQuantityIn, SupplierName, StockInDate, UserID) 
                   VALUES (?, ?, ?, ?, ?, ?, ?)`;

    db.query(query, [ItemName, Description, QuantityIn, totalQuantityIn, SupplierName, formattedDate, req.session.user.userId], (err, result) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ message: 'Database error', error: err.message });
      }
      res.status(201).json({ message: 'Stock added successfully', stockInId: result.insertId });
    });
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

app.put('/api/stockin/:id', isAuthenticated, isAdmin, (req, res) => {
  try {
    const { ItemName, Description, QuantityIn, SupplierName, StockInDate } = req.body;
    const stockInId = req.params.id;

    if (!ItemName || !QuantityIn) {
      return res.status(400).json({ message: 'Item name and quantity are required' });
    }

    const formattedDate = formatDate(StockInDate);

    const updateQuery = `UPDATE StockIn 
                         SET ItemName = ?, 
                             Description = ?, 
                             QuantityIn = ?, 
                             TotalQuantityIn = ?, 
                             SupplierName = ?, 
                             StockInDate = ?
                         WHERE StockInID = ?`;

    db.query(updateQuery, [ItemName, Description, QuantityIn, QuantityIn, SupplierName, formattedDate, stockInId], (err, result) => {
      if (err) {
        console.error('Database update error:', err);
        return res.status(500).json({ message: 'Database error', error: err.message });
      }
      
      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Stock record not found' });
      }
      
      res.json({ message: 'Stock updated successfully' });
    });
  } catch (error) {
    console.error('Server error in PUT:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

app.delete('/api/stockin/:id', isAuthenticated, isAdmin, (req, res) => {
  try {
    const checkStockOutQuery = 'SELECT COUNT(*) as count FROM StockOut WHERE StockInID = ?';
    db.query(checkStockOutQuery, [req.params.id], (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }
      
      if (results[0].count > 0) {
        return res.status(400).json({ message: 'Cannot delete stock with existing stock out records' });
      }

      const query = 'DELETE FROM StockIn WHERE StockInID = ?';
      db.query(query, [req.params.id], (err, result) => {
        if (err) {
          return res.status(500).json({ message: 'Database error', error: err.message });
        }
        
        if (result.affectedRows === 0) {
          return res.status(404).json({ message: 'Stock record not found' });
        }
        
        res.json({ message: 'Stock deleted successfully' });
      });
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

app.get('/api/stockout', isAuthenticated, (req, res) => {
  const query = `SELECT so.*, si.ItemName, si.QuantityIn as StockRemaining
                 FROM StockOut so 
                 JOIN StockIn si ON so.StockInID = si.StockInID 
                 ORDER BY so.StockOutID DESC`;
  db.query(query, (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }
    res.json(results);
  });
});

app.post('/api/stockout', isAuthenticated, (req, res) => {
  const { StockInID, QuantityOut, StockOutDate } = req.body;

  if (!StockInID || !QuantityOut) {
    return res.status(400).json({ message: 'Stock ID and quantity are required' });
  }

  const checkStockQuery = 'SELECT ItemName, QuantityIn FROM StockIn WHERE StockInID = ?';
  
  db.query(checkStockQuery, [StockInID], (err, stockResults) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }
    
    if (stockResults.length === 0) {
      return res.status(404).json({ message: 'Stock item not found' });
    }

    const currentStock = stockResults[0];
    
    if (QuantityOut > currentStock.QuantityIn) {
      return res.status(400).json({ message: 'Insufficient stock quantity' });
    }

    const newQuantityIn = currentStock.QuantityIn - QuantityOut;
    const currentDate = formatDate(StockOutDate);

    const getTotalOutQuery = 'SELECT COALESCE(SUM(QuantityOut), 0) as totalOut FROM StockOut WHERE StockInID = ?';
    db.query(getTotalOutQuery, [StockInID], (err, totalResult) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }
      
      const totalOutSoFar = totalResult[0].totalOut;
      const newTotalOut = totalOutSoFar + QuantityOut;

      const insertOutQuery = `INSERT INTO StockOut (ItemName, QuantityOut, TotalQuantityOut, StockOutDate, UserID, StockInID) 
                              VALUES (?, ?, ?, ?, ?, ?)`;

      db.query(insertOutQuery, [currentStock.ItemName, QuantityOut, newTotalOut, currentDate, req.session.user.userId, StockInID], (err, result) => {
        if (err) {
          return res.status(500).json({ message: 'Database error', error: err.message });
        }

        const updateStockQuery = 'UPDATE StockIn SET QuantityIn = ? WHERE StockInID = ?';
        db.query(updateStockQuery, [newQuantityIn, StockInID], (err, updateResult) => {
          if (err) {
            return res.status(500).json({ message: 'Database error', error: err.message });
          }
          res.status(201).json({ message: 'Stock out recorded successfully', stockOutId: result.insertId });
        });
      });
    });
  });
});

app.delete('/api/stockout/:id', isAuthenticated, isAdmin, (req, res) => {
  const getStockOutQuery = 'SELECT StockInID, QuantityOut FROM StockOut WHERE StockOutID = ?';
  db.query(getStockOutQuery, [req.params.id], (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }
    if (results.length === 0) {
      return res.status(404).json({ message: 'Stock out record not found' });
    }

    const { StockInID, QuantityOut } = results[0];

    const deleteQuery = 'DELETE FROM StockOut WHERE StockOutID = ?';
    db.query(deleteQuery, [req.params.id], (err, result) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }

      const updateStockQuery = 'UPDATE StockIn SET QuantityIn = QuantityIn + ? WHERE StockInID = ?';
      db.query(updateStockQuery, [QuantityOut, StockInID], (err, updateResult) => {
        if (err) {
          return res.status(500).json({ message: 'Database error', error: err.message });
        }

        const updateTotalOutQuery = `UPDATE StockOut so 
                                      SET so.TotalQuantityOut = (
                                        SELECT COALESCE(SUM(QuantityOut), 0) 
                                        FROM StockOut 
                                        WHERE StockInID = ?
                                      ) 
                                      WHERE so.StockInID = ?`;
        db.query(updateTotalOutQuery, [StockInID, StockInID], (err, totalResult) => {
          if (err) {
            return res.status(500).json({ message: 'Database error', error: err.message });
          }
          res.json({ message: 'Stock out record deleted successfully' });
        });
      });
    });
  });
});

app.get('/api/users', isAuthenticated, isAdmin, (req, res) => {
  const query = 'SELECT UserID, Username, FullName, Role, CreatedAt FROM Users';
  db.query(query, (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }
    res.json(results);
  });
});

app.delete('/api/users/:id', isAuthenticated, isAdmin, (req, res) => {
  if (parseInt(req.params.id) === req.session.user.userId) {
    return res.status(400).json({ message: 'Cannot delete your own account' });
  }

  const query = 'DELETE FROM Users WHERE UserID = ?';
  db.query(query, [req.params.id], (err, result) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ message: 'User deleted successfully' });
  });
});

app.get('/api/dashboard/stats', isAuthenticated, (req, res) => {
  const statsQuery = `
    SELECT 
      (SELECT COUNT(*) FROM StockIn) as totalStockItems,
      (SELECT SUM(QuantityIn) FROM StockIn) as totalUnitsIn,
      (SELECT COALESCE(SUM(QuantityOut), 0) FROM StockOut) as totalUnitsOut,
      (SELECT COUNT(DISTINCT SupplierName) FROM StockIn WHERE SupplierName IS NOT NULL) as totalSuppliers,
      (SELECT SUM(QuantityIn) FROM StockIn) - (SELECT COALESCE(SUM(QuantityOut), 0) FROM StockOut) as currentStock
  `;
  
  db.query(statsQuery, (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }
    res.json(results[0]);
  });
});

app.get('/api/reports/daily', isAuthenticated, async (req, res) => {
  try {
    let date = req.query.date || new Date().toISOString().split("T")[0];
    date = formatDate(date);
    
    const stockIn = await executeQuery(
      "SELECT * FROM StockIn WHERE DATE(StockInDate) = ? ORDER BY CreatedAt DESC",
      [date]
    );

    const stockOut = await executeQuery(
      "SELECT * FROM StockOut WHERE DATE(StockOutDate) = ? ORDER BY CreatedAt DESC",
      [date]
    );

    const totalStockIn = stockIn.reduce((a, b) => a + (Number(b.QuantityIn) || 0), 0);
    const totalStockOut = stockOut.reduce((a, b) => a + (Number(b.QuantityOut) || 0), 0);

    res.json({
      success: true,
      date: date,
      generatedAt: new Date().toISOString(),
      summary: {
        totalStockIn: totalStockIn,
        totalStockInTransactions: stockIn.length,
        totalStockOut: totalStockOut,
        totalStockOutTransactions: stockOut.length,
        netChange: totalStockIn - totalStockOut
      },
      stockIn: stockIn,
      stockOut: stockOut
    });
  } catch (err) {
    console.error("Daily report error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/reports/weekly', isAuthenticated, async (req, res) => {
  try {
    let { startDate, endDate } = req.query;
    
    if (!startDate) {
      const date = new Date();
      date.setDate(date.getDate() - 7);
      startDate = date.toISOString().split('T')[0];
    }
    if (!endDate) {
      endDate = new Date().toISOString().split('T')[0];
    }
    
    startDate = formatDate(startDate);
    endDate = formatDate(endDate);

    const stockIn = await executeQuery(
      `SELECT DATE(StockInDate) as date, 
              COUNT(*) as transactions, 
              COALESCE(SUM(QuantityIn), 0) as totalQuantity
       FROM StockIn 
       WHERE DATE(StockInDate) BETWEEN ? AND ?
       GROUP BY DATE(StockInDate)
       ORDER BY date ASC`,
      [startDate, endDate]
    );

    const stockOut = await executeQuery(
      `SELECT DATE(StockOutDate) as date, 
              COUNT(*) as transactions, 
              COALESCE(SUM(QuantityOut), 0) as totalQuantity
       FROM StockOut 
       WHERE DATE(StockOutDate) BETWEEN ? AND ?
       GROUP BY DATE(StockOutDate)
       ORDER BY date ASC`,
      [startDate, endDate]
    );

    const totalStockIn = stockIn.reduce((sum, item) => sum + (Number(item.totalQuantity) || 0), 0);
    const totalStockOut = stockOut.reduce((sum, item) => sum + (Number(item.totalQuantity) || 0), 0);
    const totalStockInTransactions = stockIn.reduce((sum, item) => sum + (Number(item.transactions) || 0), 0);
    const totalStockOutTransactions = stockOut.reduce((sum, item) => sum + (Number(item.transactions) || 0), 0);

    const dailyData = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    const stockInMap = new Map();
    const stockOutMap = new Map();
    
    stockIn.forEach(item => {
      const dateKey = new Date(item.date).toISOString().split('T')[0];
      stockInMap.set(dateKey, item);
    });
    
    stockOut.forEach(item => {
      const dateKey = new Date(item.date).toISOString().split('T')[0];
      stockOutMap.set(dateKey, item);
    });
    
    let currentDate = new Date(start);
    while (currentDate <= end) {
      const dateStr = currentDate.toISOString().split('T')[0];
      const stockInData = stockInMap.get(dateStr) || { transactions: 0, totalQuantity: 0 };
      const stockOutData = stockOutMap.get(dateStr) || { transactions: 0, totalQuantity: 0 };
      
      dailyData.push({
        date: dateStr,
        stockIn: {
          transactions: stockInData.transactions || 0,
          quantity: stockInData.totalQuantity || 0
        },
        stockOut: {
          transactions: stockOutData.transactions || 0,
          quantity: stockOutData.totalQuantity || 0
        },
        netChange: (stockInData.totalQuantity || 0) - (stockOutData.totalQuantity || 0)
      });
      
      currentDate.setDate(currentDate.getDate() + 1);
    }

    res.json({
      success: true,
      startDate: startDate,
      endDate: endDate,
      generatedAt: new Date().toISOString(),
      summary: {
        totalStockIn: totalStockIn,
        totalStockInTransactions: totalStockInTransactions,
        totalStockOut: totalStockOut,
        totalStockOutTransactions: totalStockOutTransactions,
        netChange: totalStockIn - totalStockOut
      },
      dailyData: dailyData,
      stockInDetails: stockIn,
      stockOutDetails: stockOut
    });
  } catch (err) {
    console.error("Weekly report error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/reports/monthly', isAuthenticated, async (req, res) => {
  try {
    let { month, year } = req.query;
    const currentYear = parseInt(year) || new Date().getFullYear();
    const currentMonth = parseInt(month) || (new Date().getMonth() + 1);

    const stockIn = await executeQuery(
      `SELECT 
        DATE(StockInDate) as date,
        DAY(StockInDate) as day,
        ItemName,
        QuantityIn,
        SupplierName,
        CreatedAt
       FROM StockIn 
       WHERE MONTH(StockInDate) = ? AND YEAR(StockInDate) = ?
       ORDER BY CreatedAt DESC`,
      [currentMonth, currentYear]
    );

    const stockOut = await executeQuery(
      `SELECT 
        DATE(StockOutDate) as date,
        DAY(StockOutDate) as day,
        ItemName,
        QuantityOut,
        CreatedAt
       FROM StockOut 
       WHERE MONTH(StockOutDate) = ? AND YEAR(StockOutDate) = ?
       ORDER BY CreatedAt DESC`,
      [currentMonth, currentYear]
    );

    const topItems = await executeQuery(
      `SELECT 
        ItemName,
        COALESCE(SUM(QuantityIn), 0) as totalIn
       FROM StockIn 
       WHERE MONTH(StockInDate) = ? AND YEAR(StockInDate) = ?
       GROUP BY ItemName
       ORDER BY totalIn DESC
       LIMIT 10`,
      [currentMonth, currentYear]
    );

    const totalStockIn = stockIn.reduce((sum, item) => sum + (Number(item.QuantityIn) || 0), 0);
    const totalStockOut = stockOut.reduce((sum, item) => sum + (Number(item.QuantityOut) || 0), 0);
    
    const uniqueSuppliers = new Set(stockIn.filter(item => item.SupplierName).map(item => item.SupplierName)).size;
    
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const monthName = monthNames[currentMonth - 1];
    const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();

    res.json({
      success: true,
      month: currentMonth,
      monthName: monthName,
      year: currentYear,
      generatedAt: new Date().toISOString(),
      summary: {
        totalStockIn: totalStockIn,
        totalStockInTransactions: stockIn.length,
        totalStockOut: totalStockOut,
        totalStockOutTransactions: stockOut.length,
        totalSuppliers: uniqueSuppliers,
        netChange: totalStockIn - totalStockOut
      },
      stockInDetails: stockIn,
      stockOutDetails: stockOut,
      topItems: topItems,
      averageDailyIn: Math.round(totalStockIn / daysInMonth) || 0,
      averageDailyOut: Math.round(totalStockOut / daysInMonth) || 0
    });
  } catch (err) {
    console.error("Monthly report error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/reports/custom', isAuthenticated, async (req, res) => {
  try {
    let { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({ 
        success: false, 
        error: "Start date and end date are required" 
      });
    }
    
    startDate = formatDate(startDate);
    endDate = formatDate(endDate);

    const stockIn = await executeQuery(
      "SELECT * FROM StockIn WHERE DATE(StockInDate) BETWEEN ? AND ? ORDER BY CreatedAt DESC",
      [startDate, endDate]
    );

    const stockOut = await executeQuery(
      "SELECT * FROM StockOut WHERE DATE(StockOutDate) BETWEEN ? AND ? ORDER BY CreatedAt DESC",
      [startDate, endDate]
    );

    const totalStockIn = stockIn.reduce((sum, item) => sum + (Number(item.QuantityIn) || 0), 0);
    const totalStockOut = stockOut.reduce((sum, item) => sum + (Number(item.QuantityOut) || 0), 0);
    
    const uniqueItems = new Set(stockIn.map(item => item.ItemName)).size;
    const uniqueSuppliers = new Set(stockIn.filter(item => item.SupplierName).map(item => item.SupplierName)).size;

    res.json({
      success: true,
      startDate: startDate,
      endDate: endDate,
      generatedAt: new Date().toISOString(),
      summary: {
        totalStockIn: totalStockIn,
        totalStockInTransactions: stockIn.length,
        totalStockOut: totalStockOut,
        totalStockOutTransactions: stockOut.length,
        uniqueItems: uniqueItems,
        totalSuppliers: uniqueSuppliers,
        netChange: totalStockIn - totalStockOut
      },
      stockIn: stockIn,
      stockOut: stockOut
    });
  } catch (err) {
    console.error("Custom report error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});