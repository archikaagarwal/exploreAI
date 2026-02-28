require('dotenv').config();

async function queryPerplexity() {
// Now use in fetch as before
const apiKey = process.env.PERPLEXITY_API_KEY;
if (!apiKey) throw new Error('PERPLEXITY_API_KEY not set');
  try {
    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.PERPLEXITY_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'sonar-pro',
        messages: [{ role: 'user', content: 'What is the latest on AI agents? give in 5 bullet points not more than 100 words' }]
      })
    });

    if (!response.ok) throw new Error(`API error: ${response.status}`);
    const data = await response.json();
    console.log(data.choices[0].message.content);
  } catch (error) {
    console.error('Error:', error);
  }
}

queryPerplexity();
