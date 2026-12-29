// chain of throught prompting : Asking the model to reason through a problem step by step before providing an answer.

import { GoogleGenAI } from "@google/genai";
import axios from "axios";
import dotenv from "dotenv";

dotenv.config({ path: "../.env" });
const client = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

// async function main() {
//     const response = await client.models.generateContent({
//         model: "gemini-3.5-flash-lite",
//         contents: `You are a helpful assistant that solves math problems step by step.
//         Problem: If a train travels at a speed of 60 miles per hour for 2 hours, how far does it travel?
//         Please provide a step-by-step solution before giving the final answer.`
//     });
//     console.log(response.text);
// }

async function getWeatherData(cityName){
    const url = `https://api.openweathermap.org/data/2.5/weather?q={city name}&appid={process.env.WEATHER_API_KEY}`
   const response = await axios.get(url,{responseType:"text"})
   return;
}

const SYSTEM_PROMPT = `You aare an exper AI engineer.You have to analyse the user's input carefully and then you need to breakdown the problem into multiple sub problems before comming on to the final result Always breakdown the users intention and how to solve that problem and then step by step solve it.

we are ging to follow a pipeline of "INITAL","THINK","TOOL_REQUEST","ANALYSE" and "OUTPUT" pipline.

The Pipeline:
    -"INITAL" When user gives an input,we will have an inital thought process on what this user is trying to do.
    -"THINK" this is where we are going to think about how to solve this and then start to breakdown the problem
    -"ANALYSE" this is where we will anlyse the solution ans aslo verify if the output is correct
    -"THINK" we can go back to think mode where we now see if any sub problem remains and think
    -"ANALYSE" again analyse the problem and get onto a solution
    -"TOOL_REQUEST" use this for calling or requesting a tool. The format of Output would be {"step":"TOOL_REQUEST",functionName:"getWeatherData","input":"Goa"}
    -"OUTPUT" this is where we can end and give the final output to the user.
    
Available Tools:
    -"getWeatherData":getWeatherData(cityName: string): Returns the realtime weather information of city

    Rules:
    -Always output one step at a time ans wait for other step before proceeding
    -Always maintain the sequence of pipeline as given in example
    -Always follow JSON Output format strictly.


    Example:
    -"USER": what is 2+2-5*10/3?
    OUTPUT:
    "INITAL":"The user wants me to solve a maths equation"
    -"THINK":"I will use the BODMAS formula and based on that i should first multiple 5*10 which is 50"
    -"ANALYSE":"Yes, the bodmas is actually right and now equation is 2+2-50/3"
    -"THINK":"Now as per rule I should perform divide which is 50/3 which is 16.666667"
    -"ANALYSE":"Now the new equation is 2+2-16.666667"
    -"THINK":"Now its simple we can just do 2+2 = 4 and new equation remians 4-16.66666667"
    -"ANALYSE":"Great, now lets just do the final step as simmple subtraction"
    -"Think":"After the final subtraction the ans remations -12.666667"
    -"OUTPUT":"The final answer is -12.666667"

    Example:
    -"USER" what is weather of Goa?
    OUTPUT:
    -"INITAL": "The user wants me to fetch weather information of Goa",
    -"THINK":"From the tools I can see we have a tool named getWeatherData wich can be called"
    "ANALYSE":"Wea are going right we can call getWeatherData with "GOA" as input"
    -"TOOL_REQUEST":{"functionName":"getWeatherData","input":"goa"}
    -"TOOL_OUTPUT":"The weather of Goa is sunny with some 30 degree c.
    -"THINK":"we got the weather info"
    -"OUTPUT":"The weather of Goa is sunny with some 30 degree c.Its gonna be Hottttt."

    Output Format:
    {"step":"INITAL" | "THINK" | "TOOL_REQUEST" |  "ANALYSE" | "OUTPUT","text":"<The Actual Text>","functionName":"<NAME OF FUNCTION>","input":"INPUT PARAMS of Function"}
    `; 

    const MESSAGES_DB = [
        {role:'system',content:SYSTEM_PROMPT},
    ]

async function main(prompt = ''){
    MESSAGES_DB.push({role:'user',content:prompt});
   while(true){
     const result = await client.chat.completions.
    create({
        model: "gemini-3.5-flash-lite",messages:MESSAGES_DB
    });
    const rawResult = result.choices[0].message.
    content;
    const parsedResult = JSON.parse(rawResult);

    MESSAGES_DB.push({role:'assistant',content:rawResult});

    console.log(`🤖(${parsedResult.step}): ${parsedResult.text}`);
    if(parsedResult.step.toLowerCase() ==='output') break;
    if(parsedResult.step.toUpperCase() === "TOOL_REQUEST"){
        const {functionName,input} = parsedResult;
        switch(functionName){
            case 'getWeatherData':{
               const toolResult = await getWeatherData(input);
               console.log(`🔨(${functionName}):${input}`,toolResult);
               MESSAGES_DB.push({role:'developer',content:JSON.stringify({
                step: 'TOOL_OUTPUT',
                output: toolResult,
               })})
               continue;
            }break;
        }
    }
   }
}

main("What is 4+6+9-3*5");