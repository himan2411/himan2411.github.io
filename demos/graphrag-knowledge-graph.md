---
title: Knowledge graph over scattered documents (GraphRAG) | Himanshu Surana
description: Documents from many sources turned into one knowledge graph, with answers that walk the graph and cite their sources.
url: https://himan2411.github.io/demos/graphrag-knowledge-graph.html
last_updated: 2026-12-23
---

[← All projects](https://himan2411.github.io/#projects)

# Knowledge graph over scattered documents (GraphRAG)

I built a system that reads documents from many sources, pulls the people, projects, topics and methods out of them into one knowledge graph, and answers questions from that graph with the sources attached. The point: anyone can find what others already know, and who knows it.

**Project** The graph below is an illustration. Every name in it is invented.

## The problem

- Knowledge was spread over many document stores, each with its own search.
- The same question got different answers in different places, and nobody could see the overlap.
- Search returned files, not answers. Finding who had done similar work meant asking around.
- Newcomers spent their first weeks learning where things were before they could learn the work.

## The pipeline

Step 1

### Connect

- A read-only connector for each document source.
- Every document keeps its source link and its access rules.

Step 2

### Parse and split

- Layout-aware parsing, so tables and headings survive.
- Documents split into passages that each keep their place in the original.

Step 3

### Extract

- A language model reads each passage and pulls out entities (people, projects, topics, methods, tools) and the relations between them, against a fixed schema.
- Every entity and relation points back to the passages it came from.

Step 4

### Resolve and build

- Entity resolution merges the same person, project or topic named differently in different sources.
- The graph is grouped into communities of related entities, and each community gets a short written summary.

Step 5

### Answer

- A question is matched to entities, the system walks the graph around them, and the answer is written from that subgraph, the community summaries and the original passages.
- Every answer lists its sources, and only uses documents the person asking is allowed to open.

## One question, walked through the graph

Question: Who has used simulation on supply delays? Plain search finds passages that mention simulation. The graph finds the project that connects the method and the topic, and the person who worked on it.

Diagram (an illustration, every name invented): four sources (A to D) feed one graph. In it, Person A worked on Project Kestrel, which is about supply delays and uses simulation. Person B worked on Project Heron, which also uses simulation and is about supply delays. The answer path runs from the question's topic and method to Project Heron and Person B.

The answer: Project Heron used simulation on supply delays, and Person B is the one to ask. Sources: the project's report and slides.

## Why a graph and not plain retrieval

- Plain retrieval finds passages that look like the question. Questions about connections (who worked on what, what links two projects) need the relations.
- Community summaries let the system answer questions about a whole topic, not only the few passages that match best.
- Every edge keeps its source passage, so an answer can show where each claim came from.
- The idea can be checked on open data: [a public benchmark](https://github.com/himan2411/graphrag-vs-vector-eval) compares graph retrieval with vector search on Wikipedia questions. Its numbers are its own, not this project's.
- The graph is useful without the chat: browse a topic and see its people, projects and documents across every source.

## What people used it for

- Finding who had done similar work before starting something new.
- Finding related past work across every source.
- Onboarding: a map of a topic with its key documents, people and terms.
