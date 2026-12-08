import { Orchestrator } from "./orchestrator";
import { config } from "./config";

const orchestrator = new Orchestrator(config.crawlURL, config);

const main = () => {
  void orchestrator.run();
};

main();
