import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";

const app = new Hono();

// Retry helper for network errors with timeout
async function retryOperation<T>(
  operation: () => Promise<T>,
  maxRetries = 3,
  delayMs = 1000,
  timeoutMs = 10000,
): Promise<T> {
  let lastError;
  for (let i = 0; i < maxRetries; i++) {
    try {
      // Add timeout to prevent operations from hanging indefinitely
      const timeoutPromise = new Promise<T>((_, reject) =>
        setTimeout(
          () => reject(new Error("Operation timed out")),
          timeoutMs,
        ),
      );

      const result = await Promise.race([
        operation(),
        timeoutPromise,
      ]);
      return result;
    } catch (error) {
      lastError = error;
      const errorMsg = error?.message || String(error);

      console.warn(
        `⚠️ Operation error (attempt ${i + 1}/${maxRetries}):`,
        errorMsg,
      );

      // Check if it's a network/DNS error or timeout
      if (
        errorMsg.includes("dns error") ||
        errorMsg.includes("failed to lookup") ||
        errorMsg.includes("name resolution") ||
        errorMsg.includes("network") ||
        errorMsg.includes("ECONNREFUSED") ||
        errorMsg.includes("timed out")
      ) {
        if (i < maxRetries - 1) {
          // Wait before retrying with exponential backoff
          const waitTime = delayMs * Math.pow(2, i);
          console.log(`   Retrying in ${waitTime}ms...`);
          await new Promise((resolve) =>
            setTimeout(resolve, waitTime),
          );
          continue;
        }
      }

      // If it's not a network error, throw immediately
      throw error;
    }
  }
  throw lastError;
}

// Enable logger
app.use("*", logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-d4b588e8/health", (c) => {
  return c.json({ status: "ok" });
});

// ========== USER ROUTES ==========

// Signup - Create new user
app.post("/make-server-d4b588e8/signup", async (c) => {
  try {
    console.log("📝 SERVER: Signup request received");
    const { username, email, password, catIcon, color } =
      await c.req.json();

    console.log("📝 SERVER: Checking for existing users...");
    // Check if user already exists
    const existingUsers = await retryOperation(
      () => kv.getByPrefix("user:"),
      3,
      1000,
      5000,
    );
    console.log(
      `📝 SERVER: Found ${existingUsers.length} existing users`,
    );

    const userExists = existingUsers.some(
      (u: any) =>
        u && (u.email === email || u.username === username),
    );

    if (userExists) {
      console.log("📝 SERVER: ❌ User already exists");
      return c.json(
        {
          error:
            "User with this email or username already exists",
        },
        400,
      );
    }

    const userId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const user = {
      id: userId,
      username,
      email,
      password, // In production, this should be hashed!
      catIcon,
      color,
      notifications: [],
    };

    console.log("📝 SERVER: Saving user to database...");
    await retryOperation(
      () => kv.set(`user:${userId}`, user),
      3,
      1000,
      5000,
    );

    console.log(
      "📝 SERVER: ✅ User created successfully:",
      username,
    );
    return c.json({ user });
  } catch (error) {
    console.error("❌ Error during signup:", error);
    return c.json(
      { error: "Signup failed: " + error.message },
      500,
    );
  }
});

