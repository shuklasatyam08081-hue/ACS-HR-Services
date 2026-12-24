const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const User = require("./models/user");
const Job = require("./models/job");
const Contact = require("./models/contact");
const Payment = require("./models/payment");
const Admin = require("./models/admin");
const EmailOtp = require("./models/emailOtp");
const nodemailer = require("nodemailer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const dns = require("dns").promises;
const multer = require("multer");

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}$/;
const DOB_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const validateDateOfBirth = (dobStr) => {
  const value = String(dobStr || "").trim();
  if (!DOB_REGEX.test(value)) {
    return { valid: false, message: "Please enter a valid date of birth (YYYY-MM-DD)." };
  }
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return { valid: false, message: "Please enter a valid calendar date of birth." };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (parsed >= today) {
    return { valid: false, message: "Date of birth must be before today's date." };
  }

  const minAllowed = new Date(today.getFullYear() - 100, today.getMonth(), today.getDate());
  if (parsed < minAllowed) {
    return { valid: false, message: "Please enter a realistic date of birth (within the last 100 years)." };
  }

  return { valid: true };
};
const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const OTP_COOLDOWN_MS = 30 * 1000; // 30 seconds
const VERIFICATION_TOKEN_EXPIRY_MS = 60 * 60 * 1000; // 1 hour
const MAX_OTP_ATTEMPTS = 5;

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();
const hashValue = (value) => crypto.createHash("sha256").update(String(value)).digest("hex");
const hasValidEmailCredentials = () =>
  Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS && process.env.EMAIL_PASS !== "your_app_password");
const createMailTransporter = () =>
  nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

// Multer — store uploaded resume in memory (no disk writes needed)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    const allowed = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF, DOC, DOCX files are allowed"));
    }
  },
});

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Seed default admin function
const seedAdmin = async () => {
  try {
    const adminCount = await Admin.countDocuments();
    if (adminCount === 0) {
      const defaultPassword = "admin123";
      const hash = crypto.createHash("sha256").update(defaultPassword).digest("hex");
      await Admin.create({
        username: "admin",
        passwordHash: hash
      });
      console.log("ℹ️ Default admin seeded (username: admin, password: admin123)");
    }
  } catch (err) {
    console.error("❌ Error seeding admin:", err.message);
  }
};

// MongoDB Connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("✅ MongoDB Connected");
    await seedAdmin();
  })
  .catch((err) => {
    console.error("❌ MongoDB Connection Error:", err.message);
  });

// Home Route
app.get("/", (req, res) => {
  res.send("🚀 ACS HR Services Backend is Running...");
});

// API Route
app.get("/api", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to the ACS HR Services API",
  });
});

// ===== EMAIL VERIFICATION (OTP) ROUTES =====

// Send 6-digit OTP to candidate's email
app.post("/api/email/send-otp", async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);

    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address (e.g. yourname@gmail.com).",
      });
    }

    // Check that domain actually has MX records (can receive emails)
    const domain = email.split("@")[1];
    try {
      const mxRecords = await dns.resolveMx(domain);
      if (!mxRecords || mxRecords.length === 0) {
        return res.status(400).json({
          success: false,
          message: `The email domain "${domain}" cannot receive emails. Please use a valid email address.`,
        });
      }
    } catch (dnsErr) {
      if (dnsErr && (dnsErr.code === "ENOTFOUND" || dnsErr.code === "ENODATA" || dnsErr.code === "SERVFAIL")) {
        return res.status(400).json({
          success: false,
          message: `The email domain "${domain}" does not exist or cannot receive emails.`,
        });
      }
      // For transient DNS timeouts, allow nodemailer delivery to be the source of truth
      console.warn("MX lookup warning for", domain, dnsErr.code || dnsErr.message);
    }

    // Enforce resend cooldown (only if an active unexpired OTP exists)
    const existing = await EmailOtp.findOne({ email });
    if (existing && existing.lastSentAt && existing.otpHash && existing.expiresAt && existing.expiresAt.getTime() > Date.now()) {
      const elapsed = Date.now() - existing.lastSentAt.getTime();
      if (elapsed < OTP_COOLDOWN_MS) {
        const waitSec = Math.ceil((OTP_COOLDOWN_MS - elapsed) / 1000);
        return res.status(429).json({
          success: false,
          cooldownActive: true,
          retryAfterSeconds: waitSec,
          message: `OTP already sent to your email. Please enter it below or wait ${waitSec}s to resend.`,
        });
      }
    }

    if (!hasValidEmailCredentials()) {
      return res.status(503).json({
        success: false,
        message: "Email verification service is currently unavailable. Please contact support.",
      });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = hashValue(otp);

    const transporter = createMailTransporter();
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "ACS HR Services - Email Verification OTP",
      text: `Hello,\n\nYour 6-digit email verification OTP for ACS HR Services Job Seeker Registration is: ${otp}\n\nThis OTP is valid for 10 minutes. Do not share it with anyone.\n\nIf you did not request this, please ignore this email.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
          <h2 style="margin: 0 0 8px; color: #1e3a8a;">ACS HR Services</h2>
          <p style="margin: 0 0 16px; color: #374151; font-size: 14px;">
            Use the OTP below to verify your email address for Job Seeker Registration:
          </p>
          <div style="background: #f1f5f9; border-radius: 8px; padding: 16px; text-align: center; font-size: 28px; font-weight: 700; letter-spacing: 8px; color: #0f172a;">
            ${otp}
          </div>
          <p style="margin: 16px 0 0; color: #6b7280; font-size: 12px;">
            This OTP is valid for <strong>10 minutes</strong>. Do not share it with anyone.
          </p>
        </div>
      `,
    });

    await EmailOtp.findOneAndUpdate(
      { email },
      {
        email,
        otpHash,
        expiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
        attempts: 0,
        verified: false,
        verificationToken: null,
        tokenExpiresAt: null,
        lastSentAt: new Date(),
      },
      { upsert: true, new: true }
    );

    res.json({
      success: true,
      message: "Verification OTP sent to your email. Please check Inbox/Spam.",
    });
  } catch (err) {
    console.error("Error sending verification OTP:", err.message);
    res.status(500).json({
      success: false,
      message: "Failed to send OTP email. Please check that your email address is valid and try again.",
    });
  }
});

