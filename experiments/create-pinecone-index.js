import { Pinecone } from "@pinecone-database/pinecone";
import dotenv from "dotenv";

dotenv.config({ path: "./.env" });

async function createIndex() {
  const pinecone = new Pinecone({
    apiKey: process.env.PINECONE_API_KEY,
  });

  try {
    console.log("Creating Pinecone index 'rag-oracle-jet'...");
    
    const result = await pinecone.createIndex({
      name: "rag-oracle-jet",
      dimension: 1536,
      metric: "cosine",
      spec: {
        serverless: {
          cloud: "aws",
          region: "us-east-1",
        },
      },
    });

    console.log("✅ Index created successfully!");
    console.log(result);
  } catch (error) {
    console.error("❌ Error:", error.message);
  }
}

createIndex();