// Login - Authenticate user
app.post("/make-server-d4b588e8/login", async (c) => {
  try {
    const { email, password } = await c.req.json();

    console.log("🔐 SERVER: Login attempt for email:", email);

    const users = await kv.getByPrefix("user:");
    console.log(
      "🔐 SERVER: Total user entries in DB:",
      users.length,
    );

    if (users.length > 0) {
      console.log("🔐 SERVER: Existing users:");
      users.forEach((u: any, idx: number) => {
        if (u && u.username) {
          console.log(
            `   ${idx + 1}. ${u.username} (${u.email})${u.email === email ? " ← MATCHING EMAIL!" : ""}`,
          );
          console.log(`      Password in DB: "${u.password}"`);
          console.log(`      Password provided: "${password}"`);
          console.log(
            `      Password match: ${u.password === password}`,
          );
        }
      });
    } else {
      console.log(
        "🔐 SERVER: ⚠️ No users found in database! User needs to SIGN UP first.",
      );
      return c.json(
        {
          error: "No users found. Please sign up first!",
          hint: "Click the SIGN UP button to create an account",
        },
        404,
      );
    }

    const user = users.find(
      (u: any) =>
        u && u.email === email && u.password === password,
    );

    if (!user) {
      console.log(
        "🔐 SERVER: ❌ No matching user found for:",
        email,
      );

      // Check if email exists but password is wrong
      const emailExists = users.some(
        (u: any) => u && u.email === email,
      );
      if (emailExists) {
        return c.json(
          {
            error: "Wrong password! Please try again.",
            hint: "Check your password and try again",
          },
          401,
        );
      } else {
        return c.json(
          {
            error: "Email not found. Please sign up first!",
            hint: "Click the SIGN UP button to create an account",
          },
          404,
        );
      }
    }

    console.log(
      "🔐 SERVER: ✅ Login successful for:",
      user.username,
    );
    return c.json({ user });
  } catch (error) {
    console.error("Error during login:", error);
    return c.json(
      { error: "Login failed: " + error.message },
      500,
    );
  }
});

// Get all users
app.get("/make-server-d4b588e8/users", async (c) => {
  try {
    const users = await retryOperation(() =>
      kv.getByPrefix("user:"),
    );
    // Filter out any null or invalid entries
    const validUsers = users.filter((u: any) => u && u.id);
    return c.json({ users: validUsers });
  } catch (error) {
    console.error("Error fetching users:", error);
    return c.json(
      { error: "Failed to fetch users: " + error.message },
      500,
    );
  }
});

// Update user
app.put("/make-server-d4b588e8/users/:userId", async (c) => {
  try {
    const userId = c.req.param("userId");
    const updatedUser = await c.req.json();

    await retryOperation(() =>
      kv.set(`user:${userId}`, updatedUser),
    );

    return c.json({ user: updatedUser });
  } catch (error) {
    console.error("Error updating user:", error);
    return c.json(
      { error: "Failed to update user: " + error.message },
      500,
    );
  }
});

// Delete user
app.delete("/make-server-d4b588e8/users/:userId", async (c) => {
  try {
    const userId = c.req.param("userId");

    // Delete user
    await retryOperation(() => kv.del(`user:${userId}`));

    // Remove user from all goals
    const goals = await retryOperation(() =>
      kv.getByPrefix("goal:"),
    );
    for (const goal of goals) {
      if (
        goal &&
        (goal.participants?.includes(userId) ||
          goal.createdBy === userId)
      ) {
        if (goal.createdBy === userId) {
          // Delete the entire goal
          await retryOperation(() => kv.del(`goal:${goal.id}`));
        } else {
          // Remove user from participants
          goal.participants = goal.participants.filter(
            (p: string) => p !== userId,
          );
          await retryOperation(() =>
            kv.set(`goal:${goal.id}`, goal),
          );
        }
      }
    }

    return c.json({ success: true });
  } catch (error) {
    console.error("Error deleting user:", error);
    return c.json(
      { error: "Failed to delete user: " + error.message },
      500,
    );
  }
});

// ========== GOAL ROUTES ==========

