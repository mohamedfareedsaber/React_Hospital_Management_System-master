import mongoose from "mongoose";
import validator from "validator";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const userSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: [true, "First Name Is Required!"],
    minLength: [3, "First Name Must Contain At Least 3 Characters!"],
    trim: true,
  },
  lastName: {
    type: String,
    required: [true, "Last Name Is Required!"],
    minLength: [3, "Last Name Must Contain At Least 3 Characters!"],
    trim: true,
  },
  email: {
    type: String,
    required: [true, "Email Is Required!"],
    validate: [validator.isEmail, "Provide A Valid Email!"],
    lowercase: true,
    trim: true,
    unique: true,
  },
  phone: {
    type: String,
    required: [true, "Phone Is Required!"],
    validate: {
      validator: function(v) {
        return /^[0-9]{10,15}$/.test(v);
      },
      message: "Please provide a valid phone number!"
    },
    trim: true,
  },
  nic: {
    type: String,
    required: [true, "NIC Is Required!"],
    validate: {
      validator: function(v) {
        return /^[0-9]{13}$|^[0-9]{5}-[0-9]{7}-[0-9]{1}$/.test(v);
      },
      message: "Please provide a valid NIC number!"
    },
    trim: true,
  },
  dob: {
    type: Date,
    required: [true, "DOB Is Required!"],
  },
  gender: {
    type: String,
    required: [true, "Gender Is Required!"],
    enum: ["Male", "Female", "Other"],
  },
  password: {
    type: String,
    required: [true, "Password Is Required!"],
    minLength: [8, "Password Must Contain At Least 8 Characters!"],
    select: false,
  },
  role: {
    type: String,
    required: [true, "User Role Required!"],
    enum: ["Patient", "Doctor", "Admin", "Receptionist", "SuperAdmin", "BranchManager"],
  },
  // Doctor specific fields
  doctorDepartment: String,
  specialization: String,
  qualification: String,
  experience: { type: Number, default: 0 },
  consultationFee: { type: Number, default: 0 },
  docAvatar: {
    public_id: String,
    url: String,
  },
  
  // Clinic and branch assignment
  clinicId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Clinic",
  },
  branchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Branch",
  },
  
  // Working schedule
  workingHours: {
    start: { type: String, default: "09:00" },
    end: { type: String, default: "17:00" },
  },
  workingDays: [{
    type: String,
    enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    default: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  }],
  
  // Status and permissions
  isActive: { type: Boolean, default: true },
  lastLogin: Date,
  permissions: [String], // Custom permissions if needed
  
}, { timestamps: true });

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) {
    next();
  }
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.generateJsonWebToken = function () {
  const jwtSecret = process.env.JWT_SECRET_KEY;
  if (!jwtSecret) {
    throw new Error("JWT_SECRET_KEY is not defined in environment variables");
  }

  let expiresIn;
  switch (this.role) {
    case "SuperAdmin":
      expiresIn = "12h";
      break;
    case "Admin":
    case "BranchManager":
      expiresIn = "24h";
      break;
    case "Doctor":
    case "Receptionist":
      expiresIn = "7d";
      break;
    case "Patient":
      expiresIn = "30d";
      break;
    default:
      expiresIn = "7d";
  }

  const payload = {
    id: this._id,
    role: this.role,
    email: this.email,
    clinicId: this.clinicId,
    branchId: this.branchId
  };

  return jwt.sign(payload, jwtSecret, { expiresIn });
};

export const User = mongoose.model("User", userSchema);