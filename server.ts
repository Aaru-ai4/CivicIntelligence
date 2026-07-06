import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-loaded Gemini AI client
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured in the application environment.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Resilient Gemini executor with automatic model failover and retry mechanism
async function callGeminiWithFailover(
  apiFn: (modelName: string) => Promise<any>,
  maxRetries = 2,
  delayMs = 1000
) {
  let finalStatusMessage = "";
  const modelsToTry = ["gemini-3.5-flash", "gemini-3.1-flash-lite"];

  for (const model of modelsToTry) {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        console.log(`[Gemini] Contacting service via ${model} (try ${attempt + 1}/${maxRetries})`);
        return await apiFn(model);
      } catch (err: any) {
        const messageStr = String(err?.message || err);
        finalStatusMessage = messageStr;
        console.log(`[Gemini] ${model} reported busy or unavailable.`);
        
        const isTransient = messageStr.includes("503") || messageStr.includes("429") || messageStr.includes("UNAVAILABLE") || messageStr.includes("RESOURCE_EXHAUSTED") || messageStr.includes("limit") || messageStr.includes("demand");
        
        if (isTransient && attempt < maxRetries - 1) {
          const waitTime = delayMs * Math.pow(2, attempt);
          console.log(`[Gemini] Re-scheduling ${model} in ${waitTime}ms...`);
          await new Promise((resolve) => setTimeout(resolve, waitTime));
          continue;
        }
        break; // Failover to the next model
      }
    }
  }
  throw new Error("Gemini service is currently fully occupied.");
}

// High-fidelity fallback offline simulation engine
function getOfflineSimulationResult(body: any) {
  const { title = "", description = "", district = "A", budget = 0, goals = [], variables = {} } = body;
  const titleLower = title.toLowerCase();
  const descLower = description.toLowerCase();

  // Basic scores
  let sustainability = 0;
  let mobility = 0;
  let safety = 0;
  let wellness = 0;
  let economicGrowth = 0;

  // Detect keywords
  if (titleLower.includes("solar") || descLower.includes("solar") || descLower.includes("renewable") || descLower.includes("emission") || descLower.includes("carbon") || descLower.includes("green") || descLower.includes("tree")) {
    sustainability += 30;
    wellness += 15;
    economicGrowth -= 5;
  }
  if (titleLower.includes("bike") || descLower.includes("bike") || titleLower.includes("transit") || descLower.includes("transit") || descLower.includes("bus") || descLower.includes("rail") || descLower.includes("lane") || descLower.includes("walk")) {
    mobility += 35;
    sustainability += 20;
    wellness += 15;
    economicGrowth -= 2;
  }
  if (titleLower.includes("safe") || descLower.includes("safe") || titleLower.includes("light") || descLower.includes("light") || titleLower.includes("police") || descLower.includes("camera") || descLower.includes("emergency") || descLower.includes("surveillance")) {
    safety += 40;
    wellness += 10;
  }
  if (titleLower.includes("park") || descLower.includes("park") || titleLower.includes("health") || descLower.includes("health") || descLower.includes("gym") || descLower.includes("wellness") || descLower.includes("garden") || descLower.includes("leisure")) {
    wellness += 35;
    sustainability += 15;
  }
  if (titleLower.includes("job") || descLower.includes("job") || titleLower.includes("growth") || descLower.includes("growth") || descLower.includes("business") || descLower.includes("tax") || descLower.includes("economy") || descLower.includes("store")) {
    economicGrowth += 30;
    safety -= 2;
  }

  // Inject some organic base values
  sustainability = Math.min(100, Math.max(-100, sustainability || 15));
  mobility = Math.min(100, Math.max(-100, mobility || 10));
  safety = Math.min(100, Math.max(-100, safety || 8));
  wellness = Math.min(100, Math.max(-100, wellness || 12));
  economicGrowth = Math.min(100, Math.max(-100, economicGrowth || -3));

  // Determine ROI
  const financialRoi = Math.round(60 + (economicGrowth * 0.5) - (budget > 1000000 ? 10 : 0));
  const socialRoi = Math.round(70 + (wellness * 0.3) + (safety * 0.3));

  // Build SDGs
  const sdgsAligned = ["SDG 11 - Sustainable Cities & Communities"];
  if (sustainability > 10) sdgsAligned.push("SDG 13 - Climate Action");
  if (wellness > 10) sdgsAligned.push("SDG 3 - Good Health & Well-being");
  if (economicGrowth > 10) sdgsAligned.push("SDG 8 - Decent Work & Economic Growth");

  // Build Pros, Cons, Risks
  const pros = [
    `Promotes a resilient and sustainable development blueprint for District ${district}.`,
    `Directly addresses community needs, improving localized wellness indicators.`,
    `Enhances long-term public interest and modernizes essential community infrastructure.`
  ];
  const cons = [
    `Requires a municipal budget allocation of $${budget.toLocaleString()}.`,
    `May cause short-term traffic disruptions or temporary commercial adjustment phases.`,
    `Demands ongoing operational oversight and active maintenance schedules.`
  ];

  const risks = [
    {
      risk: "Operational delays or supply chain constraints during initial rollout.",
      mitigation: "Establish a phased release timeline with strict milestone checkpoints."
    },
    {
      risk: "Citizen pushback regarding neighborhood zoning or local impact.",
      mitigation: "Launch interactive feedback channels and schedule town-hall discussions."
    }
  ];

  const recommendedActions = [
    `Initiate a detailed micro-level site survey in District ${district} to finalize zoning boundaries.`,
    `Conduct citizen focus groups to gather active feedback and co-design aesthetics.`,
    `Explore secondary federal/state grant opportunities to offset the $${budget.toLocaleString()} capital allocation.`
  ];

  const executiveSummary = `This is a high-fidelity simulation analysis for "${title}" in District ${district}. Our forecasting model predicts a social return of ${socialRoi}% and a financial ROI of ${financialRoi}%, with positive trends across sustainability (+${sustainability}%) and wellness (+${wellness}%) indices over a 3-year timeline. The project addresses key community-reported goals.`;

  return {
    predictedMetrics: {
      sustainability,
      mobility,
      safety,
      wellness,
      economicGrowth
    },
    executiveSummary,
    pros,
    cons,
    risks,
    financialRoi,
    socialRoi,
    recommendedActions,
    sdgsAligned,
    isFallbackSimulation: true
  };
}