// AI Task Generation with Google Gemini
app.post("/make-server-d4b588e8/generate-tasks", async (c) => {
  try {
    console.log("🤖 Task generation request received");
    const { goalName, deadline } = await c.req.json();
    
    console.log(`📊 Goal: ${goalName}, Deadline: ${deadline}`);

    const apiKey = Deno.env.get("GEMINI_API_KEY");
    console.log(
      "🔑 API Key check:",
      apiKey
        ? `Found (${apiKey.substring(0, 15)}...)`
        : "❌ NOT FOUND",
    );

    if (!apiKey) {
      console.error("GEMINI_API_KEY not found in environment");
      return c.json(
        { error: "AI service not configured" },
        500,
      );
    }

    // Calculate days until deadline
    const today = new Date();
    const deadlineDate = new Date(deadline);
    const daysAvailable = Math.ceil(
      (deadlineDate.getTime() - today.getTime()) /
        (1000 * 60 * 60 * 24),
    );
    
    console.log(`📅 Days available: ${daysAvailable}`);

    // Build simplified prompt
    const prompt = `You are a goal planning assistant with Google Search. Break down this goal into a daily schedule.

GOAL: ${goalName}
DEADLINE: ${deadline} (${daysAvailable} days from now)

Create EXACTLY ${daysAvailable * 2} tasks (2 tasks per day):
- Task A (Learning): Study with a real resource (video OR article)
- Task B (Practice): Apply in a hands-on project

RESOURCE BALANCE:
- 50% YouTube videos (Days 1,3,5...)
- 50% Text articles (Days 2,4,6...)

Use Google Search to find REAL working URLs. Do NOT invent URLs.

OUTPUT JSON FORMAT:
{
  "tasks": [
    {
      "day": 1,
      "taskType": "learning",
      "name": "Learn [Topic] Basics",
      "description": "Brief description",
      "link": "https://real-url-from-google-search.com"
    },
    {
      "day": 1,
      "taskType": "practice",
      "name": "Build a [Project]",
      "description": "Hands-on practice",
      "link": ""
    }
  ]
}

Return ONLY valid JSON with ${daysAvailable * 2} tasks. No commentary.`;

    console.log("🤖 Calling Gemini API...");
    
    // Set a reasonable timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    try {
      const requestBody = {
        contents: [
          {
            parts: [
              {
                text: prompt,
              },
            ],
          },
        ],
        tools: [
          {
            google_search: {},
          },
        ],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 8192,
        },
      };

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
          signal: controller.signal,
        },
      );

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(
          "⚠️ Gemini API error:",
          response.status,
          errorText,
        );
        throw new Error(
          `GEMINI_API_FAILED: ${response.status}`,
        );
      }

      const data = await response.json();
      console.log("��� Gemini API response received");

      // Extract the generated text
      const generatedText =
        data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!generatedText) {
        console.error("❌ No text in Gemini response");
        throw new Error("GEMINI_NO_CONTENT");
      }

      // Parse JSON from response
      let cleanedText = generatedText.trim();
      if (cleanedText.startsWith("```json")) {
        cleanedText = cleanedText
          .replace(/```json\n?/g, "")
          .replace(/```\n?/g, "");
      } else if (cleanedText.startsWith("```")) {
        cleanedText = cleanedText.replace(/```\n?/g, "");
      }

      const parsedResponse = JSON.parse(cleanedText);

      console.log(
        `✅ Generated ${parsedResponse.tasks.length} tasks`,
      );

      return c.json({
        tasks: parsedResponse.tasks,
        source: "gemini-ai",
      });
    } catch (apiError) {
      clearTimeout(timeoutId);
      
      // Check if it was a timeout
      if (apiError.name === 'AbortError') {
        console.error("❌ Gemini API timeout (30 seconds)");
      } else {
        console.error("❌ Gemini API error:", apiError.message);
      }
      
      console.warn("⚠️ Using fallback generator");

      // Generate simple fallback tasks
      const fallbackTasks = [];
      for (let day = 1; day <= daysAvailable; day++) {
        const isVideoDay = day % 2 === 1;
        
        fallbackTasks.push({
          day: day,
          taskType: "learning",
          name: `Learn ${goalName} - Day ${day}`,
          description: `Study key concepts and fundamentals`,
          link: isVideoDay 
            ? `https://www.youtube.com/results?search_query=${encodeURIComponent(goalName + " tutorial")}`
            : `https://www.google.com/search?q=${encodeURIComponent(goalName + " tutorial")}`,
        });
        
        fallbackTasks.push({
          day: day,
          taskType: "practice",
          name: `Practice ${goalName} - Day ${day}`,
          description: `Apply what you learned in a hands-on project`,
          link: "",
        });
      }

      return c.json({
        tasks: fallbackTasks,
        source: "fallback",
        warning: "AI API timeout. Using basic task generator.",
      });
    }
  } catch (error) {
    console.error("❌ Task generation error:", error);
    return c.json(
      { error: "Task generation failed: " + error.message },
      500,
    );
  }
});

