import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json({ limit: '10mb' }));

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "EcoSort AI Backend is running" });
  });

  // Mock data for waste categories and disposal tips
  app.get("/api/waste-info", (req, res) => {
    res.json({
      categories: {
        recyclable: {
          color: "blue",
          items: ["Paper", "Cardboard", "Plastic bottles", "Glass jars", "Metal cans"],
          instructions: "Rinse containers before recycling. Flatten cardboard boxes."
        },
        organic: {
          color: "green",
          items: ["Food scraps", "Peels", "Coffee grounds", "Eggshells", "Garden waste"],
          instructions: "Compost if possible. Avoid plastic bags in organic bins."
        },
        hazardous: {
          color: "red",
          items: ["Batteries", "Electronics", "Paint", "Chemicals", "Light bulbs"],
          instructions: "Do not throw in regular trash. Take to a specialized collection center."
        },
        residual: {
          color: "gray",
          items: ["Diapers", "Sanitary products", "Cigarette butts", "Broken ceramics"],
          instructions: "Dispose of in the general waste bin."
        }
      }
    });
  });

  // Prediction endpoint with error handling and preprocessing
  app.post("/api/predict", (req, res) => {
    try {
      const { image } = req.body;
      if (!image) {
        return res.status(400).json({ error: "Missing image data" });
      }

      // Basic Preprocessing/Validation
      const dataParts = image.split(',');
      if (dataParts.length < 2) {
        return res.status(400).json({ error: "Invalid image format" });
      }

      const buffer = Buffer.from(dataParts[1], 'base64');
      if (buffer.length > 5 * 1024 * 1024) { // 5MB limit
        return res.status(413).json({ error: "Image too large (max 5MB)" });
      }

      // Return requested JSON structure
      // Note: Real AI classification is handled on the FE via Gemini for performance
      res.json({
        label: "Plastic",
        confidence: 0.92,
        category: "Recyclable",
        instructions: "This looks like a plastic bottle. Please rinse it and place it in the blue bin.",
        recyclable: true,
        tips: [
          "Remove the cap before recycling",
          "Crush the bottle to save space",
          "Check for the recycling symbol (PET 1)"
        ]
      });
    } catch (error) {
      console.error("Backend classification error:", error);
      res.status(500).json({ error: "Internal server error during classification" });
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
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
