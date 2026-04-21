import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { runQuery, getQuery } from "./db.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Increased limit for Base64 image payload handling
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

app.use(
  cors({
    origin: "*", 
    methods: ["GET", "POST", "PUT", "DELETE"],
  })
);

app.get("/", (req, res) => {
  res.send("Vanilla Telangana Police API is running via SQLite");
});

// API Router
const router = express.Router();

router.get("/", (req, res) => {
  res.send({ message: "Telangana Police Feedback API (Vanilla)" });
});

// 1. Submit Appointment
router.post("/appointment", async (req, res) => {
  try {
    const { name, phoneNo, email, pinCode, address, purpose } = req.body;
    if (!name || !phoneNo || !email || !purpose) {
      return res.status(400).json({ error: "Required fields missing" });
    }
    const sql = `INSERT INTO Appointments (name, phoneNo, email, pinCode, address, purpose) VALUES (?, ?, ?, ?, ?, ?)`;
    const result = await runQuery(sql, [name, phoneNo, email, pinCode, address, purpose]);
    
    // Using this.lastID doesn't quite work in async/await wrapper cleanly over sqlite3's callback context unless we pass `this` carefully, 
    // but we can return success reliably. SQLite sets `lastID` on `this` inside `.run` callback.
    res.status(201).json({ success: true, message: "Appointment submitted", data: { id: result.lastID } });
  } catch (error) {
    res.status(500).json({ success: false, error: "Failed to submit appointment" });
  }
});

