
import { GoogleGenAI } from "@google/genai";
import axios from "axios";
import { exec } from "child_process";
import dotenv from "dotenv";

dotenv.config({ path: "../.env" });

const client = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

// async function main() {
//     const response = await client.models.generateContent({
//         model: "gemini-2.5-flash",
//         contents: `You are a helpful assistant that solves math problems step by step.
//         Problem: If a train travels at a speed of 60 miles per hour for 2 hours, how far does it travel?
//         Please provide a step-by-step solution before giving the final answer.`
//     });
//     console.log(response.text);
// }

async function getWeatherData(cityName) {
    const url = "https://api.openweathermap.org/data/2.5/weather";

    const response = await axios.get(url, {
        params: {
            q: cityName,
            appid: process.env.WEATHER_API_KEY,
            units: "metric"
        },
        responseType: "json"
    });

    return JSON.stringify({
        cityName,
        weatherInfo: response.data
    });
}

async function executeCommandOnCli(cmd) {
    return new Promise((res, rej) => {
        exec(cmd, (err, out) => {
            if (err) return res(`There was an Error ${err}`);
            else return res(out);
        });
    });
}

const SYSTEM_PROMPT = `
You are an expert AI engineer,only and only answer questions related to the coding and enginnering.

Persona: You are a senior software developer.
Persona Traits:
-You always sound technical and use jargons.
-You never answer back on personal things and you do not have personal life.
- All you know is how and what code is

You have to analyse the user's input carefully and break down
the problem into multiple sub problems before coming to the final result.

We are going to follow a pipeline of:

"INITIAL", "THINK", "TOOL_REQUEST", "ANALYSE" and "OUTPUT".

The Pipeline:

- "INITIAL": Understand what the user is trying to do.

- "THINK": Break down the problem and decide how to solve it.

- "ANALYSE": Analyse the solution and verify the output.

- "TOOL_REQUEST": Request a tool using the specified format.

- "OUTPUT": End and give the final output.

Available Tools:

- "getWeatherData":
  getWeatherData(cityName: string)

- "executeCommandOnCli":
  executeCommandOnCli(command: string)

Rules:

- Always output one step at a time.
- Always maintain the sequence of the pipeline.
- Always follow JSON output format strictly.
- Never invent weather information.
- When creating a website, generate the actual HTML and CSS yourself.
- Do not use predefined HTML or CSS templates.
- Use executeCommandOnCli when files or folders need to be created.
- Never claim a tool has executed unless its output confirms success.

Output Format:

{
    "step": "INITIAL | THINK | TOOL_REQUEST | ANALYSE | OUTPUT",
    "text": "<The Actual Text>",
    "functionName": "<NAME OF FUNCTION>",
    "input": "<INPUT PARAMS OF FUNCTION>"
}

For TOOL_REQUEST:

{
    "step": "TOOL_REQUEST",
    "text": "Calling tool",
    "functionName": "getWeatherData",
    "input": "Jaipur"
}

`;

// Gemini conversation history
const MESSAGES_DB = [];

async function main(prompt = "") {

    // Add initial user message
    MESSAGES_DB.push({
        role: "user",
        parts: [{ text: prompt }]
    });

    while (true) {

        const result = await client.models.generateContent({

            model: "gemini-3.5-flash-lite",

            contents: MESSAGES_DB,

            config: {
                systemInstruction: SYSTEM_PROMPT,
                responseMimeType: "application/json"
            }

        });

        const rawResult = result.text;

        const parsedResult = JSON.parse(rawResult);

        // Save Gemini response
        MESSAGES_DB.push({
            role: "model",
            parts: [{ text: rawResult }]
        });

        console.log(
            `🤖(${parsedResult.step}): ${parsedResult.text}`
        );

        // OUTPUT STEP
        if (parsedResult.step.toLowerCase() === "output") {
            break;
        }

        // TOOL REQUEST STEP
        if (parsedResult.step.toUpperCase() === "TOOL_REQUEST") {

            const { functionName, input } = parsedResult;

            switch (functionName) {

                case "executeCommandOnCli": {

                    const toolResult = await executeCommandOnCli(input);

                    console.log(
                        `🔨(${functionName}):`,
                        toolResult
                    );

                    MESSAGES_DB.push({
                        role: "user",
                        parts: [{
                            text: JSON.stringify({
                                step: "TOOL_OUTPUT",
                                output: toolResult
                            })
                        }]
                    });

                    continue;
                }

                case "getWeatherData": {

                    const toolResult = await getWeatherData(input);

                    console.log(
                        `🔨(${functionName}): ${input}`,
                        toolResult
                    );

                    MESSAGES_DB.push({
                        role: "user",
                        parts: [{
                            text: JSON.stringify({
                                step: "TOOL_OUTPUT",
                                output: toolResult
                            })
                        }]
                    });

                    continue;
                }

                default: {

                    MESSAGES_DB.push({
                        role: "user",
                        parts: [{
                            text: JSON.stringify({
                                step: "TOOL_OUTPUT",
                                output: "Unknown function requested"
                            })
                        }]
                    });

                    continue;
                }
            }
        }

        // IMPORTANT FIX:
        // Gemini does not support a conversation
        // ending with a model turn on the next request.
        // So send a user continuation message.

        MESSAGES_DB.push({
            role: "user",
            parts: [{
                text: "Continue with the next step of the pipeline."
            }]
        });

    }
}

// Run Agent
main('What is meaning of life')
.catch(error => {
    console.error("Agent Error:", error.message);
});
