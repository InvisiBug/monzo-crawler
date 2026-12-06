# Monzo Web Crawler
[![wakatime](https://wakatime.com/badge/user/b2268da7-8619-4f6d-a8d8-67a9028d7bc6/project/f7799b42-4790-4a3b-9d83-729ca67e77cf.svg)](https://wakatime.com/badge/user/b2268da7-8619-4f6d-a8d8-67a9028d7bc6/project/f7799b42-4790-4a3b-9d83-729ca67e77cf&cache-control=no-cache)

- [Monzo Web Crawler](#monzo-web-crawler)
- [Assignment Brief](#assignment-brief)
- [Usage](#usage)
  - [Scripts](#scripts)
- [Performance Benchmarks](#performance-benchmarks)
- [Exit conditions](#exit-conditions)
- [Boundary conditions](#boundary-conditions)
- [Diagrams](#diagrams)
- [System Limitations](#system-limitations)
  - [Crawlers are discarded](#crawlers-are-discarded)
  - [Hard coded crawler pool](#hard-coded-crawler-pool)
  - [Stopping the system when they're are no active crawlers](#stopping-the-system-when-theyre-are-no-active-crawlers)
  - [URL selection](#url-selection)
- [Nifty features](#nifty-features)
  - [Either store has halted due to no updates in a while](#either-store-has-halted-due-to-no-updates-in-a-while)
  - [De duplication of urls](#de-duplication-of-urls)


# Assignment Brief
> We'd like you to write a simple web crawler in a programming language you're familiar with. Given a starting URL, the crawler should visit each URL it finds on the same domain. It should print each URL visited, and a list of links found on that page. **The crawler should be limited to one subdomain - so when you start with *https://crawlme.monzo.com/*, it would crawl all pages on the crawlme.monzo.com website, but not follow external links, for example to facebook.com, monzo.com or community.monzo.com.**

> We would like to see your own implementation of a web crawler. Please do *not* use frameworks like scrapy or go-colly which handle all the crawling behind the scenes or someone else's code. You are welcome to use libraries to handle things like HTML parsing.

# Usage
````aside
I use ASDF for all my tooling needs so you will need to have Yarn / NPM installed along with nodeJS
````

Step 1: Download this repo and install dependencies using your package manager of choice
```
yarn install
```

Step 2: Configure the config found at [./src/config.ts](https://github.com/InvisiBug/monzo-crawler/blob/main/src/config.ts)
```
{
  crawlURL: "https://crawlme.monzo.com/index.html",
  options: {
    totalMaxPages: 10, // How many total pages will the system look at
    maxPagesPerCrawler: 100, // How many pages each crawler will look at before stopping
    crawlerAssignmentDelay: 0, // Ho long to wait before assigning a page to a crawler
    noNewLinkLimit: 150, // How many times will the URL store tolerate no new links before stopping everything
  },
}
```

Step 3: Run the application (Either in dev mode, via the build or with docker)
```
See "Scripts" section for commands
```


## Scripts
| Script     | Action                                                              |
|------------|---------------------------------------------------------------------|
| dev        | Runs the application via the development server                     |
| build      | Builds the app after checking for typescript errors                 |
| test       | Runs the unit tests                                                 |
| test-build | Runs the tests and builds the app, then deletes the resulting build |
| clean      | Removes dist and node_modules folder then installs everything again |
| format     | Formats all files with prettier                                     |
| up         | Brings up the app in a docker container via compose                 |
| down       | Destroys the apps docker container                                  |



# Performance Benchmarks
The benchmarks were run against these two websites because they are finite unlike the monzo site, meaning the system will stop naturally instead of hitting one of the boundary conditions
Each entry is an average of 3 runs

<!-- https://www.htmltables.io/ -->
<table>
  <tr>
    <td valign="top" width="50%" align="center">
      <h2>When crawling <a href="https://books.toscrape.com/">books to scrape.com</a></h2>
      <table align="center">
        <thead>
          <tr><th align="center">Crawlers</th><th align="center">Execution Time (s)</th><th align="center">Speedup</th></tr>
        </thead>
        <tbody>
          <tr><td align="center">1</td><td align="center">133.69</td><td align="center">1.00x</td></tr>
          <tr><td align="center">2</td><td align="center">78.14</td><td align="center">1.71</td></tr>
          <tr><td align="center">4</td><td align="center">41.56</td><td align="center">3.2</td></tr>
          <tr><td align="center">6</td><td align="center">30.78</td><td align="center">4.34</td></tr>
          <tr><td align="center">8</td><td align="center">25.55</td><td align="center">5.23</td></tr>
          <tr><td align="center">10</td><td align="center">21.88</td><td align="center">6.11</td></tr>
        </tbody>
      </table>
    </td>
    <td valign="top" width="50%" align="center">
      <h2>When crawling <a href="https://quotes.toscrape.com/">quotes to scrape.com</a></h2>
      <table align="center">
        <thead>
          <tr><th align="center">Crawlers</th><th align="center">Execution Time (s)</th><th align="center">Speedup</th></tr>
        </thead>
        <tbody>
          <tr><td align="center">1</td><td align="center">56.56</td><td align="center">1.00x</td></tr>
          <tr><td align="center">2</td><td align="center">30.75</td><td align="center">1.8</td></tr>
          <tr><td align="center">4</td><td align="center">20.90</td><td align="center">2.7</td></tr>
          <tr><td align="center">6</td><td align="center">10.83</td><td align="center">5.2</td></tr>
          <tr><td align="center">8</td><td align="center">9.18</td><td align="center">6.1</td></tr>
          <tr><td align="center">10</td><td align="center">7.08</td><td align="center">7.9</td></tr>
        </tbody>
      </table>
    </td>
  </tr>
</table>



# Exit conditions
* Total pages crawled
* Individual "Crawler" page limit
* Number of tries between url store updates (prevents the system from running after so many "non additions")
* Number of tries between content store updates (same reasoning as the url store)

# Boundary conditions
These conditions will terminate the program, either forcefully or by not assigning any more crawlers when one of the following have been met

| Termination Condition    | Category                  | Description                                                                     |
|:-------------------------|:--------------------------|:--------------------------------------------------------------------------------|
| URL Exhaustion           | Crawl finished gracefully | All discoverable URLs have been processed.                                      |
| Global Page Limit        | Boundary reached          | Limits the system to a total number of pages crawled                            |
| Individual Crawler Limit | Boundary reached          | Limits the Crawler to a total number of pages (Different to total system limit) |
| URL Stagnation           | Boundary reached          | Halts the system after so many addUrl() calls without an update                 |
| Content Stagnation       | Boundary reached          | Halts the system after so many addContent() calls without an update             |
| Quote Stagnation         | Boundary reached          | Halts the system after so many addQuote() calls without an update               |

The stagnation conditions (url, content & quote) can be reset if a new url comes in, meaning the system could be wanting to pause because there are no new urls waiting to be crawled but a currently active crawler may return a new url.

# Diagrams
<details>
  <summary>Flow Diagrams</br></summary>

  ![Orchestrator](./diagrams/images/Orchestrator.png)
  ![Scheduler](./diagrams/images/Scheduler.png)
  <!-- ![Crawler](./diagrams/images/Crawler.png) -->

  <img src="./diagrams/images/Crawler.png" width="280">

  ![URLStore](./diagrams/images/UrlStore.png)
</details>

<details>
  <summary>Lifecycle Diagrams</br></summary>

  ![System](./diagrams/images/System-Lifecycle.png)
  ![URLstore](./diagrams/images/URL-Store.png)
</details>

# System Limitations
## Crawlers are discarded
Currently, there's no way to reassign a crawler once its been discarded so the program has to be rebooted before another crawl starts.<br/>
This means the system as it currently stands cant be deployed on a kubernetes cluster due to the liveness probe. Kubernetes will restart the system when its finished, recrawling the same site. Not great :(

## Hard coded crawler pool
The pool of crawlers is created at startup and not changed meaning that crawlers will be sat around waiting if there's not much to do or there'll be a backlog of urls to scan if the if the url list is large. A dynamically allocated crawler pool could create more crawlers when there's a large backlog and remove crawlers if there's a large number sat idle

## Stopping the system when they're are no active crawlers
Stopping the system when they're no active crawlers sounds like a good idea, but there's an interesting state as the system is initialising where there aren't any active crawlers, it's a sequencing quirk that allows everything to run. </br>
When the system initialises all of the crawlers start off idol, a crawler is the assigned a job and is moved to the active list. The check to see if there are any active crawlers happens after the first crawler gets it assignment. If the crawlers were didn't an assignment for any reason, then when the check happens, the system shuts down because all no ones doing anything.

## URL selection
Urls are taken off the top of the store in a FIFO method with no weighting given to any particular url. A more advanced system could decide which are the more important urls to crawl.

# Nifty features
## Either store has halted due to no updates in a while
When this happens the system will stop assigning new jobs to crawlers, but a crawler that's running may discover a new link. If they do, then the flag is reset and the system continues

## De duplication of urls
The system handles deduplication in multiple places
* When the url is first selected for a crawler
* When the urls are updated in the store
* When the urls are "in flight" (being crawled)
