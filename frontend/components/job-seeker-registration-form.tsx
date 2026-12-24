"use client"

import { useState, useRef, useEffect } from "react"
import Link from "next/link"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  RadioGroup,
  RadioGroupItem,
} from "@/components/ui/radio-group"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle, CheckCircle2, Loader2, FileText, Upload, X, Mail, ShieldCheck } from "lucide-react"

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}$/
const DOB_REGEX = /^\d{4}-\d{2}-\d{2}$/

const formatLocalDate = (date: Date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

const getDobBounds = () => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
  const minDate = new Date(today.getFullYear() - 100, today.getMonth(), today.getDate())
  return {
    today,
    min: formatLocalDate(minDate),
    max: formatLocalDate(yesterday),
  }
}

const isValidPastDob = (value: string) => {
  if (!DOB_REGEX.test(value)) return false
  const [year, month, day] = value.split("-").map(Number)
  const parsed = new Date(year, month - 1, day)
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return false
  }
  const { today } = getDobBounds()
  const minDate = new Date(today.getFullYear() - 100, today.getMonth(), today.getDate())
  return parsed < today && parsed >= minDate
}

const registrationSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  fatherName: z.string().min(2, "Father's name is required"),
  gender: z.enum(["male", "female"], { errorMap: () => ({ message: "Please select gender" }) }),
  maritalStatus: z.enum(["married", "unmarried"], { errorMap: () => ({ message: "Please select marital status" }) }),
  mobileNumber: z.string().min(10, "Please enter a valid mobile number"),
  landlineNumber: z.string().optional(),
  permanentAddress: z.string().min(10, "Permanent address is required"),
  currentAddress: z.string().min(10, "Current address is required"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .regex(EMAIL_REGEX, "Please enter a valid email address (e.g. name@gmail.com)"),
  dateOfBirth: z
    .string()
    .min(1, "Date of birth is required")
    .refine(isValidPastDob, {
      message: "Date of birth must be a valid date before today (within the last 100 years)",
    }),
  languages: z.string().min(1, "Please mention languages"),
  experienceType: z.enum(["current", "previous", "fresher"], { errorMap: () => ({ message: "Please select experience type" }) }),
  companyName: z.string().optional(),
  designation: z.string().optional(),
  currentSalary: z.string().optional(),
  expectedSalary: z.string().min(1, "Expected salary is required"),
  noticePeriod: z.string().optional(),
  education: z.string().min(1, "Education details are required"),
  jobPreference: z.string().min(1, "Please specify job preference"),
  termsAccepted: z.boolean().refine(val => val === true, { message: "You must accept the terms and conditions" }),
  transactionId: z.string().regex(/^\d{12}$/, "Please enter a valid 12-digit UTR number"),
})

type RegistrationFormData = z.infer<typeof registrationSchema>

