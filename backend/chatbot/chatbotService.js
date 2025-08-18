import ollama from "ollama";
import { getExpensesForUser } from "./dbService.js";
import { systemPrompt } from "./promptTemplate.js";

export async function getChatbotResponse(userMessage, userId) {
  let dbData = [];

  if (userId) {
    dbData = await getExpensesForUser(userId);
  }

  const limitedData = dbData.slice(0, 10);

  const userPromptWithContext = `
Here is my question: "${userMessage}"

Here are my recent expenses:
${JSON.stringify(limitedData, null, 2)}

Please answer my question based on this information.
`;

  try {
    console.log("Before calling Ollama");

    const response = await ollama.chat({
      model: "llama2:7b-chat-q3_k_m",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPromptWithContext }
      ]
    });

    console.log("After calling Ollama");
    console.log("Ollama raw response:", JSON.stringify(response, null, 2));

    return response?.message?.content || "No response from AI.";
  } catch (err) {
    console.error("Ollama API error:", err);
    return `Error talking to AI: ${err.message}`;
  }
}
