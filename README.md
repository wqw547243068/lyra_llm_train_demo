# Lyra-326M 训练指南

Lyra-326M 是 3.26 亿参数的 Decoder-only Transformer。

- 塞尔维亚14 岁开发者使用单张 `NVIDIA RTX 3060 Ti`（8 GB 显存），在 64 亿个 token 上从零训练而成。

完整流程及自定义终端聊天界面。

> 流式数据处理 -&gt; 预训练 -&gt; 监督微调（SFT）

**模型权重**

- 基础模型：[luka0x12/Lyra-326M-base](https://huggingface.co/luka0x12/Lyra-326M-base)
- 指令模型：[luka0x12/Lyra-326M-Instruct](https://huggingface.co/luka0x12/Lyra-326M-Instruct)

## 数据集

**预训练 Corpus**: 

- 70% FineWeb-Edu
- 20% Cosmopedia v2
- 10% Python-Edu (6.4B tokens total)



\`uv run data.py\` 提示语料构成



| 数据集 | 规模 | 来源 | 子集/配置 |

|---|---|---|---|

| fineweb-edu | 2.10B | HuggingFaceFW/fineweb-edu | sample-10BT |

| cosmopedia-v2 | 0.60B | HuggingFaceTB/smollm-corpus | cosmopedia-v2 |

| python-edu | 0.30B | HuggingFaceTB/smollm-corpus | python-edu |

| **合计** | **3.00B tokens** | — | vocab 16384 |



## 模型结构



Lyra 是 Decoder-only 架构，全部手写：

- 归一化：RMSNorm，比LayerNorm更快更稳
- 激活函数：SwiGLU，Llama同款，表达力更强
- 注意力稳定：QK-norm，防止注意力分数爆炸
- 残差：Residual scaling，深层网络训练稳定性的保险丝
- 数据管线：流式加载 + 零拷贝memmap，32GB内存也能喂6.4B tokens
- 断点续训：[last.pt](http://last.pt) + [best.pt](http://best.pt) 双存档，崩溃不丢进度



## 训练过程

过程

- **预训练（PTL-1）**：训练 195,312 步，混合使用 FineWeb-Edu（70%）、Cosmopedia v2（20%）和 Python-Edu（10%）。
    - 验证损失达到 2.32 nats，困惑度为 10.19。
- **监督微调（Second Voice）**：微调让基础模型学会回答问题、拒绝请求，并避免冗长。
    - 约 7.8 万条样本，按长度分桶组批，并通过**损失掩码**仅计算助手回复部分的损失。
- **硬件**：
    - 单张 RTX 3060 Ti，32 GB 系统内存。
    - 预训练期间持续吞吐约为 10,000 token/秒。
    - 实际总耗时约 180 小时，总耗电量约 57 kWh。

## 仓库结构

```bash
Lyra/
├── model.py              # 模型定义：GPT 架构（RMSNorm、SwiGLU、QK-norm、残差缩放）
├── data.py               # 流式预训练数据构建器（支持崩溃恢复、零拷贝内存映射）
├── train.py              # 预训练循环，含自定义终端仪表盘与显存管理
├── sft_data.py           # SFT 语料构建器（统一数据结构、应用损失掩码）
├── instruct.py           # SFT 训练循环，按长度分桶组批
├── chat.py               # 类似 Ollama 终端聊天界面，实时显示上下文用量
├── generate.py           # 基础模型执行1次文本续写
├── pretrain_test.py      # 9 条提示词对基础模型做快速验证
├── tools/
│   └── export_release.py # 移除优化器状态、对共享权重去重、导出 safetensors
├── docs/
│   ├── architecture.md   # 技术细节与故障记录
│   ├── index.html        # 交互式文档网站
│   ├── style.css
│   └── main.js
└── data/
    └── sft/
        └── lyra_sft.jsonl # 1,000 条自定义角色与身份样本
```

## 本地运行

直接从 Hugging Face 下载指令模型权重，再运行聊天界面，无需从零训练。

```bash
# 克隆仓库
git clone https://huggingface.co/luka0x12/Lyra-326M-Instruct
cd Lyra-326M-Instruct

# 安装依赖
pip install torch sentencepiece safetensors numpy

# 踩坑：国内无法正常访问 huggingface，需设置
export HF_ENDPOINT=https://hf-mirror.com
# macos上加速，设置token
export HF_TOKEN=hf_pWBjlrPI***

# 开始聊天
python chat.py
```

## 故障记录

硬件资源有限，从零搭建训练流程会遇到许多 PyTorch 边界情况。

`docs/architecture.md` 记录9 个问题：

1. **损失值虚高 8 倍**：仪表盘显示损失为 35.2，因为 GPU 累加器按微步累加，而读数只除以优化器更新步数。模型训练正常，问题出在界面计算公式。
2. **恢复训练时进度回退**：只有**验证指标改善**时才保存 `best.pt`。
    1. 用 `--resume` 重启时，程序加载 20,000 步以前的检查点，悄悄丢掉 10 小时的计算成果。
    2. 通过引入单独 `last.pt` 来保存**最新进度**解决。
3. **CUDA Graph 冲突**：`torch.compile(mode="max-autotune")` 启用 CUDA Graph，而后者要求内存地址固定。同时开启梯度累积并使用 `set_to_none=True` 时，反向传播在捕获的图中分配新的梯度张量，导致显存立即耗尽（OOM）。
4. **像喝醉一样的基础模型**：训练到 15 亿个 token 时，模型输出在语义上**严重跑偏**
    1. 例如：声称，法国首都是卢森堡。
    2. 预期中的训练中间状态。模型学会基本句法，但还没有建立起**对低频事实实体的正确关联**。

## 许可证

- **代码**：Apache-2.0。使用、派生仓库并在此基础上构建项目。
- **权重**：CC-BY-NC-4.0。SFT 混合数据包含 DailyDialog（CC BY-NC-SA 4.0）和 Tulu-3 非商业子集，因此最终权重不可用于商业产品。
- **自定义 SFT 数据（`lyra_sft.jsonl`）**：CC0（公有领域）。可自由使用这份身份数据集。

## 附录

原版 \[readme 文件\](README\_en.md)
