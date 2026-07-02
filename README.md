# Aura Wealth Flask Web App

A simple Flask web application for Aura Wealth with a local AI chatbot powered by `Qwen/Qwen2.5-0.5B-Instruct`.

## Folder Structure

```text
aura_wealth_app/
├── app.py
├── requirements.txt
├── README.md
├── templates/
│   └── index.html
└── static/
    ├── css/
    │   └── style.css
    └── js/
        └── main.js
```

## Setup

```bash
python -m venv venv
source venv/bin/activate  # Mac/Linux
# venv\Scripts\activate   # Windows

pip install -r requirements.txt
python app.py
```

Open:

```text
http://localhost:5000
```

## Notes

- The model downloads from Hugging Face on first use.
- CPU works but may be slow.
- GPU is recommended for faster responses.
- This app provides educational financial information only, not personalised financial advice.
