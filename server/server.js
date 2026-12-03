
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// Gemini connection
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

// Backend test
app.get('/', (req, res) => {
  res.send('Gemini Backend is running!');
});

// Chat API
app.post('/api/chat', async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({
        error: 'Message is required'
      });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: message
    });

    res.json({
      reply: response.text
    });

  } catch (error) {
    console.error('Gemini Error:', error);

    res.status(500).json({
      error: error.message || 'Gemini request failed'
    });
  }
});

// Start server
const PORT = 3000;

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
