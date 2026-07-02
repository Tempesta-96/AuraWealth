from flask import Flask, render_template, request, jsonify
from transformers import AutoModelForCausalLM, AutoTokenizer
import torch

app = Flask(__name__)

MODEL_NAME = "Qwen/Qwen2.5-0.5B-Instruct"

tokenizer = None
model = None


def load_model():
    """Lazy-load Qwen model only when the first chat request arrives."""
    global tokenizer, model
    if tokenizer is None or model is None:
        tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
        model = AutoModelForCausalLM.from_pretrained(
            MODEL_NAME,
            torch_dtype=torch.float16 if torch.cuda.is_available() else torch.float32,
            device_map="auto" if torch.cuda.is_available() else None,
        )
        if not torch.cuda.is_available():
            model.to("cpu")
    return tokenizer, model


SYSTEM_PROMPT = """
You are Aura Wealth Assistant, a professional AI assistant for a wealth advisory company.
You can explain financial concepts, help users understand portfolio ideas, and provide general education.
You must not give personalised financial advice, guarantee returns, or recommend specific investments without proper context.
Always remind users to consult a licensed financial adviser for personalised recommendations.
"""


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json(silent=True) or {}
    user_message = data.get("message", "").strip()

    if not user_message:
        return jsonify({"error": "Message cannot be empty."}), 400

    try:
        tok, mdl = load_model()

        messages = [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_message},
        ]

        prompt = tok.apply_chat_template(
            messages,
            tokenize=False,
            add_generation_prompt=True,
        )
        print(f"User Prompt: {prompt}")
        inputs = tok(prompt, return_tensors="pt").to(mdl.device)

        with torch.no_grad():
            outputs = mdl.generate(
                **inputs,
                max_new_tokens=256,
                temperature=0.7,
                top_p=0.9,
                do_sample=True,
                pad_token_id=tok.eos_token_id,
            )

        generated_ids = outputs[0][inputs["input_ids"].shape[-1]:]
        response = tok.decode(generated_ids, skip_special_tokens=True).strip()
        print(f"Generated Response: {response}")

        return jsonify({"response": response})

    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
