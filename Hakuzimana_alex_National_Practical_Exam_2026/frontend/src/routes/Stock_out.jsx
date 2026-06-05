import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Trash2, Search, Filter, Calendar, Box, Package, AlertCircle } from 'lucide-react';
// import toast from 'react-hot-toast';
import{Toaster,toast} from 'sonner'

export default function StockOut() {
  const [stockOut, setStockOut] = useState([]);
  const [filteredStockOut, setFilteredStockOut] = useState([]);
  const [stockInItems, setStockInItems] = useState([]);
  const [formData, setFormData] = useState({
    StockInID: '',
    QuantityOut: '',
    StockOutDate: new Date().toISOString().split('T')[0]
  });
  const [selectedItem, setSelectedItem] = useState(null);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  
  // Search and filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [searchField, setSearchField] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [itemFilter, setItemFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [uniqueItems, setUniqueItems] = useState([]);

  useEffect(() => {
    fetchStockOut();
    fetchStockInItems();
    fetchUser();
  }, []);

  useEffect(() => {
    filterStockOut();
  }, [searchTerm, searchField, dateFilter, itemFilter, stockOut]);

  const fetchUser = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/auth/me', { withCredentials: true });
      setUser(res.data.user);
      console.log('Logged in user:', res.data.user);
    } catch (error) {
      console.error('Failed to fetch user');
    }
  };

  const fetchStockOut = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/stockout', { withCredentials: true });
      setStockOut(res.data);
      setFilteredStockOut(res.data);
      
      // Extract unique items for filter
      const items = [...new Set(res.data.map(item => item.ItemName).filter(i => i))];
      setUniqueItems(items);
    } catch (error) {
      toast.error('Failed to fetch stock out data');
    }
  };

  const fetchStockInItems = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/stockin', { withCredentials: true });
      const itemsWithStock = res.data.filter(item => item.QuantityIn > 0);
      setStockInItems(itemsWithStock);
    } catch (error) {
      toast.error('Failed to fetch stock items');
    }
  };

  const filterStockOut = () => {
    let filtered = [...stockOut];
    
    // Date filter
    if (dateFilter) {
      filtered = filtered.filter(item => 
        item.StockOutDate && item.StockOutDate.split('T')[0] === dateFilter
      );
    }
    
    // Item filter
    if (itemFilter) {
      filtered = filtered.filter(item => 
        item.ItemName && item.ItemName.toLowerCase().includes(itemFilter.toLowerCase())
      );
    }
    
    // Search term filter
    if (searchTerm) {
      filtered = filtered.filter(item => {
        const term = searchTerm.toLowerCase();
        switch(searchField) {
          case 'item':
            return item.ItemName && item.ItemName.toLowerCase().includes(term);
          case 'id':
            return item.StockOutID && item.StockOutID.toString().includes(term);
          default:
            return (
              (item.ItemName && item.ItemName.toLowerCase().includes(term)) ||
              (item.StockOutID && item.StockOutID.toString().includes(term))
            );
        }
      });
    }
    
    setFilteredStockOut(filtered);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSearchField('all');
    setDateFilter('');
    setItemFilter('');
    setShowFilters(false);
  };

  const handleStockInChange = (e) => {
    const id = parseInt(e.target.value);
    const item = stockInItems.find(i => i.StockInID === id);
    setSelectedItem(item);
    setFormData({ ...formData, StockInID: id, QuantityOut: '' });
  };

  const handleChange = (e) => {
    const value = e.target.value;
    setFormData({ ...formData, [e.target.name]: value });
    
    if (e.target.name === 'QuantityOut' && selectedItem && parseInt(value) > selectedItem.QuantityIn) {
      toast.error(`Maximum available stock is ${selectedItem.QuantityIn}`);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.StockInID || !formData.QuantityOut) {
      toast.error('Please select item and enter quantity');
      return;
    }

    if (parseInt(formData.QuantityOut) <= 0) {
      toast.error('Quantity must be greater than 0');
      return;
    }

    if (selectedItem && parseInt(formData.QuantityOut) > selectedItem.QuantityIn) {
      toast.error(`Only ${selectedItem.QuantityIn} units available`);
      return;
    }

    setLoading(true);
    try {
      await axios.post('http://localhost:5000/api/stockout', formData, { withCredentials: true });
      toast.success('Stock out recorded successfully');
      setFormData({
        StockInID: '',
        QuantityOut: '',
        StockOutDate: new Date().toISOString().split('T')[0]
      });
      setSelectedItem(null);
      fetchStockOut();
      fetchStockInItems();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!user || user.role !== 'admin') {
      toast.error('Admin access required');
      return;
    }
    
    if (window.confirm('Are you sure you want to delete this stock out record?')) {
      try {
        await axios.delete(`http://localhost:5000/api/stockout/${id}`, { withCredentials: true });
        toast.success('Stock out record deleted');
        fetchStockOut();
        fetchStockInItems();
      } catch (error) {
        toast.error(error.response?.data?.message || 'Delete failed');
      }
    }
  };

  const isAdmin = user?.role === 'admin';

  // Calculate summary statistics
  const totalRecords = filteredStockOut.length;
  const totalQuantityOut = filteredStockOut.reduce((sum, item) => sum + (item.QuantityOut || 0), 0);
  const totalValue = filteredStockOut.reduce((sum, item) => sum + ((item.QuantityOut || 0) * (item.StockOutUnitPrice || 0)), 0);

  return (
    <div className="space-y-6">
      {/* User Info Banner */}
      {user && (
        <div className="bg-gradient-to-r from-orange-50 to-red-50 rounded-xl shadow-lg p-4 border border-orange-100">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-r from-orange-600 to-red-600 flex items-center justify-center text-white font-bold">
                {user.fullName?.charAt(0).toUpperCase()}
              </div>
              <div>
                <span className="text-sm text-gray-600">Logged in as:</span>
                <span className="font-semibold text-gray-800 ml-2">{user.fullName}</span>
                <span className={`ml-2 px-2 py-1 text-xs font-semibold rounded-full ${user.role === 'admin' ? 'bg-purple-100 text-purple-800' : 'bg-green-100 text-green-800'}`}>
                  {user.role}
                </span>
              </div>
            </div>
            {!isAdmin && (
              <div className="bg-yellow-50 text-yellow-800 px-3 py-1 rounded-lg text-sm flex items-center gap-2">
                <AlertCircle size={16} />
                <span>Read-only mode for deletions</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Process Stock Out Form */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent mb-4">
          Process Stock Out
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Select Item *</label>
              <select
                value={formData.StockInID}
                onChange={handleStockInChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200"
                required
              >
                <option value="">Select an item</option>
                {stockInItems.map((item) => (
                  <option key={item.StockInID} value={item.StockInID}>
                    {item.ItemName} - Available: {item.QuantityIn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quantity Out *</label>
              <input
                type="number"
                name="QuantityOut"
                value={formData.QuantityOut}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200"
                required
              />
              {selectedItem && (
                <p className="text-xs text-gray-500 mt-1">Available: {selectedItem.QuantityIn} units</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Stock Out Date</label>
              <input
                type="date"
                name="StockOutDate"
                value={formData.StockOutDate}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200"
              />
            </div>
          </div>
          <button 
            type="submit" 
            disabled={loading} 
            className="bg-gradient-to-r from-orange-600 to-red-600 text-white px-6 py-2 rounded-lg hover:from-orange-700 hover:to-red-700 transition-all duration-200 font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Processing...' : 'Process Stock Out'}
          </button>
        </form>
      </div>

      {/* Search and Filters Section */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-4">
          <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <Box className="text-orange-600" />
            Stock Out History
            <span className="text-sm font-normal text-gray-500 ml-2">({totalRecords} records)</span>
          </h3>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-all duration-200"
          >
            <Filter size={18} />
            {showFilters ? 'Hide Filters' : 'Show Filters'}
          </button>
        </div>

        {/* Search Bar */}
        <div className="flex flex-col sm:flex-row gap-4 mb-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <select
            value={searchField}
            onChange={(e) => setSearchField(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            <option value="all">All Fields</option>
            <option value="item">Item Name</option>
            <option value="id">ID</option>
          </select>
        </div>

        {/* Advanced Filters */}
        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-gray-200 animate-slideDown">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                <Calendar size={16} />
                Filter by Date
              </label>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                <Package size={16} />
                Filter by Item
              </label>
              <select
                value={itemFilter}
                onChange={(e) => setItemFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">All Items</option>
                {uniqueItems.map((item, index) => (
                  <option key={index} value={item}>{item}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <button
                onClick={clearFilters}
                className="w-full px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all duration-200 font-semibold"
              >
                Clear All Filters
              </button>
            </div>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-4 border-t border-gray-200">
          <div className="bg-gradient-to-r from-orange-50 to-orange-100 rounded-lg p-3 text-center">
            <p className="text-sm text-gray-600">Total Transactions</p>
            <p className="text-2xl font-bold text-orange-600">{totalRecords}</p>
          </div>
          <div className="bg-gradient-to-r from-red-50 to-red-100 rounded-lg p-3 text-center">
            <p className="text-sm text-gray-600">Total Quantity Out</p>
            <p className="text-2xl font-bold text-red-600">{totalQuantityOut}</p>
          </div>
          <div className="bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg p-3 text-center">
            <p className="text-sm text-gray-600">Total Value</p>
            <p className="text-2xl font-bold text-purple-600">${totalValue.toFixed(2)}</p>
          </div>
        </div>
      </div>

      {/* Stock Out Table */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-orange-600 to-red-500">
          <h3 className="text-white text-lg font-semibold flex items-center gap-2">
            <Box size={20} />
            Stock Out Records
            {filteredStockOut.length !== stockOut.length && (
              <span className="text-sm bg-white/20 px-2 py-1 rounded">
                Showing {filteredStockOut.length} of {stockOut.length}
              </span>
            )}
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
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredStockOut.map((item) => (
                <tr key={item.StockOutID} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.StockOutID}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.ItemName}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className="px-2 py-1 bg-red-100 text-red-700 rounded-lg text-xs font-semibold">
                      -{item.QuantityOut}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{item.TotalQuantityOut}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {item.StockOutDate ? item.StockOutDate.split('T')[0] : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <button
                      onClick={() => handleDelete(item.StockOutID)}
                      className={`p-1 rounded transition-colors duration-200 ${
                        isAdmin 
                          ? 'text-red-600 hover:text-red-800 hover:bg-red-50' 
                          : 'text-gray-400 cursor-not-allowed'
                      }`}
                      disabled={!isAdmin}
                      title={!isAdmin ? 'Only admin can delete' : 'Delete record'}
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredStockOut.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <Box className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-500 font-medium">No stock out records found</p>
                    <p className="text-sm text-gray-400 mt-1">Try adjusting your search or filters</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <style jsx>{`
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-slideDown {
          animation: slideDown 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}