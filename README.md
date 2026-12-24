
<!-- ![wakatime](https://wakatime.com/badge/user/b2268da7-8619-4f6d-a8d8-67a9028d7bc6/project/f7799b42-4790-4a3b-9d83-729ca67e77cf.svg) -->

<!-- <p align="center">
  <img src="./readmeImages/cover2.png" alt="cover" width="75%">
</p> -->

<p align="center">
  <img src="https://img.shields.io/badge/Typescript-007ACC?&logo=typescript&logoColor=white" alt="cover">&nbsp;&nbsp;
  <img src="https://img.shields.io/badge/ts--node-3178C6?logo=tsnode&logoColor=white" alt="cover">&nbsp;&nbsp;
  <img src="https://img.shields.io/badge/Node.js-6DA55F?&logo=node.js&logoColor=white" alt="cover">&nbsp;&nbsp;
  <img src="https://img.shields.io/badge/Axios-5A29E4?logo=axios&logoColor=white" alt="cover">&nbsp;&nbsp;
  <img src="https://img.shields.io/badge/Cheerio-E88C1F?logo=cheerio&logoColor=white" alt="cover">&nbsp;&nbsp;
  <img src="https://img.shields.io/badge/Nodemon-76D04B?logo=nodemon&logoColor=white" alt="cover">&nbsp;&nbsp;
  <img src="https://img.shields.io/badge/Jest-C21325?&logo=jest&logoColor=white" alt="cover">&nbsp;&nbsp;
</p>

<!-- I know, know. I hate that it's an AI pic too, but I needed something quickly and don't have the time to draw my own. I'll replace it eventually, promise.</br>
If you're familiar with Dungeon Crawler Carl, you should recognise the crawler names :) -->

</br>
Contents

- [Overview](#overview)
- [Getting Started](#getting-started)
- [Assignment Brief](#assignment-brief)
    - [Requirements](#requirements)
- [System Architecture](#system-architecture)
    - [Diagrams](#diagrams)
    - [Key features](#key-features)
    - [Example output](#example-output)
    - [Exit conditions](#exit-conditions)
- [Scripts](#scripts)
- [Performance Benchmarks](#performance-benchmarks)
- [System Limitations](#system-limitations)
    - [Crawlers are discarded](#crawlers-are-discarded)
    - [Hard coded crawler pool](#hard-coded-crawler-pool)
    - [Stopping the system when there are are no active crawlers](#stopping-the-system-when-there-are-are-no-active-crawlers)
    - [URL selection](#url-selection)
- [Nifty Features](#nifty-features)
    - [Any store has halted due to no updates in a while](#any-store-has-halted-due-to-no-updates-in-a-while)
    - [Reusable stores](#reusable-stores)


# Overview
Okay, so this got out of hand...</br>
What started off as a simple webcrawler for a job interview, has now become a fairly complicated asynchronous system!

The system schedules workers (crawlers) to look at a webpage and return any links or quotes it finds. The links, quotes and a hashed version of the page all live in their own data stores and are updated when a crawler finishes. The link store is used by the scheduler when a new crawler is assigned a task, while the quotes and hash stores just keep a record of what's been found during the crawls.

The system can assign multiple crawlers at once which operate asynchronously with safeguarding around the links to make sure multiple crawlers can't be assigned the same one. There's even a retry feature that attempts to crawl a bad link multiple times before it's taken out of rotation.

While developing this I came across https://quotes.toscrape.com/ which is why the quotes store was added.

An orchestrator controls everything and stops the system if any termination signals are present, see [exit conditions](#Exit-conditions) for more info. I wont spoil the fun, but the site Monzo wanted the system to crawl was, shall we say, non trivial so multiple termination conditions were needed.

The scheduler takes a link from the store and assigns it to a crawler which reads the page and reports back. The resulting data is then fed into the stores after performing various checks to make sure the data is new. The stores can stop the system if they haven't been updated in a while e.g. when reading new pages but having no new info.

If the end conditions are met at any point then the orchestrator will prevent the scheduler from assigning any new tasks, but any current crawls will complete before the system shuts down.

# Getting Started
I use ASDF for all my tooling needs, so you'll need to have Yarn / NPM installed along with nodeJS.


```
yarn install
```

Update the config found at [./src/config.ts](https://github.com/InvisiBug/monzo-crawler/blob/main/src/config.ts) or run with these defaults.
```
{
  crawlURL: "https://quotes.toscrape.com/",
  options: {
    totalMaxPages: 5, // How many total pages will the system look at
    maxPagesPerCrawler: 1000, // How many pages each crawler will look at before stopping
    crawlerAssignmentDelay: 0, // HoW long to wait before assigning a page to a crawler
    storeRetryLimits: {
      links: 1000,
      content: 500,
      quotes: 500,
    },
    logs: {
      exitCondition: true,
      orchestrator: {
        debug: true, // Log idle crawlers and scheduler status
      },
      scheduler: {
        debug: false, // Logs assignments as the happen
      },
      crawler: {
        debug: false, // Logs crawler info (crawl undertaken and page crawled)
        assessment: false, // Enables the logs required for the assessment
      },
    },
    maxUrlRetries: 3, // Total crawl attempts before a failing URL is removed from the pool permanently
  },
};
```

Run the application (Either in dev mode, via the build or with docker).</br>
```
yarn start
```
See [Scripts](#scripts) section for a list of commands.


# Assignment Brief
> We'd like you to write a simple web crawler in a programming language you're familiar with. Given a starting URL, the crawler should visit each URL it finds on the same domain. It should print each URL visited, and a list of links found on that page. **The crawler should be limited to one subdomain - so when you start with *https://crawlme.monzo.com/*, it would crawl all pages on the crawlme.monzo.com website, but not follow external links, for example to facebook.com, monzo.com or community.monzo.com.**

> We would like to see your own implementation of a web crawler. Please do *not* use frameworks like scrapy or go-colly which handle all the crawling behind the scenes or someone else's code. You are welcome to use libraries to handle things like HTML parsing.

### Requirements
* Take a starting URL.
* Discover all links on the site.
* Visit all links within the same domain.
* Print each visited URL and the links found at that URL.
* Avoid visiting the same URL more than once.
* Support relative and absolute links.
* Stop crawling when there are no more links to check.
* Implement my own logic, no using any frameworks (apart from the http parsing).



# System Architecture
<p align="center">
  <img src="./readmeImages/architecture.png" width="75%" alt="System architecture diagram">
</p>

### Diagrams

<details>
  <summary>Flow Diagrams</br></summary>
<div align="center">

  ![Orchestrator](./diagrams/images/flowDiagrams/Orchestrator.png)
  ![Scheduler](./diagrams/images/flowDiagrams/Scheduler.png)

  <img src="./diagrams/images/flowDiagrams/Crawler.png" width="50%">

  ![URLStore](./diagrams/images/flowDiagrams/Link-Store.png)
  </div>
</details>

---

<details>
  <summary>Lifecycle Diagrams</br></summary>

  ![System](./diagrams/images/lifeCycles/System.png)
  ![URLstore](./diagrams/images/lifeCycles/Link-Store.png)
</details>

---

### Key features
1. Concurrent web page crawling.
2. Centralised orchestration and crawler lifecycle management.
3. Link locking, to prevent multiple crawlers working on the same page.
4. Link validation, and deduplication.
5. Fault tolerance and link retries.
6. Configurable exit conditions.

### Example output
``` bash
  {
  urlVisited: 'https://crawlme.monzo.com/index.html',
  linksFound: [
    'https://crawlme.monzo.com/index.html',
    'https://crawlme.monzo.com/about.html',
    'https://crawlme.monzo.com/products.html',
    'https://crawlme.monzo.com/services.html',
    'https://crawlme.monzo.com/blog.html',
    'https://crawlme.monzo.com/contact.html',
    'https://crawlme.monzo.com/help.html',
    'https://crawlme.monzo.com/faq.html',
    'https://crawlme.monzo.com/terms.html',
    'https://crawlme.monzo.com/privacy.html'
  ]
}
```

### Exit conditions
These conditions will terminate the program, either forcefully or by not assigning any more crawlers when one of the following have been met

<table>
  <thead>
    <tr>
      <th>Exit Condition</th>
      <th>Description</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Link Pool Empty</td>
      <td>All discoverable Links have been processed.</td>
    </tr>
    <tr>
      <td>Global Page Limit</td>
      <td>Limits the total number of pages crawled by the system.</td>
    </tr>
    <tr>
      <td>Crawler Page Limit</td>
      <td>Retires an individual crawler after it reaches its page limit, independently of the global page limit (they wont be assigned new tasks).</td>
    </tr>
    <tr>
      <td>Link Stagnation</td>
      <td>Halts new crawl assignments after a configured number of consecutive <code>addLinks()</code> calls without adding new Links.</td>
    </tr>
    <tr>
      <td>Content Stagnation</td>
      <td>Halts new crawl assignments after a configured number of consecutive <code>addPageHash()</code> calls without adding new content hashes.</td>
    </tr>
    <tr>
      <td>Quote Stagnation</td>
      <td>Halts new crawl assignments after a configured number of consecutive <code>addQuotes()</code> calls without adding new quotes.</td>
    </tr>
  </tbody>
</table>




When the stagnation conditions of a store (link, content or quotes) are met the system will stop scheduling crawlers. Eventually the last crawler will complete its task and the system will terminate, unless a new link is discoverd by a crawler.


# Scripts

<table align="center">
  <thead>
    <tr>
      <th >Script</th>
      <th>Action</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>dev</code></td>
      <td>Runs the application via the development server</td>
    </tr>
    <tr>
      <td><code>build</code></td>
      <td>Builds the app after checking for TypeScript errors</td>
    </tr>
    <tr>
      <td><code>start</code></td>
      <td>Build and runs the built app</td>
    </tr>
    <tr>
      <td><code>test</code></td>
      <td>Runs the unit tests</td>
    </tr>
    <tr>
      <td><code>test-build</code></td>
      <td>Runs the tests and builds the app, then deletes the resulting build</td>
    </tr>
    <tr>
      <td><code>clean</code></td>
      <td>Removes the dist and node_modules folders, then reinstalls dependencies</td>
    </tr>
    <tr>
      <td><code>format</code></td>
      <td>Formats all source files with Prettier</td>
    </tr>
    <tr>
      <td><code>up</code></td>
      <td>Builds and starts the app in a Docker container via Docker Compose</td>
    </tr>
    <tr>
      <td><code>down</code></td>
      <td>Stops and removes the application's Docker container</td>
    </tr>
  </tbody>
</table>



# Performance Benchmarks
The Monzo website seemed to dynamically create pages the more you crawled it, effectively trapping crawlers in an endless loop, so I couldn't use it for benchmarking. These websites were used instead.</br>
Each entry is an average of 3 runs.

<!-- https://www.htmltables.io/ -->
<table align="center">
  <tr>
    <td valign="top" width="50%" align="center">
      <h2>When crawling </br><a href="https://books.toscrape.com/">books to scrape.com</a></h2>
      <table align="center">
        <thead>
          <tr><th align="center">Crawlers</th><th align="center">Execution Time (s)</th><th align="center">Speedup</th></tr>
        </thead>
        <tbody>
          <tr><td align="center">1</td><td align="center">133.69</td><td align="center">1.0x</td></tr>
          <tr><td align="center">2</td><td align="center">78.14</td><td align="center">1.7x</td></tr>
          <tr><td align="center">4</td><td align="center">41.56</td><td align="center">3.2x</td></tr>
          <tr><td align="center">6</td><td align="center">30.78</td><td align="center">4.3x</td></tr>
          <tr><td align="center">8</td><td align="center">25.55</td><td align="center">5.2x</td></tr>
          <tr><td align="center">10</td><td align="center">21.88</td><td align="center">6.1x</td></tr>
        </tbody>
      </table>
    </td>
    <td valign="top" width="50%" align="center">
      <h2>When crawling </br><a href="https://quotes.toscrape.com/">quotes to scrape.com</a></h2>
      <table align="center">
        <thead>
          <tr><th align="center">Crawlers</th><th align="center">Execution Time (s)</th><th align="center">Speedup</th></tr>
        </thead>
        <tbody>
          <tr><td align="center">1</td><td align="center">56.56</td><td align="center">1.0x</td></tr>
          <tr><td align="center">2</td><td align="center">30.75</td><td align="center">1.8x</td></tr>
          <tr><td align="center">4</td><td align="center">20.90</td><td align="center">2.7x</td></tr>
          <tr><td align="center">6</td><td align="center">10.83</td><td align="center">5.2x</td></tr>
          <tr><td align="center">8</td><td align="center">9.18</td><td align="center">6.1x</td></tr>
          <tr><td align="center">10</td><td align="center">7.08</td><td align="center">7.9x</td></tr>
        </tbody>
      </table>
    </td>
  </tr>
</table>

Clearly the more crawlers running, the better but there must be a point of diminishing returns. It'd be interesting to start the system with lots of crawlers and scale back depending on the idle count.


# System Limitations
### Crawlers are discarded
Currently, there's no way to reassign a crawler once its been discarded so the system has to be rebooted before another crawl starts.<br/>
This means it cant can't be deployed on to kubernetes cluster due to the liveness probe restarting the system when it's finished, recrawling the same site over and over. Not great :(

### Hard coded crawler pool
The pool of crawlers is created at startup and not altered during the systems lifecycle, meaning some crawlers will be sat around waiting if there's not much to do or there'll be a backlog of links to scan if the url list is large. A dynamically allocated crawler pool could create more crawlers when there's a large backlog and remove crawlers if there's a large number sat idle.

### Stopping the system when there are are no active crawlers
Stopping the system when there are no active crawlers sounds like a good idea, but there's an brief state as the system is initialising where there aren't any active crawlers, it's a sequencing quirk that allows everything to run. </br>
When the system initialises all of the crawlers are idle, a crawler is assigned a job and moved to the active list. The check to see if there are any active crawlers happens after the first crawler gets it assignment so if it didn't complete for any reason, no links would be added to the store and the system shuts down.

### URL selection
Links are taken off the top of the store in a FIFO method with no weighting given to any particular one. A more advanced system could decide which are the more important links to crawl and assign them priority.

# Nifty Features
### Any store has halted due to no updates in a while
When this happens the system will stop assigning new jobs to crawlers, but a crawler that's running may discover a new link. If they do, then the flag is reset and the system continues.

### Reusable stores
All stores inherit from a generic base sharing and simplifying common features.