// Generate a single task with AI
app.post(
  "/make-server-d4b588e8/generate-single-task",
  async (c) => {
    try {
      const { taskName, goalContext, day, preferredType, customPrompt } =
        await c.req.json();

      const apiKey = Deno.env.get("GEMINI_API_KEY");

      if (!apiKey) {
        console.error(
          "GEMINI_API_KEY not found in environment",
        );
        return c.json(
          { error: "AI service not configured" },
          500,
        );
      }

      const isVideoDay = day % 2 === 1; // Odd days = videos, even days = articles
      const shouldBeVideo =
        preferredType === "video" ||
        (preferredType === "auto" && isVideoDay);

      const prompt = `You are a goal planning assistant with access to Google Search. Generate a SINGLE learning task with details.

TASK NAME: ${taskName}
GOAL CONTEXT: ${goalContext}
DAY: ${day}
RESOURCE TYPE: ${shouldBeVideo ? "YouTube Video" : "Article/Documentation"}
${customPrompt ? `\n🎯 USER CUSTOMIZATION REQUEST: ${customPrompt}\n\nPLEASE MODIFY THIS TASK ACCORDING TO THE USER'S REQUEST ABOVE.\n` : ""}

🚨 CRITICAL RULE: YOU MUST USE GOOGLE SEARCH TO FIND A **REAL, WORKING** URL 🚨

${
  shouldBeVideo
    ? `
FOR VIDEO TASK - YOU MUST SEARCH GOOGLE:

STEP 1: Use Google Search with query like:
- "${taskName} tutorial youtube 2024"
- "learn ${taskName} youtube freecodecamp"
- "${taskName} crash course youtube"

STEP 2: Look for REAL YouTube videos from these channels:
- freeCodeCamp.org
- Traversy Media
- The Net Ninja
- Web Dev Simplified
- Fireship
- Programming with Mosh
- Academind

STEP 3: Copy the EXACT YouTube URL from the search result
- Format: https://www.youtube.com/watch?v=REAL_VIDEO_ID
- DO NOT invent the video ID
- DO NOT guess the URL
- COPY IT from Google search results
`
    : `
FOR ARTICLE/DOC TASK - YOU MUST SEARCH GOOGLE:

STEP 1: Use Google Search with query like:
- "${taskName} tutorial MDN"
- "${taskName} guide freeCodeCamp"
- "${taskName} documentation official"
- "learn ${taskName} article 2024"

STEP 2: Look for REAL articles/docs from these sources:
- developer.mozilla.org (MDN)
- freeCodeCamp.org/news
- web.dev
- Official documentation sites
- CSS-Tricks.com
- javascript.info
- W3Schools.com

STEP 3: Copy the EXACT URL from the search result
- DO NOT invent URLs
- COPY IT from Google search results
`
}

OUTPUT FORMAT (JSON only):
{
  "name": "Enhanced task name",
  "description": "Detailed description of what to learn and practice",
  "link": "${shouldBeVideo ? "https://www.youtube.com/watch?v=REAL_VIDEO_ID" : "https://real-documentation-url.com/path"}"
}

🔍 CRITICAL REMINDERS:
- ALWAYS use Google Search to find the URL
- NEVER invent or guess URLs
- Copy the EXACT URL from search results
- Only use resources that actually exist
${customPrompt ? `- Make sure to follow the user's customization request: "${customPrompt}"` : ""}

Return ONLY valid JSON. No commentary.`;

      console.log(
        `🤖 Generating single task: ${taskName} (${shouldBeVideo ? "Video" : "Article"})${customPrompt ? " with custom prompt: " + customPrompt : ""}`,
      );

      try {
        const requestBody = {
          contents: [
            {
              parts: [
                {
                  text: prompt,
                },
              ],
            },
          ],
          tools: [
            {
              google_search: {},
            },
          ],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 1024,
          },
        };

        const response = await retryOperation(() =>
          fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent?key=${apiKey}`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(requestBody),
            },
          ),
          3,
          2000,
          60000, // 60 seconds timeout for single task with Google Search
        );

        if (!response.ok) {
          const errorText = await response.text();
          console.error(
            "⚠️ Gemini API error:",
            response.status,
            errorText,
          );
          throw new Error(
            `GEMINI_API_FAILED: ${response.status}`,
          );
        }

        const data = await response.json();
        const generatedText =
          data.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!generatedText) {
          throw new Error("GEMINI_NO_CONTENT");
        }

        // Parse JSON from response
        let cleanedText = generatedText.trim();
        if (cleanedText.startsWith("```json")) {
          cleanedText = cleanedText
            .replace(/```json\n?/g, "")
            .replace(/```\n?/g, "");
        } else if (cleanedText.startsWith("```")) {
          cleanedText = cleanedText.replace(/```\n?/g, "");
        }

        const taskData = JSON.parse(cleanedText);

        console.log(
          `✅ Generated single task: ${taskData.name}`,
        );

        return c.json({ task: taskData, source: "gemini-ai" });
      } catch (apiError) {
        console.warn(
          "⚠️ Gemini API failed for single task, using fallback",
        );

        // Fallback task generation
        const fallbackTask = {
          name: taskName,
          description: `Learn the fundamentals and key concepts of ${taskName}. Practice with hands-on examples.`,
          link: shouldBeVideo
            ? `https://www.youtube.com/results?search_query=${encodeURIComponent(taskName + " tutorial")}`
            : `https://developer.mozilla.org/en-US/search?q=${encodeURIComponent(taskName)}`,
        };

        return c.json({
          task: fallbackTask,
          source: "fallback",
          warning:
            "AI API is not available. Using basic task template.",
        });
      }
    } catch (error) {
      console.error("Error generating single task:", error);
      return c.json(
        {
          error:
            "Single task generation failed: " + error.message,
        },
        500,
      );
    }
  },
);