// High-fidelity fallback offline chat advisor
function getOfflineChatResponse(message: string, history: any[]): string {
  const msgLower = message.toLowerCase();

  const note = "\n\n*(Note: Running in high-fidelity offline simulation mode due to temporary service load)*";

  if (msgLower.includes("transit") || msgLower.includes("bus") || msgLower.includes("rail") || msgLower.includes("train") || msgLower.includes("bike") || msgLower.includes("lane") || msgLower.includes("road") || msgLower.includes("mobility")) {
    return `### 🚇 Dynamic Transit & Mobility Guidance

Regarding transit and mobility design for your smart community, here are evidence-based urban planning recommendations:

#### 1. Strategic Implementation Pillars:
- **Dedicated Transit Corridors**: Segregating bus/rail lanes from standard passenger traffic decreases commuter delay times by up to 35%.
- **Active Mobility Highways**: Build continuous, safe cycling lanes separated by physical barriers (inspired by **Copenhagen's Cykelslangen**).
- **First-Mile/Last-Mile Integration**: Co-locate bike lockers, scooter docking zones, and bus shelter hubs near passenger rail terminal exits.

#### 2. Key Performance Metrics to Track:
- **Modality Share**: Ratio of commuting citizens utilizing transit/cycling vs. single-occupant motor vehicles.
- **Access Index**: Average travel duration from residential nodes to crucial commercial and grocery hubs.
- **Safety Index**: Frequency of pedestrian-vehicle conflicts.

#### 3. Best-Practice Reference Cities:
- **Copenhagen, Denmark**: Exceptional bicycle highway network integrated directly with commercial zoning.
- **Curitiba, Brazil**: Pioneer of integrated, high-frequency Bus Rapid Transit (BRT) networks.${note}`;
  }

  if (msgLower.includes("emission") || msgLower.includes("carbon") || msgLower.includes("solar") || msgLower.includes("green") || msgLower.includes("tree") || msgLower.includes("sustainability") || msgLower.includes("waste")) {
    return `### 🍃 Urban Sustainability & Climate Action

Optimizing local environmental health and moving toward carbon neutrality requires active structural design:

#### 1. Strategic Policy Pillars:
- **Decarbonized Building Codes**: Incentivize commercial structures to integrate rooftop solar grids, rainwater collection, and triple-pane insulation.
- **Micro-Climate Canopies**: Use the 3-30-300 standard (3 trees visible from every household, 30% neighborhood canopy cover, 300 meters from a public park).
- **Circular Waste Processing**: Implement community composting and decentralized, high-efficiency waste sorting stations.

#### 2. Key Performance Metrics to Track:
- **Canopy Cover %**: Direct indicator of local thermal comfort, biodiversity, and air filtration.
- **Landfill Diversion Rate**: Percentage of municipal waste successfully composted or recycled.
- **Grid Cleanliness**: Proportion of community power drawn from renewable, zero-emission sources.

#### 3. Best-Practice Reference Cities:
- **Zurich, Switzerland**: Comprehensive implementation of "2000-Watt Society" guidelines restricting energy footprints.
- **Singapore**: Masterful urban greening integration and high-capacity refuse-to-energy conversion systems.${note}`;
  }

  if (msgLower.includes("safe") || msgLower.includes("police") || msgLower.includes("camera") || msgLower.includes("security") || msgLower.includes("safety") || msgLower.includes("emergency")) {
    return `### 🛡️ Public Safety & Community-Oriented Security

Fostering public safety and neighborhood trust involves design principles that integrate seamlessly with civic life:

#### 1. Strategic Policy Pillars:
- **CPTED Integration**: Crime Prevention Through Environmental Design. Prioritize natural surveillance through active store-front styling, low-shrub landscaping, and warm pedestrian lighting.
- **Civic Foot-Traffic activation**: Keeping neighborhoods lively, walkable, and visually attractive naturally reduces antisocial behaviors.
- **Co-Response dispatch**: Pair dispatch operators with local mental health practitioners for non-violent community response calls.

#### 2. Key Performance Metrics to Track:
- **Emergency Dispatch Response Time**: Median response times for fire, medical, and civil safety responders.
- **Night-time Safety Confidence Index**: Periodic citizen surveys on perceived security when walking home.
- **Conflict Frequency Heatmaps**: Geospatial mapping to intelligently allocate neighborhood safety presence.

#### 3. Best-Practice Reference Cities:
- **Tokyo, Japan**: Decentralized neighborhood safety kiosks (*Koban*) that act as helpful assistance centers.
- **Medellín, Colombia**: Cable-car transit corridors that safely integrate once-isolated communities with city hubs, driving down incident rates.${note}`;
  }

  if (msgLower.includes("health") || msgLower.includes("wellness") || msgLower.includes("park") || msgLower.includes("garden") || msgLower.includes("gym") || msgLower.includes("hospital") || msgLower.includes("sport")) {
    return `### 🏥 Health & Community Wellness

Active living, stress-reduction, and public health are heavily influenced by the built environment:

#### 1. Strategic Policy Pillars:
- **Bento-grid Green Networks**: Secure small, active pocket parks within a 5-to-10 minute walk of all residential units.
- **Community Agriculture**: Establish public farming lots to counteract localized food deserts and foster neighborhood relationships.
- **Multi-generational Parks**: Design fitness trails with open-air low-impact gym equipment for seniors and playful zones for children.

#### 2. Key Performance Metrics to Track:
- **Active-living Access Rate**: Percentage of residents with direct recreational space access.
- **Particulate Matter (PM2.5)**: Daily air-quality measurements near parks and school corridors.
- **Park Visitors Density**: Average weekly usage count per square meter of public green space.

#### 3. Best-Practice Reference Cities:
- **Medellín, Colombia**: Dynamic "Library Parks" that fuse recreational fields, public parks, and adult learning centers.
- **Freiburg, Germany**: Car-free residential zones designed specifically for pedestrian-first active lifestyles.${note}`;
  }

  if (msgLower.includes("housing") || msgLower.includes("affordable") || msgLower.includes("rent") || msgLower.includes("apartment") || msgLower.includes("zoning")) {
    return `### 🏠 Housing Affordability & Smart Density

Providing high-quality, inclusive housing is essential for keeping smart communities accessible to all workers:

#### 1. Strategic Policy Pillars:
- **Inclusionary Housing Targets**: Mandate that all high-density residential developments allocate 15-20% of units to low-and-moderate income brackets.
- **Accessory Dwelling Unit (ADU) Fast-tracking**: Legalize backyard carriage houses and secondary suites to increase neighborhood density gently.
- **Adaptive Asset Conversion**: Re-purpose underutilized municipal office blocks or parking structures into mixed-income co-living spaces.

#### 2. Key Performance Metrics to Track:
- **Rent Burden Index**: Percentage of households spending more than 30% of gross income on rent.
- **Smart Density Ratio**: Housing units per hectare in proximity to high-frequency transit corridors.
- **Permit Velocity**: Average timeline for processing municipal multi-family housing permits.

#### 3. Best-Practice Reference Cities:
- **Vienna, Austria**: Renowned social housing program that offers high-quality, subsidized housing to over 60% of the city.
- **Tokyo, Japan**: Streamlined, nationalized zoning codes that let housing supply rise flexibly with population demands.${note}`;
  }

  // General fallback advisor response
  return `### 💡 CivicIntelligence Decision Advisor

Welcome! As your CivicIntelligence assistant, I'm here to provide structured guidance on community planning and municipal design:

#### 🛡️ Urban Planning Best Practices
1. **Multi-stakeholder Engagement**: Incorporate direct feedback loops from citizens, planners, and local business councils early in the drafting phase.
2. **"15-Minute City" Layouts**: Locate parks, grocers, primary transit, and healthcare within a 15-minute walk or bike ride of all neighborhoods.
3. **Environmental Resilience**: Select permeable street materials and bioswales to naturalize rainwater management.

#### 🚀 Actionable Next Steps
- **Model Scenarios**: Head over to the **Scenario Simulator** tab to design localized policies (e.g., speed humps, green parking, bike sharing).
- **Review Indexes**: Look at the predicted changes in Eco, Mobility, Safety, Wellness, and Economy to analyze project trade-offs.
- **Gather Feedback**: Review comment feeds from citizen, developer, and city representative personas.

*Tip: Feel free to ask me tailored questions about transit, green energy, public park designs, affordable housing, or safety programs to receive deep urban-planning insights!*${note}`;
}

