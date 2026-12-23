---
title: Drift check | Himanshu Surana
description: Compare a baseline sample with a current one and see which features drifted, using the population stability index. Runs in your browser.
url: https://himan2411.github.io/demos/drift-check.html
last_updated: 2026-10-23
---

[← All projects](https://himan2411.github.io/#projects)

# Drift check

Models fail quietly when their inputs move. This is the check I run first: how far has each feature drifted from the data the model was signed off on?

**Demo** A working check. The sample is invented store data where two buying patterns shifted. Paste two CSV files with the same columns to use your own.

## Which features moved

Population stability index per column. Under 0.1 is stable, 0.1 to 0.25 is worth watching, above 0.25 has drifted.

## Data

**Baseline CSV**

**Current CSV**

## Why this matters

Models fail quietly when the data they see moves away from the data they were signed off on. Run this against that sign-off data before anyone trusts the output, and again on a schedule after launch.
