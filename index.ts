import express, { type Express, type Request, type Response } from "express";
import { MongoClient } from "mongodb";
import dotenv from "dotenv";
import { callAgent } from "./agent.js";
import { th } from "zod/locales";
dotenv.config();

const app: Express = express();
app.use(express.json());
const port = process.env.PORT || 3000;

const client = new MongoClient(process.env.MONGODB_URI as string);
async function startServer() {
  try {
    await client.connect();
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
    // ... rest of the server setup

    app.get("/", (req: Request, res: Response) => {
      res.send("LangGraph HR Agent is running.");
    });


    app.post('/chat', async (req: Request, res: Response) => {
      const initialMessage = req.body.message;
      const threadId = Date.now().toString(); // Simple thread ID generation
      try {
        const response = await callAgent(client, initialMessage, threadId);
        res.json({ threadId, response });
      } catch (error) {
        console.error('Error starting conversation:', error);
        res.status(500).json({ error: 'Internal server error' });
      }
    });


    app.post('/chat/:threadId', async (req: Request, res: Response) => {
      const { threadId } = req.params;
      const { message } = req.body;

      if ( !threadId || !message) {
        return res.status(400).json({ error: 'Invalid thread ID or message' });
      }

      try {
        const response = await callAgent(client, message, threadId);
        res.json({ response });
      } catch (error) {
        console.error('Error in chat:', error);
        res.status(500).json({ error: 'Internal server error' });
      }
    });

    app.listen(port, () => {
      console.log(`Server is running at http://localhost:${port}`);
    });

  } catch (error) {
    console.error("Error connecting to MongoDB:", error);
    process.exit(1);
  }
}
startServer();