// Verify 6-digit OTP and issue verification token
app.post("/api/email/verify-otp", async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const otp = String(req.body.otp || "").trim();

    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: "Please enter the valid 6-digit OTP.",
      });
    }

    const record = await EmailOtp.findOne({ email });
    if (!record || !record.otpHash || !record.expiresAt) {
      return res.status(400).json({
        success: false,
        message: "No active OTP found for this email. Please click 'Send OTP' again.",
      });
    }

    if (record.expiresAt.getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new OTP.",
      });
    }

    if (record.attempts >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({
        success: false,
        message: "Too many invalid attempts. Please request a new OTP.",
      });
    }

    const providedHash = Buffer.from(hashValue(otp), "hex");
    const storedHash = Buffer.from(record.otpHash, "hex");
    const isMatch =
      providedHash.length === storedHash.length &&
      crypto.timingSafeEqual(providedHash, storedHash);

    if (!isMatch) {
      record.attempts += 1;
      await record.save();
      const remaining = Math.max(0, MAX_OTP_ATTEMPTS - record.attempts);
      return res.status(400).json({
        success: false,
        message: `Invalid OTP. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`,
      });
    }

    const verificationToken = crypto.randomBytes(32).toString("hex");
    record.verified = true;
    record.otpHash = null;
    record.expiresAt = null;
    record.attempts = 0;
    record.verificationToken = verificationToken;
    record.tokenExpiresAt = new Date(Date.now() + VERIFICATION_TOKEN_EXPIRY_MS);
    await record.save();

    res.json({
      success: true,
      message: "Email verified successfully!",
      email,
      verificationToken,
    });
  } catch (err) {
    console.error("Error verifying OTP:", err.message);
    res.status(500).json({
      success: false,
      message: "Failed to verify OTP. Please try again.",
    });
  }
});

