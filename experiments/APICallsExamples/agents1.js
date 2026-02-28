import 'dotenv/config';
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


class PerplexityAgent {
  constructor(name, instructions) {
    this.name = name;
    this.instructions = instructions;
  }

  async run(query) {
    const resp = await client.chat.completions.create({
      model: 'sonar-pro',  // Multilingual + grounded
      messages: [
        { role: 'system', content: `${this.instructions}\nAgent: ${this.name}` },
        { role: 'user', content: query }
      ],
      temperature: 0.3
    });
    return resp.choices[0].message.content;
  }
}

// Create specialist agents
const spanishAgent = new PerplexityAgent(
  'Spanish Agent',
  'You ONLY speak Spanish. Be helpful and natural. No English.'
);

const englishAgent = new PerplexityAgent(
  'English Agent',
  'You ONLY speak English. Be helpful and natural. No other languages.'
);

// Triage agent (routes via prompt)
async function triageAgent(query) {
  const triageResp = await client.chat.completions.create({
    model: 'sonar-pro',
    messages: [
      {
        role: 'system',
        content: `Detect language and respond ONLY with agent name:
        - Spanish (Hola, ¿): "spanish"
        - English: "english"
        Route: ${query}`
      },
      { role: 'user', content: query }
    ]
  });
  
  const route = triageResp.choices[0].message.content.trim().toLowerCase();
  console.log(`Triage routed to: ${route}`);
  
  return route === 'spanish' ? spanishAgent : englishAgent;
}

// Run multi-agent workflow
async function runAgents(query) {
  const specialist = await triageAgent(query);
  const result = await specialist.run(query);
  return { specialist: specialist.name, output: result };
}

// Test
(async () => {
  const spanishResult = await runAgents('Hola, ¿cómo estás?');
  console.log('\nSpanish:', spanishResult.output);
  
  const englishResult = await runAgents('Hello, how are you?');
  console.log('\nEnglish:', englishResult.output);
})();
