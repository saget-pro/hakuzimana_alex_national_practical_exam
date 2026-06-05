import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Package, Truck, Box, Users, TrendingUp } from 'lucide-react';
import {Toaster,toast} from 'sonner'

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalStockItems: 0,
    totalUnitsIn: 0,
    totalUnitsOut: 0,
    totalSuppliers: 0,
    currentStock: 0
  });
  const [recentStockIn, setRecentStockIn] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, stockInRes] = await Promise.all([
        axios.get('http://localhost:5000/api/dashboard/stats', { withCredentials: true }),
        axios.get('http://localhost:5000/api/stockin', { withCredentials: true })
      ]);
      setStats(statsRes.data);
      setRecentStockIn(stockInRes.data.slice(0, 5));
      toast.success("dashboard loaded sucess")
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { title: 'Total Stock Items', value: stats.totalStockItems, icon: Package, color: 'from-blue-500 to-blue-600' },
    { title: 'Units In', value: stats.totalUnitsIn, icon: Truck, color: 'from-green-500 to-green-600' },
    { title: 'Units Out', value: stats.totalUnitsOut, icon: Box, color: 'from-orange-500 to-orange-600' },
    { title: 'Current Stock', value: stats.currentStock, icon: TrendingUp, color: 'from-purple-500 to-purple-600' },
    { title: 'Total Suppliers', value: stats.totalSuppliers, icon: Users, color: 'from-pink-500 to-pink-600' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Toaster/>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
        {statCards.map((stat, index) => (
          <div key={index} className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
            <div className={`bg-gradient-to-r ${stat.color} p-4`}>
              <stat.icon className="text-white w-8 h-8" />
            </div>
            <div className="p-4">
              <p className="text-gray-600 text-sm">{stat.title}</p>
              <p className="text-2xl font-bold text-gray-800 mt-1">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-purple-600 to-blue-500 px-6 py-4">
            <h3 className="text-white text-lg font-semibold">Recent Stock Entries</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Supplier</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {recentStockIn.map((item) => (
                  <tr key={item.StockInID} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.ItemName}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{item.QuantityIn}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{item.SupplierName || 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{item.StockInDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-green-600 to-teal-500 px-6 py-4">
            <h3 className="text-white text-lg font-semibold">Quick Actions</h3>
          </div>
          <div className="p-6 space-y-4">
            <div className="bg-blue-50 rounded-lg p-4">
              <h4 className="font-semibold text-blue-900 mb-2">Stock In</h4>
              <p className="text-sm text-blue-700 mb-3">Record new stock arrival to the warehouse</p>
              <a 
                href="/stockin" 
                className="inline-block bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200"
              >
                Go to Stock In
              </a>
            </div>
            <div className="bg-orange-50 rounded-lg p-4">
              <h4 className="font-semibold text-orange-900 mb-2">Stock Out</h4>
              <p className="text-sm text-orange-700 mb-3">Process stock issuance to departments</p>
              <a 
                href="/stockout" 
                className="inline-block bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200"
              >
                Go to Stock Out
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}