export function JobSeekerRegistrationForm() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [submittedEmail, setSubmittedEmail] = useState("")
  const [currentStep, setCurrentStep] = useState(1)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [sameAsPermament, setSameAsPermanent] = useState(false)
  const [resumeFile, setResumeFile] = useState<File | null>(null)
  const [resumeError, setResumeError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Email OTP Verification state
  const [otpSent, setOtpSent] = useState(false)
  const [otpValue, setOtpValue] = useState("")
  const [otpSending, setOtpSending] = useState(false)
  const [otpVerifying, setOtpVerifying] = useState(false)
  const [otpCooldown, setOtpCooldown] = useState(0)
  const [otpMessage, setOtpMessage] = useState<string | null>(null)
  const [otpError, setOtpError] = useState<string | null>(null)
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null)
  const [emailVerificationToken, setEmailVerificationToken] = useState<string | null>(null)

  const dobBounds = getDobBounds()

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    getValues,
    formState: { errors },
    reset,
    trigger,
  } = useForm<RegistrationFormData>({
    resolver: zodResolver(registrationSchema),
    mode: "onTouched",
  })

  const formValues = watch()
  const experienceType = watch("experienceType")
  const permanentAddress = watch("permanentAddress")
  const emailValue = watch("email") || ""
  const normalizedEmail = emailValue.trim().toLowerCase()
  const isEmailFormatValid = EMAIL_REGEX.test(normalizedEmail)
  const isEmailVerified = Boolean(
    verifiedEmail && emailVerificationToken && normalizedEmail === verifiedEmail
  )

  // Countdown timer for Resend OTP
  useEffect(() => {
    if (otpCooldown <= 0) return
    const timer = setInterval(() => {
      setOtpCooldown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [otpCooldown])

  // Clear any legacy saved form draft on mount so every new user starts with a clean form
  useEffect(() => {
    try {
      localStorage.removeItem("acs_registration_draft")
      localStorage.removeItem("acs_registration_step")
      localStorage.removeItem("acs_email_verification")
    } catch (e) {
      console.error("Failed to clear legacy draft:", e)
    }
  }, [])

  // Reset verification if user edits email to a different address
  useEffect(() => {
    if (verifiedEmail && normalizedEmail !== verifiedEmail) {
      setVerifiedEmail(null)
      setEmailVerificationToken(null)
      setOtpSent(false)
      setOtpValue("")
      setOtpMessage(null)
    }
  }, [normalizedEmail, verifiedEmail])

  const handleSendOtp = async () => {
    setOtpError(null)
    setOtpMessage(null)

    const validEmail = await trigger("email")
    if (!validEmail || !isEmailFormatValid) {
      setOtpError("Please enter a valid email address first (e.g. name@gmail.com).")
      return
    }

    setOtpSending(true)
    try {
      const res = await fetch("/api/email/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setOtpSent(true)
        setOtpValue("")
        setOtpCooldown(30)
        setOtpMessage(data.message || "OTP sent! Check your Inbox or Spam folder.")
      } else if (res.status === 429 && data.cooldownActive) {
        setOtpSent(true)
        setOtpCooldown(Number(data.retryAfterSeconds) || 30)
        setOtpError(null)
        setOtpMessage(data.message || "OTP already sent! Please check your email and enter it below.")
      } else {
        setOtpError(data.message || "Failed to send OTP. Please check your email address.")
      }
    } catch (err) {
      console.error("Send OTP error:", err)
      setOtpError("Unable to reach server. Please try again.")
    } finally {
      setOtpSending(false)
    }
  }

  const handleVerifyOtp = async () => {
    setOtpError(null)
    setOtpMessage(null)

    const cleanOtp = otpValue.trim()
    if (!/^\d{6}$/.test(cleanOtp)) {
      setOtpError("Please enter the 6-digit OTP sent to your email.")
      return
    }

    setOtpVerifying(true)
    try {
      const res = await fetch("/api/email/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail, otp: cleanOtp }),
      })
      const data = await res.json()
      if (res.ok && data.success && data.verificationToken) {
        setVerifiedEmail(normalizedEmail)
        setEmailVerificationToken(data.verificationToken)
        setOtpSent(false)
        setOtpValue("")
        setOtpMessage("Email verified successfully!")
        setValue("email", normalizedEmail, { shouldValidate: true })
      } else {
        setOtpError(data.message || "Invalid or expired OTP.")
      }
    } catch (err) {
      console.error("Verify OTP error:", err)
      setOtpError("Unable to verify OTP. Please try again.")
    } finally {
      setOtpVerifying(false)
    }
  }

  const handleChangeEmail = () => {
    setVerifiedEmail(null)
    setEmailVerificationToken(null)
    setOtpSent(false)
    setOtpValue("")
    setOtpMessage(null)
    setOtpError(null)
  }

  // Handle "Same as Permanent Address" checkbox
  const handleSameAddress = (checked: boolean) => {
    setSameAsPermanent(checked)
    if (checked) {
      const pAddr = getValues("permanentAddress")
      setValue("currentAddress", pAddr, { shouldValidate: true })
    }
  }

  // Keep current address in sync when permanent changes and checkbox is on
  const handlePermanentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (sameAsPermament) {
      setValue("currentAddress", e.target.value, { shouldValidate: true })
    }
  }

  // Handle resume file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    setResumeError(null)
    if (!file) return

    const allowedTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ]
    if (!allowedTypes.includes(file.type)) {
      setResumeError("Only PDF, DOC, or DOCX files are allowed.")
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setResumeError("File size must be less than 5MB.")
      return
    }
    setResumeFile(file)
  }

  const handleNext = async () => {
    let fieldsToValidate: any[] = [];
    if (currentStep === 1) fieldsToValidate = ['fullName', 'fatherName', 'gender', 'maritalStatus', 'mobileNumber', 'email', 'dateOfBirth', 'permanentAddress', 'currentAddress', 'languages'];
    if (currentStep === 2) fieldsToValidate = ['experienceType', 'expectedSalary'];
    if (currentStep === 3) fieldsToValidate = ['education', 'jobPreference', 'termsAccepted'];
    
    const isStepValid = await trigger(fieldsToValidate);
    if (!isStepValid) return;

    if (currentStep === 1 && !isEmailVerified) {
      setOtpError("Please verify your email address with OTP before proceeding.");
      document.getElementById("email")?.focus();
      return;
    }

    if (currentStep === 1 && !resumeFile) {
      setResumeError("Please upload your CV / Resume (PDF, DOC, or DOCX · Max 5MB).");
      document.getElementById("resumeUploadSection")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setCurrentStep(currentStep + 1);
  }

  const onSubmit = async (data: RegistrationFormData) => {
    if (!isEmailVerified || !emailVerificationToken) {
      setCurrentStep(1)
      setOtpError("Please verify your email address with OTP before submitting registration.")
      setSubmitError("Email verification is required to complete registration.")
      return
    }

    if (!resumeFile) {
      setCurrentStep(1)
      setResumeError("Please upload your CV / Resume (PDF, DOC, or DOCX · Max 5MB).")
      setSubmitError("CV / Resume upload is required to complete registration.")
      return
    }

    setIsSubmitting(true)
    setSubmitError(null)
    
    try {
      // Use FormData to support file upload
      const formData = new FormData()
      Object.entries(data).forEach(([key, value]) => {
        formData.append(key, key === "email" ? String(value).trim().toLowerCase() : String(value))
      })
      formData.append("emailVerificationToken", emailVerificationToken)
      formData.append("resume", resumeFile)

      const response = await fetch("/api/register", {
        method: "POST",
        body: formData,
        // Don't set Content-Type — browser sets it with boundary for FormData
      });

      const result = await response.json();

      if (response.ok && result.success) {
        // Clear all form fields & state so the next user starts completely fresh
        localStorage.removeItem("acs_registration_draft")
        localStorage.removeItem("acs_registration_step")
        localStorage.removeItem("acs_email_verification")
        reset({
          fullName: "",
          fatherName: "",
          mobileNumber: "",
          landlineNumber: "",
          permanentAddress: "",
          currentAddress: "",
          email: "",
          dateOfBirth: "",
          languages: "",
          companyName: "",
          designation: "",
          currentSalary: "",
          expectedSalary: "",
          noticePeriod: "",
          education: "",
          jobPreference: "",
          termsAccepted: false,
          transactionId: "",
        })
        setCurrentStep(1)
        setResumeFile(null)
        setResumeError(null)
        setSameAsPermanent(false)
        setVerifiedEmail(null)
        setEmailVerificationToken(null)
        setOtpSent(false)
        setOtpValue("")
        setOtpCooldown(0)
        setOtpMessage(null)
        setOtpError(null)
        if (fileInputRef.current) fileInputRef.current.value = ""
        setSubmittedEmail(data.email.trim().toLowerCase())
        localStorage.removeItem("acs_track_mobile")
        setIsSubmitted(true);
      } else {
        const msg = result.message || "Failed to register. Please try again."
        if (/verify your email|valid email/i.test(msg)) {
          handleChangeEmail()
          setCurrentStep(1)
          setOtpError(msg)
        } else if (/resume|cv/i.test(msg)) {
          setCurrentStep(1)
          setResumeError(msg)
        }
        setSubmitError(msg);
      }
    } catch (error) {
      console.error("Registration error:", error);
      setSubmitError("Failed to connect to the server. Please check your connection.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isSubmitted) {
    return (
      <Card className="border-2 border-amber-500/30 shadow-xl overflow-hidden">
        <div className="bg-amber-500/5 p-6 sm:p-8 flex flex-col items-center justify-center text-center border-b">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <CheckCircle className="h-10 w-10" />
          </div>
          <h3 className="text-2xl font-bold text-foreground">Registration Submitted!</h3>
          <p className="mt-2 max-w-lg text-muted-foreground text-sm leading-relaxed">
            Thank you for registering with ACS HR Services. Our team is verifying your submitted ₹1,000 payment (UTR) against our bank/UPI statement. <strong className="text-foreground">Fee verification takes a little time</strong> — once verified, you will receive an email acknowledgement and your next stages will be visible in the Live Tracking Portal.
          </p>
          <p className="mt-2 max-w-lg text-xs text-muted-foreground">
            If your UTR / payment does not match, an acknowledgement email will be sent to you with instructions.
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-amber-500/10 px-4 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 border border-amber-500/30">
            ⏳ Fee Verification Pending • Check Track Portal for Updates
          </div>
        </div>

        <CardContent className="flex flex-col sm:flex-row items-center justify-center gap-4 py-8 px-6 bg-card">
          <Button asChild size="lg" className="w-full sm:w-auto font-semibold">
            <Link href={`/track?email=${encodeURIComponent(submittedEmail)}`}>
              Track Your Application Live 🚀
            </Link>
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => {
              setIsSubmitted(false)
              reset()
              setCurrentStep(1)
              setResumeFile(null)
              setSameAsPermanent(false)
            }}
            className="w-full sm:w-auto"
          >
            Register Another Candidate
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="w-full max-w-4xl">
      <Card className="border-2">
        <CardHeader className="p-4 sm:p-6">
          <div className="flex items-center gap-3">
            <FileText className="h-6 w-6 text-primary shrink-0" />
            <div className="min-w-0">
              <CardTitle>Job Seeker Registration</CardTitle>
              <CardDescription>
                Step {currentStep} of 4 - Complete all fields and pay the registration fee
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
            {/* Step 1: Personal Information */}
            {currentStep >= 1 && (
              <div className="space-y-6 pb-6 border-b last:border-b-0">
                <h3 className="text-lg font-semibold text-foreground">Personal Information</h3>
                
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Candidate Full Name *</Label>
                    <Input
                      id="fullName"
                      autoComplete="name"
                      placeholder="John Doe"
                      {...register("fullName")}
                      className={errors.fullName ? "border-destructive" : ""}
                    />
                    {errors.fullName && (
                      <p className="text-sm text-destructive">{errors.fullName.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="fatherName">Father's Name *</Label>
                    <Input
                      id="fatherName"
                      autoComplete="off"
                      placeholder="Father's Full Name"
                      {...register("fatherName")}
                      className={errors.fatherName ? "border-destructive" : ""}
                    />
                    {errors.fatherName && (
                      <p className="text-sm text-destructive">{errors.fatherName.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Gender *</Label>
                    <Controller
                      name="gender"
                      control={control}
                      render={({ field }) => (
                        <RadioGroup
                          value={field.value}
                          onValueChange={field.onChange}
                          className="grid grid-cols-2 gap-2.5"
                        >
                          <Label
                            htmlFor="male"
                            className={`flex items-center gap-2.5 cursor-pointer rounded-lg border px-3 py-2.5 transition-colors ${
                              field.value === "male"
                                ? "border-primary bg-primary/5 text-foreground"
                                : "border-input hover:bg-secondary/50"
                            }`}
                          >
                            <RadioGroupItem value="male" id="male" className="h-4 w-4 shrink-0" />
                            <span className="font-medium text-sm">Male</span>
                          </Label>
                          <Label
                            htmlFor="female"
                            className={`flex items-center gap-2.5 cursor-pointer rounded-lg border px-3 py-2.5 transition-colors ${
                              field.value === "female"
                                ? "border-primary bg-primary/5 text-foreground"
                                : "border-input hover:bg-secondary/50"
                            }`}
                          >
                            <RadioGroupItem value="female" id="female" className="h-4 w-4 shrink-0" />
                            <span className="font-medium text-sm">Female</span>
                          </Label>
                        </RadioGroup>
                      )}
                    />
                    {errors.gender && (
                      <p className="text-sm text-destructive">{errors.gender.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Marital Status *</Label>
                    <Controller
                      name="maritalStatus"
                      control={control}
                      render={({ field }) => (
                        <RadioGroup
                          value={field.value}
                          onValueChange={field.onChange}
                          className="grid grid-cols-2 gap-2.5"
                        >
                          <Label
                            htmlFor="married"
                            className={`flex items-center gap-2.5 cursor-pointer rounded-lg border px-3 py-2.5 transition-colors ${
                              field.value === "married"
                                ? "border-primary bg-primary/5 text-foreground"
                                : "border-input hover:bg-secondary/50"
                            }`}
                          >
                            <RadioGroupItem value="married" id="married" className="h-4 w-4 shrink-0" />
                            <span className="font-medium text-sm">Married</span>
                          </Label>
                          <Label
                            htmlFor="unmarried"
                            className={`flex items-center gap-2.5 cursor-pointer rounded-lg border px-3 py-2.5 transition-colors ${
                              field.value === "unmarried"
                                ? "border-primary bg-primary/5 text-foreground"
                                : "border-input hover:bg-secondary/50"
                            }`}
                          >
                            <RadioGroupItem value="unmarried" id="unmarried" className="h-4 w-4 shrink-0" />
                            <span className="font-medium text-sm">Unmarried</span>
                          </Label>
                        </RadioGroup>
                      )}
                    />
                    {errors.maritalStatus && (
                      <p className="text-sm text-destructive">{errors.maritalStatus.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="mobileNumber">Mobile Number *</Label>
                    <Input
                      id="mobileNumber"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+91 98765 43210"
                      {...register("mobileNumber")}
                      className={errors.mobileNumber ? "border-destructive" : ""}
                    />
                    {errors.mobileNumber && (
                      <p className="text-sm text-destructive">{errors.mobileNumber.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="landlineNumber">Home Landline/Mobile Number</Label>
                    <Input
                      id="landlineNumber"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+91 522 XXXX XXXX"
                      {...register("landlineNumber")}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="email">Email ID (OTP Verified) *</Label>
                      {isEmailVerified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                          <ShieldCheck className="h-3 w-3" /> Verified
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col min-[380px]:flex-row gap-2">
                      <Input
                        id="email"
                        type="email"
                        autoComplete="email"
                        placeholder="yourname@gmail.com"
                        readOnly={isEmailVerified}
                        {...register("email")}
                        className={`${errors.email ? "border-destructive" : isEmailVerified ? "border-emerald-500/50 bg-emerald-500/5" : ""}`}
                      />
                      {isEmailVerified ? (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleChangeEmail}
                          className="shrink-0 text-xs"
                        >
                          Change
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={handleSendOtp}
                          disabled={otpSending || otpCooldown > 0 || !isEmailFormatValid}
                          className="shrink-0 text-xs font-semibold"
                        >
                          {otpSending ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : otpCooldown > 0 ? (
                            `${otpCooldown}s`
                          ) : otpSent ? (
                            "Resend"
                          ) : (
                            <>
                              <Mail className="h-3.5 w-3.5 mr-1" />
                              Send OTP
                            </>
                          )}
                        </Button>
                      )}
                    </div>

                    {errors.email && (
                      <p className="text-sm text-destructive">{errors.email.message}</p>
                    )}

                    {/* OTP Entry Box */}
                    {otpSent && !isEmailVerified && (
                      <div className="rounded-lg border border-primary/25 bg-primary/5 p-3 space-y-2 mt-2">
                        <Label htmlFor="emailOtp" className="text-xs font-semibold text-foreground">
                          Enter 6-digit OTP sent to {normalizedEmail}
                        </Label>
                        <div className="flex flex-col min-[380px]:flex-row gap-2">
                          <Input
                            id="emailOtp"
                            name="emailOtp"
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={6}
                            placeholder="123456"
                            value={otpValue}
                            onChange={(e) => setOtpValue(e.target.value.replace(/\D/g, "").slice(0, 6))}
                            className="font-mono tracking-widest text-center bg-background"
                          />
                          <Button
                            type="button"
                            onClick={handleVerifyOtp}
                            disabled={otpVerifying || otpValue.length !== 6}
                            className="shrink-0 text-xs font-semibold"
                          >
                            {otpVerifying ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                            )}
                            Verify
                          </Button>
                        </div>
                      </div>
                    )}

                    {otpMessage && !otpError && (
                      <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        {otpMessage}
                      </p>
                    )}
                    {otpError && (
                      <p className="text-xs font-medium text-destructive">{otpError}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dateOfBirth">Date of Birth *</Label>
                    <Input
                      id="dateOfBirth"
                      type="date"
                      autoComplete="bday"
                      min={dobBounds.min}
                      max={dobBounds.max}
                      {...register("dateOfBirth")}
                      className={errors.dateOfBirth ? "border-destructive" : ""}
                    />
                    {errors.dateOfBirth && (
                      <p className="text-sm text-destructive">{errors.dateOfBirth.message}</p>
                    )}
                  </div>
                </div>

                {/* Permanent Address */}
                <div className="space-y-2">
                  <Label htmlFor="permanentAddress">Permanent Address *</Label>
                  <Textarea
                    id="permanentAddress"
                    autoComplete="street-address"
                    placeholder="Street, City, State, Postal Code"
                    rows={2}
                    {...register("permanentAddress", {
                      onChange: handlePermanentChange,
                    })}
                    className={errors.permanentAddress ? "border-destructive" : ""}
                  />
                  {errors.permanentAddress && (
                    <p className="text-sm text-destructive">{errors.permanentAddress.message}</p>
                  )}
                </div>

                {/* Current Address with "Same as Permanent" checkbox */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label htmlFor="currentAddress">Current Address *</Label>
                    <label
                      htmlFor="sameAsPermanent"
                      className="flex items-center gap-2 cursor-pointer select-none text-xs sm:text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <input
                        type="checkbox"
                        id="sameAsPermanent"
                        checked={sameAsPermament}
                        onChange={(e) => handleSameAddress(e.target.checked)}
                        className="h-4 w-4 shrink-0 rounded border-border accent-primary cursor-pointer"
                      />
                      Same as Permanent Address
                    </label>
                  </div>
                  <Textarea
                    id="currentAddress"
                    autoComplete="street-address"
                    placeholder="Street, City, State, Postal Code"
                    rows={2}
                    {...register("currentAddress")}
                    disabled={sameAsPermament}
                    className={`${errors.currentAddress ? "border-destructive" : ""} ${sameAsPermament ? "bg-secondary/50 text-muted-foreground" : ""}`}
                  />
                  {errors.currentAddress && (
                    <p className="text-sm text-destructive">{errors.currentAddress.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="languages">Language Knowledge *</Label>
                  <Input
                    id="languages"
                    autoComplete="off"
                    placeholder="e.g., English, Hindi, Marathi"
                    {...register("languages")}
                    className={errors.languages ? "border-destructive" : ""}
                  />
                  {errors.languages && (
                    <p className="text-sm text-destructive">{errors.languages.message}</p>
                  )}
                </div>

                {/* CV / Resume Upload (Required) */}
                <div id="resumeUploadSection" className="space-y-2">
                  <Label htmlFor="resumeUpload">Upload CV / Resume * <span className="text-muted-foreground font-normal">(Required — PDF, DOC, DOCX · Max 5MB)</span></Label>
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className={`relative flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 cursor-pointer transition-colors
                      ${resumeFile
                        ? "border-primary/50 bg-primary/5"
                        : resumeError
                          ? "border-destructive bg-destructive/5"
                          : "border-border hover:border-primary/40 hover:bg-secondary/30"}
                    `}
                  >
                    <input
                      ref={fileInputRef}
                      id="resumeUpload"
                      name="resume"
                      type="file"
                      accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                    {resumeFile ? (
                      <div className="flex items-center gap-3 w-full justify-center">
                        <FileText className="h-8 w-8 text-primary shrink-0" />
                        <div className="text-left min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{resumeFile.name}</p>
                          <p className="text-xs text-muted-foreground">{(resumeFile.size / 1024).toFixed(1)} KB</p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setResumeFile(null)
                            if (fileInputRef.current) fileInputRef.current.value = ""
                          }}
                          className="ml-auto p-1 rounded-full hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <Upload className="h-8 w-8 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground text-center">
                          <span className="font-medium text-primary">Click to upload</span> your CV or Resume
                        </p>
                        <p className="text-xs text-muted-foreground">PDF, DOC or DOCX up to 5MB</p>
                      </>
                    )}
                  </div>
                  {resumeError && (
                    <p className="text-sm text-destructive">{resumeError}</p>
                  )}
                </div>
              </div>
            )}

            {/* Step 2: Employment Details */}
            {currentStep >= 2 && (
              <div className="space-y-6 pb-6 border-b last:border-b-0">
                <h3 className="text-lg font-semibold text-foreground">Employment Details</h3>

                <div className="space-y-2">
                  <Label>Job Experience *</Label>
                  <Controller
                    name="experienceType"
                    control={control}
                    render={({ field }) => (
                      <RadioGroup
                        value={field.value}
                        onValueChange={field.onChange}
                        className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
                      >
                        <Label
                          htmlFor="current"
                          className={`flex items-center gap-2.5 cursor-pointer rounded-lg border px-3 py-2.5 transition-colors ${
                            field.value === "current"
                              ? "border-primary bg-primary/5 text-foreground"
                              : "border-input hover:bg-secondary/50"
                          }`}
                        >
                          <RadioGroupItem value="current" id="current" className="h-4 w-4 shrink-0" />
                          <span className="font-medium text-sm">Currently Employed</span>
                        </Label>
                        <Label
                          htmlFor="previous"
                          className={`flex items-center gap-2.5 cursor-pointer rounded-lg border px-3 py-2.5 transition-colors ${
                            field.value === "previous"
                              ? "border-primary bg-primary/5 text-foreground"
                              : "border-input hover:bg-secondary/50"
                          }`}
                        >
                          <RadioGroupItem value="previous" id="previous" className="h-4 w-4 shrink-0" />
                          <span className="font-medium text-sm">Previously Employed</span>
                        </Label>
                        <Label
                          htmlFor="fresher"
                          className={`flex items-center gap-2.5 cursor-pointer rounded-lg border px-3 py-2.5 transition-colors ${
                            field.value === "fresher"
                              ? "border-primary bg-primary/5 text-foreground"
                              : "border-input hover:bg-secondary/50"
                          }`}
                        >
                          <RadioGroupItem value="fresher" id="fresher" className="h-4 w-4 shrink-0" />
                          <span className="font-medium text-sm">Fresher</span>
                        </Label>
                      </RadioGroup>
                    )}
                  />
                  {errors.experienceType && (
                    <p className="text-sm text-destructive">{errors.experienceType.message}</p>
                  )}
                </div>

                {experienceType !== "fresher" && (
                  <div className="grid gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="companyName">Employer/Company Name</Label>
                      <Input
                        id="companyName"
                        autoComplete="organization"
                        placeholder="Company Name"
                        {...register("companyName")}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="designation">Designation</Label>
                      <Input
                        id="designation"
                        autoComplete="organization-title"
                        placeholder="Job Title"
                        {...register("designation")}
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="currentSalary">Salary (Monthly)</Label>
                        <Input
                          id="currentSalary"
                          type="number"
                          placeholder="₹"
                          {...register("currentSalary")}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="noticePeriod">Notice Period (Days)</Label>
                        <Input
                          id="noticePeriod"
                          type="number"
                          placeholder="Days"
                          {...register("noticePeriod")}
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="expectedSalary">Expected Salary (Monthly) *</Label>
                  <Input
                    id="expectedSalary"
                    type="number"
                    placeholder="₹"
                    {...register("expectedSalary")}
                    className={errors.expectedSalary ? "border-destructive" : ""}
                  />
                  {errors.expectedSalary && (
                    <p className="text-sm text-destructive">{errors.expectedSalary.message}</p>
                  )}
                </div>
              </div>
            )}

            {/* Step 3: Education & Preferences */}
            {currentStep >= 3 && (
              <div className="space-y-6 pb-6">
                <h3 className="text-lg font-semibold text-foreground">Education & Job Preferences</h3>

                <div className="space-y-2">
                  <Label htmlFor="education">Education Detail *</Label>
                  <Input
                    id="education"
                    placeholder="e.g., B.Tech (Computer Science), MBA, etc."
                    {...register("education")}
                    className={errors.education ? "border-destructive" : ""}
                  />
                  {errors.education && (
                    <p className="text-sm text-destructive">{errors.education.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="jobPreference">Looking for Job Like: *</Label>
                  <Textarea
                    id="jobPreference"
                    placeholder="e.g., Senior Software Developer, Accounts Manager, Marketing Executive, etc."
                    rows={3}
                    {...register("jobPreference")}
                    className={errors.jobPreference ? "border-destructive" : ""}
                  />
                  {errors.jobPreference && (
                    <p className="text-sm text-destructive">{errors.jobPreference.message}</p>
                  )}
                </div>

                <div className="space-y-3 rounded-lg bg-secondary/50 p-4">
                  <h4 className="font-semibold text-foreground">Terms & Conditions</h4>
                  <div className="max-h-40 overflow-y-auto space-y-2 text-sm text-muted-foreground">
                    <p>• Registration fee: ₹1000</p>
                    <p>• First month salary (30-50% of CTC) to be paid as recruitment charges after selection</p>
                    <p>• Personality Development Training: ₹1,500 for 15 days</p>
                    <p>• Offer letter property remains with ACS HR Services until full payment</p>
                    <p>• Your profile will not be deleted in any situation</p>
                    <p>• You agree to share contact details with recruiters and receive recruitment-related communications</p>
                  </div>
                  <div className="flex items-start space-x-2 pt-4">
                    <Controller
                      name="termsAccepted"
                      control={control}
                      render={({ field }) => (
                        <input
                          type="checkbox"
                          id="terms"
                          checked={field.value || false}
                          onChange={field.onChange}
                          className="mt-1"
                        />
                      )}
                    />
                    <Label htmlFor="terms" className="font-normal cursor-pointer">
                      I have read and agree with all terms and conditions
                    </Label>
                  </div>
                  {errors.termsAccepted && (
                    <p className="text-sm text-destructive">{errors.termsAccepted.message}</p>
                  )}
                </div>
              </div>
            )}

            {/* Step 4: Payment */}
            {currentStep >= 4 && (
              <div className="space-y-6 pb-6">
                <h3 className="text-lg font-semibold text-foreground">Payment - ₹1000</h3>
                <p className="text-sm text-muted-foreground">Please pay the registration fee to complete your profile.</p>
                
                <div className="flex flex-col items-center p-6 bg-secondary/30 rounded-lg border border-border space-y-4">
                  <img 
                    src="/qr-code.png" 
                    alt="UPI QR Code" 
                    className="w-48 h-48 rounded-md bg-white p-2 border"
                  />
                  <p className="font-medium text-foreground text-center">Scan with any UPI App<br/>(GPay, PhonePe, Paytm)</p>
                  
                  <div className="w-full max-w-sm flex items-center gap-4 my-2">
                    <div className="h-px bg-border flex-1"></div>
                    <span className="text-xs text-muted-foreground uppercase font-semibold">OR</span>
                    <div className="h-px bg-border flex-1"></div>
                  </div>

                  <div className="w-full max-w-xs flex flex-col items-center gap-2">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pay to UPI ID</span>
                    <div className="flex w-full items-center gap-2 rounded-lg border bg-background p-2 pr-1 shadow-sm">
                      <code className="flex-1 select-all px-2 text-center text-sm font-semibold text-foreground tracking-wide">
                        9711189713@hdfc
                      </code>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => navigator.clipboard.writeText("9711189713@hdfc")}
                        className="text-xs font-medium shrink-0"
                      >
                        Copy
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 mt-6">
                  <Label htmlFor="transactionId">Enter UTR / Transaction ID (12 Digits) *</Label>
                  <Input
                    id="transactionId"
                    placeholder="e.g. 312345678901"
                    {...register("transactionId")}
                    className={errors.transactionId ? "border-destructive" : ""}
                  />
                  {errors.transactionId && (
                    <p className="text-sm text-destructive">{errors.transactionId.message}</p>
                  )}
                  <p className="text-xs text-muted-foreground">After successful payment, enter the 12-digit UTR or Transaction ID here to verify your payment.</p>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            {submitError && (
              <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
                {submitError}
              </div>
            )}
            <div className="flex gap-3 pt-6">
              {currentStep > 1 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCurrentStep(currentStep - 1)}
                >
                  Previous
                </Button>
              )}
              {currentStep < 4 ? (
                <Button
                  type="button"
                  onClick={handleNext}
                  className="ml-auto"
                >
                  {currentStep === 3 ? "Proceed to Payment" : "Next"}
                </Button>
              ) : (
                <Button type="submit" disabled={isSubmitting} className="ml-auto">
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    "Submit Registration"
                  )}
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
