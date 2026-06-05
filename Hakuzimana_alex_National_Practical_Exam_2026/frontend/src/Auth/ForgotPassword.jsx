import React, { useState } from 'react'
import axios from 'axios'
import { Toaster, toast } from "sonner"
import { Link } from 'react-router-dom'
import { Package, Mail } from 'lucide-react'

function ForgotPassword() {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [resetLink, setResetLink] = useState("")

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (!email) {
        return toast.error("Email is required")
      }
      setLoading(true)
      const res = await axios.post("http://localhost:5000/api/auth/forgot-password", { email })
      toast.success(res.data.message)
      setResetLink(res.data.resetLink)
      setEmail("")
    } catch (error) {
      toast.error(error.response?.data?.error || "Error occurred")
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
          <h2 className="mt-4 text-2xl font-bold text-gray-800">Forgot Password</h2>
          <p className="mt-2 text-gray-600">Enter your email to reset password</p>
        </div>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
            {loading ? "Sending..." : "Send Reset Link"}
          </button>
          {resetLink && (
            <div className="mt-4 p-3 bg-green-50 rounded-lg">
              <p className="text-green-700 text-sm font-semibold">Reset Link Generated:</p>
              <a href={resetLink} className="text-purple-600 text-sm break-all hover:underline">
                {resetLink}
              </a>
            </div>
          )}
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

export default ForgotPassword