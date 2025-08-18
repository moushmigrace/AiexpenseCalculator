import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import { getChatbotResponse } from "./chatbot/chatbotService.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(bodyParser.json());

app.post("/api/chat", async (req, res) => {
  try {
    const { message, userId } = req.body;
    const response = await getChatbotResponse(message, userId);
    res.json({ reply: response });
  } catch (err) {
    console.error("Chat error:", err);
    res.status(500).json({ error: "Failed to process request" });
  }
});

const PORT = 5050; // ✅ Correct port
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
