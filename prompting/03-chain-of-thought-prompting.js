// chain of throught prompting : Asking the model to reason through a problem step by step before providing an answer.

import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config({ path: "../.env" });
const client = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

async function main() {
    const response = await client.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: `You are a helpful assistant that solves math problems step by step.
        Problem: If a train travels at a speed of 60 miles per hour for 2 hours, how far does it travel?
        Please provide a step-by-step solution before giving the final answer.`
    });
    console.log(response.text);
}

main();