// Few shot prompting : Providing the model with a few examples of the task to help it understand the desired output format and context.

import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config({ path: "../.env" });

const client = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

async function main() {
    const response = await client.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: `You are a helpful assistant that translates English to French.

        Here are some examples:
        Example 1: Hello -> Bonjour
        Example 2: Goodbye -> Au revoir
        Example 3: Thank you -> Merci

        What is the French translation of "How are you?"`
    });

    console.log(response.text);
}

main();