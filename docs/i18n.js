// i18n.js — translations for the documentation page.
//
// The Chinese copy lives inline in index.html, so the page renders correctly
// with JavaScript disabled. This file only carries the English side; switching
// to English replaces every [data-i18n] element's text with the values below.
// Code blocks (<pre>) are deliberately left untouched: commands and math are
// language-independent.

// Assigned to window (not `const`) so main.js can read it: a top-level
// const creates a lexical binding but no property on the global object.
window.I18N = {
    en: {
        // meta
        'doc.title': 'Lyra-326M · Technical Documentation',
        'doc.description': 'Technical documentation for Lyra-326M, a from-scratch Transformer trained on a single RTX 3060 Ti.',

        // nav + tools
        'nav.arch': 'Architecture',
        'nav.training': 'Training',
        'nav.ledger': 'Failure Ledger',
        'nav.usage': 'Usage',
        'tool.lang': 'Switch language',
        'tool.theme': 'Switch theme',

        // hero
        'hero.h1': 'A 326M-parameter Transformer trained from scratch on one RTX 3060 Ti.',
        'hero.lede': 'Lyra is a decoder-only language model trained on 6.4 billion tokens. This documentation covers the architecture, the training pipeline, and the engineering failures encountered and resolved during development.',
        'stat.params': 'Parameters',
        'stat.tokens': 'Token Budget',
        'stat.tps': 'Tokens / sec',
        'stat.hours': 'Wall Clock',

        // architecture
        'arch.h2': 'Architecture',
        'arch.p': 'Lyra follows the standard decoder-only Transformer paradigm, with four specific substitutions to improve training stability and inference efficiency at this scale.',
        'arch.dims': 'Dimensions',
        'arch.mech': 'Key Mechanisms',

        'spec.layers': 'Layers',
        'spec.heads': 'Attention Heads',
        'spec.headdim': 'Head Dimension',
        'spec.width': 'Hidden Width',
        'spec.swiglu': 'SwiGLU Intermediate',
        'spec.ctx': 'Context Window',
        'spec.ctxval': '1024 tokens',
        'spec.vocab': 'Vocabulary',
        'spec.vocabval': '16,384 (BPE)',
        'spec.norm': 'Normalization',
        'spec.attn': 'Attention',
        'spec.attnval': 'Causal + QK-Norm',
        'spec.pos': 'Positions',
        'spec.posval': 'Learned Absolute',
        'spec.resid': 'Residuals',
        'spec.residval': 'Scaled by 1/√24',
        'spec.head': 'Output Head',
        'spec.headval': 'Tied to Embeddings',
        'spec.tok': 'Tokenizer',
        'spec.byte': 'Byte Fallback',
        'spec.byteval': 'Enabled',

        'arch.forward': 'Forward Pass',
        'arch.figcap': 'Every parameter count in the figure is measured with <code>sum(p.numel() for p in module.parameters())</code>. The two branches inside a block are both pre-norm, and both attenuate their output by <code>1/&radic;24 &asymp; 0.204</code> before re-entering the residual stream.',
        'arch.math': 'The Math',

        // diagram labels
        'dg.tokens': 'token ids (B, T)',
        'dg.pos': 'T ≤ 1024 · learned absolute positions',
        'dg.scalenote': 'pre-norm · branch output scaled × 0.204',
        'dg.attn': 'Attention · QK-Norm(64)',
        'dg.tied': 'tied to wte',

        // training
        'train.h2': 'Training Pipeline',
        'train.p': 'The model was trained in two distinct phases: raw next-token prediction, followed by supervised fine-tuning (SFT) with masked loss.',
        'train.p1': 'Phase 1: Pretraining',
        'train.opt.v': '<strong>Optimizer:</strong> AdamW (β₁=0.9, β₂=0.95, wd=0.1)',
        'train.lr.v': '<strong>Learning Rate:</strong> Peak 6e-4, 2000-step linear warmup, cosine decay to 6e-5',
        'train.bs.v': '<strong>Batch Size:</strong> 4 micro-batches &times; 8 accumulation steps = 32,768 tokens per optimizer step',
        'train.prec.v': '<strong>Precision:</strong> bf16 autocast, fp32 master weights',
        'train.ckpt.v': '<strong>Checkpointing:</strong> Full activation checkpointing to fit in 8 GB VRAM',
        'train.lr2.v': '<strong>Learning Rate:</strong> Peak 5e-5, 3% warmup, cosine decay',
        'train.epochs.v': '<strong>Epochs:</strong> 3',
        'train.sources.v': '<strong>Sources:</strong> Tulu-3, OpenOrca, SciQ, DailyDialog, Python-18k, plus a custom 1,000-example persona/honesty dataset.',
        'train.p2': 'Phase 2: Supervised Fine-Tuning (SFT-1)',
        'train.p2p': 'The base model was fine-tuned on ~78,000 examples. Loss was strictly masked to assistant tokens; the model is never penalized for failing to predict the user\'s prompt.',
        'train.epochs': 'Epochs:',
        'train.sources': 'Sources:',

        // ledger
        'ledger.h2': 'The Failure Ledger',
        'ledger.p': 'Building a training pipeline from scratch on constrained hardware surfaces every edge case in PyTorch. These are the 9 major defects encountered, and how they were resolved.',

        'l1.t': 'The 8x Loss Illusion',
        'l1.b': 'The dashboard displayed a loss of ~35.0, while validation was ~4.4. <strong>Cause:</strong> The GPU accumulator summed one mean-loss per <em>micro-step</em> (8 per optimizer step), but the readout only divided by the number of optimizer steps. <strong>Fix:</strong> Divide the running sum by <code>nwin * accum_steps</code>.',
        'l2.t': 'The Resume Rewind',
        'l2.b': 'Restarting with <code>--resume</code> silently threw away 10 hours of compute. <strong>Cause:</strong> <code>best.pt</code> only updated when validation improved. During long flat stretches it went stale, and <code>--resume</code> loaded the old file. <strong>Fix:</strong> Introduced <code>last.pt</code>, which saves every 500 steps regardless of validation metrics. Resume prefers <code>last.pt</code>.',
        'l3.t': 'Data Prep OOM at 645M Tokens',
        'l3.b': 'The data builder was killed by the OS on a 32 GB machine. <strong>Cause:</strong> Holding token IDs in Python lists consumes ~36 bytes per integer. <strong>Fix:</strong> Streamed documents through a generator and flushed raw <code>int32</code> binary chunks directly to disk every 4M tokens. Peak RAM dropped to &lt;1&nbsp;GB.',
        'l4.t': 'CUDAGraph Collisions',
        'l4.b': '<code>torch.compile(mode="max-autotune")</code> crashed on step 2. <strong>Cause:</strong> Max-autotune enables CUDA graphs, which require static memory addresses. Gradient accumulation with <code>set_to_none=True</code> frees and reallocates <code>.grad</code> tensors, breaking the graph. <strong>Fix:</strong> Reverted to <code>mode="default"</code>.',
        'l5.t': 'The 134MB OOM',
        'l5.b': 'Out-of-memory errors at exactly 128 MB allocations. <strong>Cause:</strong> The cross-entropy loss was manually casting logits to <code>.float()</code> in Python, materializing a 134 MB fp32 tensor before the kernel ran. <strong>Fix:</strong> Removed the manual cast. <code>F.cross_entropy</code> handles bf16 natively and upcasts internally.',
        'l6.t': 'Punctuation Soup',
        'l6.b': 'Generation output <code>⁇ user|&gt; |||||||||</code>. <strong>Cause:</strong> The streaming data pipeline dropped the regex split for chat markers, so the literal text <code>&lt;|user|&gt;</code> was tokenized as standard subwords instead of reserved IDs 3 and 4. <strong>Fix:</strong> Restored the marker split in the tokenizer wrapper.',
        'l7.t': 'Checkpoint Memory Leak',
        'l7.b': 'Resuming from a checkpoint immediately caused an OOM. <strong>Cause:</strong> <code>torch.load(..., map_location="cuda")</code> loaded the 1.3 GB checkpoint into VRAM, and the local variable <code>c</code> was never deleted, keeping a second copy of the weights alive. <strong>Fix:</strong> Load to CPU (<code>map_location="cpu"</code>), copy into the model, then <code>del c</code>.',
        'l8.t': 'Dynamic Shape Thrashing',
        'l8.b': 'SFT training was 4x slower than pretraining and VRAM kept climbing. <strong>Cause:</strong> The SFT batch builder grouped examples by exact token length, producing hundreds of unique sequence lengths, and <code>torch.compile</code> recompiled the graph for every new shape. <strong>Fix:</strong> Snapped lengths to 6 static buckets (128, 256, 384, 512, 768, 1024) and padded to the bucket ceiling.',
        'l9.t': 'Random Validation Noise',
        'l9.b': 'Validation loss bounced wildly, making it impossible to tell whether the model was improving. <strong>Cause:</strong> <code>evaluate()</code> drew fresh random windows from the validation set on every call. <strong>Fix:</strong> Generated a fixed set of random seeds at startup and evaluated the exact same windows every time.',

        // usage
        'usage.h2': 'Usage',
        'usage.p': 'Lyra uses a custom architecture and is not natively supported by the <code>transformers</code> library. You must use the provided <code>model.py</code> and <code>lyra_tokenizer.py</code>.',
        'usage.install': 'Installation',
        'usage.chat': 'Interactive Chat',
        'usage.api': 'Python API',

        // footer
        'footer.p': 'Built by <a href="https://github.com/luka0x12" target="_blank">Luka</a>. Weights licensed under CC-BY-NC-4.0. Code licensed under Apache-2.0.'
    }
};
