if (
  window.location.pathname.endsWith('login.html') &&
  localStorage.getItem('access_token')
) {
  window.location.replace('index.html');
}

function logout() {
  localStorage.removeItem('access_token');
  window.location.replace('login.html');
}

const form = document.getElementById('loginForm');

if (form) {
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const submitBtn = document.getElementById('submitBtn');
  const errorBanner = document.getElementById('errorBanner');
  const eyeIcon = document.getElementById('eyeIcon');
  const togglePasswordBtn = document.querySelector('.toggle-password');

  if (togglePasswordBtn) {
    togglePasswordBtn.addEventListener('click', () => {
      const isPassword = passwordInput.type === 'password';
      passwordInput.type = isPassword ? 'text' : 'password';
      eyeIcon.textContent = isPassword ? 'visibility_off' : 'visibility';
    });
  }

  function showError(msg) {
    errorBanner.textContent = msg;
    errorBanner.classList.remove('hidden');
  }

  function hideError() {
    errorBanner.classList.add('hidden');
  }

  function setLoading(loading) {
    submitBtn.disabled = loading;
    submitBtn.textContent = loading ? 'Signing in…' : 'Sign In';
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError();
    setLoading(true);

    try {
      const res = await fetch('https://timesheet-api-ux88.onrender.com/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailInput.value.trim(),
          password: passwordInput.value,
        }),
      });

      if (res.status === 401) {
        showError('Invalid email or password.');
        setLoading(false);
        return;
      }

      if (!res.ok) {
        showError('Something went wrong. Please try again.');
        setLoading(false);
        return;
      }

      const { access_token } = await res.json();
      localStorage.setItem('access_token', access_token);
      setLoading(false);
      window.location.replace('index.html');
    } catch {
      showError('Unable to reach server. Try again.');
      setLoading(false);
    }
  });
}
