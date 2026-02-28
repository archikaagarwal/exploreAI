import 'dotenv/config';  // Loads .env for ES modules
import OpenAI from 'openai';

// Sanitize API key to remove all non-ASCII characters and smart quotes
const apiKey = process.env.PERPLEXITY_API_KEY
  ?.replace(/[^\x00-\x7F]/g, '')
  .replace(/^["'''""]+|["'''""]+$/g, '')
  .trim();

const client = new OpenAI({
  apiKey: apiKey,
  baseURL: 'https://api.perplexity.ai'
});

const tools = [
  {
    type: 'function',
    function: {  // 'function' nested object (OpenAI v1+)
      name: 'get_weather',
      description: 'Get current temperature for a given location.',
      parameters: {
        type: 'object',
        properties: {
          location: {
            type: 'string',
            description: 'City and country e.g. Bogotá, Colombia'
          }
        },
        required: ['location'],
        additionalProperties: false
      }
    }
  }
];

async function main() {
  try {
    const response = await client.chat.completions.create({
      model: 'sonar-pro',  // Perplexity model with tool support
      messages: [  // 'messages', not 'input'
        { role: 'user', content: 'What is the weather like in Paris today?' }
      ],
      tools,
      tool_choice: 'auto'  // Enable tool calls
    });

    console.log(response.choices[0].message.content);
    // If tool called: response.choices[0].message.tool_calls
  } catch (error) {
    console.error('Error:', error.message);
  }
}

main();
