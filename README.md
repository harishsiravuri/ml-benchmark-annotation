# ML Benchmark Annotation

Web interface for verifying extracted machine learning benchmark results and answering cross-paper benchmark comparison questions.

**Live Portal:** https://harishsiravuri.github.io/ml-benchmark-annotation/

## Overview

This repository hosts a static annotation interface used in an IRB-approved research study at Northern Illinois University (Department of Computer Science). Participants verify numeric benchmark results extracted from machine learning papers on arXiv, record stated experimental conditions (dataset split, metric variant, pretraining/external data, and evaluation setting), and classify cross-paper benchmark comparison outcomes.

## Batches

All annotation batches in `data/` are strictly blind (containing only paper metadata, inline table spans/previews, excerpts, arXiv links, and questions—no reference labels or model scores):

| Batch ID | Task Type | Items |
|---|---|---:|
| `tier1_records_p1` | Archive result & protocol verification (Set A) | 30 |
| `tier1_records_p2` | Archive result & protocol verification (Set B) | 30 |
| `tier1_qa_30` | Cross-paper benchmark comparison QA | 30 |
| `tier2_overlap_40` | Unseen-domain table extraction & protocol verification (Overlap) | 40 |
| `tier2_rem_a` | Unseen-domain table extraction & protocol verification (Set A) | 40 |
| `tier2_rem_b` | Unseen-domain table extraction & protocol verification (Set B) | 40 |
| `tier2_rem_c` | Unseen-domain table extraction & protocol verification (Set C) | 40 |

## Features

- Card-by-card navigation with clickable item progress indicators
- Inline table previews, captions, setup excerpts, and 1-click arXiv PDF/Abstract links
- Collapsible field-definition guide
- Automatic browser-local progress saving (`localStorage`)
- Full-completion validation before submission and automatic Prolific completion redirect
