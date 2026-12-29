
// Chain of Thought Prompting : it is a prompting technique that encourages the model to reason through a problem step-by-step before providing an answer. This approach can improve the accuracy of the model's responses, especially for complex problems.

import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config({ path: "../.env" });

const client = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

const SYSTEM_PROMPT = `
You are an expert AI engineer.

You have to carefully analyse the user's input and break down
the problem into multiple subproblems before reaching the final result.

We are going to follow a pipeline of:
"INITIAL", "THINK", "ANALYSE", and "OUTPUT".

THE PIPELINE:

1. INITIAL:
   Understand what the user is trying to achieve.

2. THINK:
   Identify how to solve the problem and break it into smaller steps.
   Provide a concise reasoning summary.

3. ANALYSE:
   Analyse the proposed solution and verify its correctness.

4. THINK:
   Check whether any subproblem remains.

5. ANALYSE:
   Verify the remaining solution.

6. OUTPUT:
   Provide the final answer.

RULES:
- Always output one step at a time.
- Follow the pipeline sequence.
- Always return valid JSON.
- Do not include markdown formatting.
- Provide concise reasoning summaries rather than private internal thoughts.
- Continue until you reach the OUTPUT stage.

STRICT OUTPUT FORMAT:

{
    "step": "INITIAL | THINK | ANALYSE | OUTPUT",
    "text": "<The actual text>"
}
`;

async function main(prompt = "") {

    // Create Gemini Chat Session
    const chat = client.chats.create({
        model: "gemini-2.5-flash",

        config: {
            systemInstruction: SYSTEM_PROMPT,
            responseMimeType: "application/json",
        },
    });

    // First user message
    let message = prompt;

    while (true) {

        // Send message to Gemini
        const response = await chat.sendMessage({
            message: message,
        });

        // Extract response
        const rawResult = response.text;

        let parsedResult;

        try {
            parsedResult = JSON.parse(rawResult);
        } catch (error) {
            console.log("Invalid JSON response:", rawResult);
            break;
        }

        // Display response
        console.log(
            `🤖 (${parsedResult.step}): ${parsedResult.text}`
        );

        // Stop when OUTPUT stage is reached
        if (parsedResult.step.toUpperCase() === "OUTPUT") {
            break;
        }

        // Ask Gemini to continue with the next pipeline step
        message = `Continue with the next step of your pipeline. 
        Follow the required sequence and return only valid JSON.`;
    }
}

main("What is 4+6+9-3*5");