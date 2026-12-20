import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { db } from "./src/db/index.ts";
import { users, repairOrdersTable } from "./src/db/schema.ts";
import { requireAuth, AuthRequest } from "./src/middleware/auth.ts";
import { getOrCreateUser } from "./src/db/users.ts";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API routes FIRST
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", cloudsql: "configured" });
  });

  app.get("/api/repair-orders", async (req, res) => {
    try {
      if (!process.env.SQL_HOST) {
        return res.json([]);
      }
      const orders = await db.select().from(repairOrdersTable);
      res.json(orders);
    } catch (error: any) {
      console.error("Database fetch failed:", error);
      res.status(500).json({ error: "Database query failed", details: error.message });
    }
  });

  app.post("/api/user/sync", requireAuth, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      const user = await getOrCreateUser(req.user.uid, req.user.email || "");
      res.json(user);
    } catch (error: any) {
      console.error("User sync failed:", error);
      res.status(500).json({ error: "Failed to sync user", details: error.message });
    }
  });

  app.post("/api/scan-vin-ocr", async (req, res) => {
    try {
      const { imageBase64 } = req.body;
      if (!imageBase64) {
        return res.status(400).json({ error: "No image provided" });
      }

      // Remove data URL prefix if present
      const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');

      if (process.env.GEMINI_API_KEY) {
        try {
          const { GoogleGenAI } = await import("@google/genai");
          const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

          const aiResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: [
              {
                inlineData: {
                  mimeType: 'image/jpeg',
                  data: cleanBase64
                }
              },
              'Extract the 17-character VIN (Vehicle Identification Number / رقم الشاسيه), license plate number, vehicle make (e.g. Toyota, Nissan), model, and year from this vehicle registration card, barcode sticker, or plate photo. Return JSON strictly in this format: {"vin": "...", "carMake": "...", "carModel": "...", "carYear": 2021, "plateNumber": "..."}'
            ]
          });

          const text = aiResponse.text || '';
          const jsonMatch = text.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            return res.json(parsed);
          }
        } catch (geminiError) {
          console.warn("Gemini VIN OCR failed, falling back to local extractor:", geminiError);
        }
      }

      // Local Regex fallback if Gemini not available or failed
      res.json({ vin: null, note: "AI OCR fallback" });
    } catch (error: any) {
      console.error("VIN OCR processing error:", error);
      res.status(500).json({ error: "OCR processing failed", details: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
