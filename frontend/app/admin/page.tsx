"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { 
  Loader2, 
  Plus, 
  Pencil, 
  Trash2, 
  CheckCircle2, 
  Users, 
  Briefcase, 
  Search, 
  Filter, 
  Phone, 
  MessageCircle, 
  Calendar, 
  Clock, 
  Building2, 
  Sparkles,
  ShieldCheck,
  RefreshCw,
  LogOut,
  Send,
  Download,
  Eye,
  FileText,
  Printer,
  Mail,
  MapPin,
  KeyRound,
  Inbox,
  UserCheck,
  TrendingUp,
  DollarSign,
  XCircle,
  Copy,
  Check
} from "lucide-react"

const STATUS_OPTIONS = [
  "Payment Verification Pending",
  "Payment Rejected / UTR Mismatch",
  "Registered & Verified",
  "Screened & Matched",
  "Resume Shared with Company",
  "Shortlisted for Interview",
  "Interview Scheduled",
  "Selected / Offer Released"
]

const JOB_TYPES = ["Full-time", "Part-time", "Contract", "Internship"]
const DEPARTMENTS = ["Human Resources", "Recruitment", "Payroll", "Compliance", "Learning & Development"]
const LOCATIONS = ["Mumbai, Maharashtra", "Delhi NCR", "Bangalore, Karnataka", "Pune, Maharashtra", "Hyderabad, Telangana", "Lucknow, Uttar Pradesh", "Remote"]