// Create goal
app.post("/make-server-d4b588e8/goals", async (c) => {
  try {
    const goal = await c.req.json();

    // Strip out canvasDrawings to prevent memory issues (stored separately)
    const cleanGoal = {
      ...goal,
      canvasDrawings: undefined, // Remove canvas data from goal object
    };

    console.log(`📝 Creating goal ${cleanGoal.id}...`);
    await retryOperation(() => kv.set(`goal:${cleanGoal.id}`, cleanGoal));

    console.log(`✅ Goal ${cleanGoal.id} created successfully`);
    return c.json({ goal: cleanGoal });
  } catch (error) {
    console.error("Error creating goal:", error);
    return c.json(
      { error: "Failed to create goal: " + error.message },
      500,
    );
  }
});

// Get all goals
app.get("/make-server-d4b588e8/goals", async (c) => {
  try {
    console.log("📋 Fetching all goals from database...");
    const goals = await retryOperation(
      () => kv.getByPrefix("goal:"),
      2,
      1000,
      30000, // Increased timeout to 30s for initial fetch
    );
    
    // Filter out invalid entries AND strip canvasDrawings to prevent memory issues
    const validGoals = goals
      .filter((g: any) => g && g.id)
      .map((g: any) => {
        // Remove canvasDrawings from goal objects (stored separately)
        const { canvasDrawings, ...cleanGoal } = g;
        if (canvasDrawings) {
          console.log(`🧹 Cleaned canvasDrawings from goal ${g.id}`);
        }
        return cleanGoal;
      });
    
    console.log(
      `📋 Found ${validGoals.length} goals in database`,
    );
    return c.json({ goals: validGoals });
  } catch (error) {
    console.error("Error fetching goals:", error);
    return c.json(
      { error: "Failed to fetch goals: " + error.message },
      500,
    );
  }
});

