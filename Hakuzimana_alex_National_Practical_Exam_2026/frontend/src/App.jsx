import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import Login from './Auth/Login';
import Register from './Auth/Register';
import Dashboard from './routes/Dashboard';
import StockIn from './routes/Stock_in';
import StockOut from './routes/Stock_out';
import Report from './routes/Report';
import Users from './routes/Users';
import PrivateRoute from './Protected';
import Layout from './layout/Header';

function App() {
  return (
    <div>
      <Toaster position="top-right" richColors />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
          <Route index element={<Navigate to="/dashboard" />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="stockin" element={<StockIn />} />
          <Route path="stockout" element={<StockOut />} />
          <Route path="reports" element={<Report />} />
          <Route path="users" element={<Users />} />
        </Route>
      </Routes>
    </div>
  );
}

export default App;