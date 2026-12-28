// Zero shot prompting : Directly asking the model to perform a task without providing any examples or context.

import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const client = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

async function main() {
    const response = await client.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: "What is the capital of France?",
    });

    console.log(response.text);
}

main();