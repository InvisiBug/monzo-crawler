import { Coordinator } from "./coordinator";
import { config } from "./config";

const coordinator = new Coordinator(config.crawlURL, config);
const main = () => {
  console.log("\n\n\n\n\n");
  coordinator.run();
};

main();
