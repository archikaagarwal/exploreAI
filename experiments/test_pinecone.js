import { Pinecone } from "@pinecone-database/pinecone";
import dotenv from "dotenv";

dotenv.config();

const PINECONE_API_KEY = process.env.PINECONE_API_KEY;

async function testPinecone() {
  try {
    const pinecone = new Pinecone({ apiKey: PINECONE_API_KEY });
    const indexes = await pinecone.listIndexes();
    console.log("✅ Pinecone API key is valid. Indexes:", indexes.indexes.map(i => i.name));
  } catch (error) {
    console.error("❌ Pinecone API key invalid:", error.message);
  }
}

testPinecone();