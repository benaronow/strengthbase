import { MongoBinary } from "mongodb-memory-server";

// Download the MongoDB binary once, before test files start in parallel.
// On a fresh CI runner each file would otherwise race to download it, and
// the losers fail on the download lock or time out.
export default async function setup() {
  await MongoBinary.getPath();
}
