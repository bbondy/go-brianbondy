const units = [
  {
    "title": "First predictions",
    "intro": "Turn counts into probabilities, then build a gradient engine.",
    "items": [
      {
        "n": 1,
        "title": "A model with no weights",
        "goal": "Make a predictor for the next letter in abacabab. It may use only the last letter.",
        "explain": "A language model assigns probabilities to possible next tokens. A token can be a character, a byte or a learned chunk. Start with pairs of consecutive letters, called bigrams. In abacabab, a is followed by b three times and c once. A model that always guesses b misses the less likely alternative.",
        "job": "Write predict(text, last) using ordinary Python. Count each adjacent pair exactly once. Normalize only the row whose first character equals last. Decide what to return if that row has never appeared. Then sample repeatedly and compare frequencies with your prediction.",
        "q": "For abacabab, what probability does b get after a?",
        "a": "0.75",
        "answer": "Count the four outgoing transitions from a. Three lead to b. The final b has no successor.",
        "blocks": [
          [
            "foundations.py",
            "def predict(text, last):\n    counts = Counter(b for a, b in zip(text, text[1:]) if a == last)\n    total = sum(counts.values())\n    return {k: v/total for k, v in counts.items()}"
          ]
        ],
        "lab": "counts",
        "task": 1
      },
      {
        "n": 2,
        "title": "From scores to choices",
        "goal": "Turn the scores 1000, 1001 and 1002 into probabilities without overflow.",
        "explain": "A model produces real scores called logits. A larger score should make a token more likely. Softmax exponentiates each score and divides by the total. Adding a common constant cancels between numerator and denominator. Subtract the largest score before exponentiating so every exponent is nonpositive.",
        "job": "Implement softmax using math.exp. Check that probabilities sum to one. Add 1000 to every score and check that the distribution stays the same. Double only the largest logit and explain the difference.",
        "q": "If the three logits are identical, what is each probability? Give a decimal to three places.",
        "a": "0.333",
        "answer": "Each term becomes exp(0), so each gets one third. The absolute score cannot tell you confidence on its own.",
        "blocks": [
          [
            "foundations.py",
            "def softmax(scores):\n    offset = max(scores)\n    terms = [math.exp(s-offset) for s in scores]\n    return [x/sum(terms) for x in terms]"
          ]
        ],
        "lab": "soft",
        "task": 2
      },
      {
        "n": 3,
        "title": "Price a bad guess",
        "goal": "Compare two predictors that both choose the same winning token but assign it different probabilities.",
        "explain": "For the actual next token with probability p, the loss is −ln(p). Predicting the truth with probability one costs zero. A confident mistake is expensive. Adding losses corresponds to multiplying the probabilities of successive correct tokens. Averaging gives loss per token in nats.",
        "job": "Compute the mean loss for correct-token probabilities 0.5 and 0.125. Exponentiate the result to get perplexity. A uniform model with that many choices would achieve the same average loss. Never compare perplexity across different tokenizations as if a token were a fixed unit.",
        "q": "What is the perplexity for these two predictions?",
        "a": "4",
        "answer": "The geometric mean probability is 0.25, so its reciprocal is 4. The arithmetic mean would give a different result.",
        "blocks": [
          [
            "model.py",
            "def log_probabilities(logits, targets):\n    valid = targets != -100\n    safe = targets.masked_fill(~valid, 0)\n    scores = logits.float()\n    chosen = scores.gather(-1, safe.unsqueeze(-1)).squeeze(-1)\n    return (chosen - scores.logsumexp(dim=-1)).masked_fill(~valid, 0.0)\n\ndef loss(logits, targets):\n    count = (targets != -100).sum().clamp_min(1)\n    return -log_probabilities(logits, targets).sum() / count"
          ]
        ],
        "lab": "soft",
        "task": null
      },
      {
        "n": 4,
        "title": "Build a derivative graph",
        "goal": "Teach a scalar to remember how it was calculated. Start with x times x plus x.",
        "explain": "A derivative measures how a small input change affects an output. For a sum, each input contributes at rate one. For a product, the change with respect to one input is scaled by the other input. Represent every operation as a new value holding links to its parents and these local derivatives.",
        "job": "Implement addition, multiplication, exp and log in Value. Test the derivative of a product by perturbing x by plus and minus 0.00001 and dividing the output difference by 0.00002. A repeated input must create two edges even though it is one object.",
        "q": "For f(x) = x² + x at x = 3, what derivative should the finite difference approach?",
        "a": "7",
        "answer": "The two product edges contribute 3 each. The direct addition contributes 1. Replacing a gradient instead of adding would lose paths.",
        "blocks": [
          [
            "foundations.py",
            "class Value:\n    def __init__(self, x, edges=()):\n        self.x = float(x)\n        self.grad = 0.\n        self.edges = edges  # (parent node, local derivative)\n\n    def __add__(self, other):\n        return Value(self.x+other.x, ((self, 1.), (other, 1.)))\n\n    def __mul__(self, other):\n        return Value(self.x*other.x, ((self, other.x), (other, self.x)))\n\n    def exp(self):\n        result = math.exp(self.x)\n        return Value(result, ((self, result),))\n\n    def log(self):\n        return Value(math.log(self.x), ((self, 1/self.x),))"
          ]
        ],
        "lab": "grad",
        "task": null
      },
      {
        "n": 5,
        "title": "Send credit backward",
        "goal": "Build backward() and get the same derivative without perturbing any inputs.",
        "explain": "The chain rule multiplies local rates along a path. When paths meet, add their contributions. Process a node only after all its downstream consumers have contributed. A depth-first walk that appends parents before children gives a list you can traverse in reverse.",
        "job": "Start the output gradient at one. Traverse the reversed list, adding each node’s gradient times the local derivative to the parent. Try z = x*x and y = z+z at x = 3. Run backward twice to catch stale gradients.",
        "q": "What is dy/dx for that shared intermediate?",
        "a": "12",
        "answer": "The gradient arriving at z is two. Each of its two inputs contributes 2 × 3. The implementation clears old gradients before starting.",
        "blocks": [
          [
            "foundations.py",
            "def backward(self):\n    order, seen = [], set()\n    def visit(node):\n        if node in seen:\n            return\n        seen.add(node)\n        for parent, _ in node.edges:\n            visit(parent)\n        node.grad = 0.\n        order.append(node)\n    visit(self)\n    self.grad = 1.\n    for node in reversed(order):\n        for parent, local in node.edges:\n            parent.grad += node.grad * local"
          ]
        ],
        "lab": "grad",
        "task": null
      }
    ]
  },
  {
    "title": "Build the dataset",
    "intro": "Train a tiny baseline, prepare documents and learn a tokenizer.",
    "items": [
      {
        "n": 6,
        "title": "Learn the counts",
        "goal": "Recreate your first predictor by changing weights using only your own derivatives.",
        "explain": "Give each input character a row of trainable scores. A correct pair contributes log(sum(exp(row))) minus the score of its target. A gradient tells you which way increases loss, so subtract a small multiple of it. The calculation graph is rebuilt every step.",
        "job": "Run python foundations.py. Compare the learned row for a with the empirical row. Try 1, 10 and 60 steps. The small example uses direct exponentials and short strings only. For larger models use a stable log-sum-exp and tensor operations.",
        "q": "A weight is 2, its gradient is −3 and the learning rate is 0.1. What is its new value?",
        "a": "2.3",
        "answer": "Subtracting a negative gradient raises the weight. PyTorch takes over differentiation after this exercise, using the same chain rule for tensors.",
        "blocks": [
          [
            "foundations.py",
            "def learn(text, steps=60):\n    # Train one logit for every ordered pair of characters.\n    chars = sorted(set(text))\n    ix = {c:i for i,c in enumerate(chars)}\n    W = [[Value(0) for _ in chars] for _ in chars]\n    for step in range(steps):\n        total = Value(0)\n        for a, b in zip(text, text[1:]):\n            row = W[ix[a]]\n            log_z = sum((v.exp() for v in row), Value(0)).log()\n            total = total + log_z + Value(-1)*row[ix[b]]\n        total.backward()\n        for row in W:\n            for weight in row:\n                weight.x -= 0.15 * weight.grad\n    return {c:dict(zip(chars, softmax([v.x for v in W[ix[c]]]))) for c in chars}"
          ]
        ],
        "lab": "counts",
        "task": null
      },
      {
        "n": 7,
        "title": "Protect the exam",
        "goal": "Turn raw text into independent training and validation documents.",
        "explain": "Training adjusts weights. Validation measures predictions on material kept out of training. Duplicated text can make a weak model look strong. The bundled generator makes 1,152 fictional animal stories. It intentionally reuses vocabulary and patterns, so this tests recombination in a tiny domain.",
        "job": "Normalize whitespace, remove blank and identical documents, then shuffle with a fixed seed and split before fitting the tokenizer. For real data, keep related sources together, remove near duplicates and hold back an untouched final test split. Record provenance, permission to use the text and filtering decisions.",
        "q": "With 100 unique documents and a 90% training split, how many belong to validation?",
        "a": "10",
        "answer": "Deduplication comes first. A random window split of the same documents can put nearly identical passages in both sets.",
        "blocks": [
          [
            "data.py",
            "def documents(path=None):\n    raw = Path(path).read_text(encoding=\"utf8\").splitlines() if path else stories()\n    docs = sorted({\" \".join(x.split()) for x in raw if x.strip()})\n    if len(docs) < 20:\n        raise ValueError(\"Supply at least 20 unique nonblank documents.\")\n    random.Random(17).shuffle(docs)\n    cut = int(0.9 * len(docs))\n    return docs[:cut], docs[cut:]"
          ]
        ],
        "lab": "data",
        "task": null
      },
      {
        "n": 8,
        "title": "Keep every character",
        "goal": "Design a vocabulary that can encode a new name or emoji without an unknown token.",
        "explain": "UTF-8 represents text as bytes with values from 0 through 255. Reserve five additional IDs for padding, start, end, user and assistant. Text goes through the byte encoder, while trusted formatting code inserts role IDs explicitly. A user typing a role name should produce ordinary text bytes.",
        "job": "Start with Codec() and check decode(encode(text)) on a name with an accent, an emoji and a blank line. Decode the concatenated byte string once. A single token can contain only part of a character.",
        "q": "After 256 byte IDs and 5 reserved IDs, which ID comes next if numbering begins at zero?",
        "a": "261",
        "answer": "The special IDs occupy 256 through 260. The first learned merge gets 261.",
        "blocks": [
          [
            "data.py",
            "def encode(self, text):\n    return [i for part in pieces(text) for i in self.encode_piece(part)]\n\ndef encode_piece(self, text):\n    ids = list(text.encode(\"utf8\"))\n    for i, pair in enumerate(self.merges, FIRST):\n        ids = replace_pair(ids, pair, i)\n    return ids\n\ndef decode(self, ids):\n    raw = b\"\".join(self.table[i] for i in ids if i in self.table)\n    return raw.decode(\"utf8\", errors=\"replace\")"
          ]
        ],
        "lab": "token",
        "task": null
      },
      {
        "n": 9,
        "title": "Teach the vocabulary",
        "goal": "Compress repeated byte pairs without changing the original text.",
        "explain": "Byte-pair encoding repeatedly joins a frequent adjacent pair into one new token. Use a deterministic tie-break and merge matches from left to right without overlap. The order of learned rules matters. Encoding new text replays the saved rules and never refits them.",
        "job": "Implement replace_pair first. Fit at most 96 merges on the training split. This tokenizer separates words, spaces and punctuation before merging. Earlier experiments allowed cross-word merges and the model often stumbled on incomplete prompts. Compare the tokenization of a prefix and a finished sentence.",
        "q": "Replace adjacent (a,a) pairs once in aaaaa. How many symbols remain?",
        "a": "3",
        "answer": "The result is two new symbols and a leftover a. Four adjacent pairs were counted but only two non-overlapping replacements fit.",
        "blocks": [
          [
            "data.py",
            "def replace_pair(ids, pair, new_id):\n    result, i = [], 0\n    while i < len(ids):\n        if i+1 < len(ids) and (ids[i], ids[i+1]) == pair:\n            result.append(new_id)\n            i += 2\n        else:\n            result.append(ids[i])\n            i += 1\n    return result\n\ndef pieces(text):\n    # Boundaries keep the last word stable when more text arrives.\n    return re.findall(r\"\\s+|\\w+|[^\\w\\s]\", text)\n\nclass Codec:\n    def __init__(self, merges=()):\n        self.merges = list(map(tuple, merges))\n        self.table = {i: bytes([i]) for i in range(256)}\n        for i, (a, b) in enumerate(self.merges, FIRST):\n            self.table[i] = self.table[a] + self.table[b]\n        self.size = FIRST + len(self.merges)\n\n@classmethod\ndef fit(cls, docs, limit=96):\n    rows = [list(s.encode(\"utf8\")) for d in docs for s in pieces(d)]\n    rules = []\n    for step in range(limit):\n        counts = Counter(pair for row in rows for pair in zip(row, row[1:]))\n        if not counts:\n            break\n        pair = min(counts, key=lambda p: (-counts[p], p))\n        if counts[pair] < 2:\n            break\n        rows = [replace_pair(row, pair, FIRST+step) for row in rows]\n        rules.append(pair)\n    return cls(rules)"
          ]
        ],
        "lab": "token",
        "task": 3
      },
      {
        "n": 10,
        "title": "Create tomorrow’s labels",
        "goal": "Turn a single stream into thousands of supervised next-token questions.",
        "explain": "Insert a start and end token around every document, then sample windows. A length T input requires T + 1 consecutive IDs because every target is the token one place to the right. The model predicts all positions in parallel during training. The causal mask will keep future answers hidden.",
        "job": "Take [8,4,2,7,1]. Produce inputs [8,4,2,7] and targets [4,2,7,1]. Extend to a batch with a seeded generator. Verify that x[:,1:] equals y[:,:-1]. Our simple packing permits attention across document boundaries. Add a document mask if strict separation is needed.",
        "q": "A batch has 16 rows and 48 positions. How many next-token labels are scored?",
        "a": "768",
        "answer": "Each of the 16 rows contributes 48 targets. Overlapping samples mean these need not be distinct corpus tokens.",
        "blocks": [
          [
            "data.py",
            "def stream(codec, docs):\n    import torch\n    ids = []\n    for text in docs:\n        ids.extend([BOS, *codec.encode(text), EOS])\n    return torch.tensor(ids, dtype=torch.long)\n\ndef batch(ids, batch_size, context, rng, device=\"cpu\"):\n    import torch\n    if len(ids) <= context:\n        raise ValueError(\"Corpus too short. Add more documents or reduce context.\")\n    starts = torch.randint(len(ids)-context, (batch_size, 1), generator=rng)\n    chunk = ids[starts + torch.arange(context + 1)]\n    return chunk[:, :-1].to(device), chunk[:, 1:].to(device)"
          ]
        ],
        "lab": "data",
        "task": 4
      }
    ]
  },
  {
    "title": "Represent context",
    "intro": "Design vectors and let each token ask questions about other tokens.",
    "items": [
      {
        "n": 11,
        "title": "Plan the shapes",
        "goal": "Sketch every dimension before implementing attention.",
        "explain": "A tensor is a multidimensional array. Use B for parallel sequences, T for positions, C for vector width, V for vocabulary size and H for attention heads. Each head owns D = C/H channels. PyTorch matrix multiplication acts on the final two axes, broadcasting earlier compatible axes.",
        "job": "Trace one batch from [16,48] integer IDs to [16,48,64] features and finally [16,48,357] output scores. In a dot product, multiply matching coordinates and sum. For example [1,2] dotted with [3,4] is 11. Check that C divides evenly into heads and D is even for rotations.",
        "q": "With C = 64 and H = 4, what is D?",
        "a": "16",
        "answer": "Each token supplies 16 numbers to each of four heads. Joining the heads recovers 64 channels.",
        "blocks": [
          [
            "model.py",
            "@dataclass\nclass Config:\n    vocab: int\n    context: int = 48\n    width: int = 64\n    heads: int = 4\n    layers: int = 2\n    hidden: int = 160\n\n    def __post_init__(self):\n        assert self.width % self.heads == 0\n        assert (self.width // self.heads) % 2 == 0"
          ]
        ],
        "lab": "budget",
        "task": null
      },
      {
        "n": 12,
        "title": "Give tokens coordinates",
        "goal": "Replace each ID with a vector the model can learn.",
        "explain": "Token IDs are labels. Token 40 is not twice the meaning of token 20. A learned table E has one row per token. Looking up a row is equivalent to multiplying a one-hot vector by E without building that sparse vector. Identical tokens share the same initial representation.",
        "job": "Create a [357,64] embedding with small random weights. Look up repeated IDs and verify equal rows. Register layers in ModuleList so the optimizer sees them. At the end we reuse E transposed for output scores. This is called weight tying.",
        "q": "How many parameters are in that shared embedding table?",
        "a": "22848",
        "answer": "357 × 64 = 22,848. Using that same tensor for output adds no second table.",
        "blocks": [
          [
            "model.py",
            "class Model(nn.Module):\n    def __init__(self, cfg):\n        super().__init__()\n        self.cfg = cfg\n        self.embedding = nn.Embedding(cfg.vocab, cfg.width)\n        self.blocks = nn.ModuleList(Block(cfg) for _ in range(cfg.layers))\n        self.norm = RMSNorm(cfg.width)\n        for p in self.parameters():\n            if p.ndim >= 2:\n                nn.init.normal_(p, std=0.02)"
          ]
        ],
        "lab": "token",
        "task": null
      },
      {
        "n": 13,
        "title": "Keep signals in range",
        "goal": "Normalize a vector while preserving the relative size of its coordinates.",
        "explain": "Root mean square normalization divides each token vector by the square root of its mean squared coordinate plus a small epsilon. A learned gain can rescale each channel. Unlike LayerNorm, RMSNorm does not subtract a mean. Statistics are local to a token, so future positions cannot affect it.",
        "job": "Compute the RMS of [3,4] by hand. Divide both values by that RMS. Check the output RMS is near one with gains initialized to one. Test all-zero input and keep the reduction in float32 for low precision training.",
        "q": "What is the mean square of [3,4] before the square root?",
        "a": "12.5",
        "answer": "The mean of 9 and 16 is 12.5. The epsilon guards division by zero.",
        "blocks": [
          [
            "model.py",
            "class RMSNorm(nn.Module):\n    def __init__(self, width):\n        super().__init__()\n        self.gain = nn.Parameter(torch.ones(width))\n\n    def forward(self, x):\n        scale = torch.rsqrt(x.float().square().mean(-1, keepdim=True) + 1e-5)\n        return (x * scale.to(x.dtype)) * self.gain"
          ]
        ],
        "lab": "grad",
        "task": 5
      },
      {
        "n": 14,
        "title": "Ask, match and retrieve",
        "goal": "Create three different views of each token for attention.",
        "explain": "A query describes what this position needs. A key describes what a position can be matched on. A value carries the information that can be retrieved. Three learned linear projections form Q, K and V. A linear layer multiplies an input vector by a learned matrix.",
        "job": "Project C channels into 3C channels at once. Split and permute [B,T,3,H,D] to three arrays [B,H,T,D]. For one query [1,0], compare keys [1,2] and [0,4]. The first one wins despite the larger second key. Values have not entered the scores yet.",
        "q": "How many output coordinates does the fused projection produce per token when C = 64?",
        "a": "192",
        "answer": "It emits 64 query, 64 key and 64 value coordinates. The projection weights are independent even when stored in one matrix.",
        "blocks": [
          [
            "model.py",
            "class Attention(nn.Module):\n    def __init__(self, cfg):\n        super().__init__()\n        self.heads = cfg.heads\n        self.qkv = nn.Linear(cfg.width, 3*cfg.width, bias=False)\n        self.out = nn.Linear(cfg.width, cfg.width, bias=False)\n\n    def project(self, x):\n        b, t, c = x.shape\n        qkv = self.qkv(x).view(b, t, 3, self.heads, c//self.heads)\n        return qkv.permute(2, 0, 3, 1, 4).unbind(0)"
          ]
        ],
        "lab": "attention",
        "task": null
      },
      {
        "n": 15,
        "title": "Give order to the sequence",
        "goal": "Make the match between two tokens depend on their relative distance.",
        "explain": "A dot product alone cannot tell you whether a token appeared one or ten steps ago. Rotary position embeddings rotate each pair of query and key coordinates by a position-dependent angle. Frequencies differ across pairs. The dot product of two rotated vectors depends on their angular difference, encoding relative position.",
        "job": "Implement the two-coordinate rotation [a cos θ − b sin θ, a sin θ + b cos θ]. Compare vector lengths before and after rotation. Rotate Q and K, leaving V unchanged. When generating with a cache, start new positions at the cached length.",
        "q": "A vector [3,4] is rotated by 90 degrees. What is its length afterward?",
        "a": "5",
        "answer": "It becomes [−4,3]. Rotation preserves the length and changes the direction.",
        "blocks": [
          [
            "model.py",
            "def rotate(x, offset):\n    # x has shape [batch, head, time, channel].\n    t, d = x.shape[-2:]\n    positions = torch.arange(offset, offset+t, device=x.device)\n    freq = 10000.0 ** (-torch.arange(0, d, 2, device=x.device).float()/d)\n    angle = positions[:, None] * freq[None, :]\n    c, s = angle.cos().to(x.dtype), angle.sin().to(x.dtype)\n    a, b = x[..., 0::2], x[..., 1::2]\n    return torch.stack((a*c-b*s, a*s+b*c), dim=-1).flatten(-2)"
          ]
        ],
        "lab": "attention",
        "task": 6
      }
    ]
  },
  {
    "title": "Assemble the decoder",
    "intro": "Combine causal attention, nonlinear features and residual connections.",
    "items": [
      {
        "n": 16,
        "title": "Stop future leakage",
        "goal": "Let a token look at its past and itself but never at the answer ahead.",
        "explain": "For every head compute Q times the transpose of K. Each row scores one query against all keys. Divide by the square root of D to keep the score scale manageable. Set future scores to negative infinity before applying softmax across keys. Weight the value vectors by those probabilities.",
        "job": "Build the T by T allowed triangle. Position zero can use only key zero. Position two can use keys zero through two. Toggle the mask in the experiment and watch probability leak into the future. A zero logit is not a mask, because exp(0) equals one.",
        "q": "In a four-token sequence how many query-key pairs are allowed in total?",
        "a": "10",
        "answer": "Each row adds one allowed key, so 1 + 2 + 3 + 4 = 10. The mask must be applied before normalization.",
        "blocks": [
          [
            "model.py",
            "def attend(self, q, k, v, offset):\n    scores = (q @ k.transpose(-2, -1)) / math.sqrt(q.size(-1))\n    rows = torch.arange(q.size(-2), device=q.device) + offset\n    cols = torch.arange(k.size(-2), device=q.device)\n    scores = scores.masked_fill(cols[None, :] > rows[:, None], -torch.inf)\n    weights = scores.float().softmax(dim=-1).to(v.dtype)\n    return weights @ v"
          ]
        ],
        "lab": "attention",
        "task": 7
      },
      {
        "n": 17,
        "title": "Combine several views",
        "goal": "Let multiple attention heads read different parts of the past at the same time.",
        "explain": "Each head gets its own Q, K and V channels. Heads can learn different patterns without being assigned specific jobs. Their output is [B,H,T,D]. The model needs [B,T,C] again. Simply flattening the last two axes would mix time and channel positions.",
        "job": "Transpose time and head axes, reshape the last two axes into C, then apply an output matrix. Check with numbered toy values so a wrong transpose cannot hide behind matching shapes. With no cache the offset is zero.",
        "q": "If each of 4 heads returns 16 values, how many features enter the output matrix per token?",
        "a": "64",
        "answer": "The concatenation is width H × D. The output matrix mixes channels across heads.",
        "blocks": [
          [
            "model.py",
            "def forward(self, x, past=None):\n    q, k, v = self.project(x)\n    offset = 0 if past is None else past[0].size(-2)\n    q, k = rotate(q, offset), rotate(k, offset)\n    if past is not None:\n        k = torch.cat([past[0], k], dim=-2)\n        v = torch.cat([past[1], v], dim=-2)\n    z = self.attend(q, k, v, offset)\n    return self.out(z.transpose(1, 2).reshape_as(x)), (k, v)"
          ]
        ],
        "lab": "attention",
        "task": null
      },
      {
        "n": 18,
        "title": "Build a feature gate",
        "goal": "Let each position transform the information it collected.",
        "explain": "Attention mixes tokens. The feed-forward network acts on each position independently, with weights shared over all positions. SwiGLU expands to two vectors. One passes through SiLU, defined as x times sigmoid(x). Multiply by the other vector, then project back to C.",
        "job": "Trace the shapes 64 to 320 to two vectors of 160 to a product of 160 to 64. Set the gate to zero and check that the product disappears. Without a nonlinear step, stacked linear maps could collapse to a single matrix.",
        "q": "How many weights do the three bias-free 64-by-160 projections contain together?",
        "a": "30720",
        "answer": "The two expanding matrices and one contracting matrix each contain 10,240 weights.",
        "blocks": [
          [
            "model.py",
            "class FeedForward(nn.Module):\n    def __init__(self, cfg):\n        super().__init__()\n        self.up = nn.Linear(cfg.width, 2*cfg.hidden, bias=False)\n        self.down = nn.Linear(cfg.hidden, cfg.width, bias=False)\n\n    def forward(self, x):\n        gate, value = self.up(x).chunk(2, dim=-1)\n        return self.down((gate * gate.sigmoid()) * value)"
          ]
        ],
        "lab": "budget",
        "task": null
      },
      {
        "n": 19,
        "title": "Stack the blocks",
        "goal": "Add two different updates without throwing away the original token representation.",
        "explain": "A residual connection adds a computed change to the current vector. A direct path remains available to gradients. In our pre-normalized design, normalize before each branch, run attention, add its output, normalize the updated state, then run and add the feed-forward branch.",
        "job": "Write one block. Set both branch outputs to zero and check the block returns its input. Stack two separately initialized blocks. The second sees representations that already contain context from the first.",
        "q": "With two blocks and two residual additions per block, how many residual additions are performed?",
        "a": "4",
        "answer": "Each block updates the stream twice. Sharing a block object accidentally would make both layers use the same weights.",
        "blocks": [
          [
            "model.py",
            "class Block(nn.Module):\n    def __init__(self, cfg):\n        super().__init__()\n        self.n1 = RMSNorm(cfg.width)\n        self.attn = Attention(cfg)\n        self.n2 = RMSNorm(cfg.width)\n        self.ff = FeedForward(cfg)\n\n    def forward(self, x, past=None):\n        mixed, kv = self.attn(self.n1(x), past)\n        x = x + mixed\n        x = x + self.ff(self.n2(x))\n        return x, kv"
          ]
        ],
        "lab": "budget",
        "task": null
      },
      {
        "n": 20,
        "title": "Prove the decoder works",
        "goal": "Turn the final vectors into scores and try to break the causal guarantee.",
        "explain": "Normalize the last hidden state. Multiply by the transposed embedding table. The last axis now has one score for every possible token. The model should return raw logits because both training and generation need them. A correct shape alone cannot prove the network is causal.",
        "job": "Change every input after position four while leaving positions zero through four alone. Compare the logits at the first five positions. Then compare a full forward pass with two consecutive chunks using the cache. Run python check.py to exercise both tests.",
        "q": "With B = 1, T = 8 and V = 357, how many raw scores are returned?",
        "a": "2856",
        "answer": "8 × 357 = 2,856. A future-token leak can make training loss look excellent while ruining generation.",
        "blocks": [
          [
            "model.py",
            "def forward(self, ids, past=None):\n    offset = 0 if past is None else past[0][0].size(-2)\n    if offset + ids.size(1) > self.cfg.context:\n        raise ValueError(\"Context full. Start a new sequence.\")\n    x = self.embedding(ids)\n    next_cache = []\n    for i, block in enumerate(self.blocks):\n        x, kv = block(x, None if past is None else past[i])\n        next_cache.append(kv)\n    logits = self.norm(x) @ self.embedding.weight.T\n    return logits, next_cache"
          ],
          [
            "check.py",
            "altered = x.clone()\naltered[:,5:] = (altered[:,5:]+1) % c.size\ntorch.testing.assert_close(out[:,:5], model(altered)[0][:,:5])\nleft, kv = model(x[:,:4])\nright, _ = model(x[:,4:], kv)\ntorch.testing.assert_close(torch.cat([left,right],dim=1), out, atol=2e-6, rtol=2e-5)\nok(\"no future leakage and cache equivalence\")"
          ]
        ],
        "lab": "attention",
        "task": null
      }
    ]
  },
  {
    "title": "Train from zero",
    "intro": "Write the objective and optimizer, then debug a complete run.",
    "items": [
      {
        "n": 21,
        "title": "Measure every prediction",
        "goal": "Get one loss value from thousands of logits without taking a logarithm of zero.",
        "explain": "The correct answer is an integer token ID. For each position subtract its score from logsumexp of the whole row. This is cross-entropy with one correct class. Logsumexp performs the calculation stably, avoiding tiny probabilities. Its gradient is the predicted distribution minus a one-hot target.",
        "job": "Select the correct entry with gather. Positions marked −100 are ignored, so substitute a safe index before gathering, then zero those losses and exclude them from the denominator. Compare with PyTorch cross_entropy on random examples. The reference model implements its own loss.",
        "q": "With 4 equally likely tokens, what is the loss in nats to three decimal places?",
        "a": "1.386",
        "answer": "The cost is ln(4). Our actual 357-token uniform baseline costs about 5.88 nats.",
        "blocks": [
          [
            "model.py",
            "def log_probabilities(logits, targets):\n    valid = targets != -100\n    safe = targets.masked_fill(~valid, 0)\n    scores = logits.float()\n    chosen = scores.gather(-1, safe.unsqueeze(-1)).squeeze(-1)\n    return (chosen - scores.logsumexp(dim=-1)).masked_fill(~valid, 0.0)\n\ndef loss(logits, targets):\n    count = (targets != -100).sum().clamp_min(1)\n    return -log_probabilities(logits, targets).sum() / count"
          ]
        ],
        "lab": "soft",
        "task": 8
      },
      {
        "n": 22,
        "title": "Write the optimizer",
        "goal": "Turn raw gradients into weight updates without calling a packaged optimizer.",
        "explain": "AdamW remembers a moving average of gradients and a moving average of squared gradients. Starting those at zero biases early estimates. Divide by one minus the decay factor raised to the current step to correct that bias. The update uses the corrected mean divided by the root of the corrected second moment plus epsilon.",
        "job": "Use 0.9 and 0.999 as the decay factors. Test a first gradient of 2. The first raw mean is 0.2 and the corrected mean is 2. Apply weight decay separately to matrices. Disable gradient tracking for the update itself. Reset gradients before each training step.",
        "q": "After bias correction, what is the first second-moment estimate for gradient 2?",
        "a": "4",
        "answer": "The moving average is 0.004, divided by 0.001. AdamW rescales the step rather than erasing its direction.",
        "blocks": [
          [
            "train.py",
            "class AdamW:\n    def __init__(self, model):\n        self.params = list(model.parameters())\n        self.m = [torch.zeros_like(p) for p in self.params]\n        self.v = [torch.zeros_like(p) for p in self.params]\n        self.step = 0\n\n    @torch.no_grad()\n    def update(self, lr, decay=0.01):\n        self.step += 1\n        for p, m, v in zip(self.params, self.m, self.v):\n            if p.grad is None:\n                continue\n            g = p.grad\n            m.mul_(0.9).add_(g, alpha=0.1)\n            v.mul_(0.999).addcmul_(g, g, value=0.001)\n            mean = m / (1-0.9**self.step)\n            square = v / (1-0.999**self.step)\n            if p.ndim >= 2:\n                p.mul_(1-lr*decay)\n            p.addcdiv_(mean, square.sqrt()+1e-8, value=-lr)"
          ]
        ],
        "lab": "grad",
        "task": null
      },
      {
        "n": 23,
        "title": "Control the step size",
        "goal": "Make the earliest updates cautious and gradually reduce the learning rate near the end.",
        "explain": "The learning rate determines how far to change the weights. Warmup increases it gradually while the optimizer’s estimates settle. Cosine decay smoothly reduces the rate to a chosen floor. Gradient clipping acts on a different quantity, bounding the combined gradient norm before the optimizer sees it.",
        "job": "Plot the schedule for 600 steps, 30 warmup steps and peak 0.003. Compare steps 1, 30 and 600. Introduce one nonfinite gradient during a test and confirm clipping raises an error rather than silently saving a broken model.",
        "q": "The floor is 10% of 0.003. What is the last learning rate?",
        "a": "0.0003",
        "answer": "At the last step the cosine is −1. Only the 10% floor remains.",
        "blocks": [
          [
            "train.py",
            "def schedule(step, total, peak):\n    warm = max(1, min(30, total//10))\n    if step <= warm:\n        return peak * step / warm\n    fraction = (step-warm) / (total-warm)\n    return peak * (0.1 + 0.9 * (1+math.cos(math.pi*fraction))/2)"
          ]
        ],
        "lab": "rate",
        "task": 9
      },
      {
        "n": 24,
        "title": "Make one batch fit",
        "goal": "Before a long run, demand that the network memorize one tiny batch.",
        "explain": "When the same small batch appears repeatedly, a capable model should drive its loss far down. If it cannot, debug target alignment, trainable parameter registration, scaling and the update. Passing this test does not show generalization. It only confirms the components can work together.",
        "job": "Run python check.py. Follow the 40 updates in its last test. Compare loss before and after. Deliberately skip the update in a copy to see the test fail. Restore the original and check every parameter receives a finite gradient.",
        "q": "Starting at loss 6, what threshold must the final loss fall below to cut it by more than half?",
        "a": "3",
        "answer": "The default check requires a strict reduction below half. A zero learning rate fails even with correct gradients.",
        "blocks": [
          [
            "check.py",
            "opt = AdamW(model)\nbefore = loss(out,y).item()\nfor step in range(40):\n    model.zero_grad(set_to_none=True)\n    cost = loss(model(x)[0],y)\n    cost.backward()\n    assert all(torch.isfinite(p.grad).all() for p in model.parameters())\n    opt.update(.003)\nassert cost.item() < before * .5\nok(f\"single batch loss {before:.3f} to {cost.item():.3f}\")"
          ]
        ],
        "lab": "grad",
        "task": null
      },
      {
        "n": 25,
        "title": "Run pretraining",
        "goal": "Make a checkpoint from random weights, with no model downloads.",
        "explain": "Each training step samples sequences, runs a forward pass, scores every next token, backpropagates the average loss, clips the gradient and updates weights. To increase the effective batch without more activation memory, accumulate several microbatches. Divide each equally sized microbatch loss by the number of accumulation steps.",
        "job": "Run python train.py --steps 30 --out smoke.pt. Then run python train.py for the 600-step recipe. The CPU default uses 16 rows of 48 tokens. The training stream contains 27,952 tokens and is sampled repeatedly. More processed tokens do not mean more distinct documents.",
        "q": "How many token predictions does the default 600-step run train on?",
        "a": "460800",
        "answer": "600 × 16 × 48 = 460,800. The model repeatedly sees the same narrow distribution. Try a genuinely new validation corpus before claiming wider ability.",
        "blocks": [
          [
            "train.py",
            "def pretrain(args):\n    train, valid = documents(args.data)\n    meta = dict(data=hashlib.sha256(json.dumps([train, valid]).encode()).hexdigest(),\n                steps=args.steps, batch=args.batch, peak=args.lr, accum=args.accum)\n    rng = torch.Generator().manual_seed(42)\n    if args.resume:\n        net, codec, state = restore(args.resume, args.device)\n        if state[\"meta\"] != meta:\n            raise ValueError(\"Use identical data, steps, batch, accum and lr to resume.\")\n        opt = AdamW(net)\n        opt.step = state[\"step\"]\n        opt.m = [m.to(args.device) for m in state[\"m\"]]\n        opt.v = [v.to(args.device) for v in state[\"v\"]]\n        rng.set_state(state[\"generator\"])\n        history = state[\"history\"]\n    else:\n        codec = Codec.fit(train[:5000], args.merges)\n        cfg = Config(codec.size, args.context, args.width, args.heads,\n                     args.layers, args.hidden)\n        net = Model(cfg).to(args.device)\n        opt = AdamW(net)\n        history = []\n    train, valid = stream(codec, train), stream(codec, valid)\n    print(\"parameters\", sum(p.numel() for p in net.parameters()),\n          \"train tokens\", len(train), \"valid tokens\", len(valid), flush=True)\n    if not history:\n        history.append([0, evaluate(net, valid, args.device)])\n        print(\"initial validation\", history[0][1], flush=True)\n    train_loop(net, codec, opt, train, valid, rng, meta, history, args)\n\ndef train_loop(net, codec, opt, train, valid, rng, meta, history, args):\n    net.train()\n    for step in range(opt.step+1, args.steps+1):\n        net.zero_grad(set_to_none=True)\n        for _ in range(args.accum):\n            x, y = batch(train, args.batch, net.cfg.context, rng, args.device)\n            logits, _ = net(x)\n            objective = loss(logits, y) / args.accum\n            objective.backward()\n        torch.nn.utils.clip_grad_norm_(net.parameters(), 1.0, error_if_nonfinite=True)\n        opt.update(schedule(step, args.steps, args.lr))\n        if step % args.every == 0 or step == args.steps or step == args.stop:\n            score = evaluate(net, valid, args.device)\n            history.append([step, score])\n            print(f\"{step:5d} valid {score:.4f} perplexity {math.exp(score):.3f}\", flush=True)\n            save(args.out or \"base.pt\", net, codec, opt, rng, meta, history)\n        if step == args.stop:\n            break"
          ]
        ],
        "lab": "curve",
        "task": null
      }
    ]
  },
  {
    "title": "Evaluate and generate",
    "intro": "Read validation curves, restart training and decode one token at a time.",
    "items": [
      {
        "n": 26,
        "title": "Read the curve",
        "goal": "Use held-out text to decide when more training stops helping.",
        "explain": "Turn off training behavior and gradient recording for evaluation. Sum the log loss of every target in non-overlapping evaluation chunks and divide by the number of targets. Weight the shorter last chunk by its token count. Resetting context at chunk boundaries is part of this evaluation protocol.",
        "job": "Inspect the recorded validation curve. Compare improvement during the first 100 steps with the last 100. Track training and validation loss separately in your own run. If training improves while validation worsens, investigate memorization and data mismatch. Keep final test data out of checkpoint selection.",
        "q": "Two chunks have 10 tokens at loss 1 and 30 at loss 3. What is the token-weighted mean?",
        "a": "2.5",
        "answer": "Divide 10 + 90 by 40, not by two. Exponentiate only after averaging to get perplexity.",
        "blocks": [
          [
            "train.py",
            "@torch.no_grad()\ndef evaluate(net, data, device):\n    net.eval()\n    total, count = 0.0, 0\n    for i in range(0, len(data)-1, net.cfg.context):\n        row = data[i:i+net.cfg.context+1].to(device)[None, :]\n        x, y = row[:, :-1], row[:, 1:]\n        logits, _ = net(x)\n        total += loss(logits, y).item() * y.numel()\n        count += y.numel()\n    net.train()\n    return total / count"
          ]
        ],
        "lab": "curve",
        "task": null
      },
      {
        "n": 27,
        "title": "Restart without losing history",
        "goal": "Interrupt a run, resume it, and prove the next update is the same.",
        "explain": "The trained weights are only part of the state. AdamW moments, step, learning-rate plan, exact tokenizer, data identity and random sampler position determine the next update. Save to a temporary file before replacing the checkpoint. The included CPU path has no dropout and uses a dedicated sampler generator.",
        "job": "Run python check.py --full. It compares seven continuous updates with three plus four resumed updates. To reproduce manually use python train.py --steps 100 --stop 25 followed by python train.py --steps 100 --resume base.pt. Preserve the data and optimizer settings. Additional randomness needs its own saved state.",
        "q": "A run stops after completing step 25. What step number must execute next?",
        "a": "26",
        "answer": "Repeating step 25 would shift the optimizer and learning-rate schedule. Identical results across different devices or library versions are not guaranteed.",
        "blocks": [
          [
            "train.py",
            "def save(path, net, codec, opt, rng, meta, history):\n    temp = str(path) + \".tmp\"\n    torch.save(dict(config=asdict(net.cfg), model=net.state_dict(),\n                    merges=codec.merges, step=opt.step, m=opt.m, v=opt.v,\n                    generator=rng.get_state(), meta=meta, history=history), temp)\n    os.replace(temp, path)\n\ndef restore(path, device=\"cpu\"):\n    state = torch.load(path, map_location=\"cpu\", weights_only=True)\n    model = Model(Config(**state[\"config\"]))\n    model.load_state_dict(state[\"model\"])\n    return model.to(device), Codec(state[\"merges\"]), state"
          ]
        ],
        "lab": "curve",
        "task": null
      },
      {
        "n": 28,
        "title": "Choose the next token",
        "goal": "Turn a prompt into generated text using greedy and stochastic decoding.",
        "explain": "Read only the final row of logits. Suppress non-text control IDs except end-of-sequence. Temperature divides logits before softmax. A lower positive value sharpens preferences. At zero, select the maximum directly. Top-k restricts sampling to the highest k candidates, then renormalizes.",
        "job": "Try python generate.py base.pt \"the fox lives in\" --temperature 0. Append each chosen ID and stop on EOS or the length limit. Compare two seeds at temperature 1. Avoid decoding isolated bytes as if each one were an entire character.",
        "q": "A logit gap is 3. What is its scaled gap at temperature 0.5?",
        "a": "6",
        "answer": "Only differences matter for softmax. Dividing by one half doubles the score gap.",
        "blocks": [
          [
            "generate.py",
            "def pick(scores, temperature, top_k, rng):\n    scores = scores.float().clone()\n    scores[[BOS, USER, ASSIST, PAD]] = -torch.inf\n    if temperature == 0:\n        return scores.argmax().item()\n    if temperature < 0 or top_k < 1:\n        raise ValueError(\"Use nonnegative temperature and positive top_k\")\n    values, ids = scores.topk(min(top_k, len(scores)))\n    probabilities = (values / temperature).softmax(0)\n    choice = torch.multinomial(probabilities, 1, generator=rng)\n    return ids[choice].item()\n\n@torch.no_grad()\ndef generate(net, codec, prompt, *, chat=False, temperature=0.7, top_k=10,\n             steps=32, seed=7, cached=True):\n    net.eval()\n    rng = torch.Generator().manual_seed(seed)\n    device = next(net.parameters()).device\n    content = codec.encode(prompt)\n    ids = [BOS, USER, *content, ASSIST] if chat else [BOS, *content]\n    if len(ids) >= net.cfg.context:\n        raise ValueError(\"Prompt too long for this context.\")\n    start, kv = len(ids), None\n    for _ in range(min(steps, net.cfg.context-start)):\n        suffix = ids[-1:] if kv is not None else ids\n        logits, updated = net(torch.tensor([suffix], device=device), kv)\n        token = pick(logits[0, -1].cpu(), temperature, top_k, rng)\n        if token == EOS:\n            break\n        ids.append(token)\n        kv = updated if cached else None\n    return codec.decode(ids[start:])"
          ]
        ],
        "lab": "sample",
        "task": null
      },
      {
        "n": 29,
        "title": "Remember earlier tokens",
        "goal": "Avoid recomputing all earlier queries, keys and values every time you write the next token.",
        "explain": "The causal mask means future tokens cannot change earlier hidden states. Store the rotated keys and the values from every layer during prompt processing, called prefill. During decoding, compute only the new row and read the old cache. Use the absolute offset for both rotations and masks.",
        "job": "Compare cached decoding with --uncached at temperature zero. With a seven-token prefix, the next query is at index 7. Check a two-token suffix as well. The simple code concatenates tensors. Production servers use allocated or paged buffers to reduce copying.",
        "q": "For 2 layers, 48 positions, width 64 and one sequence, how many scalar cache entries are needed for both K and V?",
        "a": "12288",
        "answer": "2 × 2 × 48 × 64 = 12,288. This uses 49,152 bytes at float32 before overhead. Queries need not persist.",
        "blocks": [
          [
            "model.py",
            "def forward(self, x, past=None):\n    q, k, v = self.project(x)\n    offset = 0 if past is None else past[0].size(-2)\n    q, k = rotate(q, offset), rotate(k, offset)\n    if past is not None:\n        k = torch.cat([past[0], k], dim=-2)\n        v = torch.cat([past[1], v], dim=-2)\n    z = self.attend(q, k, v, offset)\n    return self.out(z.transpose(1, 2).reshape_as(x)), (k, v)"
          ],
          [
            "check.py",
            "altered = x.clone()\naltered[:,5:] = (altered[:,5:]+1) % c.size\ntorch.testing.assert_close(out[:,:5], model(altered)[0][:,:5])\nleft, kv = model(x[:,:4])\nright, _ = model(x[:,4:], kv)\ntorch.testing.assert_close(torch.cat([left,right],dim=1), out, atol=2e-6, rtol=2e-5)\nok(\"no future leakage and cache equivalence\")"
          ]
        ],
        "lab": "budget",
        "task": null
      },
      {
        "n": 30,
        "title": "Ship the model",
        "goal": "Reproduce a Python prediction in another runtime, then serve from a bounded local endpoint.",
        "explain": "Inference needs the vocabulary rules, configuration and learned tensors in exactly the original order. Training-only optimizer state can be discarded. The browser reads a small JSON header followed by row-major float32 weights and evaluates the same matrix operations locally. A role mismatch or transposed matrix can make output nonsense.",
        "job": "Run python export.py base.pt base.bin. Inspect the shape and offset of the embedding. Compare next-token logits before comparing sampled text. Use python serve.py base.pt for the localhost example in the kit. Limit prompts and response lengths. Keep this single-user exercise off the public internet.",
        "q": "How many bytes do 117376 float32 parameters occupy before the header?",
        "a": "469504",
        "answer": "A float32 uses four bytes. Exported files include metadata in addition to those bytes.",
        "blocks": [
          [
            "export.py",
            "def export(path, dest):\n    net, codec, state = restore(path)\n    meta = dict(cfg=state[\"config\"], merges=codec.merges, history=state[\"history\"], tensors={})\n    buf = bytearray()\n    for name, p in net.named_parameters():\n        meta[\"tensors\"][name] = [len(buf)//4, list(p.shape)]\n        buf.extend(p.detach().numpy().astype(\"<f4\").tobytes())\n    header = json.dumps(meta).encode()\n    header += b\" \" * (-len(header) % 4)\n    Path(dest).write_bytes(struct.pack(\"<I\",len(header)) + header + buf)"
          ],
          [
            "serve.py",
            "def serve(path, chat=False):\n    net, codec, _ = restore(path)\n    class Handler(BaseHTTPRequestHandler):\n        def do_POST(self):\n            if self.path != \"/generate\":\n                return self.send_error(404)\n            try:\n                n = int(self.headers.get(\"Content-Length\", 0))\n                if not 0 < n <= 4096:\n                    raise ValueError(\"bad size\")\n                request = json.loads(self.rfile.read(n))\n                prompt = request[\"prompt\"]\n                if not isinstance(prompt, str):\n                    raise ValueError(\"prompt must be text\")\n                response = generate(net, codec, prompt, chat=chat, temperature=0)\n                data = json.dumps({\"completion\": response}).encode()\n            except (TypeError, KeyError, ValueError):\n                return self.send_error(400,\"Send a short JSON prompt\")\n            self.send_response(200)\n            self.send_header(\"Content-Type\",\"application/json\")\n            self.send_header(\"Content-Length\",str(len(data)))\n            self.end_headers()\n            self.wfile.write(data)\n    HTTPServer((\"127.0.0.1\", 8765), Handler).serve_forever()"
          ]
        ],
        "lab": "sample",
        "task": null
      }
    ]
  },
  {
    "title": "Teach it to answer",
    "intro": "Format instructions, tune on responses and check behavior off the training path.",
    "items": [
      {
        "n": 31,
        "title": "Design a chat format",
        "goal": "Make the model learn the assistant’s answer without charging it for the question.",
        "explain": "A pretrained decoder continues text. A conversation needs a consistent convention for whose turn comes next. Insert BOS, USER, question tokens and ASSIST, followed by answer tokens and EOS. Shift the targets and ignore all entries before the first answer prediction. Do not hide the question from attention.",
        "job": "Write chat_row and verify the position of the ASSIST marker predicts the first answer token. Pad short rows to a common length. Right padding cannot influence earlier positions through a causal mask. Exclude padding from the objective with −100.",
        "q": "If a response contains three text tokens, how many targets count including EOS?",
        "a": "4",
        "answer": "Three content predictions and the stop token count. Masking EOS can teach a model to keep talking.",
        "blocks": [
          [
            "data.py",
            "def chat_row(codec, question, answer):\n    prompt = [BOS, USER, *codec.encode(question), ASSIST]\n    ids = prompt + codec.encode(answer) + [EOS]\n    targets = [-100] * (len(prompt)-1) + ids[len(prompt):]\n    return ids[:-1], targets\n\ndef chat_batch(codec, pairs, device=\"cpu\"):\n    import torch\n    rows = [chat_row(codec, q, a) for q, a in pairs]\n    width = max(len(x) for x, _ in rows)\n    def pack(col, fill):\n        return torch.tensor([r[col] + [fill]*(width-len(r[col])) for r in rows],\n                            dtype=torch.long, device=device)\n    return pack(0, PAD), pack(1, -100)"
          ]
        ],
        "lab": "data",
        "task": 10
      },
      {
        "n": 32,
        "title": "Fine-tune the assistant",
        "goal": "Adapt the same pretrained model to direct animal-home questions.",
        "explain": "Supervised fine-tuning uses curated prompt-response pairs. Reload the base weights and their exact tokenizer. Start with fresh optimizer moments and a smaller learning rate. The model is still predicting the next token, now mostly on the answer side of a conversation.",
        "job": "Run python train.py --chat base.pt, then python generate.py chat.pt \"where does the fox live?\" --chat --temperature 0. Compare a base completion with a formatted chat prompt. Also run the base weights with the same chat markers to isolate the change in weights.",
        "q": "There are 8 animals, 7 color variants including no color, and 2 question templates. How many training pairs are there?",
        "a": "112",
        "answer": "A tiny set can teach a response pattern. It cannot substitute for diverse pretraining or instruction data.",
        "blocks": [
          [
            "train.py",
            "def conversations():\n    for a, home in HOMES.items():\n        for color in [\"\"] + [c+\" \" for c in COLORS]:\n            yield f\"where does the {color}{a} live?\", f\"in a {home}.\"\n            yield f\"home of the {color}{a}?\", f\"the {a} lives in a {home}.\"\n\ndef fine_tune(args):\n    net, codec, _ = restore(args.chat, args.device)\n    opt = AdamW(net)\n    rng = torch.Generator().manual_seed(80)\n    if args.pairs:\n        pairs = [json.loads(s) for s in Path(args.pairs).read_text(encoding=\"utf8\").splitlines() if s.strip()]\n    else:\n        pairs = list(conversations())\n    draws = random.Random(19)\n    net.train()\n    for step in range(1, args.steps+1):\n        x, y = chat_batch(codec, draws.choices(pairs, k=args.batch), args.device)\n        net.zero_grad(set_to_none=True)\n        objective = loss(net(x)[0], y)\n        objective.backward()\n        torch.nn.utils.clip_grad_norm_(net.parameters(), 1., error_if_nonfinite=True)\n        opt.update(schedule(step, args.steps, args.lr))\n        if step % args.every == 0:\n            print(step, \"answer loss\", objective.item(), flush=True)\n    save(args.out or \"chat.pt\", net, codec, opt, rng, {\"stage\":\"chat\"}, [])"
          ]
        ],
        "lab": "sample",
        "task": null
      },
      {
        "n": 33,
        "title": "Try to make it fail",
        "goal": "Separate memorized formats from an ability to generalize.",
        "explain": "The model on this site answered all eight familiar questions exactly. When asked “where can I find the …?” it matched three of eight answers. It still found the homes of the fish, bird and rabbit. Your run can vary, so record the questions and results alongside your score.",
        "job": "Run python evaluate.py chat.pt. Record exact matches, whether the right home appears as a complete word, and wrong-animal claims separately. Ask about a whale, which is absent from training. Build a new test set with unseen phrasings before further tuning. Never silently add these test prompts to training.",
        "q": "How many exact matches did the bundled model get on the paraphrased set of eight?",
        "a": "3",
        "answer": "The fish, bird and rabbit each contributed one exact match. Looking at the five misses helps explain what the model learned about the phrasing.",
        "blocks": [
          [
            "evaluate.py",
            "def probe(net, codec, template):\n    correct = 0\n    for animal, home in HOMES.items():\n        prompt = template.format(animal)\n        answer = generate(net, codec, prompt, chat=True, temperature=0)\n        expected = f\"in a {home}.\"\n        correct += answer.strip() == expected\n        print(prompt, answer, \"expected\", expected)\n    return correct, len(HOMES)"
          ]
        ],
        "lab": "sample",
        "task": null
      },
      {
        "n": 34,
        "title": "Learn from preferences",
        "goal": "Give a higher score to a preferred answer than to a rejected one.",
        "explain": "Direct preference optimization compares a trainable policy with a frozen copy. For each answer, sum the log probabilities of response tokens. Compute chosen minus rejected for both models, then subtract the reference margin from the policy margin. A negative log-sigmoid loss encourages a positive difference.",
        "job": "Run python preference.py chat.pt. Each pair contrasts a correct and an incorrect home. At initialization the policy and reference are identical. Record loss and compare outputs again. These synthetic pairs demonstrate the objective, not a general alignment or safety solution.",
        "q": "At initialization, what is −ln(sigmoid(0)) to three decimals?",
        "a": "0.693",
        "answer": "The two margins cancel, sigmoid(0) = 0.5, and the cost is ln(2). Check both answer quality and generation length after training.",
        "blocks": [
          [
            "preference.py",
            "def margin(net, x, y):\n    logits, _ = net(x)\n    chosen, rejected = log_probabilities(logits, y).sum(-1).chunk(2)\n    return chosen - rejected\n\ndef preference_step(policy, frozen, codec, triples, opt, beta=0.2):\n    pairs = [(q, yes) for q, yes, no in triples] + [(q, no) for q, yes, no in triples]\n    x, y = chat_batch(codec, pairs)\n    with torch.no_grad():\n        reference = margin(frozen, x, y)\n    policy.zero_grad(set_to_none=True)\n    advantage = beta * (margin(policy, x, y) - reference)\n    cost = -torch.nn.functional.logsigmoid(advantage).mean()\n    cost.backward()\n    torch.nn.utils.clip_grad_norm_(policy.parameters(), 1.0)\n    opt.update(0.0001)\n    return cost.item()"
          ]
        ],
        "lab": "soft",
        "task": 11
      },
      {
        "n": 35,
        "title": "Replace the training world",
        "goal": "Create a second model that learns a domain you choose from original or licensed material.",
        "explain": "Choose text where you have a clear right to train. Decide how success will be measured before training. Remove sensitive information and duplicates. Preserve the source split. The starter reads one document per line and normalizes whitespace, so adapt it before using indentation-sensitive code.",
        "job": "Write at least 20 distinct lines in my.txt and run python train.py --data my.txt --out mine.pt. For a real comparison use much more text. Supply separate JSONL pairs to --chat mine.pt --pairs pairs.jsonl --out mychat.pt. Keep prompts and answers within context. Compare fresh held-out results with a simple counting baseline.",
        "q": "With a 48-token input window, 3 control IDs and a 30-token question, how many answer text tokens can the shifted SFT input hold?",
        "a": "15",
        "answer": "The final target is EOS. Its input predecessor is the last answer token. The training input contains 3 + 30 + 15 IDs. Inference should leave room to predict the stop too.",
        "blocks": [
          [
            "data.py",
            "def documents(path=None):\n    raw = Path(path).read_text(encoding=\"utf8\").splitlines() if path else stories()\n    docs = sorted({\" \".join(x.split()) for x in raw if x.strip()})\n    if len(docs) < 20:\n        raise ValueError(\"Supply at least 20 unique nonblank documents.\")\n    random.Random(17).shuffle(docs)\n    cut = int(0.9 * len(docs))\n    return docs[:cut], docs[cut:]\n\ndef chat_row(codec, question, answer):\n    prompt = [BOS, USER, *codec.encode(question), ASSIST]\n    ids = prompt + codec.encode(answer) + [EOS]\n    targets = [-100] * (len(prompt)-1) + ids[len(prompt):]\n    return ids[:-1], targets\n\ndef chat_batch(codec, pairs, device=\"cpu\"):\n    import torch\n    rows = [chat_row(codec, q, a) for q, a in pairs]\n    width = max(len(x) for x, _ in rows)\n    def pack(col, fill):\n        return torch.tensor([r[col] + [fill]*(width-len(r[col])) for r in rows],\n                            dtype=torch.long, device=device)\n    return pack(0, PAD), pack(1, -100)"
          ]
        ],
        "lab": "token",
        "task": null
      }
    ]
  },
  {
    "title": "Scale the system",
    "intro": "Turn the small build into a larger training plan and understand its limits.",
    "items": [
      {
        "n": 36,
        "title": "Count a billion weights",
        "goal": "Design a larger version without allocating a single tensor.",
        "explain": "For this architecture let V be vocabulary size, C width, F feed-forward width and L layer count. The tied embedding costs VC. Attention has 4C² weights per layer, the gated network 3CF, and two norms 2C. Add one final C for the last norm. No biases or learned position tables are used.",
        "job": "Choose the billion-scale preset in the calculator. Compare total parameters and cache size with the laptop model. Scaling width increases several terms quadratically when F scales with C. Increasing only context does not change the learned parameter count, but dense attention work grows quadratically with sequence length.",
        "q": "What is the parameter count of the bundled two-layer model?",
        "a": "117376",
        "answer": "357 × 64 + 2 × (4 × 64² + 3 × 64 × 160 + 128) + 64 = 117,376.",
        "blocks": [
          [
            "model.py",
            "@dataclass\nclass Config:\n    vocab: int\n    context: int = 48\n    width: int = 64\n    heads: int = 4\n    layers: int = 2\n    hidden: int = 160\n\n    def __post_init__(self):\n        assert self.width % self.heads == 0\n        assert (self.width // self.heads) % 2 == 0"
          ]
        ],
        "lab": "budget",
        "task": 12
      },
      {
        "n": 37,
        "title": "Feed a larger run",
        "goal": "Stop materializing the entire training corpus as Python lists.",
        "explain": "Prepare cleaned, disjoint train, validation and test documents first. Learn a tokenizer on representative training text, lock the rules, encode documents and stream integer IDs to disk. A memory map exposes portions as arrays on demand. For larger corpora use multiple bounded shards, checksums, shuffled shard order and a saved iterator cursor.",
        "job": "Run python scale.py --prepare train.txt on an already separated training file. The example writes one memory-mapped token file and a codec. The simple pair counter works for small vocabularies. For industrial-scale BPE use incremental counts or a tested high-throughput tokenizer implementation and verify matching IDs.",
        "q": "One billion tokens at four bytes per stored ID take how many decimal gigabytes?",
        "a": "4",
        "answer": "Four billion bytes are 4 GB before headers and replication. Reserve separate space for checkpoints, logs and evaluation data.",
        "blocks": [
          [
            "scale.py",
            "def lines(path):\n    with open(path, encoding=\"utf8\") as f:\n        for row in f:\n            if row.strip():\n                yield \" \".join(row.split())\n\ndef prepare(path, root, merges):\n    # Input is an already cleaned, deduplicated TRAIN split.\n    import itertools\n    root.mkdir(exist_ok=True, parents=True)\n    sample = list(itertools.islice(lines(path), 5000))\n    codec = Codec.fit(sample, merges)\n    (root/\"codec.json\").write_text(json.dumps(codec.merges))\n    with open(root/\"train.bin\", \"wb\") as out:\n        for text in lines(path):\n            ids = [BOS, *codec.encode(text), EOS]\n            np.asarray(ids, dtype=\"<i4\").tofile(out)"
          ]
        ],
        "lab": "budget",
        "task": null
      },
      {
        "n": 38,
        "title": "Coordinate workers",
        "goal": "Split batches across devices and keep model replicas in sync.",
        "explain": "Data parallelism puts a complete model on each worker. Each processes different inputs. During backward, average gradients across replicas, then apply the same update. Global tokens per update equal workers × local batch × context × accumulation. Suppress redundant synchronization on intermediate microbatches.",
        "job": "Read scale.py. Try two local CPU processes before renting GPUs. Use a separate seed for each data stream, consistent initialization and only one checkpoint writer. This example exports inference weights. A restartable distributed run also needs optimizer shards and per-worker data and RNG state.",
        "q": "With 4 workers, 8 sequences each, context 512 and 2 accumulated batches, how many tokens per update?",
        "a": "32768",
        "answer": "The global batch has 64 sequences. Larger global batches change the step count for a fixed token budget. Revisit the schedule when changing worker count.",
        "blocks": [
          [
            "scale.py",
            "def distributed(args):\n    gpu = torch.cuda.is_available() and not args.cpu\n    local = int(os.environ[\"LOCAL_RANK\"])\n    if gpu:\n        torch.cuda.set_device(local)\n    device = torch.device(\"cuda\", local) if gpu else torch.device(\"cpu\")\n    dist.init_process_group(\"nccl\" if gpu else \"gloo\")\n    rank, world = dist.get_rank(), dist.get_world_size()\n    torch.set_num_threads(1)\n    torch.manual_seed(7)\n    root = Path(args.root)\n    data = np.memmap(root/\"train.bin\", dtype=\"<i4\", mode=\"r\")\n    codec = Codec(json.loads((root/\"codec.json\").read_text()))\n    cfg = Config(codec.size, args.context, args.width, args.heads, args.layers, args.hidden)\n    base = Model(cfg).to(device)\n    net = DDP(base, device_ids=[local] if gpu else None)\n    opt = torch.optim.AdamW(net.parameters(), lr=args.lr)\n    # Same model, different sampling streams on each worker.\n    rng = np.random.default_rng(42+rank)\n    for step in range(1, args.steps+1):\n        opt.zero_grad(set_to_none=True)\n        for micro in range(args.accum):\n            starts = rng.integers(len(data)-cfg.context, size=(args.batch,1))\n            rows = torch.tensor(data[starts+np.arange(cfg.context+1)],\n                                dtype=torch.long, device=device)\n            sync = nullcontext() if micro == args.accum-1 else net.no_sync()\n            with sync:\n                with torch.autocast(device.type, dtype=torch.bfloat16, enabled=args.bf16):\n                    logits, _ = net(rows[:, :-1])\n                    cost = loss(logits, rows[:, 1:]) / args.accum\n                cost.backward()\n        torch.nn.utils.clip_grad_norm_(net.parameters(), 1., error_if_nonfinite=True)\n        for group in opt.param_groups:\n            group[\"lr\"] = schedule(step, args.steps, args.lr)\n        opt.step()\n        if rank == 0 and (step == 1 or step % 20 == 0):\n            print(\"step\", step, \"global tokens\", world*args.batch*args.accum*cfg.context*step,\n                  \"last local microbatch loss\", cost.item()*args.accum)\n    if rank == 0:\n        # Inference export only. This path does not implement distributed resume.\n        torch.save(dict(config=asdict(cfg), model=base.state_dict(),\n                        merges=codec.merges, history=[]), root/\"distributed.pt\")\n    dist.barrier()\n    dist.destroy_process_group()"
          ]
        ],
        "lab": "budget",
        "task": null
      },
      {
        "n": 39,
        "title": "Fit training into memory",
        "goal": "Decide what to change when the model or its activations no longer fit.",
        "explain": "A simple FP32 AdamW budget counts weights, gradients and two moments, or 16 bytes per parameter before temporary tensors. Mixed precision can reduce activation storage. BF16 still needs suitable hardware. Dense attention may allocate a matrix of size B × H × T × T per layer. Doubling context quadruples those entries.",
        "job": "Measure memory on a short run. Reduce the microbatch first, accumulate to restore global batch, then checkpoint activations to recompute them during backward. Fused attention avoids storing the full score matrix. If a replica still cannot fit, shard optimizer, gradients and parameters with FSDP or ZeRO. Tensor and pipeline parallelism divide layers differently. The kit implements DDP, not these sharded systems.",
        "q": "For one billion parameters at 16 bytes each, how many decimal GB are needed before activations?",
        "a": "16",
        "answer": "This is a lower planning estimate for this accounting scheme. Logits, activations, temporaries, communication buffers and allocator overhead are extra.",
        "blocks": [
          [
            "scale.py",
            "def distributed(args):\n    gpu = torch.cuda.is_available() and not args.cpu\n    local = int(os.environ[\"LOCAL_RANK\"])\n    if gpu:\n        torch.cuda.set_device(local)\n    device = torch.device(\"cuda\", local) if gpu else torch.device(\"cpu\")\n    dist.init_process_group(\"nccl\" if gpu else \"gloo\")\n    rank, world = dist.get_rank(), dist.get_world_size()\n    torch.set_num_threads(1)\n    torch.manual_seed(7)\n    root = Path(args.root)\n    data = np.memmap(root/\"train.bin\", dtype=\"<i4\", mode=\"r\")\n    codec = Codec(json.loads((root/\"codec.json\").read_text()))\n    cfg = Config(codec.size, args.context, args.width, args.heads, args.layers, args.hidden)\n    base = Model(cfg).to(device)\n    net = DDP(base, device_ids=[local] if gpu else None)\n    opt = torch.optim.AdamW(net.parameters(), lr=args.lr)\n    # Same model, different sampling streams on each worker.\n    rng = np.random.default_rng(42+rank)\n    for step in range(1, args.steps+1):\n        opt.zero_grad(set_to_none=True)\n        for micro in range(args.accum):\n            starts = rng.integers(len(data)-cfg.context, size=(args.batch,1))\n            rows = torch.tensor(data[starts+np.arange(cfg.context+1)],\n                                dtype=torch.long, device=device)\n            sync = nullcontext() if micro == args.accum-1 else net.no_sync()\n            with sync:\n                with torch.autocast(device.type, dtype=torch.bfloat16, enabled=args.bf16):\n                    logits, _ = net(rows[:, :-1])\n                    cost = loss(logits, rows[:, 1:]) / args.accum\n                cost.backward()\n        torch.nn.utils.clip_grad_norm_(net.parameters(), 1., error_if_nonfinite=True)\n        for group in opt.param_groups:\n            group[\"lr\"] = schedule(step, args.steps, args.lr)\n        opt.step()\n        if rank == 0 and (step == 1 or step % 20 == 0):\n            print(\"step\", step, \"global tokens\", world*args.batch*args.accum*cfg.context*step,\n                  \"last local microbatch loss\", cost.item()*args.accum)\n    if rank == 0:\n        # Inference export only. This path does not implement distributed resume.\n        torch.save(dict(config=asdict(cfg), model=base.state_dict(),\n                        merges=codec.merges, history=[]), root/\"distributed.pt\")\n    dist.barrier()\n    dist.destroy_process_group()"
          ]
        ],
        "lab": "budget",
        "task": null
      },
      {
        "n": 40,
        "title": "Run the final experiment",
        "goal": "Train, evaluate and deliver your own language model with evidence someone else can reproduce.",
        "explain": "Begin with a small pilot. Time tokens per second and measure held-out loss. For a rough dense-model training estimate use about 6 × parameters × training tokens floating-point operations, ignoring several costs including long-context attention. Measure throughput on the actual architecture and hardware before committing to a large run.",
        "job": "Submit the data manifest, tokenizer, configuration, seed, training curve, checkpoint, prompt format, reproduction commands and a comparison against a baseline. Include three failures, a resume test and a memory budget. Change one variable while holding training tokens fixed. For a real deployment separately test data leakage, misuse, latency, access control and monitoring.",
        "q": "At a measured 5000 training tokens per second, how many seconds of pure training do 10 million tokens require?",
        "a": "2000",
        "answer": "The estimate excludes evaluation, startup, retries and checkpointing. Finishing this build gives you a working small decoder and the engineering plan to scale it, not a general-purpose assistant.",
        "blocks": [
          [
            "train.py",
            "if __name__ == \"__main__\":\n    p = argparse.ArgumentParser()\n    for name, value in dict(batch=16, context=48, layers=2, heads=4, width=64,\n                            hidden=160, merges=96, every=50, accum=1, stop=-1).items():\n        p.add_argument(\"--\"+name, type=int, default=value)\n    for name in (\"out\", \"resume\", \"chat\", \"data\", \"pairs\"):\n        p.add_argument(\"--\"+name)\n    p.add_argument(\"--steps\", type=int)\n    p.add_argument(\"--lr\", type=float)\n    p.add_argument(\"--device\", default=\"cpu\")\n    args = p.parse_args()\n    if args.resume and args.chat:\n        p.error(\"Choose either --resume or --chat.\")\n    args.steps = args.steps or (180 if args.chat else 600)\n    args.lr = args.lr or (0.001 if args.chat else 0.003)\n    torch.set_num_threads(2)\n    torch.manual_seed(7)\n    if args.chat:\n        fine_tune(args)\n    else:\n        pretrain(args)"
          ]
        ],
        "lab": "curve",
        "task": null
      }
    ]
  }
];
