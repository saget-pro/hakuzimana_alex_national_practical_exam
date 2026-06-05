import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Calendar, 
  Download, 
  Printer, 
  TrendingUp, 
  TrendingDown, 
  Package, 
  Truck, 
  Box, 
  Users,
  FileText,
  BarChart3,
  LineChart,
  Search,
  Filter,
  X
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function Report() {
  const [reportType, setReportType] = useState('daily');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  

  const [dailyDate, setDailyDate] = useState(new Date().toISOString().split('T')[0]);
  
  
  const [weekStartDate, setWeekStartDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 7);
    return date.toISOString().split('T')[0];
  });
  const [weekEndDate, setWeekEndDate] = useState(new Date().toISOString().split('T')[0]);
  
  
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  
  
  const [customStartDate, setCustomStartDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 30);
    return date.toISOString().split('T')[0];
  });
  const [customEndDate, setCustomEndDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    fetchUser();
  }, []);

  const fetchUser = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/auth/me', { withCredentials: true });
      setUser(res.data.user);
    } catch (error) {
      console.error('Failed to fetch user');
    }
  };

  const fetchReport = async () => {
    setLoading(true);
    try {
      let url = '';
      
      switch (reportType) {
        case 'daily':
          url = `http://localhost:5000/api/reports/daily?date=${dailyDate}`;
          break;
        case 'weekly':
          url = `http://localhost:5000/api/reports/weekly?startDate=${weekStartDate}&endDate=${weekEndDate}`;
          break;
        case 'monthly':
          url = `http://localhost:5000/api/reports/monthly?month=${month}&year=${year}`;
          break;
        case 'custom':
          url = `http://localhost:5000/api/reports/custom?startDate=${customStartDate}&endDate=${customEndDate}`;
          break;
        default:
          url = `http://localhost:5000/api/reports/daily?date=${dailyDate}`;
      }
      
      const res = await axios.get(url, { withCredentials: true });
      setReportData(res.data);
      toast.success('Report loaded successfully');
    } catch (error) {
      console.error('Report error:', error);
      toast.error(error.response?.data?.error || 'Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExport = () => {
    if (!reportData) return;
    
    const exportData = {
      reportType: reportType,
      generatedAt: new Date().toISOString(),
      generatedBy: user?.fullName,
      data: reportData
    };
    
    const dataStr = JSON.stringify(exportData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = `${reportType}_report_${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    
    toast.success('Report exported successfully');
  };

  const renderReportControls = () => {
    switch (reportType) {
      case 'daily':
        return (
          <div className="flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">Select Date</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="date"
                  value={dailyDate}
                  onChange={(e) => setDailyDate(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>
            <button
              onClick={fetchReport}
              className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-2 rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200 font-semibold shadow-lg"
            >
              Generate Report
            </button>
          </div>
        );
        
      case 'weekly':
        return (
          <div className="flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
              <input
                type="date"
                value={weekStartDate}
                onChange={(e) => setWeekStartDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
              <input
                type="date"
                value={weekEndDate}
                onChange={(e) => setWeekEndDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <button
              onClick={fetchReport}
              className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-2 rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200 font-semibold shadow-lg"
            >
              Generate Report
            </button>
          </div>
        );
        
      case 'monthly':
        return (
          <div className="flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">Month</label>
              <select
                value={month}
                onChange={(e) => setMonth(parseInt(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value={1}>January</option>
                <option value={2}>February</option>
                <option value={3}>March</option>
                <option value={4}>April</option>
                <option value={5}>May</option>
                <option value={6}>June</option>
                <option value={7}>July</option>
                <option value={8}>August</option>
                <option value={9}>September</option>
                <option value={10}>October</option>
                <option value={11}>November</option>
                <option value={12}>December</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">Year</label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(parseInt(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <button
              onClick={fetchReport}
              className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-2 rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200 font-semibold shadow-lg"
            >
              Generate Report
            </button>
          </div>
        );
        
      case 'custom':
        return (
          <div className="flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <button
              onClick={fetchReport}
              className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-2 rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200 font-semibold shadow-lg"
            >
              Generate Report
            </button>
          </div>
        );
        
      default:
        return null;
    }
  };

  const renderReportContent = () => {
    if (!reportData) return null;
    
    switch (reportType) {
      case 'daily':
        return renderDailyReport();
      case 'weekly':
        return renderWeeklyReport();
      case 'monthly':
        return renderMonthlyReport();
      case 'custom':
        return renderCustomReport();
      default:
        return null;
    }
  };

  const renderDailyReport = () => {
    const data = reportData;
    
    return (
      <>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-green-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Stock In (Quantity)</p>
                <p className="text-2xl font-bold text-green-600">{data.summary.totalStockIn}</p>
                <p className="text-xs text-gray-500 mt-1">{data.summary.totalStockInTransactions} transactions</p>
              </div>
              <Truck className="text-green-500 w-8 h-8" />
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-red-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Stock Out (Quantity)</p>
                <p className="text-2xl font-bold text-red-600">{data.summary.totalStockOut}</p>
                <p className="text-xs text-gray-500 mt-1">{data.summary.totalStockOutTransactions} transactions</p>
              </div>
              <Box className="text-red-500 w-8 h-8" />
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-blue-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Net Change</p>
                <p className={`text-2xl font-bold ${data.summary.netChange >= 0 ? 'text-blue-600' : 'text-orange-600'}`}>
                  {data.summary.netChange >= 0 ? '+' : ''}{data.summary.netChange}
                </p>
              </div>
              {data.summary.netChange >= 0 ? <TrendingUp className="text-blue-500 w-8 h-8" /> : <TrendingDown className="text-orange-500 w-8 h-8" />}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-purple-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Report Date</p>
                <p className="text-xl font-bold text-purple-600">{data.date}</p>
              </div>
              <Package className="text-purple-500 w-8 h-8" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-green-600 to-teal-500">
            <h3 className="text-white text-lg font-semibold flex items-center gap-2">
              <Truck size={20} />
              Stock In Transactions - {data.date}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Supplier</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {data.stockIn && data.stockIn.length > 0 ? (
                  data.stockIn.map((item) => (
                    <tr key={item.StockInID} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.StockInID}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.ItemName}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className="px-2 py-1 bg-green-100 text-green-700 rounded-lg text-xs font-semibold">+{item.QuantityIn}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{item.SupplierName || '-'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="px-6 py-8 text-center text-gray-500">No stock in transactions for this date</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-orange-600 to-red-500">
            <h3 className="text-white text-lg font-semibold flex items-center gap-2">
              <Box size={20} />
              Stock Out Transactions - {data.date}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity Out</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Out</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {data.stockOut && data.stockOut.length > 0 ? (
                  data.stockOut.map((item) => (
                    <tr key={item.StockOutID} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.StockOutID}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.ItemName}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className="px-2 py-1 bg-red-100 text-red-700 rounded-lg text-xs font-semibold">-{item.QuantityOut}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{item.TotalQuantityOut}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="px-6 py-8 text-center text-gray-500">No stock out transactions for this date</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  };

  const renderWeeklyReport = () => {
    const data = reportData;
    
    return (
      <>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-green-500">
            <p className="text-sm text-gray-500">Total Stock In</p>
            <p className="text-2xl font-bold text-green-600">{data.summary.totalStockIn}</p>
            <p className="text-xs text-gray-500">{data.summary.totalStockInTransactions} transactions</p>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-red-500">
            <p className="text-sm text-gray-500">Total Stock Out</p>
            <p className="text-2xl font-bold text-red-600">{data.summary.totalStockOut}</p>
            <p className="text-xs text-gray-500">{data.summary.totalStockOutTransactions} transactions</p>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-blue-500">
            <p className="text-sm text-gray-500">Net Change</p>
            <p className={`text-2xl font-bold ${data.summary.netChange >= 0 ? 'text-blue-600' : 'text-orange-600'}`}>
              {data.summary.netChange >= 0 ? '+' : ''}{data.summary.netChange}
            </p>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-purple-500">
            <p className="text-sm text-gray-500">Date Range</p>
            <p className="text-sm font-bold text-purple-600">{data.startDate} to {data.endDate}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-blue-600 to-purple-600">
            <h3 className="text-white text-lg font-semibold">Daily Summary</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock In</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock Out</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Net Change</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {data.dailyData && data.dailyData.map((day) => (
                  <tr key={day.date} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{day.date}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">+{day.stockIn.quantity}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">-{day.stockOut.quantity}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className={day.netChange >= 0 ? 'text-blue-600' : 'text-orange-600'}>
                        {day.netChange >= 0 ? '+' : ''}{day.netChange}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  };

  const renderMonthlyReport = () => {
    const data = reportData;
    
    return (
      <>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-green-500">
            <p className="text-sm text-gray-500">Total Stock In</p>
            <p className="text-2xl font-bold text-green-600">{data.summary.totalStockIn}</p>
            <p className="text-xs text-gray-500">Avg Daily: {data.averageDailyIn}</p>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-red-500">
            <p className="text-sm text-gray-500">Total Stock Out</p>
            <p className="text-2xl font-bold text-red-600">{data.summary.totalStockOut}</p>
            <p className="text-xs text-gray-500">Avg Daily: {data.averageDailyOut}</p>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-blue-500">
            <p className="text-sm text-gray-500">Net Change</p>
            <p className={`text-2xl font-bold ${data.summary.netChange >= 0 ? 'text-blue-600' : 'text-orange-600'}`}>
              {data.summary.netChange >= 0 ? '+' : ''}{data.summary.netChange}
            </p>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-purple-500">
            <p className="text-sm text-gray-500">Unique Suppliers</p>
            <p className="text-2xl font-bold text-purple-600">{data.summary.totalSuppliers}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-purple-600 to-pink-600">
            <h3 className="text-white text-lg font-semibold">Top 10 Items This Month</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rank</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total In</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {data.topItems && data.topItems.map((item, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-500">#{index + 1}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.ItemName}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">+{item.totalIn}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  };

  const renderCustomReport = () => {
    const data = reportData;
    
    return (
      <>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-green-500">
            <p className="text-sm text-gray-500">Total Stock In</p>
            <p className="text-2xl font-bold text-green-600">{data.summary.totalStockIn}</p>
            <p className="text-xs text-gray-500">{data.summary.totalStockInTransactions} transactions</p>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-red-500">
            <p className="text-sm text-gray-500">Total Stock Out</p>
            <p className="text-2xl font-bold text-red-600">{data.summary.totalStockOut}</p>
            <p className="text-xs text-gray-500">{data.summary.totalStockOutTransactions} transactions</p>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-blue-500">
            <p className="text-sm text-gray-500">Unique Items</p>
            <p className="text-2xl font-bold text-blue-600">{data.summary.uniqueItems}</p>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-purple-500">
            <p className="text-sm text-gray-500">Unique Suppliers</p>
            <p className="text-2xl font-bold text-purple-600">{data.summary.totalSuppliers}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-lg overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-green-600 to-teal-500">
              <h3 className="text-white text-lg font-semibold flex items-center gap-2">
                <Truck size={20} />
                Stock In Transactions
              </h3>
            </div>
            <div className="overflow-x-auto max-h-96">
              <table className="w-full">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Supplier</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {data.stockIn && data.stockIn.slice(0, 50).map((item) => (
                    <tr key={item.StockInID} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.ItemName}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">+{item.QuantityIn}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{item.SupplierName || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{item.StockInDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-orange-600 to-red-500">
              <h3 className="text-white text-lg font-semibold flex items-center gap-2">
                <Box size={20} />
                Stock Out Transactions
              </h3>
            </div>
            <div className="overflow-x-auto max-h-96">
              <table className="w-full">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {data.stockOut && data.stockOut.slice(0, 50).map((item) => (
                    <tr key={item.StockOutID} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.ItemName}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">-{item.QuantityOut}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{item.StockOutDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 font-semibold">Loading report...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-purple-600 to-blue-500 rounded-2xl shadow-xl p-6 text-white">
        <h1 className="text-3xl font-bold">Stock Reports</h1>
        <p className="mt-2 opacity-90">Generate and analyze stock movement reports</p>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-6 print:hidden">
        <div className="flex flex-wrap gap-4 mb-6">
          <button
            onClick={() => setReportType('daily')}
            className={`px-6 py-2 rounded-lg font-semibold transition-all duration-200 flex items-center gap-2 ${
              reportType === 'daily' 
                ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Calendar size={18} />
            Daily Report
          </button>
          <button
            onClick={() => setReportType('weekly')}
            className={`px-6 py-2 rounded-lg font-semibold transition-all duration-200 flex items-center gap-2 ${
              reportType === 'weekly' 
                ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <BarChart3 size={18} />
            Weekly Report
          </button>
          <button
            onClick={() => setReportType('monthly')}
            className={`px-6 py-2 rounded-lg font-semibold transition-all duration-200 flex items-center gap-2 ${
              reportType === 'monthly' 
                ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <LineChart size={18} />
            Monthly Report
          </button>
          <button
            onClick={() => setReportType('custom')}
            className={`px-6 py-2 rounded-lg font-semibold transition-all duration-200 flex items-center gap-2 ${
              reportType === 'custom' 
                ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <FileText size={18} />
            Custom Range
          </button>
        </div>

        {renderReportControls()}

        {reportData && (
          <div className="flex gap-3 mt-6 pt-6 border-t border-gray-200">
            <button
              onClick={handlePrint}
              className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-all duration-200 font-semibold flex items-center gap-2"
            >
              <Printer size={18} />
              Print Report
            </button>
           
          </div>
        )}
      </div>

      {renderReportContent()}

      {reportData && (
        <div className="bg-gray-50 rounded-xl p-4 text-center text-gray-500 text-sm print:block hidden">
          <p>Generated on: {new Date().toLocaleString()}</p>
          <p>Generated by: {user?.fullName || 'System'} ({user?.role || 'User'})</p>
          <p>Stock Management System - {reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report</p>
        </div>
      )}

      {!reportData && !loading && (
        <div className="bg-white rounded-xl shadow-lg p-12 text-center">
          <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">No Report Generated</h3>
          <p className="text-gray-500">Select a report type and click generate to view stock movements</p>
        </div>
      )}
    </div>
  );
}