// 2. Advance Appointment
router.post("/advanceapointment", async (req, res) => {
  try {
    const { Name, City, PhoneNo, Email, Address, Purpose, Details } = req.body;
    if (!Name || !City || !PhoneNo || !Email || !Address || !Purpose) {
      return res.status(400).json({ success: false, message: "Missing fields" });
    }
    const sql = `INSERT INTO AdvanceAppointments (name, city, phoneNo, email, address, purpose, details) VALUES (?, ?, ?, ?, ?, ?, ?)`;
    await runQuery(sql, [Name, City, PhoneNo, Email, Address, Purpose, Details]);
    res.status(201).json({ success: true, message: "Appointment submitted" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// 3. Complaint Feedback
router.post("/sendComplaintFeedback", async (req, res) => {
  try {
    const { ComplaintNumber, Name, PhoneNumber, PoliceStation, Feedbacktext, Rating } = req.body;
    if (!ComplaintNumber || !Name || !PhoneNumber || !PoliceStation || !Feedbacktext || !Rating) {
      return res.status(400).json({ message: "All fields required" });
    }
    const sql = `INSERT INTO ComplaintFeedbacks (complaintNumber, name, phoneNumber, policeStation, feedbacktext, rating) VALUES (?, ?, ?, ?, ?, ?)`;
    await runQuery(sql, [ComplaintNumber, Name, PhoneNumber, PoliceStation, Feedbacktext, Rating]);
    res.status(201).json({ message: "Complaint feedback submitted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

// 4. Other Feedback
router.post("/otherfeedback", async (req, res) => {
  try {
    const { name, policeStation, phone, feedback, rating } = req.body;
    if (!name || !policeStation || !phone || !feedback || rating == null) {
      return res.status(400).json({ message: "All fields required" });
    }
    const sql = `INSERT INTO OtherFeedbacks (name, policeStation, phone, feedback, rating) VALUES (?, ?, ?, ?, ?)`;
    await runQuery(sql, [name, policeStation, phone, feedback, rating]);
    res.status(201).json({ message: "Feedback submitted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

// 5. Submit Complaint
router.post("/complain", async (req, res) => {
  try {
    const { Name, Email, PhoneNo, PinCode, Address, PoliceStationName, complaint, ImgUpload } = req.body;
    if (!PinCode || !Address || !PoliceStationName || !complaint) {
      return res.status(400).json({ message: "Required fields missing" });
    }
    const complaintNumber = `TS-COMP-${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 100)}`;
    const sql = `INSERT INTO Complaints (complaintNumber, name, email, phoneNo, pinCode, address, policeStationName, complaint, imgUpload) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    await runQuery(sql, [complaintNumber, Name, Email, PhoneNo, PinCode, Address, PoliceStationName, complaint, ImgUpload]);
    res.status(201).json({ success: true, message: "Complaint submitted successfully", complaintNumber: complaintNumber });
  } catch (error) {
    console.error("Database Insert Error:", error.message);
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
});

// 6. Track Endpoint
router.get("/track/:complaint", async (req, res) => {
  try {
    const items = await getQuery("SELECT * FROM Complaints WHERE complaintNumber = ?", [req.params.complaint]);
    if(items.length > 0) res.status(200).json({ success: true, data: items[0] });
    else res.status(404).json({ success: false, message: "Complaint not found" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// 7. Update Complaint Status
router.post("/updateComplaintStatus", async (req, res) => {
  try {
    const { complaintNumber, status } = req.body;
    if (!complaintNumber || !status) {
      return res.status(400).json({ success: false, message: "Required fields missing" });
    }
    const sql = `UPDATE Complaints SET status = ? WHERE complaintNumber = ?`;
    await runQuery(sql, [status, complaintNumber]);
    res.status(200).json({ success: true, message: "Status updated successfully" });
  } catch (error) {
    console.error("Update Status Error:", error.message);
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
});

// 8. Update Appointment Status
router.post("/updateAppointmentStatus", async (req, res) => {
  try {
    const { id, status } = req.body;
    if (!id || !status) {
      return res.status(400).json({ success: false, message: "Required fields missing" });
    }
    const sql = `UPDATE Appointments SET status = ? WHERE id = ?`;
    await runQuery(sql, [status, id]);
    res.status(200).json({ success: true, message: "Appointment status updated" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
});

// 9. Update Feedback Status
router.post("/updateFeedbackStatus", async (req, res) => {
  try {
    const { id, status } = req.body;
    if (!id || !status) {
      return res.status(400).json({ success: false, message: "Required fields missing" });
    }
    const sql = `UPDATE OtherFeedbacks SET status = ? WHERE id = ?`;
    await runQuery(sql, [status, id]);
    res.status(200).json({ success: true, message: "Feedback status updated" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
});


// Login Endpoint
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    const users = await getQuery("SELECT * FROM AuthUsers WHERE username = ? AND password = ?", [username, password]);
    
    if (users.length > 0) {
      // Create a dummy token for local testing
      const token = Buffer.from(username + ":" + users[0].role).toString('base64');
      res.status(200).json({ success: true, message: "Login successful", token, role: users[0].role });
    } else {
      res.status(401).json({ success: false, message: "Invalid credentials" });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// Fetch Endpoints
router.get("/getusercomplain", async (req, res) => {
  try {
    const items = await getQuery("SELECT * FROM Complaints ORDER BY createdAt DESC");
    res.status(200).json({ success: true, count: items.length, data: items });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error fetching complaints" });
  }
});

router.get("/getuserotherfeedback", async (req, res) => {
  try {
    const items = await getQuery("SELECT * FROM OtherFeedbacks ORDER BY createdAt DESC");
    res.status(200).json({ success: true, count: items.length, data: items });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error fetching feedback" });
  }
});

router.get("/sendComplaintFeedbackAPI", async (req, res) => {
  try {
    const items = await getQuery("SELECT * FROM ComplaintFeedbacks ORDER BY createdAt DESC");
    res.status(200).json({ success: true, count: items.length, data: items });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error fetching Complaint feedback" });
  }
});

router.get("/getuserapointment", async (req, res) => {
  try {
    const items = await getQuery("SELECT * FROM Appointments ORDER BY createdAt DESC");
    res.status(200).json({ success: true, count: items.length, data: items });
  } catch (error) {
    res.status(500).json({ success: false, error: "Error fetching appointments" });
  }
});

app.use("/U", router);

app.listen(PORT, () => {
  console.log(`Vanilla Server is running on port ${PORT}`);
});
