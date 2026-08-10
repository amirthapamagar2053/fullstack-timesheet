async function apiFetch(path, options = {}) {
  const token = localStorage.getItem('access_token');
  try {
    const res = await fetch(`https://timesheet-api-ux88.onrender.com${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
    if (res.status === 401) {
      localStorage.removeItem('access_token');
      window.location.replace('login.html');
      return null;
    }
    return res;
  } catch (err) {
    console.error('[api] Network error:', err);
    return null;
  }
}
