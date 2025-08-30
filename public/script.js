document.getElementById('submitPrompt').addEventListener('click', async () => {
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
        // Assuming your Cloudflare Worker is deployed at the same domain as your Pages site
        // Or you can specify the full URL of your Worker if it's a separate deployment
        const workerUrl = '/api/gemini'; // This will be handled by Cloudflare Pages Functions or a Worker route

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
});
