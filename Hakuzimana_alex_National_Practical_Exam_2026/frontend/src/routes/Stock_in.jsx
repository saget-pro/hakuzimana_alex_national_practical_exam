import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Edit2, Trash2, X, Search, Filter, Calendar, Package, Truck, User } from 'lucide-react';
import { Toaster, toast } from 'sonner';

export default function StockIn() {
  const [stockIn, setStockIn] = useState([]);
  const [filteredStock, setFilteredStock] = useState([]);
  const [formData, setFormData] = useState({
    ItemName: '',
    Description: '',
    QuantityIn: '',
    SupplierName: '',
    StockInDate: new Date().toISOString().split('T')[0]
  });
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  
  // Search and filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [searchField, setSearchField] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [uniqueSuppliers, setUniqueSuppliers] = useState([]);

  // Use useCallback to prevent unnecessary re-renders
  const fetchStockIn = useCallback(async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/stockin', { withCredentials: true });
      setStockIn(res.data);
      setFilteredStock(res.data);
      
      // Extract unique suppliers for filter
      const suppliers = [...new Set(res.data.map(item => item.SupplierName).filter(s => s))];
      setUniqueSuppliers(suppliers);
    } catch (error) {
      toast.error('Failed to fetch stock in data');
    }
  }, []);

  const fetchUser = useCallback(async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/auth/me', { withCredentials: true });
      setUser(res.data.user);
      console.log('Logged in user:', res.data.user);
    } catch (error) {
      console.error('Failed to fetch user');
    }
  }, []);

  useEffect(() => {
    fetchStockIn();
    fetchUser();
  }, [fetchStockIn, fetchUser]);

  useEffect(() => {
    filterStock();
  }, [searchTerm, searchField, dateFilter, supplierFilter, stockIn]);

  const filterStock = () => {
    let filtered = [...stockIn];
    
    // Date filter
    if (dateFilter) {
      filtered = filtered.filter(item => 
        item.StockInDate && item.StockInDate.split('T')[0] === dateFilter
      );
    }
    
    // Supplier filter
    if (supplierFilter) {
      filtered = filtered.filter(item => 
        item.SupplierName && item.SupplierName.toLowerCase().includes(supplierFilter.toLowerCase())
      );
    }
    
    // Search term filter
    if (searchTerm) {
      filtered = filtered.filter(item => {
        const term = searchTerm.toLowerCase();
        switch(searchField) {
          case 'item':
            return item.ItemName && item.ItemName.toLowerCase().includes(term);
          case 'supplier':
            return item.SupplierName && item.SupplierName.toLowerCase().includes(term);
          case 'description':
            return item.Description && item.Description.toLowerCase().includes(term);
          case 'id':
            return item.StockInID && item.StockInID.toString().includes(term);
          default:
            return (
              (item.ItemName && item.ItemName.toLowerCase().includes(term)) ||
              (item.SupplierName && item.SupplierName.toLowerCase().includes(term)) ||
              (item.Description && item.Description.toLowerCase().includes(term)) ||
              (item.StockInID && item.StockInID.toString().includes(term))
            );
        }
      });
    }
    
    setFilteredStock(filtered);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSearchField('all');
    setDateFilter('');
    setSupplierFilter('');
    setShowFilters(false);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const formatDate = (dateString) => {
    if (!dateString) return new Date().toISOString().split('T')[0];
    if (dateString.match(/^\d{4}-\d{2}-\d{2}$/)) return dateString;
    return new Date(dateString).toISOString().split('T')[0];
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Prevent duplicate submissions while loading
    if (loading) return;
    
    if (!formData.ItemName || !formData.QuantityIn) {
      toast.error('Item name and quantity are required');
      return;
    }

    const submitData = {
      ...formData,
      StockInDate: formatDate(formData.StockInDate),
      QuantityIn: parseInt(formData.QuantityIn)
    };

    setLoading(true);
    
    // Dismiss any existing toasts to prevent duplicates
    toast.dismiss();
    
    try {
      if (editingId) {
        const response = await axios.put(
          `http://localhost:5000/api/stockin/${editingId}`, 
          submitData, 
          { withCredentials: true }
        );
        toast.success(response.data.message || 'Stock updated successfully');
        setEditingId(null);
        setFormData({
          ItemName: '',
          Description: '',
          QuantityIn: '',
          SupplierName: '',
          StockInDate: new Date().toISOString().split('T')[0]
        });
      } else {
        const response = await axios.post('http://localhost:5000/api/stockin', submitData, { withCredentials: true });
        toast.success(response.data.message || 'Stock added successfully');
        setFormData({
          ItemName: '',
          Description: '',
          QuantityIn: '',
          SupplierName: '',
          StockInDate: new Date().toISOString().split('T')[0]
        });
      }
      await fetchStockIn();
    } catch (error) {
      console.error('Operation error:', error);
      toast.dismiss(); // Dismiss any existing toasts before showing error
      if (error.response) {
        toast.error(error.response.data?.message || 'Operation failed');
        if (error.response.status === 403) {
          toast.error('Admin access required for this operation');
        }
      } else {
        toast.error('Network error. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (item) => {
    if (!user || user.role !== 'admin') {
      toast.error('Only admin can edit stock records');
      return;
    }
    
    setFormData({
      ItemName: item.ItemName,
      Description: item.Description || '',
      QuantityIn: item.QuantityIn,
      SupplierName: item.SupplierName || '',
      StockInDate: formatDate(item.StockInDate)
    });
    setEditingId(item.StockInID);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!user || user.role !== 'admin') {
      toast.error('Only admin can delete stock records');
      return;
    }
    
    if (window.confirm('Are you sure you want to delete this record? This action cannot be undone.')) {
      // Dismiss any existing toasts
      toast.dismiss();
      
      try {
        await axios.delete(`http://localhost:5000/api/stockin/${id}`, { withCredentials: true });
        toast.success('Stock deleted successfully');
        await fetchStockIn();
      } catch (error) {
        console.error('Delete error:', error);
        toast.error(error.response?.data?.message || 'Delete failed');
      }
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFormData({
      ItemName: '',
      Description: '',
      QuantityIn: '',
      SupplierName: '',
      StockInDate: new Date().toISOString().split('T')[0]
    });
  };

  const isAdmin = user?.role === 'admin';

  // Calculate summary statistics
  const totalRecords = filteredStock.length;
  const totalQuantity = filteredStock.reduce((sum, item) => sum + (item.QuantityIn || 0), 0);
  const uniqueSuppliersCount = [...new Set(filteredStock.map(item => item.SupplierName).filter(s => s))].length;

  return (
    <div className="space-y-6">
      {/* Configure Toaster with better settings to prevent duplicates */}
      <Toaster 
        position="top-right"
        richColors
        closeButton
        duration={3000}
        offset="20px"
        toastOptions={{
          style: {
            background: 'white',
            border: '1px solid #e5e7eb',
          },
        }}
      />
      
      {/* Rest of your component remains the same */}
      {/* User Info Banner */}
      {user && (
        <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl shadow-lg p-4 border border-purple-100">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 flex items-center justify-center text-white font-bold">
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
                <span>🔒</span>
                <span>Read-only mode for edits/deletes</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add/Edit Form */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent mb-4">
          {editingId ? '✏️ Edit Stock In' : '➕ Add New Stock'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Item Name *</label>
              <input
                type="text"
                name="ItemName"
                value={formData.ItemName}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                placeholder="Enter item name"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quantity *</label>
              <input
                type="number"
                name="QuantityIn"
                value={formData.QuantityIn}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                placeholder="Enter quantity"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Supplier Name</label>
              <input
                type="text"
                name="SupplierName"
                value={formData.SupplierName}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                placeholder="Enter supplier name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Stock In Date</label>
              <input
                type="date"
                name="StockInDate"
                value={formData.StockInDate}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                name="Description"
                value={formData.Description}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                rows="3"
                placeholder="Enter description (optional)"
              />
            </div>
          </div>
          <div className="flex gap-3">
            <button 
              type="submit" 
              disabled={loading} 
              className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-2 rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200 font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Processing...
                </span>
              ) : (
                editingId ? 'Update Stock' : 'Add Stock'
              )}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-all duration-200 font-semibold flex items-center gap-2"
              >
                <X size={18} />
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Search and Filters Section */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-4">
          <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <Package className="text-purple-600" />
            Stock In History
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
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
          <select
            value={searchField}
            onChange={(e) => setSearchField(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="all">All Fields</option>
            <option value="item">Item Name</option>
            <option value="supplier">Supplier</option>
            <option value="description">Description</option>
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
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                <Truck size={16} />
                Filter by Supplier
              </label>
              <select
                value={supplierFilter}
                onChange={(e) => setSupplierFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="">All Suppliers</option>
                {uniqueSuppliers.map((supplier, index) => (
                  <option key={index} value={supplier}>{supplier}</option>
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
          <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-3 text-center">
            <p className="text-sm text-gray-600">Total Records</p>
            <p className="text-2xl font-bold text-blue-600">{totalRecords}</p>
          </div>
          <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-lg p-3 text-center">
            <p className="text-sm text-gray-600">Total Quantity</p>
            <p className="text-2xl font-bold text-green-600">{totalQuantity}</p>
          </div>
          <div className="bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg p-3 text-center">
            <p className="text-sm text-gray-600">Unique Suppliers</p>
            <p className="text-2xl font-bold text-purple-600">{uniqueSuppliersCount}</p>
          </div>
        </div>
      </div>

      {/* Stock In Table */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-purple-600 to-blue-500">
          <h3 className="text-white text-lg font-semibold flex items-center gap-2">
            <Package size={20} />
            Stock In Records
            {filteredStock.length !== stockIn.length && (
              <span className="text-sm bg-white/20 px-2 py-1 rounded">
                Showing {filteredStock.length} of {stockIn.length}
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
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Supplier</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredStock.map((item) => (
                <tr key={item.StockInID} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.StockInID}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.ItemName}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className="px-2 py-1 bg-green-100 text-green-700 rounded-lg text-xs font-semibold">
                      +{item.QuantityIn}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{item.SupplierName || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {item.StockInDate ? item.StockInDate.split('T')[0] : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(item)}
                        className={`p-1 rounded transition-colors duration-200 ${
                          isAdmin 
                            ? 'text-blue-600 hover:text-blue-800 hover:bg-blue-50' 
                            : 'text-gray-400 cursor-not-allowed'
                        }`}
                        disabled={!isAdmin}
                        title={!isAdmin ? 'Only admin can edit' : 'Edit record'}
                      >
                        <Edit2 className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.StockInID)}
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
                    </div>
                  </td>
                </tr>
              ))}
              {filteredStock.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <Package className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-500 font-medium">No stock in records found</p>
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