// ===== USER REGISTRATION ROUTE =====
app.post("/api/register", upload.single("resume"), async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const emailVerificationToken = String(req.body.emailVerificationToken || "").trim();

    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    const dobCheck = validateDateOfBirth(req.body.dateOfBirth);
    if (!dobCheck.valid) {
      return res.status(400).json({
        success: false,
        message: dobCheck.message,
      });
    }

    const transactionId = String(req.body.transactionId || "").trim();
    if (!/^\d{12}$/.test(transactionId)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 12-digit UTR / Transaction ID.",
      });
    }

    const [existingUserUtr, existingPaymentUtr] = await Promise.all([
      User.findOne({ transactionId }).select("_id"),
      Payment.findOne({ transactionId }).select("_id"),
    ]);
    if (existingUserUtr || existingPaymentUtr) {
      return res.status(400).json({
        success: false,
        message: "This UTR / Transaction ID has already been used for another registration.",
      });
    }

    const verifiedRecord = emailVerificationToken
      ? await EmailOtp.findOne({
          email,
          verified: true,
          verificationToken: emailVerificationToken,
          tokenExpiresAt: { $gt: new Date() },
        })
      : null;

    if (!verifiedRecord) {
      return res.status(400).json({
        success: false,
        message: "Please verify your email address with OTP before submitting registration.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload your CV / Resume (PDF, DOC, or DOCX · Max 5MB).",
      });
    }

    const userData = { ...req.body };
    delete userData.emailVerificationToken;
    userData.email = email;
    userData.emailVerified = true;
    userData.transactionId = transactionId;
    userData.paymentStatus = "pending";
    userData.paymentNote = "";
    userData.paymentVerifiedAt = null;
    userData.applicationStatus = "Payment Verification Pending";
    userData.statusNote =
      "Your registration has been submitted. Fee verification (₹1,000 UTR check) is pending and may take a little time. Once verified, further stages will appear here.";
    userData.resumeOriginalName = req.file.originalname;
    userData.resumeMimeType = req.file.mimetype;
    userData.resumeSize = req.file.size;
    userData.resumeData = req.file.buffer.toString("base64");
    const user = await User.create(userData);

    // Consume verification record so token cannot be reused
    await EmailOtp.deleteOne({ _id: verifiedRecord._id });
    
    // Create a record in Payment Collection (pending manual UTR verification by admin)
    const paymentRecord = await Payment.create({
      userId: user._id,
      fullName: user.fullName,
      email: user.email,
      mobileNumber: user.mobileNumber,
      transactionId: user.transactionId,
      amount: 1000,
      status: "pending",
    });

    // Also store it in a physical file "payments.jsonl"
    const fileRecord = {
      ...paymentRecord.toObject(),
      timestamp: new Date().toISOString()
    };
    const paymentFilePath = path.join(__dirname, 'payments.jsonl');
    fs.appendFileSync(paymentFilePath, JSON.stringify(fileRecord) + '\n');

    // Send Email Notification to Admin
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS && process.env.EMAIL_PASS !== "your_app_password") {
      try {
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
          },
        });

        const mailOptions = {
          from: process.env.EMAIL_USER,
          to: process.env.EMAIL_USER, // Sending to admin
          subject: `New Job Seeker Registration: ${user.fullName} (${user.jobPreference})`,
          text: `
New registration received on ACS HR Services!

--- Personal & Contact Details ---
Name: ${user.fullName}
Father's Name: ${user.fatherName}
Email: ${user.email}
Phone: ${user.mobileNumber}
Gender: ${user.gender}
Marital Status: ${user.maritalStatus}
Languages: ${user.languages}
Permanent Address: ${user.permanentAddress}
Current Address: ${user.currentAddress}

--- Professional Details ---
Education/Qualification: ${user.education}
Job Preference (Field): ${user.jobPreference}
Experience Type: ${user.experienceType}
Current Designation: ${user.designation || 'N/A'}
Current Company: ${user.companyName || 'N/A'}
Current Salary: ${user.currentSalary || 'N/A'}
Expected Salary: ${user.expectedSalary}
Notice Period: ${user.noticePeriod || 'N/A'}

--- Payment & Verification ---
Transaction ID (UTR): ${user.transactionId}
Payment Status: PENDING VERIFICATION (Please verify UTR in Admin Panel before confirming)
${req.file ? '\nResume/CV is attached to this email.' : '\nNo resume was uploaded.'}

Please open the ACS Admin Panel to verify the UTR and send payment acknowledgement.
          `,
          attachments: req.file
            ? [
                {
                  filename: req.file.originalname,
                  content: req.file.buffer,
                  contentType: req.file.mimetype,
                },
              ]
            : [],
        };

        await transporter.sendMail(mailOptions);

        // Send acknowledgement email to candidate (fee verification pending)
        const trackUrl = `https://acshrservices.in/track?email=${encodeURIComponent(user.email)}`;
        await transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: user.email,
          subject: "ACS HR Services - Registration Received (Fee Verification Pending)",
          text: `Hello ${user.fullName},

Thank you for registering with ACS HR Services!

We have received your registration details and submitted UTR / Transaction ID: ${user.transactionId} (Amount: ₹1,000).

Payment Status: Verification Pending
Please note that verifying your payment against our bank/UPI statement takes a little time. Once verified, you will receive a payment confirmation email and your next placement stages will be visible on the tracking portal.

If there is any mismatch with your UTR/payment, we will notify you by email.

Track your status live here:
${trackUrl}

Warm regards,
ACS HR Services Team
+91 97111 89713`,
        });
      } catch (emailErr) {
        console.error("Failed to send registration email notification:", emailErr.message);
      }
    }

    res.status(201).json({
      success: true,
      message: "Registration submitted! Fee verification is pending.",
      data: user,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
});

