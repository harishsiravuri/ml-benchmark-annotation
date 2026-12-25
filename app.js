/* ML Benchmark Annotation Web App */
(function () {
  "use strict";

  const OTHER_SENTINEL = "__OTHER__";

  const SCHEMAS = {
    tier1_records: {
      guideHtml: `
        <div class="guide-box">
          <h4>1. Check Value &amp; Table Pointer</h4>
          <ul>
            <li><strong>value_correct:</strong> Does the extracted numeric value match the quoted table cell (and the source paper table)?</li>
            <li><strong>pointer_correct:</strong> Does the quoted cell/row/column actually correspond to the stated Method, Dataset, and Metric?</li>
            <li>You may open the 1-click arXiv PDF whenever the inline excerpt is ambiguous.</li>
          </ul>
        </div>
        <div class="guide-box">
          <h4>2. Record Experimental Conditions</h4>
          <ul>
            <li><strong>split:</strong> Evaluation split (e.g., test, validation, test-dev, minival, train, or <code>not_stated</code>).</li>
            <li><strong>metric_variant:</strong> Specific variant reported (e.g., standard, AP@[.5:.95], AP50, mIoU, Top-1, class avg, or <code>not_stated</code>).</li>
            <li><strong>pretraining_data:</strong> Pretraining backbone/data (e.g., none / from scratch, ImageNet-1K, ImageNet-22K, COCO, JFT / extra, or <code>not_stated</code>).</li>
            <li><strong>extra_training_data:</strong> Extra supervision/unlabeled/external datasets beyond standard benchmark training data (or <code>none</code> / <code>not_stated</code>).</li>
          </ul>
        </div>
        <div class="guide-box">
          <h4>3. Tips</h4>
          <ul>
            <li>Use <strong>not_stated</strong> if neither the excerpt nor the paper states a condition. Do not guess.</li>
            <li>Choose <strong>Other (specify)</strong> if a specific condition is stated that is not in the dropdown.</li>
          </ul>
        </div>
      `,
      fields: [
        {
          key: "value_correct",
          label: "Value Correct?",
          hint: "Does the extracted value match the quoted cell and paper table?",
          type: "radio",
          required: true,
          options: [
            { value: "yes", label: "Yes" },
            { value: "no", label: "No" },
          ],
        },
        {
          key: "pointer_correct",
          label: "Pointer / Row-Col Correct?",
          hint: "Does the cell point to the stated method, dataset, and metric? Mark No if any of those is wrong, or if it is not a benchmark score (e.g., parameter count).",
          type: "radio",
          required: true,
          options: [
            { value: "yes", label: "Yes" },
            { value: "no", label: "No" },
          ],
        },
        {
          key: "split",
          label: "Evaluation Split",
          hint: "Which dataset split was evaluated?",
          type: "select_other",
          required: true,
          options: ["test", "validation", "test-dev", "minival", "train", "not_stated"],
        },
        {
          key: "metric_variant",
          label: "Metric Variant",
          hint: "Select 'standard' if no special variant is specified beyond the base metric name; choose a specific variant only if explicitly stated.",
          type: "select_other",
          required: true,
          options: [
            "standard",
            "AP@[.5:.95]",
            "AP50",
            "AP75",
            "mIoU",
            "Top-1",
            "Top-5",
            "class avg",
            "instance avg",
            "micro F1",
            "macro F1",
            "not_stated",
          ],
        },
        {
          key: "pretraining_data",
          label: "Pretraining Data",
          hint: "Pretraining dataset/initialization if stated.",
          type: "select_other",
          required: true,
          options: [
            "none / from scratch",
            "ImageNet-1K",
            "ImageNet-22K",
            "COCO",
            "JFT / extra",
            "not_stated",
          ],
        },
        {
          key: "extra_training_data",
          label: "Extra Training Data",
          hint: "Extra labeled, unlabeled, or external datasets used in training.",
          type: "select_other",
          required: true,
          options: [
            "none",
            "extra unlabeled / SSL",
            "COCO + VOC",
            "coarse labels",
            "extra external data",
            "not_stated",
          ],
        },
        {
          key: "notes",
          label: "Notes (optional)",
          hint: "Briefly note any mismatch, ambiguity, or caveat.",
          type: "textarea",
          required: false,
        },
      ],
    },

    tier1_qa: {
      guideHtml: `
        <div class="guide-box">
          <h4>Answer Status Definitions</h4>
          <ul>
            <li><strong>Supported / Robust (<code>robust</code>):</strong> At least one comparable setup covers all compared methods, and the same method clearly leads under every shared setup.</li>
            <li><strong>Conditional (<code>conditional</code>):</strong> Different valid setups (e.g., val vs. test, or ImageNet-1K vs. extra data) yield different winners.</li>
            <li><strong>Contested (<code>contested</code>):</strong> Comparable papers using the same setup report contradictory rankings or scores.</li>
            <li><strong>Tie (<code>tie</code>):</strong> Top methods achieve essentially identical scores under comparable setup.</li>
            <li><strong>Insufficient Evidence (<code>insufficient_evidence</code>):</strong> Candidate results cannot be fairly compared (e.g., different splits, missing protocol details, or only one method evaluated under a given setup).</li>
            <li><strong>Invalid Premise (<code>invalid_premise</code>):</strong> The question asks about a method/metric/dataset that is not actually supported by the candidate records.</li>
          </ul>
        </div>
        <div class="guide-box">
          <h4>Winning Method &amp; Scoped Only</h4>
          <ul>
            <li><strong>Winning / Scoped Method:</strong> Name the leading method if one is supported overall or within a clear scoped subset; otherwise enter <code>none</code>.</li>
            <li><strong>Is Scoped Only?</strong> Choose <code>yes</code> if a leader only holds under a restricted subset of setups/methods (e.g., insufficient overall evidence, but one method leads on val only), <code>no</code> if the conclusion applies across all compared methods, or <code>na</code> if no winner exists.</li>
            <li><strong>Brief Rationale:</strong> 1–2 short sentences explaining your verdict (e.g., split mismatch, shared val split winner, etc.).</li>
          </ul>
        </div>
      `,
      fields: [
        {
          key: "answer_status",
          label: "Comparison Answer Status",
          hint: "Classify what the candidate papers actually support (check direction: higher vs. lower).",
          type: "select",
          required: true,
          options: [
            { value: "robust", label: "Supported / Robust (consistent leader under shared setup)" },
            { value: "conditional", label: "Conditional (winner changes by split/setup)" },
            { value: "contested", label: "Contested (comparable papers disagree)" },
            { value: "tie", label: "Tie (effectively equal under shared setup)" },
            {
              value: "insufficient_evidence",
              label: "Insufficient Evidence (incomparable or missing setup details)",
            },
            { value: "invalid_premise", label: "Invalid Premise (records do not match question)" },
          ],
        },
        {
          key: "winning_method_or_scoped_winner",
          label: "Winning Method (or Scoped Winner)",
          hint: 'Name the winning method, or type "none" if no winner is supported.',
          type: "text",
          required: true,
          placeholder: 'Method name or "none"',
        },
        {
          key: "is_scoped_only",
          label: "Is This Conclusion Scoped-Only?",
          hint: "Yes if a leader only holds for a subset of methods/setups; No for full comparison; NA if no winner.",
          type: "radio",
          required: true,
          options: [
            { value: "yes", label: "Yes" },
            { value: "no", label: "No" },
            { value: "na", label: "N/A" },
          ],
        },
        {
          key: "brief_rationale",
          label: "Brief Rationale (1–2 sentences)",
          hint: "Briefly state why (e.g., which splits/setups matched or differed).",
          type: "textarea",
          required: true,
          placeholder: "e.g., Both methods are evaluated on VOC 2012 Val; PPC (72.6) exceeds OAA+ (65.2).",
        },
      ],
    },

    tier2_records: {
      guideHtml: `
        <div class="guide-box">
          <h4>1. Extraction Verdict (<code>ch1_verdict</code>)</h4>
          <ul>
            <li><strong>correct:</strong> Method, dataset, metric, and numeric value all accurately match the source table.</li>
            <li><strong>wrong_value:</strong> Numeric value is wrong, truncated, or misread from the table.</li>
            <li><strong>wrong_method_row:</strong> Value exists in the table, but belongs to a different method or row/model variant.</li>
            <li><strong>wrong_dataset_metric:</strong> Value belongs to a different dataset, column, or metric.</li>
            <li><strong>not_benchmark_result:</strong> Not an actual benchmark evaluation score (e.g., parameter count, runtime, dataset stat, ablation delta).</li>
          </ul>
        </div>
        <div class="guide-box">
          <h4>2. Experimental Conditions</h4>
          <ul>
            <li><strong>split:</strong> Dataset split evaluated (e.g., test, test-clean, test-other, leave-one-out test, or <code>not_stated</code>).</li>
            <li><strong>metric_variant:</strong> Specific variant (e.g., pass@1, maj@k, horizon=96, NDCG@10, standard WER, biased WER, or <code>not_stated</code>).</li>
            <li><strong>eval_settings:</strong> Key evaluation protocol (e.g., standard, zero-shot, few-shot / CoT, fine-tuned / LoRA, external LM, streaming, sampled negatives, full ranking, etc.).</li>
          </ul>
        </div>
        <div class="guide-box">
          <h4>3. Tips</h4>
          <ul>
            <li>Check the inline <strong>Table Preview</strong> and <strong>Caption</strong> first; click <strong>Open PDF</strong> whenever a table is truncated or unclear.</li>
            <li>Use <strong>Other (specify)</strong> if the paper states a condition not listed in the dropdown.</li>
          </ul>
        </div>
      `,
      fields: [
        {
          key: "ch1_verdict",
          label: "Extraction Verdict",
          hint: "Check the extracted method, dataset, metric, and value against the table.",
          type: "select",
          required: true,
          options: [
            { value: "correct", label: "correct — all fields match the table" },
            { value: "wrong_value", label: "wrong_value — number is misread/wrong" },
            { value: "wrong_method_row", label: "wrong_method_row — value belongs to another method/row" },
            {
              value: "wrong_dataset_metric",
              label: "wrong_dataset_metric — value belongs to another dataset/metric/column",
            },
            {
              value: "not_benchmark_result",
              label: "not_benchmark_result — not a benchmark score (e.g., params/time/delta)",
            },
          ],
        },
        {
          key: "split",
          label: "Evaluation Split",
          hint: "Which split was evaluated?",
          type: "select_other",
          required: true,
          options: [
            "test",
            "validation",
            "train",
            "test-clean",
            "test-other",
            "dev-clean",
            "dev-other",
            "test256",
            "leave-one-out test",
            "not_stated",
          ],
        },
        {
          key: "metric_variant",
          label: "Metric Variant",
          hint: "Exact metric variant reported in the table/paper.",
          type: "select_other",
          required: true,
          options: [
            "standard",
            "strict accuracy",
            "last-number accuracy",
            "pass@1",
            "maj@k",
            "horizon=96",
            "horizon=192",
            "horizon=336",
            "horizon=720",
            "avg horizons",
            "TSTR MAE",
            "NDCG@10",
            "NDCG@5",
            "HR@10",
            "Recall@10",
            "standard WER",
            "biased WER (B-WER)",
            "unbiased WER (U-WER)",
            "not_stated",
          ],
        },
        {
          key: "eval_settings",
          label: "Evaluation Setting",
          hint: "Primary prompting, decoding, fine-tuning, or ranking protocol.",
          type: "select_other",
          required: true,
          options: [
            "standard",
            "zero-shot",
            "few-shot / CoT",
            "self-consistency / maj@k",
            "fine-tuned / LoRA",
            "quantized / compressed",
            "external LM",
            "streaming",
            "cold-start",
            "sampled negatives",
            "full ranking",
            "leave-one-out",
            "synthetic / TSTR",
            "ablation / variant",
          ],
        },
        {
          key: "eval_note",
          label: "Notes (optional)",
          hint: "Optional note on extraction error or special setup detail.",
          type: "textarea",
          required: false,
        },
      ],
    },
  };

  // State
  const state = {
    batchId: null,
    prolificPid: "",
    studyId: "",
    sessionId: "",
    batch: null,
    schema: null,
    currentIdx: 0,
    startedAt: null,
    itemEnteredAt: null,
    answers: {}, // item_id -> { field: value, _seconds: number }
    submitted: false,
    lastPayload: null,
  };

  // Helpers
  const $ = (id) => document.getElementById(id);

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function storageKey() {
    const pid = state.prolificPid || "ANON";
    return `ml_annot_v1::${state.batchId}::${pid}`;
  }

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(storageKey());
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        state.answers = parsed.answers || {};
        state.startedAt = parsed.startedAt || null;
        state.currentIdx = Number.isInteger(parsed.currentIdx) ? parsed.currentIdx : 0;
        state.submitted = Boolean(parsed.submitted);
      }
    } catch (_) {
      // Ignore malformed storage
    }
  }

  function saveState() {
    try {
      localStorage.setItem(
        storageKey(),
        JSON.stringify({
          batchId: state.batchId,
          prolificPid: state.prolificPid,
          startedAt: state.startedAt,
          currentIdx: state.currentIdx,
          answers: state.answers,
          submitted: state.submitted,
          updatedAt: new Date().toISOString(),
        })
      );
      const ind = $("saveIndicator");
      if (ind) {
        ind.textContent = "Saved";
      }
    } catch (_) {
      // Ignore storage quota issues
    }
  }

  function flushItemTimer() {
    if (!state.batch || state.itemEnteredAt === null) return;
    const item = state.batch.items[state.currentIdx];
    if (!item) return;
    const elapsed = Math.max(0, Math.round((Date.now() - state.itemEnteredAt) / 1000));
    const rec = state.answers[item.item_id] || {};
    rec._seconds = (rec._seconds || 0) + elapsed;
    state.answers[item.item_id] = rec;
    state.itemEnteredAt = Date.now();
  }

  function isItemComplete(item) {
    const rec = state.answers[item.item_id];
    if (!rec) return false;
    for (const f of state.schema.fields) {
      if (!f.required) continue;
      const val = (rec[f.key] ?? "").trim();
      if (!val || val === OTHER_SENTINEL) return false;
    }
    return true;
  }

  function getCompletionStats() {
    const items = state.batch.items;
    let done = 0;
    const missing = [];
    items.forEach((it, idx) => {
      if (isItemComplete(it)) {
        done += 1;
      } else {
        missing.push(idx);
      }
    });
    return { done, total: items.length, missing };
  }

  function showError(msg) {
    $("indexView").classList.add("hidden");
    $("introView").classList.add("hidden");
    $("workView").classList.add("hidden");
    $("completeView").classList.add("hidden");
    $("errorView").classList.remove("hidden");
    $("errorMessage").textContent = msg;
  }

  // Render Index View when no ?batch= is specified
  async function renderIndex() {
    $("studyTitle").textContent = "ML Benchmark Annotation Portal";
    $("indexView").classList.remove("hidden");
    $("guideToggleBtn").classList.add("hidden");
    try {
      const resp = await fetch("data/batches_index.json");
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const batches = await resp.json();
      const wrap = $("batchList");
      wrap.innerHTML = "";
      batches.forEach((b) => {
        const tile = document.createElement("div");
        tile.className = "batch-tile";
        tile.innerHTML = `
          <div>
            <h3>${escapeHtml(b.title)}</h3>
            <div class="batch-meta">
              Batch ID: <code>${escapeHtml(b.batch_id)}</code> &middot;
              ${b.n_items} items &middot; ~${b.estimated_minutes} min
            </div>
          </div>
          <div>
            <a class="btn btn-primary btn-sm" href="?batch=${encodeURIComponent(b.batch_id)}">
              Open Batch
            </a>
          </div>
        `;
        wrap.appendChild(tile);
      });
    } catch (err) {
      showError("Could not load batches index: " + err.message);
    }
  }

  // Render Evidence Pane
  function renderEvidence(item) {
    const card = $("evidenceCard");
    const stype = state.batch.schema_type;

    if (stype === "tier1_records") {
      card.innerHTML = `
        <div class="evidence-header">
          <div>
            <h2 class="evidence-title">Item ${escapeHtml(item.item_id)} &middot; ${escapeHtml(item.family)}</h2>
            <div class="evidence-sub">Record ID: <code>${escapeHtml(item.record_id)}</code> &middot; arXiv: <code>${escapeHtml(item.paper_id)}</code></div>
          </div>
          <div class="paper-links">
            ${
              item.paper_url
                ? `<a class="btn btn-link" href="${escapeHtml(item.paper_url)}" target="_blank" rel="noopener">Open Paper PDF &#8599;</a>`
                : ""
            }
            ${
              item.paper_abs_url
                ? `<a class="btn btn-secondary btn-sm" href="${escapeHtml(item.paper_abs_url)}" target="_blank" rel="noopener">arXiv Abstract &#8599;</a>`
                : ""
            }
          </div>
        </div>

        <div class="kv-grid">
          <div class="kv-item highlight">
            <div class="kv-label">Extracted Method</div>
            <div class="kv-value">${escapeHtml(item.extracted_method || "—")}</div>
          </div>
          <div class="kv-item highlight">
            <div class="kv-label">Extracted Dataset</div>
            <div class="kv-value">${escapeHtml(item.extracted_dataset || "—")}</div>
          </div>
          <div class="kv-item highlight">
            <div class="kv-label">Extracted Metric</div>
            <div class="kv-value">${escapeHtml(item.extracted_metric || "—")}</div>
          </div>
          <div class="kv-item highlight">
            <div class="kv-label">Extracted Value</div>
            <div class="kv-value">${escapeHtml(item.extracted_value || "—")} ${escapeHtml(item.unit || "")}</div>
          </div>
          <div class="kv-item">
            <div class="kv-label">Quoted Cell Span</div>
            <div class="kv-value"><code>${escapeHtml(item.quoted_cell_span || "—")}</code></div>
          </div>
          <div class="kv-item">
            <div class="kv-label">Row Header</div>
            <div class="kv-value">${escapeHtml(item.row_header || "—")}</div>
          </div>
          <div class="kv-item">
            <div class="kv-label">Column Header</div>
            <div class="kv-value">${escapeHtml(item.col_header || "—")}</div>
          </div>
        </div>

        <div class="evidence-block">
          <div class="evidence-block-label">Table Caption</div>
          <div class="evidence-text">${escapeHtml(item.table_caption || "(Not available — check PDF)")}</div>
        </div>

        <div class="evidence-block">
          <div class="evidence-block-label">Referring Paragraph</div>
          <div class="evidence-text">${escapeHtml(item.referring_paragraph || "(Not available — check PDF)")}</div>
        </div>

        <div class="evidence-block">
          <div class="evidence-block-label">Paper Setup Excerpt (LaTeX / Text)</div>
          <div class="evidence-text">${escapeHtml(item.paper_setup_excerpt || "(Not available — check PDF)")}</div>
        </div>
      `;
      return;
    }

    if (stype === "tier1_qa") {
      const dirLabel =
        (item.direction || "").toLowerCase() === "lower"
          ? "Lower is better"
          : "Higher is better";
      const candidatesHtml = parseQaCandidatesHtml(item.candidates_text || "");
      card.innerHTML = `
        <div class="evidence-header">
          <div>
            <h2 class="evidence-title">Question ${escapeHtml(item.item_id)} (${escapeHtml(item.question_type)})</h2>
            <div class="evidence-sub">
              Dataset: <strong>${escapeHtml(item.dataset)}</strong> &middot;
              Metric: <strong>${escapeHtml(item.metric)}</strong> &middot;
              Direction: <strong>${escapeHtml(dirLabel)}</strong> &middot;
              Candidates: <strong>${escapeHtml(item.n_records)}</strong>
            </div>
          </div>
        </div>

        <div class="qa-question-box">
          <div class="qa-q-label">Comparison Question</div>
          <div class="qa-q-text">${escapeHtml(item.question_text)}</div>
        </div>

        <div class="evidence-block">
          <div class="evidence-block-label">Candidate Extracted Records (${escapeHtml(item.n_records)})</div>
          <div class="candidate-list">${candidatesHtml}</div>
        </div>
      `;
      return;
    }

    if (stype === "tier2_records") {
      const dirLabel =
        (item.direction || "").toLowerCase() === "lower"
          ? "Lower is better"
          : "Higher is better";
      card.innerHTML = `
        <div class="evidence-header">
          <div>
            <h2 class="evidence-title">Record ${escapeHtml(item.item_id)} &middot; ${escapeHtml(item.domain)}</h2>
            <div class="evidence-sub">
              <strong>${escapeHtml(item.paper_title)}</strong><br/>
              arXiv: <code>${escapeHtml(item.paper_id)}</code> &middot;
              Benchmark: <code>${escapeHtml(item.cell_id)}</code> (${escapeHtml(dirLabel)})
            </div>
          </div>
          <div class="paper-links">
            ${
              item.paper_url
                ? `<a class="btn btn-link" href="${escapeHtml(item.paper_url)}" target="_blank" rel="noopener">Open Paper PDF &#8599;</a>`
                : ""
            }
            ${
              item.paper_abs_url
                ? `<a class="btn btn-secondary btn-sm" href="${escapeHtml(item.paper_abs_url)}" target="_blank" rel="noopener">arXiv Abstract &#8599;</a>`
                : ""
            }
          </div>
        </div>

        <div class="kv-grid">
          <div class="kv-item highlight">
            <div class="kv-label">Extracted Method</div>
            <div class="kv-value">${escapeHtml(item.extracted_method || "—")}</div>
          </div>
          <div class="kv-item highlight">
            <div class="kv-label">Extracted Dataset</div>
            <div class="kv-value">${escapeHtml(item.extracted_dataset || "—")}</div>
          </div>
          <div class="kv-item highlight">
            <div class="kv-label">Extracted Metric</div>
            <div class="kv-value">${escapeHtml(item.extracted_metric || "—")}</div>
          </div>
          <div class="kv-item highlight">
            <div class="kv-label">Extracted Value</div>
            <div class="kv-value">${escapeHtml(item.extracted_value || "—")}</div>
          </div>
          <div class="kv-item">
            <div class="kv-label">Quoted Span</div>
            <div class="kv-value"><code>${escapeHtml(item.quoted_span || "—")}</code></div>
          </div>
          <div class="kv-item">
            <div class="kv-label">Row Path</div>
            <div class="kv-value">${escapeHtml(item.row_path || "—")}</div>
          </div>
          <div class="kv-item">
            <div class="kv-label">Column Path</div>
            <div class="kv-value">${escapeHtml(item.col_path || "—")}</div>
          </div>
        </div>

        <div class="evidence-block">
          <div class="evidence-block-label">Source Table Preview</div>
          <div class="evidence-code">${escapeHtml(item.table_preview || "(No inline table preview — open PDF)")}</div>
        </div>

        <div class="evidence-block">
          <div class="evidence-block-label">Table Caption</div>
          <div class="evidence-text">${escapeHtml(item.table_caption || "(Not available — check PDF)")}</div>
        </div>

        <div class="evidence-block">
          <div class="evidence-block-label">Referring Paragraph &amp; Experimental Setup</div>
          <div class="evidence-text">${escapeHtml(item.referring_para_and_setup || "(Not available — check PDF)")}</div>
        </div>
      `;
    }
  }

  function parseQaCandidatesHtml(text) {
    if (!text.trim()) return '<div class="muted">No candidate records.</div>';
    // Split on numbered candidate headers like "\n2. "
    const blocks = text.split(/\n(?=\d+\.\s)/);
    return blocks
      .map((blk) => {
        const lines = blk.split("\n");
        const firstLine = lines[0] || "";
        const rest = lines.slice(1).join("\n").trim();
        // Extract arxiv id from [2406.19638: https://arxiv.org/abs/2406.19638]
        const m = firstLine.match(/\[([^:\]]+):\s*(https?:\/\/arxiv\.org\/abs\/([^\]]+))\]/);
        let headText = firstLine;
        let linksHtml = "";
        if (m) {
          const aid = m[3].trim();
          const absUrl = m[2].trim();
          const pdfUrl = `https://arxiv.org/pdf/${aid}.pdf`;
          headText = firstLine.replace(m[0], "").trim();
          linksHtml = `
            <span class="paper-links">
              <a class="btn btn-link" href="${escapeHtml(pdfUrl)}" target="_blank" rel="noopener">PDF (${escapeHtml(aid)}) &#8599;</a>
              <a class="btn btn-secondary btn-sm" href="${escapeHtml(absUrl)}" target="_blank" rel="noopener">Abs &#8599;</a>
            </span>
          `;
        }
        return `
          <div class="candidate-item">
            <div class="candidate-head">
              <span class="candidate-score">${escapeHtml(headText)}</span>
              ${linksHtml}
            </div>
            ${rest ? `<div class="candidate-body">${escapeHtml(rest)}</div>` : ""}
          </div>
        `;
      })
      .join("");
  }

  // Render Form Pane
  function renderForm(item) {
    const form = $("annotationForm");
    form.innerHTML = "";
    const rec = state.answers[item.item_id] || {};

    $("formItemTitle").textContent = `Annotate ${item.item_id}`;

    state.schema.fields.forEach((f) => {
      const group = document.createElement("div");
      group.className = "field-group";

      const label = document.createElement("label");
      label.className = "field-label";
      label.innerHTML = `${escapeHtml(f.label)}${f.required ? '<span class="req">*</span>' : ""}`;
      group.appendChild(label);

      if (f.hint) {
        const hint = document.createElement("div");
        hint.className = "field-hint";
        hint.textContent = f.hint;
        group.appendChild(hint);
      }

      const currentVal = rec[f.key] ?? "";

      if (f.type === "radio") {
        const row = document.createElement("div");
        row.className = "radio-row";
        f.options.forEach((opt) => {
          const btn = document.createElement("label");
          btn.className = "radio-btn" + (currentVal === opt.value ? " selected" : "");
          const inp = document.createElement("input");
          inp.type = "radio";
          inp.name = `field_${f.key}`;
          inp.value = opt.value;
          inp.checked = currentVal === opt.value;
          inp.addEventListener("change", () => {
            setAnswer(item.item_id, f.key, opt.value);
            row.querySelectorAll(".radio-btn").forEach((el) => el.classList.remove("selected"));
            btn.classList.add("selected");
          });
          btn.appendChild(inp);
          btn.appendChild(document.createTextNode(opt.label));
          row.appendChild(btn);
        });
        group.appendChild(row);
      } else if (f.type === "select") {
        const sel = document.createElement("select");
        const ph = document.createElement("option");
        ph.value = "";
        ph.textContent = "— Select an option —";
        sel.appendChild(ph);
        f.options.forEach((opt) => {
          const o = document.createElement("option");
          o.value = opt.value;
          o.textContent = opt.label;
          if (currentVal === opt.value) o.selected = true;
          sel.appendChild(o);
        });
        sel.addEventListener("change", () => {
          setAnswer(item.item_id, f.key, sel.value);
        });
        group.appendChild(sel);
      } else if (f.type === "select_other") {
        const sel = document.createElement("select");
        const ph = document.createElement("option");
        ph.value = "";
        ph.textContent = "— Select an option —";
        sel.appendChild(ph);

        const isCustom = Boolean(currentVal) && !f.options.includes(currentVal);

        f.options.forEach((optStr) => {
          const o = document.createElement("option");
          o.value = optStr;
          o.textContent = optStr;
          if (currentVal === optStr) o.selected = true;
          sel.appendChild(o);
        });

        const otherOpt = document.createElement("option");
        otherOpt.value = OTHER_SENTINEL;
        otherOpt.textContent = "Other (specify below)...";
        if (isCustom || currentVal === OTHER_SENTINEL) otherOpt.selected = true;
        sel.appendChild(otherOpt);

        const otherInput = document.createElement("input");
        otherInput.type = "text";
        otherInput.className = "other-input" + (isCustom || currentVal === OTHER_SENTINEL ? "" : " hidden");
        otherInput.placeholder = "Type exact value from paper...";
        otherInput.value = isCustom ? currentVal : "";

        sel.addEventListener("change", () => {
          if (sel.value === OTHER_SENTINEL) {
            otherInput.classList.remove("hidden");
            otherInput.focus();
            setAnswer(item.item_id, f.key, otherInput.value.trim() || OTHER_SENTINEL);
          } else {
            otherInput.classList.add("hidden");
            otherInput.value = "";
            setAnswer(item.item_id, f.key, sel.value);
          }
        });

        otherInput.addEventListener("input", () => {
          const v = otherInput.value.trim();
          setAnswer(item.item_id, f.key, v || OTHER_SENTINEL);
        });

        group.appendChild(sel);
        group.appendChild(otherInput);
      } else if (f.type === "text") {
        const inp = document.createElement("input");
        inp.type = "text";
        inp.value = currentVal;
        if (f.placeholder) inp.placeholder = f.placeholder;
        inp.addEventListener("input", () => {
          setAnswer(item.item_id, f.key, inp.value);
        });
        group.appendChild(inp);
      } else if (f.type === "textarea") {
        const ta = document.createElement("textarea");
        ta.value = currentVal;
        if (f.placeholder) ta.placeholder = f.placeholder;
        ta.addEventListener("input", () => {
          setAnswer(item.item_id, f.key, ta.value);
        });
        group.appendChild(ta);
      }

      form.appendChild(group);
    });

    updateItemStatusUi();
  }

  function setAnswer(itemId, key, val) {
    if (!state.answers[itemId]) state.answers[itemId] = {};
    state.answers[itemId][key] = val;
    saveState();
    updateItemStatusUi();
    updateProgressUi();
  }

  function updateItemStatusUi() {
    const item = state.batch.items[state.currentIdx];
    const done = isItemComplete(item);
    const badge = $("itemStatusBadge");
    badge.textContent = done ? "Complete" : "Incomplete";
    badge.className = "status-pill " + (done ? "status-complete" : "status-incomplete");

    const pills = $("itemPills").children;
    if (pills[state.currentIdx]) {
      pills[state.currentIdx].classList.toggle("done", done);
    }
  }

  function renderPills() {
    const container = $("itemPills");
    container.innerHTML = "";
    state.batch.items.forEach((it, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill";
      if (isItemComplete(it)) btn.classList.add("done");
      if (idx === state.currentIdx) btn.classList.add("active");
      btn.textContent = String(idx + 1);
      btn.title = `${it.item_id}`;
      btn.addEventListener("click", () => goToItem(idx));
      container.appendChild(btn);
    });
  }

  function updateProgressUi() {
    const { done, total, missing } = getCompletionStats();
    const pct = total ? Math.round((done / total) * 100) : 0;
    $("progressBadge").textContent = `${done} / ${total} done`;
    $("progressFill").style.width = `${pct}%`;

    const submitBtn = $("submitBtn");
    const statusText = $("submitStatusText");
    const missingList = $("missingList");
    missingList.innerHTML = "";

    const readyBanner = $("readyBanner");
    if (missing.length === 0) {
      submitBtn.disabled = false;
      if (readyBanner) readyBanner.classList.remove("hidden");
      statusText.textContent = `All ${total} items are complete. Click below to submit and get your Prolific completion code.`;
    } else {
      submitBtn.disabled = true;
      if (readyBanner) readyBanner.classList.add("hidden");
      statusText.textContent = `${missing.length} item${missing.length === 1 ? "" : "s"} remaining before submission unlocks:`;
      missing.slice(0, 20).forEach((idx) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "missing-chip";
        chip.textContent = `#${idx + 1}`;
        chip.addEventListener("click", () => goToItem(idx));
        missingList.appendChild(chip);
      });
      if (missing.length > 20) {
        const more = document.createElement("span");
        more.className = "muted";
        more.textContent = `+${missing.length - 20} more`;
        missingList.appendChild(more);
      }
    }
    updateNextButtonUi(missing);
  }

  function updateNextButtonUi(missing) {
    const nextBtn = $("nextBtn");
    if (!nextBtn || !state.batch) return;
    const isLast = state.currentIdx === state.batch.items.length - 1;
    nextBtn.classList.remove("btn-primary", "btn-success");
    if (!isLast) {
      nextBtn.disabled = false;
      nextBtn.classList.add("btn-primary");
      nextBtn.innerHTML = "Next &rarr;";
    } else if (missing.length === 0) {
      nextBtn.disabled = false;
      nextBtn.classList.add("btn-success");
      nextBtn.innerHTML = "Submit All Annotations &#10003;";
    } else {
      nextBtn.disabled = false;
      nextBtn.classList.add("btn-primary");
      nextBtn.innerHTML = "Jump to Missing &rarr;";
    }
  }

  function goToItem(idx) {
    if (idx < 0 || idx >= state.batch.items.length) return;
    flushItemTimer();
    state.currentIdx = idx;
    state.itemEnteredAt = Date.now();
    saveState();

    const item = state.batch.items[idx];
    renderEvidence(item);
    renderForm(item);

    const pills = $("itemPills").children;
    for (let i = 0; i < pills.length; i++) {
      pills[i].classList.toggle("active", i === idx);
    }

    $("itemCounter").textContent = `${idx + 1} / ${state.batch.items.length}`;
    $("prevBtn").disabled = idx === 0;
    updateNextButtonUi(getCompletionStats().missing);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function buildSubmissionPayload() {
    flushItemTimer();
    const nowIso = new Date().toISOString();
    const startMs = state.startedAt ? Date.parse(state.startedAt) : Date.now();
    const totalSeconds = Math.max(1, Math.round((Date.now() - startMs) / 1000));

    const responses = state.batch.items.map((item) => {
      const raw = state.answers[item.item_id] || {};
      const cleanFields = {};
      state.schema.fields.forEach((f) => {
        const v = (raw[f.key] ?? "").trim();
        cleanFields[f.key] = v === OTHER_SENTINEL ? "" : v;
      });
      return {
        item_id: item.item_id,
        record_id: item.record_id || item.qid || item.item_id,
        seconds_spent: raw._seconds || 0,
        ...cleanFields,
      };
    });

    return {
      batch_id: state.batch.batch_id,
      schema_type: state.batch.schema_type,
      prolific_pid: state.prolificPid || "MANUAL_TEST",
      study_id: state.studyId || "",
      session_id: state.sessionId || "",
      completion_code: state.batch.completion_code,
      started_at: state.startedAt || nowIso,
      submitted_at: nowIso,
      total_seconds: totalSeconds,
      n_items: responses.length,
      responses,
    };
  }

  function downloadJson(obj, filename) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function submitAll() {
    const { missing } = getCompletionStats();
    if (missing.length > 0) {
      goToItem(missing[0]);
      return;
    }

    const btn = $("submitBtn");
    btn.disabled = true;
    btn.textContent = "Submitting...";

    const payload = buildSubmissionPayload();
    state.lastPayload = payload;
    const collectorUrl =
      (window.APP_CONFIG && window.APP_CONFIG.collectorUrl) || state.batch.collector_url;

    let delivered = false;
    let usedOpaqueFallback = false;
    let errorDetail = "";

    try {
      const resp = await fetch(collectorUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
        redirect: "follow",
      });
      if (resp.ok) {
        delivered = true;
      } else {
        errorDetail = `Collector returned HTTP ${resp.status}`;
      }
    } catch (err) {
      errorDetail = err.message || "Network/CORS error";
      // Fallback: opaque no-cors POST for Apps Script deployments
      try {
        await fetch(collectorUrl, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload),
        });
        delivered = true;
        usedOpaqueFallback = true;
      } catch (err2) {
        errorDetail = err2.message || errorDetail;
      }
    }

    if (!delivered) {
      btn.disabled = false;
      btn.textContent = "Retry Submission";
      alert(
        `Submission could not reach the server (${errorDetail}). Please click "Export Backup JSON" to save your work and contact the researcher via Prolific message.`
      );
      return;
    }

    state.submitted = true;
    saveState();
    showCompletionScreen(usedOpaqueFallback);
  }

  function showCompletionScreen(usedOpaqueFallback) {
    $("introView").classList.add("hidden");
    $("workView").classList.add("hidden");
    $("completeView").classList.remove("hidden");

    const cc = state.batch.completion_code;
    $("completionCodeDisplay").textContent = cc;
    $("prolificReturnLink").href = `https://app.prolific.com/submissions/complete?cc=${encodeURIComponent(
      cc
    )}`;

    if (usedOpaqueFallback) {
      const warn = $("fallbackNotice");
      warn.classList.remove("hidden");
      warn.innerHTML =
        "<strong>Tip:</strong> Your submission was sent via browser fallback mode. Please click <em>Download Response Copy (JSON)</em> as a safeguard in case the researcher requests verification.";
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Initialization
  async function init() {
    const params = new URLSearchParams(window.location.search);
    state.batchId = params.get("batch");
    state.prolificPid = params.get("PROLIFIC_PID") || "";
    state.studyId = params.get("STUDY_ID") || "";
    state.sessionId = params.get("SESSION_ID") || "";

    // Guide modal toggles
    const toggleGuide = () => $("guidePanel").classList.toggle("hidden");
    $("guideToggleBtn").addEventListener("click", toggleGuide);
    $("guideCloseBtn").addEventListener("click", () => $("guidePanel").classList.add("hidden"));

    if (!state.batchId) {
      await renderIndex();
      return;
    }

    // Load batch JSON
    try {
      const resp = await fetch(`data/${encodeURIComponent(state.batchId)}.json`);
      if (!resp.ok) throw new Error(`Batch "${state.batchId}" not found (HTTP ${resp.status})`);
      state.batch = await resp.json();
    } catch (err) {
      showError(err.message);
      return;
    }

    state.schema = SCHEMAS[state.batch.schema_type];
    if (!state.schema) {
      showError(`Unknown schema_type: ${state.batch.schema_type}`);
      return;
    }

    document.title = state.batch.title;
    $("studyTitle").textContent = state.batch.title;
    $("guideContent").innerHTML = state.schema.guideHtml;

    if (state.prolificPid) {
      $("pidBadge").textContent = `PID: ${state.prolificPid}`;
    } else {
      $("pidBadge").textContent = "PID: Manual/Preview";
      $("manualPidWrap").classList.remove("hidden");
    }

    loadSavedState();

    // Intro view
    $("introTitle").textContent = state.batch.title;
    $("introDesc").textContent = `This batch contains ${state.batch.n_items} items (estimated ${state.batch.estimated_minutes} minutes).`;
    $("introView").classList.remove("hidden");
    updateProgressUi();

    $("introGuideBtn").addEventListener("click", () => {
      $("guidePanel").classList.remove("hidden");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    $("startBtn").addEventListener("click", () => {
      if (!state.prolificPid) {
        const entered = $("manualPidInput").value.trim();
        if (entered) {
          state.prolificPid = entered;
          $("pidBadge").textContent = `PID: ${state.prolificPid}`;
          loadSavedState();
        }
      }
      if (!state.startedAt) {
        state.startedAt = new Date().toISOString();
      }
      $("introView").classList.add("hidden");
      $("workView").classList.remove("hidden");
      renderPills();
      updateProgressUi();
      const startIdx = Math.min(state.currentIdx, state.batch.items.length - 1);
      state.itemEnteredAt = Date.now();
      goToItem(startIdx);
    });

    // Navigation & Utility Buttons
    $("prevBtn").addEventListener("click", () => goToItem(state.currentIdx - 1));
    $("nextBtn").addEventListener("click", () => {
      const isLast = state.currentIdx === state.batch.items.length - 1;
      if (!isLast) {
        goToItem(state.currentIdx + 1);
        return;
      }
      const { missing } = getCompletionStats();
      if (missing.length === 0) {
        submitAll();
      } else {
        goToItem(missing[0]);
      }
    });
    const topSubmitBtn = $("topSubmitBtn");
    if (topSubmitBtn) topSubmitBtn.addEventListener("click", submitAll);

    $("jumpIncompleteBtn").addEventListener("click", () => {
      const { missing } = getCompletionStats();
      if (missing.length === 0) {
        $("submitPanel").scrollIntoView({ behavior: "smooth" });
        return;
      }
      const nextAfter = missing.find((i) => i > state.currentIdx);
      goToItem(nextAfter !== undefined ? nextAfter : missing[0]);
    });

    $("downloadDraftBtn").addEventListener("click", () => {
      const payload = buildSubmissionPayload();
      downloadJson(
        payload,
        `draft_${state.batch.batch_id}_${state.prolificPid || "manual"}.json`
      );
    });

    $("submitBtn").addEventListener("click", submitAll);

    $("downloadReceiptBtn").addEventListener("click", () => {
      const payload = state.lastPayload || buildSubmissionPayload();
      downloadJson(
        payload,
        `submitted_${state.batch.batch_id}_${state.prolificPid || "manual"}.json`
      );
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