// Update goal
app.put("/make-server-d4b588e8/goals/:goalId", async (c) => {
  try {
    const goalId = c.req.param("goalId");
    const updatedGoal = await c.req.json();

    // Strip out canvasDrawings to prevent memory issues (stored separately)
    const cleanGoal = {
      ...updatedGoal,
      canvasDrawings: undefined, // Remove canvas data from goal object
    };

    console.log(`📝 Updating goal ${goalId}...`);

    // Check payload size to warn about large data
    const goalSize = JSON.stringify(cleanGoal).length;
    if (goalSize > 100000) {
      // 100KB
      console.warn(
        `⚠️ Large goal payload detected: ${Math.round(goalSize / 1024)}KB`,
      );
    }

    // Even after cleaning, if payload is still huge, reject it
    if (goalSize > 500000) {
      console.error(
        `❌ Goal payload TOO LARGE: ${Math.round(goalSize / 1024)}KB - rejecting`,
      );
      return c.json(
        {
          error:
            "Goal data is too large. Please reduce diary images or whiteboard content.",
        },
        413,
      );
    }

    // Use shorter timeout to prevent edge function from hanging
    await retryOperation(
      () => kv.set(`goal:${goalId}`, cleanGoal),
      2, // Reduced retries
      1000,
      10000, // 10 second timeout
    );

    console.log(`✅ Goal ${goalId} updated successfully`);
    return c.json({ goal: cleanGoal });
  } catch (error) {
    console.error("Error updating goal:", error);
    console.error("   Error details:", error.message);
    return c.json(
      { error: "Failed to update goal: " + error.message },
      500,
    );
  }
});

// Delete goal
app.delete("/make-server-d4b588e8/goals/:goalId", async (c) => {
  try {
    const goalId = c.req.param("goalId");

    await kv.del(`goal:${goalId}`);
    
    // Also delete all associated canvas drawings
    const canvasKeys = await kv.getByPrefix(`canvas:${goalId}:`);
    for (const key of canvasKeys) {
      await kv.del(key);
    }

    return c.json({ success: true });
  } catch (error) {
    console.error("Error deleting goal:", error);
    return c.json(
      { error: "Failed to delete goal: " + error.message },
      500,
    );
  }
});

// ========== CANVAS ROUTES (Separate from goals to avoid memory issues) ==========

// CLEANUP MIGRATION: Remove canvasDrawings from all existing goals
app.post("/make-server-d4b588e8/cleanup-goals", async (c) => {
  try {
    console.log("🧹 Starting goal cleanup migration...");
    
    const goals = await retryOperation(
      () => kv.getByPrefix("goal:"),
      2,
      1000,
      30000,
    );
    
    let cleanedCount = 0;
    let totalSaved = 0;
    
    for (const goal of goals) {
      if (!goal || !goal.id) continue;
      
      const originalSize = JSON.stringify(goal).length;
      
      // Check if goal has canvasDrawings
      if (goal.canvasDrawings) {
        console.log(`🧹 Cleaning goal ${goal.id}...`);
        console.log(`   Original size: ${Math.round(originalSize / 1024)}KB`);
        
        // Remove canvasDrawings
        const { canvasDrawings, ...cleanGoal } = goal;
        
        const newSize = JSON.stringify(cleanGoal).length;
        const savedBytes = originalSize - newSize;
        
        console.log(`   New size: ${Math.round(newSize / 1024)}KB`);
        console.log(`   Saved: ${Math.round(savedBytes / 1024)}KB`);
        
        // Save cleaned goal back to database
        await retryOperation(
          () => kv.set(`goal:${goal.id}`, cleanGoal),
          2,
          1000,
          10000,
        );
        
        cleanedCount++;
        totalSaved += savedBytes;
      }
    }
    
    console.log(`✅ Cleanup complete!`);
    console.log(`   Goals cleaned: ${cleanedCount}`);
    console.log(`   Total saved: ${Math.round(totalSaved / 1024)}KB`);
    
    return c.json({
      success: true,
      cleaned: cleanedCount,
      totalGoals: goals.length,
      savedBytes: totalSaved,
      savedKB: Math.round(totalSaved / 1024),
    });
  } catch (error) {
    console.error("Error during cleanup:", error);
    return c.json(
      { error: "Cleanup failed: " + error.message },
      500,
    );
  }
});