// ===== JOB ROUTES =====

// GET all jobs
app.get("/api/jobs", async (req, res) => {
  try {
    const jobs = await Job.find().sort({ createdAt: -1 });
    const formattedJobs = jobs.map((job) => {
      const jobObj = job.toObject();
      jobObj.id = jobObj._id.toString();
      return jobObj;
    });
    res.json(formattedJobs);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST create a new job
app.post("/api/jobs", async (req, res) => {
  try {
    const job = await Job.create(req.body);
    res.status(201).json({ success: true, data: job });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT update a job
app.put("/api/jobs/:id", async (req, res) => {
  try {
    const job = await Job.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, data: job });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE a job
app.delete("/api/jobs/:id", async (req, res) => {
  try {
    await Job.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Job deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ===== CONTACT ROUTE =====
app.post("/api/contact", async (req, res) => {
  try {
    const { name, email, phone, company, service, message } = req.body;

    // 1. Save to Database
    const contact = await Contact.create({
      name,
      email,
      phone,
      company,
      service,
      message,
    });

    // 2. Send Email
    // Only attempt to send email if credentials are provided
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS && process.env.EMAIL_PASS !== "your_app_password") {
      try {
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
          },
        });

        const mailOptions = {
          from: process.env.EMAIL_USER,
          to: process.env.EMAIL_USER, // Sending to site owner
          subject: `New Contact Form Submission from ${name}`,
          text: `
You have received a new message from the contact form:

Name: ${name}
Email: ${email}
Phone: ${phone}
Company: ${company}
Service Interested In: ${service}

Message:
${message}
          `,
        };

        await transporter.sendMail(mailOptions);
      } catch (emailErr) {
        console.error("Failed to send email notification:", emailErr.message);
        // We still continue and return success because the contact was saved to DB
      }
    } else {
      console.warn("Email credentials not configured or using default in .env; skipping email notification.");
    }

    res.status(201).json({
      success: true,
      message: "Message received successfully",
      data: contact,
    });
  } catch (err) {
    console.error("Error in /api/contact:", err);
    res.status(500).json({
      success: false,
      message: "Failed to process contact submission",
    });
  }
});

// ===== CANDIDATE APPLICATION TRACKING ROUTES (EMAIL + OTP VERIFIED) =====

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildPublicCandidateProfile = (candidate) => {
  const originalPhone = candidate.mobileNumber || "";
  const maskedPhone =
    originalPhone.length >= 10
      ? originalPhone.slice(0, 2) + "******" + originalPhone.slice(-2)
      : originalPhone;

  const rawUtr = candidate.transactionId || "";
  const maskedUtr = rawUtr.length >= 4 ? "********" + rawUtr.slice(-4) : rawUtr;

  const paymentStatus = candidate.paymentStatus || "pending";
  const isFeeVerified = paymentStatus === "verified";

  return {
    id: candidate._id,
    fullName: candidate.fullName,
    email: candidate.email,
    maskedPhone,
    maskedUtr,
    jobPreference: candidate.jobPreference,
    education: candidate.education,
    experienceType: candidate.experienceType,
    paymentStatus,
    paymentNote: candidate.paymentNote || "",
    applicationStatus:
      candidate.applicationStatus ||
      (isFeeVerified ? "Registered & Verified" : "Payment Verification Pending"),
    statusNote:
      candidate.statusNote ||
      (isFeeVerified
        ? "Your registration fee of ₹1,000 has been verified. Our HR team is actively reviewing your profile."
        : paymentStatus === "rejected"
          ? "Your payment / UTR could not be verified. Please contact ACS HR Services with your payment screenshot."
          : "Your registration has been received. Fee verification (₹1,000 UTR check) takes a little time. Once verified, further stages will appear here."),
    interviewDate: candidate.interviewDate || "",
    interviewTime: candidate.interviewTime || "",
    interviewLocation: candidate.interviewLocation || "",
    isFeeVerified,
    registrationDate: candidate.createdAt,
    lastUpdated: candidate.updatedAt,
  };
};

// Step 1: Send 6-digit OTP to registered candidate email for tracking
app.post("/api/track/send-otp", async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);

    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid registered email address.",
      });
    }

    const candidate = await User.findOne({
      email: new RegExp(`^${escapeRegex(email)}$`, "i"),
    }).sort({ createdAt: -1 });

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "No registration found with this email address. Please enter the email used during registration.",
      });
    }

    const otpKey = `track:${email}`;
    const existing = await EmailOtp.findOne({ email: otpKey });
    if (existing && existing.lastSentAt && existing.otpHash && existing.expiresAt && existing.expiresAt.getTime() > Date.now()) {
      const elapsed = Date.now() - existing.lastSentAt.getTime();
      if (elapsed < OTP_COOLDOWN_MS) {
        const waitSec = Math.ceil((OTP_COOLDOWN_MS - elapsed) / 1000);
        return res.status(429).json({
          success: false,
          cooldownActive: true,
          retryAfterSeconds: waitSec,
          message: `OTP already sent to your email. Please enter it below or wait ${waitSec}s to resend.`,
        });
      }
    }

    if (!hasValidEmailCredentials()) {
      return res.status(503).json({
        success: false,
        message: "Email OTP service is currently unavailable. Please contact support.",
      });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = hashValue(otp);

    const transporter = createMailTransporter();
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "ACS HR Services - Application Tracking OTP",
      text: `Hello ${candidate.fullName},\n\nYour 6-digit OTP to track your job application status on ACS HR Services is: ${otp}\n\nThis OTP is valid for 10 minutes. Do not share it with anyone.\n\nIf you did not request this, please ignore this email.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
          <h2 style="margin: 0 0 8px; color: #1e3a8a;">ACS HR Services</h2>
          <p style="margin: 0 0 6px; color: #111827; font-size: 14px;">Hello <strong>${candidate.fullName}</strong>,</p>
          <p style="margin: 0 0 16px; color: #374151; font-size: 14px;">
            Use the OTP below to verify your email and view your live application tracking status:
          </p>
          <div style="background: #f1f5f9; border-radius: 8px; padding: 16px; text-align: center; font-size: 28px; font-weight: 700; letter-spacing: 8px; color: #0f172a;">
            ${otp}
          </div>
          <p style="margin: 16px 0 0; color: #6b7280; font-size: 12px;">
            This OTP is valid for <strong>10 minutes</strong>. Do not share it with anyone.
          </p>
        </div>
      `,
    });

    await EmailOtp.findOneAndUpdate(
      { email: otpKey },
      {
        email: otpKey,
        otpHash,
        expiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
        attempts: 0,
        verified: false,
        verificationToken: null,
        tokenExpiresAt: null,
        lastSentAt: new Date(),
      },
      { upsert: true, new: true }
    );

    res.json({
      success: true,
      message: "OTP sent to your registered email! Please check Inbox or Spam folder.",
    });
  } catch (err) {
    console.error("Error in /api/track/send-otp:", err.message);
    res.status(500).json({
      success: false,
      message: "Failed to send tracking OTP. Please try again.",
    });
  }
});

