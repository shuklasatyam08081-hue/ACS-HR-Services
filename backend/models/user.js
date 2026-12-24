const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
  fullName: { type: String, required: true },
  fatherName: { type: String, required: true },
  gender: { type: String, required: true },
  maritalStatus: { type: String, required: true },
  mobileNumber: { type: String, required: true },
  landlineNumber: String,
  permanentAddress: { type: String, required: true },
  currentAddress: { type: String, required: true },
  email: { type: String, required: true },
  emailVerified: { type: Boolean, default: false },
  dateOfBirth: { type: String, required: true },
  languages: { type: String, required: true },
  experienceType: { type: String, required: true },
  companyName: String,
  designation: String,
  currentSalary: String,
  expectedSalary: { type: String, required: true },
  noticePeriod: String,
  education: { type: String, required: true },
  jobPreference: { type: String, required: true },
  termsAccepted: { type: Boolean, required: true },
  transactionId: { type: String, required: true },
  paymentStatus: {
    type: String,
    enum: ["pending", "verified", "rejected"],
    default: "pending"
  },
  paymentNote: { type: String, default: "" },
  paymentVerifiedAt: { type: Date, default: null },
  applicationStatus: {
    type: String,
    enum: [
      "Payment Verification Pending",
      "Payment Rejected / UTR Mismatch",
      "Registered & Verified",
      "Screened & Matched",
      "Resume Shared with Company",
      "Shortlisted for Interview",
      "Interview Scheduled",
      "Selected / Offer Released"
    ],
    default: "Payment Verification Pending"
  },
  statusNote: {
    type: String,
    default: "Your registration has been submitted. Fee verification (₹1,000 UTR check) is pending and may take a little time. Once verified, further stages will appear here."
  },
  interviewDate: { type: String, default: "" },
  interviewTime: { type: String, default: "" },
  interviewLocation: { type: String, default: "" },
  resumeOriginalName: { type: String, default: "" },
  resumeMimeType: { type: String, default: "" },
  resumeData: { type: String, default: "" },
  resumeSize: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model("User", UserSchema);