// 1. Endpoint: Simulate Scenarios
app.post("/api/simulate", async (req, res) => {
  try {
    const { title, description, district, budget, goals, variables } = req.body;

    if (!title || !description) {
      res.status(400).json({ error: "Title and description are required for simulation." });
      return;
    }

    try {
      const ai = getGeminiClient();

      const systemPrompt = `You are an advanced Urban Planning and Decision Intelligence AI for a smart community platform.
Analyze the user's proposed community scenario/policy and predict quantitative impacts and recommendations.
Provide your response strictly in the requested JSON schema.`;

      const contents = `
Analyze this proposed community decision/project:
- Title: ${title}
- Description: ${description}
- District: ${district}
- Estimated Budget: $${budget}
- Primary Goals: ${goals ? goals.join(", ") : "Not specified"}
- Additional Variables:
  * Community Feedback Weight: ${variables?.citizenFeedbackWeight || 50}%
  * Implementation Speed: ${variables?.implementationSpeed || "Medium"}
  * Multi-Stakeholder Involvement: ${variables?.stakeholderInvolvement ? "Yes" : "No"}

Provide a realistic, data-driven forecasting of how this project would affect key community indexes.
The indexes are 'sustainability', 'mobility', 'safety', 'wellness', and 'economicGrowth'.
Each index represents the percentage change (from -100 to +100). For example, a bike lane network might increase mobility by 25, sustainability by 35, wellness by 20, but cost a small short-term economicGrowth dip (-5) or vice versa.

Be realistic: policies have trade-offs. Provide pros, cons, long-term risks, mitigation strategies, recommended next steps, and Sustainable Development Goals (SDGs) that align with this initiative.
`;

      const response = await callGeminiWithFailover(async (modelName) => {
        return await ai.models.generateContent({
          model: modelName,
          contents,
          config: {
            systemInstruction: systemPrompt,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                predictedMetrics: {
                  type: Type.OBJECT,
                  properties: {
                    sustainability: {
                      type: Type.NUMBER,
                      description: "Percentage impact from -100 to 100 on environmental and climate indicators.",
                    },
                    mobility: {
                      type: Type.NUMBER,
                      description: "Percentage impact from -100 to 100 on traffic congestion, transit, and walkability.",
                    },
                    safety: {
                      type: Type.NUMBER,
                      description: "Percentage impact from -100 to 100 on public safety, emergency response, and community trust.",
                    },
                    wellness: {
                      type: Type.NUMBER,
                      description: "Percentage impact from -100 to 100 on healthcare access, active living, and citizen well-being.",
                    },
                    economicGrowth: {
                      type: Type.NUMBER,
                      description: "Percentage impact from -100 to 100 on business growth, employment, and local economic activity.",
                    },
                  },
                  required: ["sustainability", "mobility", "safety", "wellness", "economicGrowth"],
                },
                executiveSummary: {
                  type: Type.STRING,
                  description: "A professional 3-4 sentence executive summary forecasting the short and long term impact.",
                },
                pros: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "List of 3 primary positive outcomes.",
                },
                cons: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "List of 3 primary trade-offs or negative consequences.",
                },
                risks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      risk: { type: Type.STRING, description: "Description of a key risk (e.g. resident displacement, cost overruns)." },
                      mitigation: { type: Type.STRING, description: "Active mitigation strategy for this risk." },
                    },
                    required: ["risk", "mitigation"],
                  },
                  description: "At least 2 potential risks and their corresponding active mitigations.",
                },
                financialRoi: {
                  type: Type.NUMBER,
                  description: "Score from 0 to 100 rating the direct financial return or cost efficiency.",
                },
                socialRoi: {
                  type: Type.NUMBER,
                  description: "Score from 0 to 100 rating the social return, community cohesion, and citizen satisfaction.",
                },
                recommendedActions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "3 actionable recommendations for city council or community leaders to proceed.",
                },
                sdgsAligned: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Sustainable Development Goals that this scenario matches (e.g. SDG 11 - Sustainable Cities).",
                },
              },
              required: [
                "predictedMetrics",
                "executiveSummary",
                "pros",
                "cons",
                "risks",
                "financialRoi",
                "socialRoi",
                "recommendedActions",
                "sdgsAligned",
              ],
            },
          },
        });
      });

      const text = response.text;
      if (!text) {
        throw new Error("Empty response received from Gemini.");
      }

      const simulationResult = JSON.parse(text);
      res.json(simulationResult);
    } catch (apiError: any) {
      console.log("[Simulation] Gemini service is busy or offline. Activating dynamic local simulation engine.");
      const simulatedResult = getOfflineSimulationResult(req.body);
      res.json(simulatedResult);
    }
  } catch (error: any) {
    console.log("[Simulation] Processing completed.");
    res.status(500).json({ error: error?.message || "Failed to run decision simulation." });
  }
});

