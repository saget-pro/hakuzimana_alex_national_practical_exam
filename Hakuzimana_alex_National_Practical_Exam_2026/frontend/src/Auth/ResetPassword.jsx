import React, { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import axios from 'axios'
import { Toaster, toast } from "sonner"
import { Package, Lock } from 'lucide-react'

function ResetPassword() {
  const { token } = useParams()
  const navigate = useNavigate()
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [loading, setLoading] = useState(false)

  const handleReset = async (e) => {
    e.preventDefault()
    try {
      if (!password) {
        return toast.error("Password required")
      }
      if (password.length < 6) {
        return toast.error("Password must be at least 6 characters")
      }
      if (password !== confirmPassword) {
        return toast.error("Passwords do not match")
      }
      setLoading(true)
      const res = await axios.post(`http://localhost:5000/api/auth/reset-password/${token}`, { password })
      toast.success(res.data.message)
      setTimeout(() => {
        navigate("/login")
      }, 1500)
    } catch (error) {
      toast.error(error.response?.data?.error || "Invalid or expired token")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-600 to-blue-500">
      <Toaster richColors position="top-right" />
      <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl p-8">
        <div className="text-center">
          <div className="flex justify-center">
            <Package className="w-12 h-12 text-purple-600" />
          </div>
          <h2 className="mt-4 text-2xl font-bold text-gray-800">Reset Password</h2>
          <p className="mt-2 text-gray-600">Create a new password</p>
        </div>
        <form onSubmit={handleReset} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">New Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="password"
                placeholder="Enter new password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Confirm Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-2 rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all duration-200 disabled:opacity-50"
          >
            {loading ? "Resetting..." : "Reset Password"}
          </button>
          <div className="text-center">
            <Link to="/login" className="text-sm text-purple-600 hover:text-purple-500">
              Back to Login
            </Link>
          </div>
        </form>
      </div>
    </div>
  )
}

export default ResetPassword