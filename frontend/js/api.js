const API_BASE_URL = 'http://localhost:5000/U';

/**
 * Universal Toast Notification 
 */
function showToast(message, type = 'success') {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    document.body.appendChild(toast);
  }
  
  toast.className = `toast-${type}`;
  const icon = type === 'success' ? '✓' : '⚠';
  toast.innerHTML = `<span class="toast-icon">${icon}</span> <span>${message}</span>`;
  
  // Trigger animation
  // force reflow
  void toast.offsetWidth;
  toast.classList.add('show');
  
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3500);
}

/**
 * Handle Form Submission to API
 */
async function submitForm(endpoint, payload) {
  try {
    const response = await fetch(`${API_BASE_URL}/${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    
    const data = await response.json();
    
    if (response.ok) {
      showToast(data.message || 'Successfully submitted!', 'success');
      return { success: true, data };
    } else {
      showToast(data.message || data.error || 'Submission failed.', 'error');
      return { success: false, error: data };
    }
  } catch (error) {
    console.error('API Error:', error);
    showToast('Network error, please try again later.', 'error');
    return { success: false, error };
  }
}

/**
 * Fetch Data for Dashboards
 */
async function fetchData(endpoint) {
  try {
    const response = await fetch(`${API_BASE_URL}/${endpoint}`);
    const data = await response.json();
    if (response.ok) {
      return data.data; // Server packs array into .data
    } else {
      showToast('Failed to fetch data', 'error');
      return [];
    }
  } catch (error) {
    console.error('Fetch Error:', error);
    showToast('Network error while fetching data.', 'error');
    return [];
  }
}

// Global functions attached to window for direct HTML onClick calls if needed
window.api = { submitForm, fetchData, showToast };
