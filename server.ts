import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API constraints
  const ai = new GoogleGenAI({ 
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  // API routes FIRST
  app.post("/api/correct", async (req, res) => {
    try {
      const { text, style, focus } = req.body;
      
      if (!text) {
        return res.status(400).json({ error: "Text is required" });
      }

      let styleInstruction = "naturale e scorrevole";
      if (style === "formale") styleInstruction = "formale e professionale";
      if (style === "informale") styleInstruction = "informale e colloquiale";
      if (style === "conciso") styleInstruction = "estremamente conciso, eliminando il superfluo";
      if (style === "dettagliato") styleInstruction = "ricco ed elaborato, aggiungendo transizioni fluide tra i concetti";

      let focusInstruction = "fluidità generale";
      if (focus === "grammatica") focusInstruction = "correzione grammaticale rigorosa";
      if (focus === "ortografia") focusInstruction = "correzione ortografica precisa (es. accenti, punteggiatura)";
      if (focus === "stile") focusInstruction = "miglioramento puramente stilistico e del lessico, mantenendo forte la voce originale";

      const systemInstruction = `Sei un correttore di bozze esperto di lingua italiana. Il tuo compito è prendere il testo e applicare queste direttive:
- Stile desiderato: ${styleInstruction}
- Priorità di correzione: ${focusInstruction}

Mantieni il significato originale, ma applica le preferenze richieste. Rispondi SOLO con il testo corretto, senza nessuna aggiunta o commento.`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: text,
        config: {
          systemInstruction,
          temperature: 0.3
        }
      });

      res.json({ correctedText: response.text });
    } catch (error: any) {
      console.error("Error calling Gemini API:", error);
      res.status(500).json({ error: "Failed to process text" });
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
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