// Step 2: Verify OTP and return candidate tracking profile
app.post("/api/track/verify-otp", async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const otp = String(req.body.otp || "").trim();

    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid registered email address.",
      });
    }

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: "Please enter the valid 6-digit OTP.",
      });
    }

    const otpKey = `track:${email}`;
    const record = await EmailOtp.findOne({ email: otpKey });
    if (!record || !record.otpHash || !record.expiresAt) {
      return res.status(400).json({
        success: false,
        message: "No active OTP found. Please click 'Send OTP' again.",
      });
    }

    if (record.expiresAt.getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new OTP.",
      });
    }

    if (record.attempts >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({
        success: false,
        message: "Too many invalid attempts. Please request a new OTP.",
      });
    }

    const providedHash = Buffer.from(hashValue(otp), "hex");
    const storedHash = Buffer.from(record.otpHash, "hex");
    const isMatch =
      providedHash.length === storedHash.length &&
      crypto.timingSafeEqual(providedHash, storedHash);

    if (!isMatch) {
      record.attempts += 1;
      await record.save();
      const remaining = Math.max(0, MAX_OTP_ATTEMPTS - record.attempts);
      return res.status(400).json({
        success: false,
        message: `Invalid OTP. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`,
      });
    }

    const candidate = await User.findOne({
      email: new RegExp(`^${escapeRegex(email)}$`, "i"),
    }).sort({ createdAt: -1 });

    // Consume OTP so it cannot be reused
    await EmailOtp.deleteOne({ _id: record._id });

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "No registration found with this email address.",
      });
    }

    res.json({
      success: true,
      message: "Email verified successfully!",
      candidate: buildPublicCandidateProfile(candidate),
    });
  } catch (err) {
    console.error("Error in /api/track/verify-otp:", err.message);
    res.status(500).json({
      success: false,
      message: "Server error verifying tracking OTP.",
    });
  }
});

