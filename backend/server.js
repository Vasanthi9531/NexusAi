require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const axios = require("axios");
const nodemailer = require("nodemailer");

const app = express();

/* ================= MIDDLEWARE ================= */

app.use(cors());
app.use(express.json());

/* ================= DATABASE ================= */

mongoose.connect(process.env.MONGO_URI)
.then(() => console.log("MongoDB Connected"))
.catch(err => console.log("MongoDB Error:", err));

/* ================= USER MODEL ================= */

const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model("User", userSchema);

/* ================= HISTORY MODEL ================= */

const historySchema = new mongoose.Schema({
  prompt: String,
  gemini: String,
  groq: String,
  createdAt: { type: Date, default: Date.now }
});

const History = mongoose.model("History", historySchema);

/* ================= OTP STORE ================= */
/* temporary memory store */

let otpStore = {};

/* ================= TEST ROUTE ================= */

app.get("/", (req, res) => {
  res.send("Backend Running Successfully");
});

/* ================= REGISTER ================= */

app.post("/register", async (req, res) => {

  const { name, email, password } = req.body;

  try {

    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields required" });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await User.create({
      name,
      email,
      password: hashedPassword
    });

    res.json({ message: "User registered successfully" });

  } catch (err) {

    console.log(err);
    res.status(500).json({ message: "Registration failed" });

  }

});

/* ================= LOGIN ================= */

app.post("/login", async (req, res) => {

  const { email, password } = req.body;

  try {

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      message: "Login success",
      token
    });

  } catch (err) {

    console.log(err);
    res.status(500).json({ message: "Login failed" });

  }

});

/* ================= SEND OTP ================= */

app.post("/send-otp", async (req, res) => {

  const { email } = req.body;

  try {

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: "Email not registered" });
    }

    const otp = Math.floor(100000 + Math.random() * 900000);

    otpStore[email] = otp;

    const transporter = nodemailer.createTransport({

      service: "gmail",

      auth: {
        user: process.env.EMAIL,
        pass: process.env.EMAIL_PASS
      }

    });

    await transporter.sendMail({

      from: process.env.EMAIL,
      to: email,
      subject: "Nexus AI Password Reset OTP",
      text: `Your OTP for password reset is ${otp}`

    });

    res.json({ message: "OTP sent to email" });

  } catch (err) {

    console.log(err);
    res.status(500).json({ message: "Failed to send OTP" });

  }

});

/* ================= VERIFY OTP ================= */

app.post("/verify-otp", async (req, res) => {

  const { email, otp, newPassword } = req.body;

  try {

    if (otpStore[email] != otp) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await User.updateOne(
      { email },
      { $set: { password: hashedPassword } }
    );

    delete otpStore[email];

    res.json({ message: "Password reset successful" });

  } catch (err) {

    console.log(err);
    res.status(500).json({ message: "Password reset failed" });

  }

});

/* ================= MULTI AI ROUTE ================= */

app.post("/ask", async (req, res) => {

  console.log("ASK ROUTE HIT");

  const { prompt } = req.body;

  if (!prompt) {
    return res.status(400).json({ message: "Prompt is required" });
  }

  try {

    const geminiRequest = axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        contents: [{ parts: [{ text: prompt }] }]
      }
    );

    const groqRequest = axios.post(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        model: "llama-3.1-8b-instant",
        messages: [{ role: "user", content: prompt }]
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          "Content-Type": "application/json"
        }
      }
    );

    const [geminiResult, groqResult] =
      await Promise.allSettled([
        geminiRequest,
        groqRequest
      ]);

    let geminiText = "No response from Gemini";

    if (geminiResult.status === "fulfilled") {

      geminiText =
        geminiResult.value.data.candidates?.[0]?.content?.parts?.[0]?.text ||
        "No response from Gemini";

    } else {

      console.log("Gemini Error:", geminiResult.reason?.message);

    }

    let groqText = "No response from Groq";

    if (groqResult.status === "fulfilled") {

      groqText =
        groqResult.value.data.choices?.[0]?.message?.content ||
        "No response from Groq";

    } else {

      console.log("Groq Error:", groqResult.reason?.message);

    }

    await History.create({
      prompt,
      gemini: geminiText,
      groq: groqText
    });

    res.json({
      gemini: geminiText,
      groq: groqText
    });

  } catch (error) {

    console.log("API ERROR:", error.message);
    console.log(error.response?.data || error.message);

    res.status(500).json({
      message: "Error fetching AI responses"
    });

  }

});

/* ================= GET HISTORY ================= */

app.get("/history", async (req, res) => {

  try {

    const history = await History.find().sort({ createdAt: -1 });

    res.json(history);

  } catch (err) {

    res.status(500).json({
      message: "Error fetching history"
    });

  }

});

/* ================= START SERVER ================= */

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {

  console.log(`Server running on port ${PORT}`);

});