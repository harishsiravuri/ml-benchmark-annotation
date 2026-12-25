# ML Benchmark Annotation Web App

Static GitHub Pages annotation interface for verifying extracted machine learning benchmark results and answering benchmark comparison questions.

## Hosting (GitHub Pages)
1. Open **Settings → Pages** in this repository.
2. Under **Build and deployment**, set **Source = Deploy from a branch**, **Branch = `main`**, **Folder = `/ (root)`**, and click **Save**.
3. Wait ~1 minute for GitHub Pages to publish at:
   `https://harishsiravuri.github.io/ml-benchmark-annotation/`

## Collector Configuration
- Submissions POST JSON payloads to the Google Apps Script Web App URL configured in `config.js`.
- All 7 blind batch files live in `data/`. No reference answers or primary-annotator labels are stored in this repository.
