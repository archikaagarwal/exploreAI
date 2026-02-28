import 'dotenv/config';
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.PERPLEXITY_API_KEY,
  baseURL: 'https://api.perplexity.ai'
});

async function main() {
  try {
    const resp = await client.chat.completions.create({  // chat.completions, not responses
      model: 'sonar-pro',  // Perplexity model (no gpt-5)
      messages: [{ role: 'user', content: 'Roll 2d4+1' }],  // messages, not input
      tools: [  // Standard OpenAI tools (function calling)
        {
          type: 'function',
          function: {
            name: 'roll_dice',
            description: 'Roll dice for D&D (e.g., 2d4+1)',
            parameters: {
              type: 'object',
              properties: {
                expression: { type: 'string', description: 'Dice roll like 2d4+1' }
              },
              required: ['expression']
            }
          }
        }
      ],
      tool_choice: 'auto'
    });

    console.log(resp.choices[0].message.content);  // Use choices, not output_text
    if (resp.choices[0].message.tool_calls) {
      console.log('Tool call:', resp.choices[0].message.tool_calls[0]);
    }
  } catch (error) {
    console.error('Error:', error.message);
  }
}

main();
