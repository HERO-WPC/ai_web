
import type { PagesFunction } from "@cloudflare/workers-types";

export interface Env {
  GEMINI_API_KEY?: string;
}

const HTML_CONTENT = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Gemini Chat</title>
    <style>
        body {
            font-family: sans-serif;
            margin: 20px;
            background-color: #f4f4f4;
            color: #333;
        }
        .container {
            max-width: 800px;
            margin: 0 auto;
            background-color: #fff;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }
        h1 {
            color: #0056b3;
            text-align: center;
        }
        .form-group {
            margin-bottom: 15px;
        }
        label {
            display: block;
            margin-bottom: 5px;
            font-weight: bold;
        }
        input[type="text"],
        textarea {
            width: 100%;
            padding: 10px;
            border: 1px solid #ddd;
            border-radius: 4px;
            box-sizing: border-box;
        }
        textarea {
            resize: vertical;
            min-height: 100px;
        }
        button {
            background-color: #007bff;
            color: white;
            padding: 10px 15px;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 16px;
        }
        button:hover {
            background-color: #0056b3;
        }
        #response {
            margin-top: 20px;
            padding: 15px;
            background-color: #e9ecef;
            border-radius: 4px;
            white-space: pre-wrap;
            word-wrap: break-word;
        }
        .error {
            color: red;
            margin-top: 10px;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>Gemini Chat with Cloudflare Worker</h1>

        <div class="form-group">
            <label for="apiKey">Gemini API Key:</label>
            <input type="text" id="apiKey" placeholder="Enter your Gemini API Key">
        </div>

        <div class="form-group">
            <label for="prompt">Your Prompt:</label>
            <textarea id="prompt" placeholder="Ask Gemini something..."></textarea>
        </div>

        <button id="submitPrompt">Send to Gemini</button>

        <div id="response"></div>
        <div id="error" class="error"></div>
    </div>

    <script src="/script.js"></script>
</body>
</html>`;

const JS_CONTENT = `document.getElementById('submitPrompt').addEventListener('click', async () => {
    const apiKey = document.getElementById('apiKey').value;
    const prompt = document.getElementById('prompt').value;
    const responseDiv = document.getElementById('response');
    const errorDiv = document.getElementById('error');

    responseDiv.textContent = '';
    errorDiv.textContent = '';

    if (!apiKey) {
        errorDiv.textContent = 'Please enter your Gemini API Key.';
        return;
    }

    if (!prompt) {
        errorDiv.textContent = 'Please enter a prompt.';
        return;
    }

    responseDiv.textContent = 'Loading...';

    try {
        const workerUrl = '/api/gemini'; 

        const response = await fetch(workerUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ apiKey, prompt }),
        });

        const data = await response.json();

        if (response.ok) {
            if (data.candidates && data.candidates.length > 0) {
                responseDiv.textContent = data.candidates[0].content.parts[0].text;
            } else if (data.error) {
                errorDiv.textContent = `Gemini API Error: ${data.error.message}`;
            } else {
                responseDiv.textContent = 'No response from Gemini.';
            }
        } else {
            errorDiv.textContent = `Error: ${data.message || response.statusText}`;
        }
    } catch (error) {
        console.error('Fetch error:', error);
        errorDiv.textContent = 'An unexpected error occurred. Check console for details.';
    }
});`;

export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);

  // Handle API requests
  if (url.pathname === '/api/gemini' && request.method === 'POST') {
    try {
      const { apiKey, prompt } = await request.json();

      if (!apiKey || !prompt) {
        return new Response('Missing apiKey or prompt', { status: 400 });
      }

      const geminiApiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`;

      const geminiResponse = await fetch(geminiApiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      });

      const geminiData = await geminiResponse.json();
      return new Response(JSON.stringify(geminiData), {
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (error) {
      console.error('Error:', error);
      return new Response('Internal Server Error', { status: 500 });
    }
  }

  // Serve static files
  if (url.pathname === '/') {
    return new Response(HTML_CONTENT, {
      headers: { 'Content-Type': 'text/html;charset=UTF-8' },
    });
  }

  if (url.pathname === '/script.js') {
    return new Response(JS_CONTENT, {
      headers: { 'Content-Type': 'application/javascript;charset=UTF-8' },
    });
  }

  return new Response('Not Found', { status: 404 });
};
