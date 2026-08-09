const form = document.getElementById('expense-form');
const dateInput = document.getElementById('date');
const categorySelect = document.getElementById('category');
const amountInput = document.getElementById('amount');
const formError = document.getElementById('form-error');
const submitBtn = document.getElementById('submit-btn');
const logoutBtn = document.getElementById('logout-btn');
const toast = document.getElementById('toast');
const toastText = document.getElementById('toast-text');

// Default date to today (local time, not UTC)
function todayLocalISODate() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60 * 1000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}
dateInput.value = todayLocalISODate();

function showToast(message, isError = false) {
  toastText.textContent = message;
  toast.querySelector('div').classList.toggle('bg-forest-dark', !isError);
  toast.querySelector('div').classList.toggle('bg-red-600', isError);
  toast.classList.remove('opacity-0', 'translate-y-2');
  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2');
  }, 2500);
}

async function loadCategories() {
  try {
    const res = await fetch('/api/categories');
    if (res.status === 401) {
      window.location.href = '/login';
      return;
    }
    const data = await res.json();
    const categories = data.categories || [];

    categorySelect.innerHTML = '';
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.disabled = true;
    placeholder.selected = true;
    placeholder.textContent = 'בחר קטגוריה';
    categorySelect.appendChild(placeholder);

    categories.forEach((cat) => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      categorySelect.appendChild(opt);
    });
  } catch (err) {
    categorySelect.innerHTML = '<option value="">שגיאה בטעינת קטגוריות</option>';
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  formError.classList.add('hidden');
  submitBtn.disabled = true;
  submitBtn.textContent = 'שומר...';

  const payload = {
    date: dateInput.value,
    category: categorySelect.value,
    amount: amountInput.value
  };

  try {
    const res = await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (res.status === 401) {
      window.location.href = '/login';
      return;
    }

    const data = await res.json();

    if (!res.ok || !data.ok) {
      formError.textContent = data.error || 'שגיאה בשמירת ההוצאה';
      formError.classList.remove('hidden');
      showToast(data.error || 'שגיאה בשמירת ההוצאה', true);
      return;
    }

    showToast('ההוצאה נוספה בהצלחה ✓');
    amountInput.value = '';
    categorySelect.selectedIndex = 0;
    amountInput.focus();
  } catch (err) {
    formError.textContent = 'שגיאת רשת. נסה שוב.';
    formError.classList.remove('hidden');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'הוספת הוצאה';
  }
});

logoutBtn.addEventListener('click', async () => {
  await fetch('/api/logout', { method: 'POST' });
  window.location.href = '/login';
});

loadCategories();    const categories = data.categories || [];

    categorySelect.innerHTML = '';
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.disabled = true;
    placeholder.selected = true;
    placeholder.textContent = 'בחר קטגוריה';
    categorySelect.appendChild(placeholder);

    categories.forEach((cat) => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      categorySelect.appendChild(opt);
    });
  } catch (err) {
    categorySelect.innerHTML = '<option value="">שגיאה בטעינת קטגוריות</option>';
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  formError.classList.add('hidden');
  submitBtn.disabled = true;
  submitBtn.textContent = 'שומר...';

  const payload = {
    date: dateInput.value,
    category: categorySelect.value,
    amount: amountInput.value
  };

  try {
    const res = await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (res.status === 401) {
      window.location.href = '/login';
      return;
    }

    const data = await res.json();

    if (!res.ok || !data.ok) {
      formError.textContent = data.error || 'שגיאה בשמירת ההוצאה';
      formError.classList.remove('hidden');
      showToast(data.error || 'שגיאה בשמירת ההוצאה', true);
      return;
    }

    showToast('ההוצאה נוספה בהצלחה ✓');
    amountInput.value = '';
    categorySelect.selectedIndex = 0;
    amountInput.focus();
  } catch (err) {
    formError.textContent = 'שגיאת רשת. נסה שוב.';
    formError.classList.remove('hidden');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'הוספת הוצאה';
  }
});

logoutBtn.addEventListener('click', async () => {
  await fetch('/api/logout', { method: 'POST' });
  window.location.href = '/login';
});

loadCategories();