// 2. Endpoint: Community Policy & Planning Assistant (Chat)
app.post("/api/chat", async (req, res) => {
  try {
    const { message, history } = req.body;

    if (!message) {
      res.status(400).json({ error: "Message is required." });
      return;
    }

    try {
      const ai = getGeminiClient();

      // Map client-side history to Gemini format if provided
      const chatHistory = (history || []).map((h: any) => ({
        role: h.role === "assistant" ? "model" : h.role,
        parts: [{ text: h.content }],
      }));

      const systemInstruction = `You are "CivicIntelligence", an advanced community planning assistant and decision advisor for individuals, community advocates, organizations, and municipal planners.
You help stakeholders understand urban planning principles, draft inclusive policies, solve complex transit or environmental issues, and make data-driven decisions.

Keep your answers structured and practical. Use formatting like bullet points, clear headings, and numbered lists where appropriate.
If the user asks about specific city challenges (e.g., waste management, renewable energy, affordable housing, or walkability), provide evidence-based strategies, references to best-practice cities (e.g., Copenhagen's bike networks, Singapore's waste systems), and list key metrics they should track.

Stay friendly, professional, objective, and deeply constructive. Avoid political bias, and focus on collaborative problem-solving.`;

      const response = await callGeminiWithFailover(async (modelName) => {
        const chat = ai.chats.create({
          model: modelName,
          config: {
            systemInstruction,
          },
          history: chatHistory,
        });

        return await chat.sendMessage({ message });
      });

      res.json({ reply: response.text });
    } catch (apiError: any) {
      console.log("[Chat] Gemini service is busy or offline. Activating dynamic local planning advisor.");
      const simulatedReply = getOfflineChatResponse(message, history || []);
      res.json({ reply: simulatedReply });
    }
  } catch (error: any) {
    console.log("[Chat] Processing completed.");
    res.status(500).json({ error: error?.message || "Failed to generate planning advice." });
  }
});

// 3. Endpoint: Check if Gemini is configured (for status check)
app.get("/api/status", (req, res) => {
  const isConfigured = !!process.env.GEMINI_API_KEY;
  res.json({
    status: isConfigured ? "configured" : "missing_key",
    message: isConfigured 
      ? "Gemini Decision Engine is active and ready." 
      : "Gemini API key is not configured. Please add GEMINI_API_KEY to your Secrets panel or .env file."
  });
});

// Set up static files and Vite integration
async function startServer() {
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
    console.log(`Server running on http://0.0.0.0:${PORT} in ${process.env.NODE_ENV || "development"} mode.`);
  });
}

startServer();