// Deprecated unauthenticated mobile lookup — enforce Email + OTP verification
app.get("/api/track/:mobile", (req, res) => {
  res.status(401).json({
    success: false,
    message: "For your privacy, application tracking now requires registered email & OTP verification.",
  });
});

// ===== ADMIN CANDIDATE MANAGEMENT ROUTES =====

// Get all candidates for Admin Dashboard (exclude heavy base64 resumeData for high speed)
app.get("/api/admin/candidates", async (req, res) => {
  try {
    const candidates = await User.find().select("-resumeData").sort({ createdAt: -1 });
    res.json({
      success: true,
      candidates,
    });
  } catch (err) {
    console.error("Error in /api/admin/candidates:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Download candidate uploaded resume directly
app.get("/api/admin/candidates/:id/resume", async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || !user.resumeData) {
      return res.status(404).json({ success: false, message: "No resume file available for this candidate." });
    }

    const fileBuffer = Buffer.from(user.resumeData, "base64");
    const safeName = (user.fullName || "Candidate").replace(/[^a-zA-Z0-9_-]/g, "_");
    const filename = user.resumeOriginalName || `${safeName}_Resume.pdf`;

    res.setHeader("Content-Type", user.resumeMimeType || "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(filename)}"`);
    res.setHeader("Content-Length", fileBuffer.length);
    res.send(fileBuffer);
  } catch (err) {
    console.error("Error downloading candidate resume:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Delete a candidate record
app.delete("/api/admin/candidates/:id", async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Candidate record deleted successfully" });
  } catch (err) {
    console.error("Error deleting candidate:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Verify or Reject Candidate Payment / UTR (Admin Action)
app.put("/api/admin/candidates/:id/verify-payment", async (req, res) => {
  try {
    const { action, note } = req.body;
    if (action !== "verify" && action !== "reject") {
      return res.status(400).json({
        success: false,
        message: "Invalid action. Expected 'verify' or 'reject'.",
      });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "Candidate not found" });
    }

    const cleanNote = String(note || "").trim();
    const now = new Date();
    const trackUrl = `https://acshrservices.in/track?email=${encodeURIComponent(user.email)}`;

    if (action === "verify") {
      const confirmNote =
        cleanNote ||
        "Payment received successfully! Your ₹1,000 registration fee (UTR verified) has been confirmed. Our HR team is now reviewing your profile and matching it with partner companies.";

      user.paymentStatus = "verified";
      user.paymentNote = confirmNote;
      user.paymentVerifiedAt = now;

      if (
        !user.applicationStatus ||
        user.applicationStatus === "Payment Verification Pending" ||
        user.applicationStatus === "Payment Rejected / UTR Mismatch"
      ) {
        user.applicationStatus = "Registered & Verified";
        user.statusNote = confirmNote;
      }

      await user.save();
      await Payment.findOneAndUpdate(
        { $or: [{ userId: user._id }, { transactionId: user.transactionId }] },
        { status: "verified", verificationNote: confirmNote, verifiedAt: now }
      );
    } else {
      const rejectNote =
        cleanNote ||
        "Payment / UTR mismatch: Your submitted UTR could not be matched with our bank/UPI statement. Please contact ACS HR Services with your payment screenshot to complete verification.";

      user.paymentStatus = "rejected";
      user.paymentNote = rejectNote;
      user.paymentVerifiedAt = now;
      user.applicationStatus = "Payment Rejected / UTR Mismatch";
      user.statusNote = rejectNote;

      await user.save();
      await Payment.findOneAndUpdate(
        { $or: [{ userId: user._id }, { transactionId: user.transactionId }] },
        { status: "rejected", verificationNote: rejectNote, verifiedAt: now }
      );
    }

    // Send acknowledgement email to candidate
    let emailSent = false;
    if (hasValidEmailCredentials() && user.email) {
      try {
        const transporter = createMailTransporter();
        if (action === "verify") {
          await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: user.email,
            subject: "ACS HR Services - Payment Received & Verified!",
            text: `Hello ${user.fullName},

Great news! Your registration fee payment has been received and verified successfully.

Payment Details:
- Amount: ₹1,000
- UTR / Transaction ID: ${user.transactionId}
- Status: Verified

Note: ${user.paymentNote}

You can now track your upcoming screening, resume dispatch, and interview stages live here:
${trackUrl}

Warm regards,
ACS HR Services Team
+91 97111 89713`,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #d1fae5; border-radius: 12px; background: #f0fdf4;">
                <h2 style="margin: 0 0 8px; color: #065f46;">Payment Received Successfully ✓</h2>
                <p style="color: #1f2937; font-size: 14px;">Hello <strong>${user.fullName}</strong>,</p>
                <p style="color: #374151; font-size: 14px;">Your registration fee payment has been verified by our team:</p>
                <div style="background: #ffffff; border: 1px solid #a7f3d0; border-radius: 8px; padding: 14px; margin: 14px 0; font-size: 13px; color: #111827;">
                  <p style="margin: 4px 0;"><strong>Amount:</strong> ₹1,000</p>
                  <p style="margin: 4px 0;"><strong>UTR / Transaction ID:</strong> ${user.transactionId}</p>
                  <p style="margin: 4px 0;"><strong>Status:</strong> <span style="color: #059669; font-weight: 700;">Verified</span></p>
                </div>
                <p style="color: #374151; font-size: 13px;">${user.paymentNote}</p>
                <p style="margin-top: 18px;">
                  <a href="${trackUrl}" style="display: inline-block; background: #059669; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: 600; font-size: 13px;">Track Application Live</a>
                </p>
                <p style="margin-top: 16px; color: #6b7280; font-size: 12px;">ACS HR Services Team • +91 97111 89713</p>
              </div>
            `,
          });
        } else {
          await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: user.email,
            subject: "ACS HR Services - Action Required: Payment / UTR Mismatch",
            text: `Hello ${user.fullName},

We could not verify your submitted registration fee payment (₹1,000).

Details:
- Submitted UTR / Transaction ID: ${user.transactionId}
- Status: Payment Rejected / UTR Mismatch
- Reason: ${user.paymentNote}

If you have already made the payment, please reply or contact us on WhatsApp / Call (+91 97111 89713) with your payment screenshot so we can resolve this quickly.

Check your status here:
${trackUrl}

Warm regards,
ACS HR Services Team`,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #fecaca; border-radius: 12px; background: #fef2f2;">
                <h2 style="margin: 0 0 8px; color: #991b1b;">Payment / UTR Verification Failed</h2>
                <p style="color: #1f2937; font-size: 14px;">Hello <strong>${user.fullName}</strong>,</p>
                <p style="color: #374151; font-size: 14px;">We could not confirm your ₹1,000 payment against our bank/UPI records.</p>
                <div style="background: #ffffff; border: 1px solid #fecaca; border-radius: 8px; padding: 14px; margin: 14px 0; font-size: 13px; color: #111827;">
                  <p style="margin: 4px 0;"><strong>Submitted UTR:</strong> ${user.transactionId}</p>
                  <p style="margin: 4px 0;"><strong>Status:</strong> <span style="color: #dc2626; font-weight: 700;">UTR Mismatch / Rejected</span></p>
                  <p style="margin: 4px 0;"><strong>Reason:</strong> ${user.paymentNote}</p>
                </div>
                <p style="color: #374151; font-size: 13px;">
                  If you have already paid, please share your payment screenshot on WhatsApp / Call at <strong>+91 97111 89713</strong>.
                </p>
                <p style="margin-top: 16px; color: #6b7280; font-size: 12px;">ACS HR Services Team • +91 97111 89713</p>
              </div>
            `,
          });
        }
        emailSent = true;
      } catch (emailErr) {
        console.error("Failed to send payment verification email:", emailErr.message);
      }
    }

    const sanitizedCandidate = user.toObject();
    delete sanitizedCandidate.resumeData;

    res.json({
      success: true,
      emailSent,
      message:
        action === "verify"
          ? emailSent
            ? "Payment marked as verified & acknowledgement email sent to candidate!"
            : "Payment marked as verified! (Email acknowledgement could not be sent — use WhatsApp button to notify.)"
          : emailSent
            ? "Payment rejected (UTR mismatch) & acknowledgement email sent to candidate!"
            : "Payment rejected (UTR mismatch)! (Email acknowledgement could not be sent — use WhatsApp button to notify.)",
      candidate: sanitizedCandidate,
    });
  } catch (err) {
    console.error("Error verifying candidate payment:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Update Candidate Status & Note
app.put("/api/admin/candidates/:id/status", async (req, res) => {
  try {
    const { applicationStatus, statusNote, interviewDate, interviewTime, interviewLocation } = req.body;
    
    const updateData = {};
    if (applicationStatus) updateData.applicationStatus = applicationStatus;
    if (statusNote !== undefined) updateData.statusNote = statusNote;
    if (interviewDate !== undefined) updateData.interviewDate = interviewDate;
    if (interviewTime !== undefined) updateData.interviewTime = interviewTime;
    if (interviewLocation !== undefined) updateData.interviewLocation = interviewLocation;

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({ success: false, message: "Candidate not found" });
    }

    res.json({
      success: true,
      message: "Candidate status updated successfully",
      candidate: updatedUser,
    });
  } catch (err) {
    console.error("Error updating candidate status:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ===== ADMIN CONTACT MESSAGES ROUTES =====

// Get all contact form submissions
app.get("/api/admin/contacts", async (req, res) => {
  try {
    const contacts = await Contact.find().sort({ createdAt: -1 });
    res.json({ success: true, contacts });
  } catch (err) {
    console.error("Error fetching contacts:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Delete a contact form submission
app.delete("/api/admin/contacts/:id", async (req, res) => {
  try {
    await Contact.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Contact inquiry deleted successfully" });
  } catch (err) {
    console.error("Error deleting contact inquiry:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ===== ADMIN AUTHENTICATION ROUTES =====

// Admin Login
app.post("/api/admin/login", async (req, res) => {
  try {
    const { password } = req.body;
    if (!password) {
      return res.status(400).json({ success: false, message: "Password is required" });
    }
    const admin = await Admin.findOne({ username: "admin" });
    if (!admin) {
      return res.status(404).json({ success: false, message: "Admin not found" });
    }
    const hash = crypto.createHash("sha256").update(password).digest("hex");
    if (admin.passwordHash === hash) {
      res.json({ success: true, message: "Authenticated successfully" });
    } else {
      res.status(401).json({ success: false, message: "Invalid password" });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Admin Forgot Password (Request OTP via Email)
app.post("/api/admin/forgot-password", async (req, res) => {
  try {
    const admin = await Admin.findOne({ username: "admin" });
    if (!admin) {
      return res.status(404).json({ success: false, message: "Admin not found" });
    }

    // Generate a secure 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    admin.resetOtp = otp;
    admin.resetOtpExpires = Date.now() + 10 * 60 * 1000; // 10 minutes expiry
    await admin.save();

    // Send OTP to admin email (EMAIL_USER)
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS && process.env.EMAIL_PASS !== "your_app_password") {
      try {
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
          },
        });

        const mailOptions = {
          from: process.env.EMAIL_USER,
          to: process.env.EMAIL_USER, // Sends to self/admin
          subject: "ACS HR Services - Admin Password Reset OTP",
          text: `
Hello Admin,

A request has been made to reset the Admin Password for ACS HR Services.

Your 6-digit OTP is: ${otp}

This OTP is valid for 10 minutes. If you did not request this, please ignore this email.
          `,
        };

        await transporter.sendMail(mailOptions);
        res.json({ success: true, message: "OTP sent to your email successfully" });
      } catch (emailErr) {
        console.error("Failed to send OTP email:", emailErr.message);
        res.status(500).json({ success: false, message: "Failed to send OTP email" });
      }
    } else {
      // Dev mode fallback: Return OTP in console/response if email is unconfigured
      console.warn("Email credentials not configured; returning OTP in response (Development Mode):", otp);
      res.json({ 
        success: true, 
        message: "Email credentials not configured in .env. (Dev Mode OTP): " + otp,
        otp: otp 
      });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Admin Reset Password (Verify OTP & Update Password)
app.post("/api/admin/reset-password", async (req, res) => {
  try {
    const { otp, newPassword } = req.body;
    if (!otp || !newPassword) {
      return res.status(400).json({ success: false, message: "OTP and new password are required" });
    }

    const admin = await Admin.findOne({
      username: "admin",
      resetOtp: otp,
      resetOtpExpires: { $gt: Date.now() }
    });

    if (!admin) {
      return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    }

    // Set new password
    admin.passwordHash = crypto.createHash("sha256").update(newPassword).digest("hex");
    admin.resetOtp = null;
    admin.resetOtpExpires = null;
    await admin.save();

    res.json({ success: true, message: "Password updated successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Admin Change Password Directly
app.put("/api/admin/change-password", async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: "Both current and new passwords are required" });
    }

    const admin = await Admin.findOne({ username: "admin" });
    if (!admin) {
      return res.status(404).json({ success: false, message: "Admin not found" });
    }

    const currentHash = crypto.createHash("sha256").update(currentPassword).digest("hex");
    if (admin.passwordHash !== currentHash) {
      return res.status(401).json({ success: false, message: "Current password is incorrect" });
    }

    admin.passwordHash = crypto.createHash("sha256").update(newPassword).digest("hex");
    await admin.save();

    res.json({ success: true, message: "Password changed successfully!" });
  } catch (err) {
    console.error("Error changing password:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Start Server
const PORT = process.env.PORT || 5001;

app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
});