// Save canvas for a specific goal and day
app.put("/make-server-d4b588e8/canvas/:goalId/:day", async (c) => {
  try {
    const goalId = c.req.param("goalId");
    const day = parseInt(c.req.param("day"));
    const { dataUrl } = await c.req.json();

    const canvasKey = `canvas:${goalId}:${day}`;
    
    await retryOperation(
      () => kv.set(canvasKey, dataUrl),
      3,
      1000,
      15000, // 15 second timeout for canvas saves
    );

    console.log(`✅ Canvas saved for goal ${goalId}, day ${day}`);
    return c.json({ success: true });
  } catch (error) {
    console.error("Error saving canvas:", error);
    return c.json(
      { error: "Failed to save canvas: " + error.message },
      500,
    );
  }
});

// Get canvas for a specific goal and day
app.get("/make-server-d4b588e8/canvas/:goalId/:day", async (c) => {
  try {
    const goalId = c.req.param("goalId");
    const day = parseInt(c.req.param("day"));

    const canvasKey = `canvas:${goalId}:${day}`;
    const dataUrl = await retryOperation(
      () => kv.get(canvasKey),
      2,
      500,
      10000,
    );

    if (!dataUrl) {
      return c.json({ dataUrl: null }, 404);
    }

    return c.json({ dataUrl });
  } catch (error) {
    console.error("Error getting canvas:", error);
    return c.json(
      { error: "Failed to get canvas: " + error.message },
      500,
    );
  }
});

// Delete canvas for a specific goal and day
app.delete("/make-server-d4b588e8/canvas/:goalId/:day", async (c) => {
  try {
    const goalId = c.req.param("goalId");
    const day = parseInt(c.req.param("day"));

    const canvasKey = `canvas:${goalId}:${day}`;
    await retryOperation(() => kv.del(canvasKey));

    console.log(`✅ Canvas deleted for goal ${goalId}, day ${day}`);
    return c.json({ success: true });
  } catch (error) {
    console.error("Error deleting canvas:", error);
    return c.json(
      { error: "Failed to delete canvas: " + error.message },
      500,
    );
  }
});

// ========== HISTORY ROUTES ==========

// Get history data
app.get("/make-server-d4b588e8/history", async (c) => {
  try {
    const historyData = await kv.get("history:data");

    if (!historyData) {
      return c.json({
        historyData: {
          whiteboards: [],
          diaries: [],
          tasks: [],
        },
      });
    }

    return c.json({ historyData });
  } catch (error) {
    console.error("Error fetching history:", error);
    return c.json(
      { error: "Failed to fetch history: " + error.message },
      500,
    );
  }
});

// Update history data
app.put("/make-server-d4b588e8/history", async (c) => {
  try {
    const historyData = await c.req.json();

    await retryOperation(() =>
      kv.set("history:data", historyData),
    );

    return c.json({ historyData });
  } catch (error) {
    console.error("Error updating history:", error);
    return c.json(
      { error: "Failed to update history: " + error.message },
      500,
    );
  }
});

Deno.serve(app.fetch);