export default function MasterAdminDashboard() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [password, setPassword] = useState("")
  const [loginError, setLoginError] = useState("")
  
  // Forgot / Reset Password state
  const [authMode, setAuthMode] = useState<"login" | "forgot" | "reset">("login")
  const [otp, setOtp] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [forgotMessage, setForgotMessage] = useState("")
  const [forgotError, setForgotError] = useState("")
  const [authLoading, setAuthLoading] = useState(false)

  // Active Admin Section
  const [activeTab, setActiveTab] = useState<"candidates" | "jobs" | "contacts">("candidates")

  // Candidates State
  const [candidates, setCandidates] = useState<any[]>([])
  const [candidatesLoading, setCandidatesLoading] = useState(false)
  const [candidateSearch, setCandidateSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("ALL")
  const [selectedCandidate, setSelectedCandidate] = useState<any | null>(null)
  
  // Modals
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false)
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false)
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)
  const [updateLoading, setUpdateLoading] = useState(false)
  const [statusSuccessMsg, setStatusSuccessMsg] = useState("")

  // Payment / UTR Verification Modal State
  const [paymentNote, setPaymentNote] = useState("")
  const [paymentActionLoading, setPaymentActionLoading] = useState<"verify" | "reject" | null>(null)
  const [paymentActionResult, setPaymentActionResult] = useState<{ type: "verify" | "reject"; message: string } | null>(null)
  const [copiedUtr, setCopiedUtr] = useState(false)

  // Candidate Status Edit Form
  const [editStatus, setEditStatus] = useState("")
  const [editNote, setEditNote] = useState("")
  const [editInterviewDate, setEditInterviewDate] = useState("")
  const [editInterviewTime, setEditInterviewTime] = useState("")
  const [editInterviewLocation, setEditInterviewLocation] = useState("")

  // Change Password Form
  const [currPass, setCurrPass] = useState("")
  const [newPass, setNewPass] = useState("")
  const [confirmPass, setConfirmPass] = useState("")
  const [passError, setPassError] = useState("")
  const [passSuccess, setPassSuccess] = useState("")
  const [passLoading, setPassLoading] = useState(false)

  // Contacts / Queries State
  const [contacts, setContacts] = useState<any[]>([])
  const [contactsLoading, setContactsLoading] = useState(false)
  const [contactSearch, setContactSearch] = useState("")

  // Jobs State
  const [jobs, setJobs] = useState<any[]>([])
  const [jobsLoading, setJobsLoading] = useState(false)
  const [jobView, setJobView] = useState<"list" | "form">("list")
  const [editingJobId, setEditingJobId] = useState<string | null>(null)
  const [jobSubmitting, setJobSubmitting] = useState(false)
  const [jobSubmitStatus, setJobSubmitStatus] = useState<"success" | "error" | null>(null)
  const [jobFormData, setJobFormData] = useState({
    title: "",
    company: "",
    location: "",
    type: "",
    department: "",
    experience: "",
    salary: "",
    description: "",
    requirements: "",
    responsibilities: "",
  })

  // Clear any legacy persistent admin session on mount so leaving /admin always requires password again
  useEffect(() => {
    try {
      localStorage.removeItem("acs_admin_session")
    } catch (e) {
      console.error(e)
    }
  }, [])

  // Load Data on Auth
  useEffect(() => {
    if (isAuthenticated) {
      fetchCandidates()
      fetchJobs()
      fetchContacts()
    }
  }, [isAuthenticated])

  // Fetch Candidates
  const fetchCandidates = async () => {
    setCandidatesLoading(true)
    try {
      const res = await fetch("/api/admin/candidates")
      const data = await res.json()
      if (res.ok && data.success) {
        setCandidates(data.candidates || [])
      }
    } catch (err) {
      console.error("Failed to fetch candidates:", err)
    } finally {
      setCandidatesLoading(false)
    }
  }

  // Fetch Jobs
  const fetchJobs = async () => {
    setJobsLoading(true)
    try {
      const res = await fetch("/api/jobs")
      const data = await res.json()
      setJobs(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error("Failed to fetch jobs:", err)
    } finally {
      setJobsLoading(false)
    }
  }

  // Fetch Contacts
  const fetchContacts = async () => {
    setContactsLoading(true)
    try {
      const res = await fetch("/api/admin/contacts")
      const data = await res.json()
      if (res.ok && data.success) {
        setContacts(data.contacts || [])
      }
    } catch (err) {
      console.error("Failed to fetch contacts:", err)
    } finally {
      setContactsLoading(false)
    }
  }

  // Admin Auth Handlers
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError("")
    setAuthLoading(true)
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setIsAuthenticated(true)
      } else {
        setLoginError(data.message || "Invalid password")
      }
    } catch (err) {
      setLoginError("Failed to connect to backend server")
    } finally {
      setAuthLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem("acs_admin_session")
    setIsAuthenticated(false)
    setPassword("")
  }

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setForgotError("")
    setForgotMessage("")
    setAuthLoading(true)
    try {
      const res = await fetch("/api/admin/forgot-password", { method: "POST" })
      const data = await res.json()
      if (res.ok && data.success) {
        setForgotMessage(data.message || "OTP has been sent to your email.")
        setAuthMode("reset")
      } else {
        setForgotError(data.message || "Failed to request OTP")
      }
    } catch (err) {
      setForgotError("Failed to connect to backend server")
    } finally {
      setAuthLoading(false)
    }
  }

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setForgotError("")
    setForgotMessage("")
    setAuthLoading(true)
    try {
      const res = await fetch("/api/admin/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otp, newPassword }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setForgotMessage("Password updated successfully! You can login now.")
        setAuthMode("login")
        setPassword("")
        setOtp("")
        setNewPassword("")
      } else {
        setForgotError(data.message || "Failed to reset password")
      }
    } catch (err) {
      setForgotError("Failed to connect to backend server")
    } finally {
      setAuthLoading(false)
    }
  }

  // Change Password in Admin
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPassError("")
    setPassSuccess("")

    if (newPass !== confirmPass) {
      setPassError("New password and confirm password do not match.")
      return
    }

    if (newPass.length < 6) {
      setPassError("New password must be at least 6 characters long.")
      return
    }

    setPassLoading(true)
    try {
      const res = await fetch("/api/admin/change-password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: currPass,
          newPassword: newPass,
        }),
      })

      const data = await res.json()
      if (res.ok && data.success) {
        setPassSuccess("Admin password changed successfully!")
        setCurrPass("")
        setNewPass("")
        setConfirmPass("")
        setTimeout(() => {
          setIsPasswordModalOpen(false)
          setPassSuccess("")
        }, 1500)
      } else {
        setPassError(data.message || "Failed to change password.")
      }
    } catch (err) {
      setPassError("Server error while changing password.")
    } finally {
      setPassLoading(false)
    }
  }

  // Open Update Candidate Modal
  const openUpdateModal = (cand: any) => {
    setSelectedCandidate(cand)
    setEditStatus(cand.applicationStatus || "Registered & Verified")
    setEditNote(cand.statusNote || "")
    setEditInterviewDate(cand.interviewDate || "")
    setEditInterviewTime(cand.interviewTime || "")
    setEditInterviewLocation(cand.interviewLocation || "ACS Corporate Office, Lucknow")
    setStatusSuccessMsg("")
    setIsUpdateModalOpen(true)
  }

  // Open Full Profile View Modal
  const openProfileModal = (cand: any) => {
    setSelectedCandidate(cand)
    setIsProfileModalOpen(true)
  }

  // Open Payment / UTR Verification Modal
  const openPaymentModal = (cand: any) => {
    setSelectedCandidate(cand)
    setPaymentNote(cand.paymentNote || "")
    setPaymentActionResult(null)
    setCopiedUtr(false)
    setIsPaymentModalOpen(true)
  }

  // Copy UTR helper
  const handleCopyUtr = async (utr: string) => {
    try {
      await navigator.clipboard.writeText(utr)
      setCopiedUtr(true)
      setTimeout(() => setCopiedUtr(false), 1800)
    } catch (e) {
      console.error("Failed to copy UTR:", e)
    }
  }

  // Admin verify or reject candidate payment / UTR
  const handleVerifyPayment = async (action: "verify" | "reject") => {
    if (!selectedCandidate) return
    setPaymentActionLoading(action)
    setPaymentActionResult(null)
    try {
      const res = await fetch(`/api/admin/candidates/${selectedCandidate._id}/verify-payment`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, note: paymentNote }),
      })
      const data = await res.json()
      if (res.ok && data.success && data.candidate) {
        setCandidates(prev => prev.map(c => c._id === selectedCandidate._id ? data.candidate : c))
        setSelectedCandidate(data.candidate)
        setPaymentActionResult({ type: action, message: data.message })
      } else {
        alert(data.message || "Failed to update payment verification.")
      }
    } catch (err) {
      console.error("Payment verification error:", err)
      alert("Error connecting to server while verifying payment.")
    } finally {
      setPaymentActionLoading(null)
    }
  }

  // Apply Quick Status Template
  const applyPreset = (presetType: "shared" | "shortlisted" | "interview" | "selected") => {
    if (presetType === "shared") {
      setEditStatus("Resume Shared with Company")
      setEditNote("Your resume has been forwarded to our partner companies for technical review. Please keep your phone reachable.")
    } else if (presetType === "shortlisted") {
      setEditStatus("Shortlisted for Interview")
      setEditNote("Congratulations! Your profile has been shortlisted by our client company. We will notify you of the interview time shortly.")
    } else if (presetType === "interview") {
      setEditStatus("Interview Scheduled")
      setEditNote("Your formal interview has been scheduled. Please carry 2 copies of your updated resume and report in formal attire.")
      if (!editInterviewLocation) setEditInterviewLocation("ACS Corporate Office, Lucknow")
    } else if (presetType === "selected") {
      setEditStatus("Selected / Offer Released")
      setEditNote("Heartiest congratulations! You have been selected. Our placement coordinator will share the official documentation with you.")
    }
  }

  // Submit Candidate Status Update
  const handleUpdateCandidateStatus = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedCandidate) return
    setUpdateLoading(true)
    setStatusSuccessMsg("")

    try {
      const res = await fetch(`/api/admin/candidates/${selectedCandidate._id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicationStatus: editStatus,
          statusNote: editNote,
          interviewDate: editInterviewDate,
          interviewTime: editInterviewTime,
          interviewLocation: editInterviewLocation,
        }),
      })

      const data = await res.json()
      if (res.ok && data.success) {
        setStatusSuccessMsg("Status updated successfully! Candidate can now view this live.")
        // Update local list
        setCandidates(prev => prev.map(c => c._id === selectedCandidate._id ? data.candidate : c))
        if (selectedCandidate) {
          setSelectedCandidate(data.candidate)
        }
        setTimeout(() => {
          setIsUpdateModalOpen(false)
        }, 1200)
      } else {
        alert(data.message || "Failed to update status")
      }
    } catch (err) {
      console.error(err)
      alert("Error updating status")
    } finally {
      setUpdateLoading(false)
    }
  }

  // Delete Candidate
  const handleDeleteCandidate = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete registration for ${name}? This action cannot be undone.`)) {
      return
    }
    try {
      const res = await fetch(`/api/admin/candidates/${id}`, { method: "DELETE" })
      if (res.ok) {
        setCandidates(prev => prev.filter(c => c._id !== id))
        if (selectedCandidate && selectedCandidate._id === id) {
          setIsProfileModalOpen(false)
        }
      }
    } catch (err) {
      console.error(err)
      alert("Failed to delete candidate")
    }
  }

  // Delete Contact Inquiry
  const handleDeleteContact = async (id: string) => {
    if (!confirm("Are you sure you want to delete this contact inquiry?")) return
    try {
      const res = await fetch(`/api/admin/contacts/${id}`, { method: "DELETE" })
      if (res.ok) {
        setContacts(prev => prev.filter(c => c._id !== id))
      }
    } catch (err) {
      console.error(err)
    }
  }

  // 1-Click Export Candidates to CSV/Excel
  const exportCandidatesToCSV = () => {
    if (candidates.length === 0) {
      alert("No candidates available to export.")
      return
    }

    const headers = [
      "Registration Date",
      "Full Name",
      "Father Name",
      "Gender",
      "Marital Status",
      "Mobile Number",
      "Landline",
      "Email",
      "Date of Birth",
      "Languages",
      "Education",
      "Job Preference",
      "Experience Type",
      "Company Name",
      "Designation",
      "Current Salary",
      "Expected Salary",
      "Notice Period",
      "Permanent Address",
      "Current Address",
      "UTR / Transaction ID",
      "Fee Status",
      "Application Status",
      "Status Note",
      "Interview Date",
      "Interview Time",
      "Interview Location"
    ]

    const rows = candidates.map(c => [
      c.createdAt ? new Date(c.createdAt).toLocaleDateString("en-IN") : "",
      `"${(c.fullName || "").replace(/"/g, '""')}"`,
      `"${(c.fatherName || "").replace(/"/g, '""')}"`,
      c.gender || "",
      c.maritalStatus || "",
      `="${c.mobileNumber || ""}"`, // Excel text format for mobile
      c.landlineNumber || "",
      c.email || "",
      c.dateOfBirth || "",
      `"${(c.languages || "").replace(/"/g, '""')}"`,
      `"${(c.education || "").replace(/"/g, '""')}"`,
      `"${(c.jobPreference || "").replace(/"/g, '""')}"`,
      c.experienceType || "",
      `"${(c.companyName || "").replace(/"/g, '""')}"`,
      `"${(c.designation || "").replace(/"/g, '""')}"`,
      c.currentSalary || "",
      c.expectedSalary || "",
      c.noticePeriod || "",
      `"${(c.permanentAddress || "").replace(/"/g, '""')}"`,
      `"${(c.currentAddress || "").replace(/"/g, '""')}"`,
      `="${c.transactionId || ""}"`,
      c.paymentStatus === "verified"
        ? "Rs. 1000 Verified"
        : c.paymentStatus === "rejected"
          ? "Payment Rejected / UTR Mismatch"
          : "Pending Verification",
      `"${c.applicationStatus || "Payment Verification Pending"}"`,
      `"${(c.statusNote || "").replace(/"/g, '""')}"`,
      c.interviewDate || "",
      c.interviewTime || "",
      `"${(c.interviewLocation || "").replace(/"/g, '""')}"`
    ])

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(e => e.join(","))].join("\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.setAttribute("href", url)
    link.setAttribute("download", `ACS_Candidates_Export_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Jobs Actions
  const handleJobDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this job posting?")) return
    try {
      await fetch(`/api/jobs/${id}`, { method: "DELETE" })
      fetchJobs()
    } catch (err) {
      console.error(err)
    }
  }

  const handleJobEdit = (job: any) => {
    setJobFormData({
      title: job.title,
      company: job.company,
      location: job.location,
      type: job.type,
      department: job.department,
      experience: job.experience,
      salary: job.salary,
      description: job.description,
      requirements: Array.isArray(job.requirements) ? job.requirements.join("\n") : "",
      responsibilities: Array.isArray(job.responsibilities) ? job.responsibilities.join("\n") : "",
    })
    setEditingJobId(job.id || job._id)
    setJobView("form")
  }

  const handleJobAddNew = () => {
    setJobFormData({
      title: "",
      company: "",
      location: "",
      type: "",
      department: "",
      experience: "",
      salary: "",
      description: "",
      requirements: "",
      responsibilities: "",
    })
    setEditingJobId(null)
    setJobView("form")
  }

  const handleJobSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setJobSubmitting(true)
    setJobSubmitStatus(null)

    const payload = {
      ...jobFormData,
      requirements: jobFormData.requirements.split("\n").filter(r => r.trim() !== ""),
      responsibilities: jobFormData.responsibilities.split("\n").filter(r => r.trim() !== ""),
    }

    try {
      let res
      if (editingJobId) {
        res = await fetch(`/api/jobs/${editingJobId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
      } else {
        res = await fetch("/api/jobs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
      }

      if (res.ok) {
        setJobSubmitStatus("success")
        fetchJobs()
        setTimeout(() => {
          setJobView("list")
          setJobSubmitStatus(null)
        }, 1500)
      } else {
        setJobSubmitStatus("error")
      }
    } catch (err) {
      setJobSubmitStatus("error")
    } finally {
      setJobSubmitting(false)
    }
  }

  // Filter candidates
  const filteredCandidates = candidates.filter(cand => {
    const q = candidateSearch.toLowerCase()
    const matchesSearch = 
      (cand.fullName && cand.fullName.toLowerCase().includes(q)) ||
      (cand.mobileNumber && cand.mobileNumber.includes(q)) ||
      (cand.jobPreference && cand.jobPreference.toLowerCase().includes(q)) ||
      (cand.education && cand.education.toLowerCase().includes(q)) ||
      (cand.transactionId && cand.transactionId.includes(q))

    const matchesStatus = statusFilter === "ALL" || cand.applicationStatus === statusFilter
    return matchesSearch && matchesStatus
  })

  // Filter contacts
  const filteredContacts = contacts.filter(c => {
    const q = contactSearch.toLowerCase()
    return (
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.phone && c.phone.includes(q)) ||
      (c.email && c.email.toLowerCase().includes(q)) ||
      (c.company && c.company.toLowerCase().includes(q)) ||
      (c.service && c.service.toLowerCase().includes(q))
    )
  })

  // Stats Counters (ONLY count admin-verified payments in Fee Verified revenue!)
  const totalCandidates = candidates.length
  const verifiedPaymentsCount = candidates.filter(c => c.paymentStatus === "verified").length
  const pendingPaymentsCount = candidates.filter(c => !c.paymentStatus || c.paymentStatus === "pending").length
  const totalRevenue = verifiedPaymentsCount * 1000
  const resumesForwarded = candidates.filter(c => c.applicationStatus === "Resume Shared with Company").length
  const interviewsCount = candidates.filter(c => c.applicationStatus === "Interview Scheduled" || c.interviewDate).length

  // Get status color tag
  const getCandidateBadgeStyle = (status: string) => {
    switch (status) {
      case "Payment Rejected / UTR Mismatch":
        return "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30"
      case "Payment Verification Pending":
        return "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30"
      case "Selected / Offer Released":
        return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
      case "Interview Scheduled":
        return "bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-500/30"
      case "Shortlisted for Interview":
        return "bg-indigo-500/15 text-indigo-700 dark:text-indigo-400 border-indigo-500/30"
      case "Resume Shared with Company":
        return "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30"
      case "Screened & Matched":
        return "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30"
      default:
        return "bg-teal-500/15 text-teal-700 dark:text-teal-400 border-teal-500/30"
    }
  }

  // Not Authenticated View (Login Screen)
  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4 bg-muted/30">
        <Card className="w-full max-w-md shadow-2xl border-2">
          <CardHeader className="text-center">
            <div className="mx-auto h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-2 shadow-inner">
              <ShieldCheck className="h-7 w-7" />
            </div>
            <CardTitle className="text-2xl font-black tracking-tight">ACS Admin Portal</CardTitle>
            <CardDescription>
              {authMode === "login" && "Login to manage candidates, placements & jobs"}
              {authMode === "forgot" && "Reset Admin Password via Email OTP"}
              {authMode === "reset" && "Enter OTP & Set New Master Password"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {authMode === "login" && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="adminPassword">Master Admin Password</Label>
                  <Input 
                    id="adminPassword"
                    name="password"
                    type="password" 
                    autoComplete="current-password"
                    value={password} 
                    onChange={(e) => setPassword(e.target.value)} 
                    placeholder="Enter password..."
                    required 
                  />
                </div>
                {loginError && <p className="text-sm font-medium text-destructive">{loginError}</p>}
                {forgotMessage && <p className="text-sm font-medium text-green-600">{forgotMessage}</p>}
                <Button type="submit" className="w-full font-semibold h-11" disabled={authLoading}>
                  {authLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  {authLoading ? "Verifying..." : "Login to Control Hub"}
                </Button>
                <div className="flex items-center justify-between text-xs pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("forgot")
                      setLoginError("")
                      setForgotMessage("")
                    }}
                    className="text-primary hover:underline font-medium"
                  >
                    Forgot Password?
                  </button>
                  <Link href="/" className="text-muted-foreground hover:underline">
                    Back to Website
                  </Link>
                </div>
              </form>
            )}

            {authMode === "forgot" && (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  A 6-digit OTP will be sent to the configured admin email address.
                </p>
                {forgotError && <p className="text-sm font-medium text-destructive">{forgotError}</p>}
                <Button type="submit" className="w-full" disabled={authLoading}>
                  {authLoading ? "Sending OTP..." : "Send Reset OTP"}
                </Button>
                <div className="text-center mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("login")
                      setForgotError("")
                    }}
                    className="text-xs text-muted-foreground hover:underline"
                  >
                    Back to Login
                  </button>
                </div>
              </form>
            )}

            {authMode === "reset" && (
              <form onSubmit={handleResetPassword} className="space-y-4">
                {forgotMessage && <p className="text-sm font-medium text-green-600">{forgotMessage}</p>}
                <div className="space-y-2">
                  <Label htmlFor="adminOtp">6-Digit OTP</Label>
                  <Input 
                    id="adminOtp"
                    name="otp"
                    type="text" 
                    autoComplete="one-time-code"
                    placeholder="123456" 
                    value={otp} 
                    onChange={(e) => setOtp(e.target.value)} 
                    maxLength={6} 
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="adminResetPassword">New Password</Label>
                  <Input 
                    id="adminResetPassword"
                    name="newPassword"
                    type="password" 
                    autoComplete="new-password"
                    placeholder="Enter new password" 
                    value={newPassword} 
                    onChange={(e) => setNewPassword(e.target.value)} 
                    required 
                  />
                </div>
                {forgotError && <p className="text-sm font-medium text-destructive">{forgotError}</p>}
                <Button type="submit" className="w-full" disabled={authLoading}>
                  {authLoading ? "Resetting..." : "Set New Password"}
                </Button>
                <div className="text-center mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("login")
                      setForgotError("")
                      setForgotMessage("")
                    }}
                    className="text-xs text-muted-foreground hover:underline"
                  >
                    Cancel & Back
                  </button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  // Authenticated Main Admin Dashboard
  return (
    <div className="min-h-screen bg-background">
      {/* Admin Top Navigation Bar */}
      <div className="border-b bg-card sticky top-16 z-30 shadow-sm">
        <div className="container mx-auto px-3 sm:px-4 lg:px-8 py-2.5 lg:py-0 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between lg:h-16">
          {/* Top row on mobile: Brand + Actions */}
          <div className="flex items-center justify-between gap-2 min-w-0 lg:flex-initial">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-9 w-9 shrink-0 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-black text-sm shadow">
                ACS
              </div>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-bold text-foreground leading-tight truncate">
                  ACS HR Services
                </h1>
                <p className="text-[11px] text-muted-foreground leading-tight truncate">
                  Admin Placement & Operation Hub
                </p>
              </div>
            </div>

            {/* Mobile actions */}
            <div className="flex items-center gap-1 shrink-0 lg:hidden">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setIsPasswordModalOpen(true)}
                className="h-8 w-8"
                title="Change Password"
                aria-label="Change Password"
              >
                <KeyRound className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleLogout}
                className="text-muted-foreground hover:text-destructive h-8 w-8"
                title="Logout from Admin Hub"
                aria-label="Logout"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Section Tabs */}
          <div className="grid grid-cols-3 lg:flex items-center gap-1 bg-secondary/60 p-1 rounded-xl w-full lg:w-auto">
            <button
              onClick={() => setActiveTab("candidates")}
              className={`flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 text-[11px] sm:text-sm font-semibold rounded-lg transition-all min-w-0 ${
                activeTab === "candidates"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary shrink-0" />
              <span className="truncate">Candidates</span>
              <Badge variant="secondary" className="text-[10px] px-1 sm:px-1.5 py-0 h-4 shrink-0">
                {candidates.length}
              </Badge>
            </button>

            <button
              onClick={() => setActiveTab("jobs")}
              className={`flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 text-[11px] sm:text-sm font-semibold rounded-lg transition-all min-w-0 ${
                activeTab === "jobs"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Briefcase className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary shrink-0" />
              <span className="truncate">Jobs</span>
              <Badge variant="secondary" className="text-[10px] px-1 sm:px-1.5 py-0 h-4 shrink-0">
                {jobs.length}
              </Badge>
            </button>

            <button
              onClick={() => setActiveTab("contacts")}
              className={`flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 text-[11px] sm:text-sm font-semibold rounded-lg transition-all min-w-0 ${
                activeTab === "contacts"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Inbox className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary shrink-0" />
              <span className="truncate">Inquiries</span>
              <Badge variant="secondary" className="text-[10px] px-1 sm:px-1.5 py-0 h-4 shrink-0">
                {contacts.length}
              </Badge>
            </button>
          </div>

          {/* Desktop actions */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsPasswordModalOpen(true)}
              className="text-xs h-9 gap-1"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Change Password
            </Button>

            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleLogout}
              className="text-muted-foreground hover:text-destructive text-xs h-9"
              title="Logout from Admin Hub"
            >
              <LogOut className="h-4 w-4 mr-1.5" />
              <span>Logout</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-3 sm:px-4 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8">
        {/* Top Analytics Stats Banner */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <Card className="border shadow-sm">
            <CardContent className="p-3.5 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-muted-foreground leading-tight">
                  Total Candidates
                </p>
                <div className="h-8 w-8 sm:h-10 sm:w-10 shrink-0 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400">
                  <Users className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>
              <h3 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-foreground mt-1.5 tabular-nums">
                {totalCandidates}
              </h3>
            </CardContent>
          </Card>

          <Card className="border shadow-sm">
            <CardContent className="p-3.5 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-muted-foreground leading-tight">
                  Fee Verified
                </p>
                <div className="h-8 w-8 sm:h-10 sm:w-10 shrink-0 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                  <DollarSign className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>
              <h3 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1.5 tabular-nums">
                ₹{totalRevenue.toLocaleString("en-IN")}
              </h3>
              <p className="text-[10px] sm:text-[11px] text-muted-foreground mt-0.5 font-medium">
                {verifiedPaymentsCount} verified
                {pendingPaymentsCount > 0 ? (
                  <span className="text-amber-600 dark:text-amber-400"> • {pendingPaymentsCount} pending</span>
                ) : null}
              </p>
            </CardContent>
          </Card>

          <Card className="border shadow-sm">
            <CardContent className="p-3.5 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-muted-foreground leading-tight">
                  Resumes Forwarded
                </p>
                <div className="h-8 w-8 sm:h-10 sm:w-10 shrink-0 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400">
                  <Send className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>
              <h3 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-amber-600 dark:text-amber-400 mt-1.5 tabular-nums">
                {resumesForwarded}
              </h3>
            </CardContent>
          </Card>

          <Card className="border shadow-sm">
            <CardContent className="p-3.5 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-muted-foreground leading-tight">
                  Interviews Scheduled
                </p>
                <div className="h-8 w-8 sm:h-10 sm:w-10 shrink-0 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-600 dark:text-purple-400">
                  <Calendar className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>
              <h3 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-purple-600 dark:text-purple-400 mt-1.5 tabular-nums">
                {interviewsCount}
              </h3>
            </CardContent>
          </Card>
        </div>

        {/* ============================================================== */}
        {/* TAB 1: CANDIDATES & STATUS TRACKING MANAGEMENT */}
        {/* ============================================================== */}
        {activeTab === "candidates" && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Header & Action Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-foreground">
                  Candidate Roster & Status Management
                </h2>
                <p className="text-sm text-muted-foreground mt-0.5">
                  View complete bio-data, download resumes, update live statuses, and export to Excel without touching the database.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button 
                  onClick={exportCandidatesToCSV} 
                  variant="outline" 
                  size="sm" 
                  className="font-semibold text-xs h-9 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20"
                >
                  <Download className="h-3.5 w-3.5 mr-1.5" />
                  Export All (Excel / CSV)
                </Button>

                <Button variant="outline" size="sm" onClick={fetchCandidates} disabled={candidatesLoading} className="h-9">
                  <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${candidatesLoading ? "animate-spin" : ""}`} />
                  Refresh
                </Button>

                <Button size="sm" asChild className="h-9">
                  <Link href="/track" target="_blank">
                    Candidate Portal ↗
                  </Link>
                </Button>
              </div>
            </div>

            {/* Filters & Search */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="candidateSearch"
                  name="candidateSearch"
                  type="search"
                  autoComplete="off"
                  aria-label="Search candidates"
                  placeholder="Search by name, phone, UTR, or target role..."
                  value={candidateSearch}
                  onChange={(e) => setCandidateSearch(e.target.value)}
                  className="pl-9 h-11"
                />
              </div>

              <div className="w-full sm:w-64">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger id="candidateStatusFilter" aria-label="Filter candidates by status" className="h-11">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Statuses ({candidates.length})</SelectItem>
                    {STATUS_OPTIONS.map((st) => (
                      <SelectItem key={st} value={st}>
                        {st}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Candidates List */}
            {candidatesLoading ? (
              <div className="py-20 text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                <p className="text-sm text-muted-foreground mt-2">Loading candidate database...</p>
              </div>
            ) : filteredCandidates.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  No registered candidates found matching your search.
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {filteredCandidates.map((cand) => {
                  const badgeClass = getCandidateBadgeStyle(cand.applicationStatus || "Registered & Verified")
                  const cleanPhone = (cand.mobileNumber || "").replace(/\D/g, "").slice(-10)
                  const whatsappCandidateUrl = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(
                    `Hello ${cand.fullName}, regarding your registration with ACS HR Services for ${cand.jobPreference}: Current Status is '${cand.applicationStatus || "Registered & Verified"}'. ${cand.statusNote || ""}`
                  )}`

                  return (
                    <Card key={cand._id} className="hover:border-primary/40 transition-colors shadow-sm">
                      <CardContent className="p-5 sm:p-6">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          {/* Candidate Core Info */}
                          <div className="space-y-1.5 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-lg text-foreground">
                                {cand.fullName}
                              </span>
                              <Badge variant="outline" className={`border ${badgeClass} text-xs font-semibold py-0.5 px-2.5`}>
                                {cand.applicationStatus || "Payment Verification Pending"}
                              </Badge>
                              {cand.paymentStatus === "verified" ? (
                                <Badge variant="outline" className="text-[11px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 gap-1">
                                  <ShieldCheck className="h-3 w-3" /> Fee Verified
                                </Badge>
                              ) : cand.paymentStatus === "rejected" ? (
                                <Badge variant="outline" className="text-[11px] font-semibold bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/30 gap-1">
                                  <XCircle className="h-3 w-3" /> UTR Mismatch
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-[11px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30 gap-1">
                                  <Clock className="h-3 w-3" /> Fee Pending
                                </Badge>
                              )}
                              <Badge variant="outline" className="text-xs bg-secondary">
                                {cand.jobPreference}
                              </Badge>
                              {cand.transactionId && (
                                <span className="text-[11px] text-muted-foreground font-mono bg-muted px-2 py-0.5 rounded">
                                  UTR: {cand.transactionId}
                                </span>
                              )}
                              {cand.resumeOriginalName && (
                                <Badge variant="secondary" className="text-[11px] text-primary gap-1">
                                  <FileText className="h-3 w-3" /> CV Attached
                                </Badge>
                              )}
                            </div>

                            <p className="text-xs sm:text-sm text-muted-foreground flex flex-wrap gap-x-4 gap-y-1">
                              <span>📞 <a href={`tel:${cand.mobileNumber}`} className="hover:text-foreground underline">{cand.mobileNumber}</a></span>
                              <span>✉️ {cand.email}</span>
                              <span>🎓 {cand.education}</span>
                              <span>💼 {cand.experienceType?.toUpperCase()}</span>
                              <span>🕒 {new Date(cand.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                            </p>

                            {/* Active Candidate Note */}
                            <div className="bg-secondary/40 rounded-lg p-2.5 text-xs text-foreground/80 mt-2 border border-border/50">
                              <span className="font-semibold text-primary">Live Candidate Note: </span>
                              <span>{cand.statusNote || "No custom note added."}</span>
                              {cand.interviewDate && (
                                <span className="ml-2 font-semibold text-purple-600 dark:text-purple-400">
                                  📅 Interview: {cand.interviewDate} {cand.interviewTime ? `(${cand.interviewTime})` : ""}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <Button
                              variant={cand.paymentStatus === "verified" ? "outline" : "default"}
                              size="sm"
                              onClick={() => openPaymentModal(cand)}
                              className={`text-xs h-9 px-3 gap-1 font-semibold ${
                                cand.paymentStatus === "verified"
                                  ? "border-emerald-500/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10"
                                  : cand.paymentStatus === "rejected"
                                    ? "bg-red-600 hover:bg-red-700 text-white"
                                    : "bg-amber-500 hover:bg-amber-600 text-white"
                              }`}
                              title="Verify UTR and send payment acknowledgement"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                              {cand.paymentStatus === "verified"
                                ? "Fee Verified"
                                : cand.paymentStatus === "rejected"
                                  ? "Review UTR"
                                  : "Verify UTR"}
                            </Button>

                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openProfileModal(cand)}
                              className="text-xs h-9 px-3 gap-1"
                              title="View complete bio-data & address details"
                            >
                              <Eye className="h-3.5 w-3.5 text-primary" />
                              View Bio-Data
                            </Button>

                            <Button
                              onClick={() => openUpdateModal(cand)}
                              className="font-semibold text-xs h-9 px-3 gap-1"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Update Status
                            </Button>

                            {cand.resumeOriginalName ? (
                              <Button
                                asChild
                                variant="outline"
                                size="sm"
                                className="text-xs h-9 text-blue-600 hover:text-blue-700 dark:text-blue-400 px-3 gap-1"
                                title="Download uploaded CV"
                              >
                                <a href={`/api/admin/candidates/${cand._id}/resume`} download>
                                  <Download className="h-3.5 w-3.5" />
                                  CV
                                </a>
                              </Button>
                            ) : null}

                            <Button
                              asChild
                              variant="outline"
                              size="sm"
                              className="text-xs h-9 text-[#25D366] hover:text-[#20ba59] px-2.5"
                              title="Chat on WhatsApp"
                            >
                              <a href={whatsappCandidateUrl} target="_blank" rel="noopener noreferrer">
                                <MessageCircle className="h-3.5 w-3.5" />
                              </a>
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteCandidate(cand._id, cand.fullName)}
                              className="text-muted-foreground hover:text-destructive h-9 px-2"
                              title="Delete registration"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}

            {/* Status Update Modal */}
            <Dialog open={isUpdateModalOpen} onOpenChange={setIsUpdateModalOpen}>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 text-xl font-bold">
                    <Sparkles className="h-5 w-5 text-primary" /> Update Candidate Status
                  </DialogTitle>
                  <DialogDescription>
                    Updating status for <span className="font-semibold text-foreground">{selectedCandidate?.fullName}</span> ({selectedCandidate?.jobPreference})
                  </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleUpdateCandidateStatus} className="space-y-4 pt-2">
                  {/* Quick Preset Buttons */}
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wider font-bold">
                      1-Click Status Templates
                    </Label>
                    <div className="flex flex-wrap gap-1.5">
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="sm" 
                        className="text-xs h-7"
                        onClick={() => applyPreset("shared")}
                      >
                        📤 Resume Shared
                      </Button>
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="sm" 
                        className="text-xs h-7"
                        onClick={() => applyPreset("shortlisted")}
                      >
                        ✨ Shortlisted
                      </Button>
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="sm" 
                        className="text-xs h-7"
                        onClick={() => applyPreset("interview")}
                      >
                        📅 Interview Set
                      </Button>
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="sm" 
                        className="text-xs h-7"
                        onClick={() => applyPreset("selected")}
                      >
                        🎉 Placed
                      </Button>
                    </div>
                  </div>

                  {/* Status Dropdown */}
                  <div className="space-y-2">
                    <Label htmlFor="editCandidateStatus" className="font-semibold">Candidate Live Status</Label>
                    <Select value={editStatus} onValueChange={setEditStatus}>
                      <SelectTrigger id="editCandidateStatus">
                        <SelectValue placeholder="Select Status" />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUS_OPTIONS.map((st) => (
                          <SelectItem key={st} value={st}>
                            {st}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Interview Specific Fields */}
                  {editStatus === "Interview Scheduled" && (
                    <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl space-y-3">
                      <p className="text-xs font-bold text-purple-700 dark:text-purple-300">
                        Interview Schedule Details
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <Label htmlFor="editInterviewDate" className="text-xs">Interview Date</Label>
                          <Input 
                            id="editInterviewDate"
                            name="interviewDate"
                            placeholder="e.g. 5 Nov 2026"
                            value={editInterviewDate}
                            onChange={(e) => setEditInterviewDate(e.target.value)}
                            className="h-8 text-xs"
                          />
                        </div>
                        <div>
                          <Label htmlFor="editInterviewTime" className="text-xs">Interview Time</Label>
                          <Input 
                            id="editInterviewTime"
                            name="interviewTime"
                            placeholder="e.g. 11:30 AM"
                            value={editInterviewTime}
                            onChange={(e) => setEditInterviewTime(e.target.value)}
                            className="h-8 text-xs"
                          />
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="editInterviewLocation" className="text-xs">Venue / Mode</Label>
                        <Input 
                          id="editInterviewLocation"
                          name="interviewLocation"
                          placeholder="e.g. ACS Corporate Office, Lucknow"
                          value={editInterviewLocation}
                          onChange={(e) => setEditInterviewLocation(e.target.value)}
                          className="h-8 text-xs"
                        />
                      </div>
                    </div>
                  )}

                  {/* Note for Candidate */}
                  <div className="space-y-2">
                    <Label htmlFor="editStatusNote" className="font-semibold">Message / Update Note for Candidate</Label>
                    <Textarea
                      id="editStatusNote"
                      name="statusNote"
                      rows={3}
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                      placeholder="Write message shown to candidate when they check their status..."
                      required
                    />
                    <p className="text-[11px] text-muted-foreground">
                      🔒 Reminder: Company name is hidden from candidate to protect exclusivity.
                    </p>
                  </div>

                  {statusSuccessMsg && (
                    <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4" /> {statusSuccessMsg}
                    </div>
                  )}

                  <DialogFooter className="gap-2 sm:gap-0 pt-2">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setIsUpdateModalOpen(false)}
                      disabled={updateLoading}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={updateLoading} className="font-semibold">
                      {updateLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                      Save & Update Live
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>

            {/* FULL BIO-DATA MODAL (No need to ever open DB!) */}
            <Dialog open={isProfileModalOpen} onOpenChange={setIsProfileModalOpen}>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader className="border-b pb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <DialogTitle className="text-xl font-extrabold">
                        Candidate Full Bio-Data & Profile
                      </DialogTitle>
                      <DialogDescription>
                        Complete records retrieved from MongoDB Atlas
                      </DialogDescription>
                    </div>
                    {selectedCandidate?.paymentStatus === "verified" ? (
                      <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30 font-bold">
                        ₹1,000 Verified
                      </Badge>
                    ) : selectedCandidate?.paymentStatus === "rejected" ? (
                      <Badge variant="outline" className="bg-red-500/10 text-red-600 border-red-500/30 font-bold">
                        UTR Mismatch
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/30 font-bold">
                        Verification Pending
                      </Badge>
                    )}
                  </div>
                </DialogHeader>

                {selectedCandidate && (
                  <div className="space-y-6 pt-2 text-sm">
                    {/* Top Identity Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-secondary/40 p-4 rounded-xl border">
                      <div>
                        <span className="text-xs text-muted-foreground block">Full Name</span>
                        <span className="font-bold text-foreground">{selectedCandidate.fullName}</span>
                      </div>
                      <div>
                        <span className="text-xs text-muted-foreground block">Father's Name</span>
                        <span className="font-semibold text-foreground">{selectedCandidate.fatherName || "N/A"}</span>
                      </div>
                      <div>
                        <span className="text-xs text-muted-foreground block">Gender / Marital</span>
                        <span className="font-semibold text-foreground capitalize">
                          {selectedCandidate.gender} • {selectedCandidate.maritalStatus}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs text-muted-foreground block">Date of Birth</span>
                        <span className="font-semibold text-foreground">{selectedCandidate.dateOfBirth || "N/A"}</span>
                      </div>
                      <div>
                        <span className="text-xs text-muted-foreground block">Mobile Number</span>
                        <a href={`tel:${selectedCandidate.mobileNumber}`} className="font-semibold text-primary underline">
                          {selectedCandidate.mobileNumber}
                        </a>
                      </div>
                      <div>
                        <span className="text-xs text-muted-foreground block">Email Address</span>
                        <span className="font-semibold text-foreground truncate block">{selectedCandidate.email}</span>
                      </div>
                    </div>

                    {/* Professional & Experience Grid */}
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-primary mb-2">
                        Professional & Career Details
                      </h4>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-xl border bg-card">
                        <div>
                          <span className="text-xs text-muted-foreground block">Job Preference</span>
                          <span className="font-bold text-foreground">{selectedCandidate.jobPreference}</span>
                        </div>
                        <div>
                          <span className="text-xs text-muted-foreground block">Education</span>
                          <span className="font-semibold text-foreground">{selectedCandidate.education}</span>
                        </div>
                        <div>
                          <span className="text-xs text-muted-foreground block">Experience Type</span>
                          <span className="font-semibold text-foreground capitalize">{selectedCandidate.experienceType}</span>
                        </div>
                        <div>
                          <span className="text-xs text-muted-foreground block">Current Designation</span>
                          <span className="font-semibold text-foreground">{selectedCandidate.designation || "N/A"}</span>
                        </div>
                        <div>
                          <span className="text-xs text-muted-foreground block">Current Company</span>
                          <span className="font-semibold text-foreground">{selectedCandidate.companyName || "N/A"}</span>
                        </div>
                        <div>
                          <span className="text-xs text-muted-foreground block">Current Salary</span>
                          <span className="font-semibold text-foreground">{selectedCandidate.currentSalary || "N/A"}</span>
                        </div>
                        <div>
                          <span className="text-xs text-muted-foreground block">Expected Salary</span>
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">{selectedCandidate.expectedSalary}</span>
                        </div>
                        <div>
                          <span className="text-xs text-muted-foreground block">Notice Period</span>
                          <span className="font-semibold text-foreground">{selectedCandidate.noticePeriod || "N/A"}</span>
                        </div>
                        <div>
                          <span className="text-xs text-muted-foreground block">Languages</span>
                          <span className="font-semibold text-foreground">{selectedCandidate.languages || "N/A"}</span>
                        </div>
                      </div>
                    </div>

                    {/* Addresses */}
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-primary mb-2">
                        Address Details
                      </h4>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div className="p-3 rounded-xl border bg-card">
                          <span className="text-xs text-muted-foreground block mb-1">Permanent Address</span>
                          <p className="font-medium text-xs leading-relaxed">{selectedCandidate.permanentAddress}</p>
                        </div>
                        <div className="p-3 rounded-xl border bg-card">
                          <span className="text-xs text-muted-foreground block mb-1">Current Address</span>
                          <p className="font-medium text-xs leading-relaxed">{selectedCandidate.currentAddress}</p>
                        </div>
                      </div>
                    </div>

                    {/* Payment & Verification */}
                    <div className="p-4 rounded-xl border bg-muted/40 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <span className="text-xs text-muted-foreground block">Registration Fee (₹1000) UTR / Transaction ID</span>
                        <span className="font-mono font-bold text-foreground text-sm">{selectedCandidate.transactionId}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-xs text-muted-foreground block">Registered On</span>
                        <span className="font-medium text-xs">
                          {new Date(selectedCandidate.createdAt).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>

                    {/* Resume File Available */}
                    {selectedCandidate.resumeOriginalName ? (
                      <div className="p-4 rounded-xl border border-blue-500/20 bg-blue-500/5 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                          <div>
                            <p className="font-semibold text-xs text-foreground">{selectedCandidate.resumeOriginalName}</p>
                            <p className="text-[10px] text-muted-foreground">Original Candidate Resume File</p>
                          </div>
                        </div>
                        <Button asChild size="sm" className="font-semibold text-xs">
                          <a href={`/api/admin/candidates/${selectedCandidate._id}/resume`} download>
                            <Download className="h-3.5 w-3.5 mr-1.5" /> Download CV
                          </a>
                        </Button>
                      </div>
                    ) : (
                      <div className="p-3 rounded-xl border border-dashed text-xs text-center text-muted-foreground">
                        No PDF/DOCX resume file was uploaded during this form submission.
                      </div>
                    )}
                  </div>
                )}

                <DialogFooter className="border-t pt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => window.print()}
                      className="text-xs"
                    >
                      <Printer className="h-3.5 w-3.5 mr-1.5" /> Print Bio-Data Slip
                    </Button>
                  </div>
                  <Button variant="secondary" onClick={() => setIsProfileModalOpen(false)}>
                    Close
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            {/* VERIFY UTR / PAYMENT MODAL */}
            <Dialog open={isPaymentModalOpen} onOpenChange={setIsPaymentModalOpen}>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 text-xl font-bold">
                    <ShieldCheck className="h-5 w-5 text-primary" /> Verify Payment & UTR
                  </DialogTitle>
                  <DialogDescription>
                    Cross-check this 12-digit UTR with your bank/UPI statement before marking fee as verified. An acknowledgement email is automatically sent to the candidate.
                  </DialogDescription>
                </DialogHeader>

                {selectedCandidate && (
                  <div className="space-y-4 pt-1">
                    {/* Candidate & Amount summary */}
                    <div className="rounded-xl border bg-secondary/40 p-4 space-y-2 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-foreground">{selectedCandidate.fullName}</span>
                        <span className="font-extrabold text-emerald-600 dark:text-emerald-400">₹1,000</span>
                      </div>
                      <p className="text-xs text-muted-foreground break-all">
                        📞 {selectedCandidate.mobileNumber} • ✉️ {selectedCandidate.email}
                      </p>
                      <div className="flex items-center justify-between gap-2 rounded-lg bg-background border px-3 py-2 mt-2">
                        <div className="min-w-0">
                          <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold block">
                            Submitted UTR / Transaction ID
                          </span>
                          <span className="font-mono font-bold text-base text-foreground tracking-wider">
                            {selectedCandidate.transactionId || "N/A"}
                          </span>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopyUtr(selectedCandidate.transactionId || "")}
                          className="shrink-0 h-8 text-xs gap-1"
                        >
                          {copiedUtr ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                          {copiedUtr ? "Copied" : "Copy"}
                        </Button>
                      </div>
                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-muted-foreground">Current Payment Status:</span>
                        <span className={`font-bold ${
                          selectedCandidate.paymentStatus === "verified"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : selectedCandidate.paymentStatus === "rejected"
                              ? "text-red-600 dark:text-red-400"
                              : "text-amber-600 dark:text-amber-400"
                        }`}>
                          {selectedCandidate.paymentStatus === "verified"
                            ? "✓ Verified"
                            : selectedCandidate.paymentStatus === "rejected"
                              ? "✕ Rejected / UTR Mismatch"
                              : "⏳ Pending Verification"}
                        </span>
                      </div>
                    </div>

                    {/* Quick mismatch reasons */}
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground uppercase tracking-wider font-bold">
                        Quick Rejection Reasons
                      </Label>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          "UTR not found in bank/UPI statement",
                          "Payment amount mismatch (not ₹1,000)",
                          "Invalid or fake UTR number submitted",
                        ].map((reason) => (
                          <Button
                            key={reason}
                            type="button"
                            variant="outline"
                            size="sm"
                            className="text-[11px] h-7"
                            onClick={() => setPaymentNote(reason)}
                          >
                            {reason}
                          </Button>
                        ))}
                      </div>
                    </div>

                    {/* Optional note / reason */}
                    <div className="space-y-1.5">
                      <Label htmlFor="paymentVerificationNote" className="font-semibold text-sm">
                        Note / Reason (Included in Email Acknowledgement)
                      </Label>
                      <Textarea
                        id="paymentVerificationNote"
                        name="paymentNote"
                        rows={3}
                        placeholder="Optional confirmation note or mismatch reason shown to the candidate..."
                        value={paymentNote}
                        onChange={(e) => setPaymentNote(e.target.value)}
                      />
                    </div>

                    {/* Action result banner */}
                    {paymentActionResult && (
                      <div className={`rounded-lg border p-3 text-xs font-medium space-y-2 ${
                        paymentActionResult.type === "verify"
                          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                          : "bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-300"
                      }`}>
                        <p className="font-semibold">{paymentActionResult.message}</p>
                        <a
                          href={`https://wa.me/91${(selectedCandidate.mobileNumber || "").replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(
                            paymentActionResult.type === "verify"
                              ? `Hello ${selectedCandidate.fullName}, your ₹1,000 registration payment (UTR: ${selectedCandidate.transactionId}) has been RECEIVED & VERIFIED by ACS HR Services! Track your live placement status here: https://acshrservices.in/track?email=${encodeURIComponent(selectedCandidate.email || "")}`
                              : `Hello ${selectedCandidate.fullName}, regarding your ACS HR Services registration: Your submitted UTR (${selectedCandidate.transactionId}) could not be verified (${selectedCandidate.paymentNote}). Please share your payment screenshot to resolve this.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 underline font-semibold"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          Also notify on WhatsApp
                        </a>
                      </div>
                    )}

                    <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
                      <Button
                        type="button"
                        variant="destructive"
                        disabled={paymentActionLoading !== null}
                        onClick={() => handleVerifyPayment("reject")}
                        className="font-semibold gap-1.5 sm:mr-auto"
                      >
                        {paymentActionLoading === "reject" ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <XCircle className="h-4 w-4" />
                        )}
                        Reject (UTR Mismatch)
                      </Button>

                      <Button
                        type="button"
                        disabled={paymentActionLoading !== null}
                        onClick={() => handleVerifyPayment("verify")}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-1.5"
                      >
                        {paymentActionLoading === "verify" ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                        Mark Fee Verified
                      </Button>
                    </DialogFooter>
                  </div>
                )}
              </DialogContent>
            </Dialog>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 2: JOBS MANAGEMENT */}
        {/* ============================================================== */}
        {activeTab === "jobs" && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-foreground">Manage Job Postings</h2>
                <p className="text-sm text-muted-foreground">Create, edit, or remove public jobs displayed on the careers portal.</p>
              </div>

              {jobView === "list" ? (
                <Button onClick={handleJobAddNew} className="font-semibold w-full sm:w-auto">
                  <Plus className="mr-2 h-4 w-4" /> Add New Job
                </Button>
              ) : (
                <Button variant="outline" onClick={() => setJobView("list")} className="w-full sm:w-auto">
                  Back to Jobs List
                </Button>
              )}
            </div>

            {jobView === "list" && (
              <div className="grid gap-4">
                {jobsLoading ? (
                  <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
                ) : jobs.length === 0 ? (
                  <Card>
                    <CardContent className="py-12 text-center text-muted-foreground">
                      No jobs currently posted. Click Add New Job to publish one!
                    </CardContent>
                  </Card>
                ) : (
                  jobs.map((job) => (
                    <Card key={job.id || job._id}>
                      <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-6">
                        <div className="min-w-0">
                          <h3 className="font-semibold text-base sm:text-lg">{job.title}</h3>
                          <p className="text-sm text-muted-foreground">{job.company} • {job.location}</p>
                          <div className="flex flex-wrap gap-2 mt-2">
                            <Badge variant="secondary">{job.type}</Badge>
                            <Badge variant="outline">{job.department}</Badge>
                            <Badge variant="outline">{job.salary}</Badge>
                          </div>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <Button variant="outline" size="sm" onClick={() => handleJobEdit(job)}>
                            <Pencil className="h-4 w-4 mr-1.5" /> Edit
                          </Button>
                          <Button variant="destructive" size="sm" onClick={() => handleJobDelete(job.id || job._id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            )}

            {jobView === "form" && (
              <Card>
                <CardHeader>
                  <CardTitle>{editingJobId ? "Edit Job Posting" : "Create New Job Posting"}</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleJobSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="jobTitle">Job Title</Label>
                        <Input
                          id="jobTitle"
                          name="title"
                          required
                          value={jobFormData.title}
                          onChange={(e) => setJobFormData({ ...jobFormData, title: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="jobCompany">Company Name</Label>
                        <Input
                          id="jobCompany"
                          name="company"
                          autoComplete="organization"
                          required
                          value={jobFormData.company}
                          onChange={(e) => setJobFormData({ ...jobFormData, company: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="jobLocation">Location</Label>
                        <Select
                          value={jobFormData.location}
                          onValueChange={(val) => setJobFormData({ ...jobFormData, location: val })}
                        >
                          <SelectTrigger id="jobLocation">
                            <SelectValue placeholder="Select location" />
                          </SelectTrigger>
                          <SelectContent>
                            {LOCATIONS.map((loc) => (
                              <SelectItem key={loc} value={loc}>
                                {loc}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="jobType">Employment Type</Label>
                        <Select
                          value={jobFormData.type}
                          onValueChange={(val) => setJobFormData({ ...jobFormData, type: val })}
                        >
                          <SelectTrigger id="jobType">
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                          <SelectContent>
                            {JOB_TYPES.map((t) => (
                              <SelectItem key={t} value={t}>
                                {t}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="jobDepartment">Department</Label>
                        <Select
                          value={jobFormData.department}
                          onValueChange={(val) => setJobFormData({ ...jobFormData, department: val })}
                        >
                          <SelectTrigger id="jobDepartment">
                            <SelectValue placeholder="Select department" />
                          </SelectTrigger>
                          <SelectContent>
                            {DEPARTMENTS.map((d) => (
                              <SelectItem key={d} value={d}>
                                {d}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="jobExperience">Experience</Label>
                        <Input
                          id="jobExperience"
                          name="experience"
                          required
                          placeholder="e.g. 2-5 years"
                          value={jobFormData.experience}
                          onChange={(e) => setJobFormData({ ...jobFormData, experience: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="jobSalary">Salary Range</Label>
                        <Input
                          id="jobSalary"
                          name="salary"
                          required
                          placeholder="e.g. ₹5,00,000 - ₹8,00,000 PA"
                          value={jobFormData.salary}
                          onChange={(e) => setJobFormData({ ...jobFormData, salary: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="jobDescription">Job Description</Label>
                      <Textarea
                        id="jobDescription"
                        name="description"
                        required
                        rows={4}
                        value={jobFormData.description}
                        onChange={(e) => setJobFormData({ ...jobFormData, description: e.target.value })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="jobRequirements">Requirements (One per line)</Label>
                      <Textarea
                        id="jobRequirements"
                        name="requirements"
                        rows={4}
                        placeholder="Bachelor's degree in HR or related field&#10;3+ years experience..."
                        value={jobFormData.requirements}
                        onChange={(e) => setJobFormData({ ...jobFormData, requirements: e.target.value })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="jobResponsibilities">Responsibilities (One per line)</Label>
                      <Textarea
                        id="jobResponsibilities"
                        name="responsibilities"
                        rows={4}
                        placeholder="Manage recruitment lifecycle&#10;Coordinate interviews..."
                        value={jobFormData.responsibilities}
                        onChange={(e) => setJobFormData({ ...jobFormData, responsibilities: e.target.value })}
                      />
                    </div>

                    {jobSubmitStatus === "success" && (
                      <p className="text-sm font-medium text-green-600">Job saved successfully!</p>
                    )}
                    {jobSubmitStatus === "error" && (
                      <p className="text-sm font-medium text-destructive">Failed to save job. Try again.</p>
                    )}

                    <div className="flex gap-2">
                      <Button type="submit" disabled={jobSubmitting}>
                        {jobSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                        {editingJobId ? "Update Job" : "Publish Job"}
                      </Button>
                      <Button type="button" variant="outline" onClick={() => setJobView("list")}>
                        Cancel
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 3: CONTACT FORM INQUIRIES */}
        {/* ============================================================== */}
        {activeTab === "contacts" && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-foreground">Client & Corporate Inquiries</h2>
                <p className="text-sm text-muted-foreground">Messages submitted through the website Contact Us form.</p>
              </div>

              <Button variant="outline" size="sm" onClick={fetchContacts} disabled={contactsLoading} className="w-full sm:w-auto">
                <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${contactsLoading ? "animate-spin" : ""}`} />
                Refresh Inquiries
              </Button>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="contactSearch"
                name="contactSearch"
                type="search"
                autoComplete="off"
                aria-label="Search inquiries"
                placeholder="Search inquiries by name, company, email, or service..."
                value={contactSearch}
                onChange={(e) => setContactSearch(e.target.value)}
                className="pl-9 h-11"
              />
            </div>

            {contactsLoading ? (
              <div className="py-16 text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
              </div>
            ) : filteredContacts.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  No contact inquiries found.
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {filteredContacts.map((c) => {
                  const cleanPhone = (c.phone || "").replace(/\D/g, "").slice(-10)
                  return (
                    <Card key={c._id} className="shadow-sm">
                      <CardContent className="p-5 sm:p-6">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div className="space-y-1.5 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-bold text-lg text-foreground">{c.name}</h3>
                              <Badge variant="outline">{c.service}</Badge>
                              {c.company && (
                                <Badge variant="secondary" className="gap-1">
                                  <Building2 className="h-3 w-3" /> {c.company}
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground flex flex-wrap gap-x-4 gap-y-1">
                              <span>📞 {c.phone}</span>
                              <span>✉️ {c.email}</span>
                              <span>🕒 {new Date(c.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
                            </p>
                            <div className="mt-3 p-3 rounded-lg bg-secondary/50 text-xs text-foreground/90 leading-relaxed border">
                              <p className="font-semibold text-primary mb-1">Message:</p>
                              {c.message}
                            </div>
                          </div>

                          <div className="flex sm:flex-col items-center gap-2 shrink-0">
                            <Button asChild size="sm" className="text-xs h-8 bg-[#25D366] hover:bg-[#20ba59] text-white">
                              <a href={`https://wa.me/91${cleanPhone}?text=Hello%20${encodeURIComponent(c.name)}%2C%20thank%20you%20for%20contacting%20ACS%20HR%20Services.`} target="_blank" rel="noopener noreferrer">
                                <MessageCircle className="h-3.5 w-3.5 mr-1" /> WhatsApp
                              </a>
                            </Button>
                            <Button asChild variant="outline" size="sm" className="text-xs h-8">
                              <a href={`tel:${c.phone}`}>
                                <Phone className="h-3.5 w-3.5 mr-1" /> Call
                              </a>
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleDeleteContact(c._id)}
                              className="text-muted-foreground hover:text-destructive h-8 px-2"
                              title="Delete inquiry"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* CHANGE ADMIN PASSWORD DIALOG */}
      <Dialog open={isPasswordModalOpen} onOpenChange={setIsPasswordModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-bold">
              <KeyRound className="h-5 w-5 text-primary" /> Change Admin Password
            </DialogTitle>
            <DialogDescription>
              Update your master password after deployment for maximum security.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleChangePassword} className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label htmlFor="currAdminPass">Current Password</Label>
              <Input
                id="currAdminPass"
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                placeholder="Enter current password..."
                value={currPass}
                onChange={(e) => setCurrPass(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="newAdminPass">New Password (min 6 characters)</Label>
              <Input
                id="newAdminPass"
                name="newPassword"
                type="password"
                autoComplete="new-password"
                placeholder="Enter new strong password..."
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmAdminPass">Confirm New Password</Label>
              <Input
                id="confirmAdminPass"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                placeholder="Re-enter new password..."
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                required
              />
            </div>

            {passError && <p className="text-xs font-semibold text-destructive">{passError}</p>}
            {passSuccess && <p className="text-xs font-semibold text-green-600">{passSuccess}</p>}

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsPasswordModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={passLoading} className="font-semibold">
                {passLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Update Password
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
