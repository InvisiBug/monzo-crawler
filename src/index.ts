import { Coordinator } from "./coordinator";
import { config } from "./config";

const coordinator = new Coordinator(config.crawlURL);
const main = () => {
  console.log("Hello, world!");
};

main();
