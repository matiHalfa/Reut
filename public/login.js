const form = document.getElementById('login-form');
const errorMsg = document.getElementById('error-msg');
const submitBtn = document.getElementById('submit-btn');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorMsg.classList.add('hidden');
  submitBtn.disabled = true;
  submitBtn.textContent = 'בודק...';

  const password = document.getElementById('password').value;

  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    });
    const data = await res.json();

    if (res.ok && data.ok) {
      window.location.href = '/';
      return;
    }

    errorMsg.textContent = data.error || 'סיסמה שגויה';
    errorMsg.classList.remove('hidden');
  } catch (err) {
    errorMsg.textContent = 'שגיאת רשת. נסה שוב.';
    errorMsg.classList.remove('hidden');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'כניסה';
  }
});
