import { Coordinator } from "./coordinator";
import { config } from "./config";

const coordinator = new Coordinator(config.crawlURL, config);
const main = () => {
  coordinator.run();
};

main();
