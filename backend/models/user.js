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
  applicationStatus: {
    type: String,
    enum: [
      "Registered & Verified",
      "Screened & Matched",
      "Resume Shared with Company",
      "Shortlisted for Interview",
      "Interview Scheduled",
      "Selected / Offer Released"
    ],
    default: "Registered & Verified"
  },
  statusNote: {
    type: String,
    default: "Your registration fee of ₹1,000 has been verified. Our HR team is reviewing your profile and sharing it with matching partner companies."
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