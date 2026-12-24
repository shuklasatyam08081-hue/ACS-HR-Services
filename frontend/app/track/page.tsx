"use client"

import { useState, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { 
  Search, 
  CheckCircle2, 
  Clock, 
  Building2, 
  Calendar, 
  Phone, 
  MessageCircle, 
  FileText, 
  ShieldCheck, 
  ArrowRight, 
  AlertCircle, 
  Printer, 
  Briefcase, 
  GraduationCap, 
  UserCheck, 
  Sparkles 
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface CandidateData {
  id: string
  fullName: string
  maskedPhone: string
  jobPreference: string
  education: string
  experienceType: string
  applicationStatus: string
  statusNote: string
  interviewDate?: string
  interviewTime?: string
  interviewLocation?: string
  isFeeVerified: boolean
  registrationDate: string
  lastUpdated: string
}

const STATUS_STAGES = [
  {
    step: 1,
    title: "Registration & Fee Verified",
    desc: "₹1000 fee received and candidate profile created",
    matchKey: ["Registered & Verified", "Screened & Matched", "Resume Shared with Company", "Shortlisted for Interview", "Interview Scheduled", "Selected / Offer Released"]
  },
  {
    step: 2,
    title: "Screening & Profile Matching",
    desc: "ACS recruitment team evaluates skillset & target roles",
    matchKey: ["Screened & Matched", "Resume Shared with Company", "Shortlisted for Interview", "Interview Scheduled", "Selected / Offer Released"]
  },
  {
    step: 3,
    title: "Forwarded to Client HR",
    desc: "Resume actively shared with partner companies",
    matchKey: ["Resume Shared with Company", "Shortlisted for Interview", "Interview Scheduled", "Selected / Offer Released"]
  },
  {
    step: 4,
    title: "Interview & Selection",
    desc: "Client interview scheduling and offer release",
    matchKey: ["Shortlisted for Interview", "Interview Scheduled", "Selected / Offer Released"]
  }
]

export default function TrackApplicationPage() {
  const searchParams = useSearchParams()
  const [mobileNumber, setMobileNumber] = useState("")
  const [loading, setLoading] = useState(false)
  const [candidate, setCandidate] = useState<CandidateData | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [hasSearched, setHasSearched] = useState(false)

  // Check query param if user came with ?mobile=
  useEffect(() => {
    const qMobile = searchParams.get("mobile") || searchParams.get("phone")
    if (qMobile) {
      setMobileNumber(qMobile)
      fetchStatus(qMobile)
    } else {
      const saved = localStorage.getItem("acs_track_mobile")
      if (saved) {
        setMobileNumber(saved)
      }
    }
  }, [searchParams])

  const fetchStatus = async (phone: string) => {
    const clean = phone.replace(/\D/g, "")
    if (clean.length < 10) {
      setErrorMessage("Please enter a valid 10-digit mobile number.")
      return
    }

    setLoading(true)
    setErrorMessage(null)
    setCandidate(null)
    setHasSearched(true)

    try {
      const res = await fetch(`/api/track/${clean}`)
      const data = await res.json()

      if (res.ok && data.success && data.candidate) {
        setCandidate(data.candidate)
        localStorage.setItem("acs_track_mobile", clean)
      } else {
        setErrorMessage(
          data.message || "No registration found with this mobile number. Please verify your number or register now."
        )
      }
    } catch (err) {
      console.error(err)
      setErrorMessage("Unable to connect to server. Please check your internet connection.")
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    fetchStatus(mobileNumber)
  }

  // Determine current active step number (1 to 4)
  const getActiveStep = (status: string) => {
    if (["Shortlisted for Interview", "Interview Scheduled", "Selected / Offer Released"].includes(status)) return 4
    if (status === "Resume Shared with Company") return 3
    if (status === "Screened & Matched") return 2
    return 1
  }

  // Get status color configuration
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Selected / Offer Released":
        return {
          bg: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
          label: "Selected / Offer Released 🎉",
        }
      case "Interview Scheduled":
        return {
          bg: "bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-500/30",
          label: "Interview Scheduled 📅",
        }
      case "Shortlisted for Interview":
        return {
          bg: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-400 border-indigo-500/30",
          label: "Shortlisted for Interview ✨",
        }
      case "Resume Shared with Company":
        return {
          bg: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
          label: "Resume Shared with Client Company 📤",
        }
      case "Screened & Matched":
        return {
          bg: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30",
          label: "Profile Screened & Matched 🎯",
        }
      default:
        return {
          bg: "bg-teal-500/15 text-teal-700 dark:text-teal-400 border-teal-500/30",
          label: "Registration & ₹1000 Fee Verified ✅",
        }
    }
  }

  const activeStep = candidate ? getActiveStep(candidate.applicationStatus) : 1
  const badgeInfo = candidate ? getStatusBadge(candidate.applicationStatus) : null

  // WhatsApp link generator
  const whatsappUrl = candidate
    ? `https://wa.me/919711189713?text=${encodeURIComponent(
        `Hello ACS HR Services, I am ${candidate.fullName} (Registered Mobile: ${candidate.maskedPhone}). I am checking my application status for ${candidate.jobPreference}. Kindly provide an update.`
      )}`
    : "https://wa.me/919711189713"

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Header */}
      <section className="relative overflow-hidden bg-gradient-to-b from-primary/10 via-background to-background py-12 lg:py-16 border-b border-border/40">
        <div className="absolute top-0 left-1/2 w-[800px] h-[400px] bg-primary/20 rounded-full blur-[120px] -translate-x-1/2 -translate-y-1/2 opacity-50 pointer-events-none" />
        <div className="container relative mx-auto px-4 lg:px-8 max-w-4xl text-center space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border bg-background/60 backdrop-blur-sm px-4 py-1.5 shadow-sm">
            <UserCheck className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold text-primary">Candidate Live Portal</span>
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-foreground">
            Track Your Job Placement Status
          </h1>
          <p className="text-muted-foreground text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Check the live progress of your registration, resume dispatch to client companies, and interview schedules in real-time.
          </p>

          {/* Search Box */}
          <div className="pt-4 max-w-xl mx-auto">
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2 shadow-lg rounded-xl p-2 bg-card border border-border">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  id="trackMobile"
                  name="mobile"
                  type="tel"
                  autoComplete="tel"
                  aria-label="Registered mobile number"
                  placeholder="Enter 10-digit registered mobile number..."
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  className="pl-11 h-12 text-base border-0 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent"
                  maxLength={13}
                  required
                />
              </div>
              <Button 
                type="submit" 
                size="lg" 
                disabled={loading}
                className="h-12 px-6 font-semibold shrink-0"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <Clock className="h-4 w-4 animate-spin" /> Checking...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    Track Now <ArrowRight className="h-4 w-4" />
                  </span>
                )}
              </Button>
            </form>

            <p className="text-xs text-muted-foreground mt-2 text-center">
              💡 Tip: Enter the same phone number you provided during your ₹1,000 registration.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <section className="py-10">
        <div className="container mx-auto px-4 lg:px-8 max-w-4xl">
          {/* Error Message */}
          {errorMessage && (
            <Card className="border-destructive/40 bg-destructive/5 mb-8">
              <CardContent className="flex items-start gap-3 p-5">
                <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                <div className="space-y-1 flex-1">
                  <p className="font-semibold text-destructive">Application Not Found</p>
                  <p className="text-sm text-muted-foreground">{errorMessage}</p>
                  <div className="pt-2 flex flex-wrap gap-3">
                    <Button variant="outline" size="sm" asChild>
                      <Link href="/register">Register as Job Seeker (₹1000)</Link>
                    </Button>
                    <Button variant="ghost" size="sm" asChild>
                      <a href="https://wa.me/919711189713" target="_blank" rel="noopener noreferrer">
                        Contact Support on WhatsApp
                      </a>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Candidate Result Card */}
          {candidate && badgeInfo && (
            <div className="space-y-8 animate-in fade-in duration-500">
              {/* Primary Profile & Status Header */}
              <Card className="border-2 shadow-lg overflow-hidden">
                <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-6 sm:p-8 border-b">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 gap-1.5 py-1 px-3">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          ₹1,000 Fee Verified
                        </Badge>
                        <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 py-1 px-3">
                          {candidate.jobPreference}
                        </Badge>
                      </div>
                      <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">
                        {candidate.fullName}
                      </h2>
                      <p className="text-sm text-muted-foreground mt-1 flex flex-wrap gap-x-4 gap-y-1">
                        <span>📞 {candidate.maskedPhone}</span>
                        <span>🎓 {candidate.education}</span>
                        <span>💼 {candidate.experienceType.toUpperCase()}</span>
                      </p>
                    </div>

                    <div className="sm:text-right">
                      <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold block mb-1">
                        Current Application Stage
                      </span>
                      <div className={`inline-block border px-3.5 py-1.5 rounded-full text-sm font-bold ${badgeInfo.bg}`}>
                        {badgeInfo.label}
                      </div>
                    </div>
                  </div>
                </div>

                <CardContent className="p-6 sm:p-8 space-y-8">
                  {/* 4-Step Visual Progress Bar */}
                  <div>
                    <h3 className="text-base font-bold text-foreground mb-6 flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-primary" /> Application Journey Progress
                    </h3>

                    <div className="relative">
                      {/* Connecting line */}
                      <div className="hidden sm:block absolute top-5 left-8 right-8 h-1 bg-border -z-0">
                        <div 
                          className="h-full bg-primary transition-all duration-700 ease-out" 
                          style={{ width: `${((activeStep - 1) / (STATUS_STAGES.length - 1)) * 100}%` }}
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 relative z-10">
                        {STATUS_STAGES.map((s) => {
                          const isDone = s.step < activeStep
                          const isCurrent = s.step === activeStep
                          return (
                            <div 
                              key={s.step} 
                              className={`p-4 rounded-xl border transition-all ${
                                isCurrent 
                                  ? "bg-primary/5 border-primary shadow-sm" 
                                  : isDone 
                                    ? "bg-secondary/40 border-border" 
                                    : "bg-background/40 border-dashed border-border opacity-60"
                              }`}
                            >
                              <div className="flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2 mb-2">
                                <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                                  isDone 
                                    ? "bg-primary text-primary-foreground" 
                                    : isCurrent 
                                      ? "bg-primary text-primary-foreground ring-4 ring-primary/20 animate-pulse" 
                                      : "bg-muted text-muted-foreground"
                                }`}>
                                  {isDone ? <CheckCircle2 className="h-4 w-4" /> : s.step}
                                </div>
                                <p className="font-bold text-sm text-foreground leading-snug">
                                  {s.title}
                                </p>
                              </div>
                              <p className="text-xs text-muted-foreground pl-11 sm:pl-0">
                                {s.desc}
                              </p>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Active Status Details Banner */}
                  <div className="rounded-2xl border bg-gradient-to-br from-card to-secondary/30 p-5 sm:p-6 space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0 mt-0.5">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <div className="space-y-1.5 flex-1">
                        <h4 className="text-base font-bold text-foreground">
                          Latest Update from ACS Placement Cell
                        </h4>
                        <p className="text-sm text-foreground/90 leading-relaxed font-medium">
                          {candidate.statusNote || "Your registration is active. Our placement team is reviewing client openings matching your skillset."}
                        </p>
                        <p className="text-xs text-muted-foreground pt-1">
                          Last Updated: {new Date(candidate.lastUpdated || candidate.registrationDate).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "long",
                            year: "numeric"
                          })}
                        </p>
                      </div>
                    </div>

                    {/* Interview Highlight (if scheduled) */}
                    {(candidate.interviewDate || candidate.applicationStatus === "Interview Scheduled") && (
                      <div className="rounded-xl border border-purple-500/30 bg-purple-500/10 p-4 space-y-2 mt-4">
                        <div className="flex items-center gap-2 text-purple-700 dark:text-purple-300 font-bold text-sm">
                          <Calendar className="h-4 w-4" />
                          <span>Interview Details</span>
                        </div>
                        <div className="grid sm:grid-cols-3 gap-2 text-sm text-foreground">
                          <div>
                            <span className="text-xs text-muted-foreground block">Interview Date</span>
                            <span className="font-semibold">{candidate.interviewDate || "To be confirmed by HR"}</span>
                          </div>
                          <div>
                            <span className="text-xs text-muted-foreground block">Interview Time</span>
                            <span className="font-semibold">{candidate.interviewTime || "11:00 AM onwards"}</span>
                          </div>
                          <div>
                            <span className="text-xs text-muted-foreground block">Venue / Mode</span>
                            <span className="font-semibold">{candidate.interviewLocation || "ACS Corporate Office, Lucknow"}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                    <Button 
                      asChild 
                      className="bg-[#25D366] hover:bg-[#20ba59] text-white font-semibold h-11 px-5 shadow-sm"
                    >
                      <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                        <MessageCircle className="h-4 w-4 mr-2" />
                        Chat with ACS Consultant on WhatsApp
                      </a>
                    </Button>

                    <div className="flex items-center gap-2">
                      <Button variant="outline" asChild className="h-11 flex-1 sm:flex-initial">
                        <a href="tel:+919711189713">
                          <Phone className="h-4 w-4 mr-2" />
                          Call Helpline
                        </a>
                      </Button>
                      <Button 
                        variant="secondary" 
                        onClick={() => window.print()}
                        className="h-11"
                        title="Print Status Slip"
                      >
                        <Printer className="h-4 w-4 mr-1.5" /> Print
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Informational Guidance */}
              <div className="grid sm:grid-cols-2 gap-4">
                <Card className="bg-card/50">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-primary" /> Placement Transparency Policy
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground leading-relaxed">
                    Your profile is being actively processed across our network of pre-screened client companies in Lucknow and Pan-India. For client confidentiality and exclusivity agreements, company names are directly provided during your interview coordination round.
                  </CardContent>
                </Card>

                <Card className="bg-card/50">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <Briefcase className="h-4 w-4 text-primary" /> Next Steps Checklist
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground leading-relaxed">
                    Ensure your registered phone number remains active for coordination calls. Keep 2 hard copies of your updated resume, passport photographs, and educational marksheets ready for your scheduled interview.
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* Initial State (Before searching) */}
          {!candidate && !errorMessage && !loading && (
            <div className="mt-6 grid sm:grid-cols-3 gap-6 text-center">
              <div className="p-6 rounded-2xl bg-secondary/20 border space-y-2">
                <div className="h-10 w-10 mx-auto rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <UserCheck className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-foreground text-sm">Instant Status Check</h3>
                <p className="text-xs text-muted-foreground">
                  No login credentials required. Just use your registered mobile number.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-secondary/20 border space-y-2">
                <div className="h-10 w-10 mx-auto rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <Building2 className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-foreground text-sm">Live Dispatch Updates</h3>
                <p className="text-xs text-muted-foreground">
                  Track when your resume is sent and when client HR shortlists your profile.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-secondary/20 border space-y-2">
                <div className="h-10 w-10 mx-auto rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <Calendar className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-foreground text-sm">Direct Interview Alerts</h3>
                <p className="text-xs text-muted-foreground">
                  Get exact date, timing, and venue details for your upcoming interviews.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
